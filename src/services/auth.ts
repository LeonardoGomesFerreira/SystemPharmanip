import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  FacebookAuthProvider,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Auth,
} from "firebase/auth";
import { collection, doc, getDoc, serverTimestamp, updateDoc, writeBatch, type Firestore } from "firebase/firestore";
import { FirebaseError } from "firebase/app";
import { isTauri } from "@tauri-apps/api/core";
import { entrarPeloNavegador, LoginCancelado } from "@/services/loginNavegador";
import { auth, db } from "@/services/firebase";
import { apenasDigitos, formatarNome, limparEspacos } from "@/lib/validacoes";
import type { CadastroDados } from "@/schemas/auth";

function exigirAuth(): Auth {
  if (!auth) throw new Error("firebase-nao-configurado");
  return auth;
}

function exigirDb(): Firestore {
  if (!db) throw new Error("firebase-nao-configurado");
  return db;
}

/** Login com e-mail e senha. "lembrar" mantém a sessão depois de fechar o programa. */
export async function entrarComEmail(email: string, senha: string, lembrar: boolean) {
  const a = exigirAuth();
  await setPersistence(a, lembrar ? browserLocalPersistence : browserSessionPersistence);
  return signInWithEmailAndPassword(a, email.trim().toLowerCase(), senha);
}

export async function entrarComGoogle() {
  const a = exigirAuth();
  // No app desktop, o login acontece no navegador do computador (a janela do Tauri não abre popups)
  if (isTauri()) return entrarPeloNavegador("google");
  const provedor = new GoogleAuthProvider();
  provedor.setCustomParameters({ prompt: "select_account" });
  await setPersistence(a, browserLocalPersistence);
  return signInWithPopup(a, provedor);
}

export async function entrarComFacebook() {
  const a = exigirAuth();
  if (isTauri()) return entrarPeloNavegador("facebook");
  const provedor = new FacebookAuthProvider();
  provedor.addScope("email");
  await setPersistence(a, browserLocalPersistence);
  return signInWithPopup(a, provedor);
}

interface DadosIniciais {
  nome: string;
  email: string;
  telefone: string;
  farmacia: string;
  cnpj: string;
}

/**
 * Monta a estrutura de uma conta nova, toda de uma vez (se uma parte falhar, nada é gravado):
 *   empresas/{uid}                    → a conta da farmácia (rede)
 *   empresas/{uid}/membros/{uid}      → o dono, com acesso a todas as unidades
 *   empresas/{uid}/unidades/{id}      → a primeira unidade (matriz)
 *   usuarios/{uid}                    → o vínculo do login com a empresa
 */
function gravarEstruturaInicial(banco: Firestore, uid: string, d: DadosIniciais) {
  const lote = writeBatch(banco);
  const empresa = doc(banco, "empresas", uid);
  const matriz = doc(collection(empresa, "unidades"));

  lote.set(empresa, { nome: d.farmacia, donoUid: uid, plano: "gratuito", criadoEm: serverTimestamp() });
  lote.set(doc(empresa, "membros", uid), {
    nome: d.nome,
    email: d.email,
    papel: "dono",
    unidades: ["*"],
    ativo: true,
    criadoEm: serverTimestamp(),
  });
  lote.set(matriz, {
    nome: d.farmacia,
    apelido: "",
    cnpj: d.cnpj,
    telefone: d.telefone,
    tipo: "matriz",
    ativa: true,
    criadoEm: serverTimestamp(),
  });
  lote.set(doc(banco, "usuarios", uid), {
    nome: d.nome,
    email: d.email,
    telefone: d.telefone,
    empresaId: uid,
    criadoEm: serverTimestamp(),
  });
  return lote.commit();
}

/**
 * Cadastro com e-mail e senha: cria o login, a empresa e a matriz.
 * Se a gravação no banco falhar, o login criado é apagado para não ficar pela metade.
 */
export async function criarConta(dados: CadastroDados) {
  const a = exigirAuth();
  const banco = exigirDb();

  await setPersistence(a, browserLocalPersistence);
  const email = dados.email.trim().toLowerCase();
  const nome = formatarNome(dados.nome);
  const { user } = await createUserWithEmailAndPassword(a, email, dados.senha);

  try {
    await updateProfile(user, { displayName: nome });
    await gravarEstruturaInicial(banco, user.uid, {
      nome,
      email,
      telefone: apenasDigitos(dados.telefone),
      farmacia: limparEspacos(dados.farmacia),
      cnpj: dados.cnpj.toUpperCase().replace(/[^0-9A-Z]/g, ""),
    });

    // Confirmação de e-mail em segundo plano (não trava o cadastro)
    void sendEmailVerification(user).catch(() => undefined);
  } catch (e) {
    await deleteUser(user).catch(() => undefined);
    throw e;
  }
}

/**
 * Primeiro login com Google/Facebook: cria a empresa e a matriz sem pedir nada.
 * Os dados da farmácia são preenchidos depois, em "Minha farmácia".
 */
export async function criarEmpresaAutomatica() {
  const a = exigirAuth();
  const banco = exigirDb();
  const user = a.currentUser;
  if (!user) throw new Error("sem-usuario");

  const email = (user.email ?? "").trim().toLowerCase();
  if (!email) throw new Error("sem-email");
  const nome = (formatarNome(user.displayName ?? "") || email.split("@")[0]).slice(0, 80);

  await gravarEstruturaInicial(banco, user.uid, { nome, email, telefone: "", farmacia: "", cnpj: "" });
}

/**
 * Contas criadas antes das unidades (usuarios/{uid}.farmaciaId + farmacias/{uid}):
 * cria a empresa, leva os dados da farmácia para a matriz e liga o login à empresa.
 */
export async function migrarEstruturaAntiga() {
  const a = exigirAuth();
  const banco = exigirDb();
  const user = a.currentUser;
  if (!user) throw new Error("sem-usuario");

  const [perfilSnap, farmaciaSnap] = await Promise.all([
    getDoc(doc(banco, "usuarios", user.uid)),
    getDoc(doc(banco, "farmacias", user.uid)).catch(() => null),
  ]);
  const perfil = perfilSnap.data() ?? {};
  const antiga = (farmaciaSnap?.exists() ? farmaciaSnap.data() : {}) as Record<string, unknown>;
  const email = (user.email ?? "").trim().toLowerCase();
  const nome = String(perfil.nome ?? user.displayName ?? email.split("@")[0]).slice(0, 80);
  const texto = (v: unknown) => (typeof v === "string" ? v : "");

  const lote = writeBatch(banco);
  const empresa = doc(banco, "empresas", user.uid);
  const matriz = doc(collection(empresa, "unidades"));
  lote.set(empresa, { nome: texto(antiga.nome), donoUid: user.uid, plano: "gratuito", criadoEm: serverTimestamp() });
  lote.set(doc(empresa, "membros", user.uid), {
    nome,
    email,
    papel: "dono",
    unidades: ["*"],
    ativo: true,
    criadoEm: serverTimestamp(),
  });
  lote.set(matriz, {
    nome: texto(antiga.nome),
    apelido: "",
    cnpj: texto(antiga.cnpj),
    telefone: texto(antiga.telefone),
    tipo: "matriz",
    ativa: true,
    criadoEm: serverTimestamp(),
  });
  lote.update(doc(banco, "usuarios", user.uid), { empresaId: user.uid });
  await lote.commit();

  // O resto dos dados (endereço, CRF, horários...) vai num segundo passo
  const ignorar = ["nome", "cnpj", "telefone", "donoUid", "plano", "criadoEm"];
  const resto = Object.fromEntries(Object.entries(antiga).filter(([chave]) => !ignorar.includes(chave)));
  if (Object.keys(resto).length) await updateDoc(matriz, resto).catch(() => undefined);
}

export async function enviarRecuperacaoSenha(email: string) {
  return sendPasswordResetEmail(exigirAuth(), email.trim().toLowerCase());
}

export async function sair() {
  return signOut(exigirAuth());
}

const MENSAGENS: Record<string, string> = {
  "auth/invalid-credential": "E-mail ou senha incorretos.",
  "auth/wrong-password": "E-mail ou senha incorretos.",
  "auth/user-not-found": "E-mail ou senha incorretos.",
  "auth/invalid-email": "O e-mail informado não é válido.",
  "auth/email-already-in-use": "Já existe uma conta com este e-mail. Tente entrar ou recuperar a senha.",
  "auth/weak-password": "Senha muito fraca. Use pelo menos 8 caracteres com letras e números.",
  "auth/user-disabled": "Esta conta foi desativada. Fale com o suporte.",
  "auth/too-many-requests": "Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.",
  "auth/network-request-failed": "Sem conexão com a internet. Verifique sua rede e tente de novo.",
  "auth/popup-closed-by-user": "A janela de login foi fechada antes de terminar.",
  "auth/cancelled-popup-request": "A janela de login foi fechada antes de terminar.",
  "auth/popup-blocked": "A janela de login foi bloqueada. Tente de novo.",
  "auth/unauthorized-domain":
    "Este endereço não está autorizado no Firebase (Authentication > Configurações > Domínios autorizados).",
  "auth/operation-not-allowed": "Este método de login não está ativado no Firebase.",
  "auth/account-exists-with-different-credential": "Já existe uma conta com este e-mail usando outro método de login.",
  "auth/internal-error": "Erro inesperado no servidor. Tente de novo em instantes.",
  "permission-denied": "O banco recusou a gravação. Confira se as regras do Firestore foram publicadas.",
  unavailable: "O banco de dados está fora do ar ou sem internet. Tente de novo.",
  "not-found": "O banco Firestore ainda não foi criado no console do Firebase.",
};

/** Transforma qualquer erro do Firebase em uma mensagem clara em português */
export function traduzirErroAuth(e: unknown): string {
  if (e instanceof FirebaseError) {
    return MENSAGENS[e.code] ?? "Não foi possível concluir agora. Tente de novo.";
  }
  if (e instanceof Error && e.message === "sem-email") {
    return "Sua conta não tem e-mail. Entre com e-mail e senha ou com o Google.";
  }
  if (e instanceof Error && e.message === "sem-usuario") {
    return "Sua sessão expirou. Entre de novo.";
  }
  if (e instanceof Error && e.message === "retorno-invalido") {
    return "O navegador devolveu um login inválido. Tente de novo.";
  }
  if (e instanceof Error && e.message === "firebase-nao-configurado") {
    return "O Firebase ainda não foi configurado. Preencha o arquivo .env.";
  }
  return "Não foi possível concluir agora. Tente de novo.";
}

/** true quando o usuário só fechou a janela do Google/Facebook (não precisa de alerta vermelho) */
export function foiCancelado(e: unknown) {
  if (e instanceof LoginCancelado) return true;
  return (
    e instanceof FirebaseError &&
    (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request")
  );
}
