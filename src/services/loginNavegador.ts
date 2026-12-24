import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { openUrl } from "@tauri-apps/plugin-opener";
import {
  browserLocalPersistence,
  FacebookAuthProvider,
  GoogleAuthProvider,
  setPersistence,
  signInWithCredential,
} from "firebase/auth";
import { app, auth } from "@/services/firebase";

export type ProvedorSocial = "google" | "facebook";

interface InicioLogin {
  porta: number;
  codigo: string;
}

interface EventoLogin {
  codigo: string;
  tipo: "sucesso" | "cancelado";
  dados: string | null;
}

interface DadosRetorno {
  idToken?: string | null;
  accessToken?: string | null;
}

/** O usuário cancelou o login no navegador (não precisa de alerta vermelho) */
export class LoginCancelado extends Error {
  constructor() {
    super("login-cancelado");
  }
}

let cancelarAtual: (() => void) | null = null;

/**
 * Login com Google/Facebook pelo navegador do computador.
 * O app sobe um servidor só neste computador, abre a página de login no navegador
 * e espera o token voltar. Depois entra no Firebase com esse token.
 */
export async function entrarPeloNavegador(provedor: ProvedorSocial) {
  if (!app || !auth) throw new Error("firebase-nao-configurado");
  const a = auth;

  cancelarAtual?.();

  const inicio = await invoke<InicioLogin>("iniciar_login_navegador", {
    provedor,
    config: JSON.stringify(app.options),
  });

  const retorno = await new Promise<DadosRetorno>((resolve, reject) => {
    let pararDeOuvir: (() => void) | null = null;
    let terminou = false;

    const encerrar = () => {
      terminou = true;
      pararDeOuvir?.();
      cancelarAtual = null;
    };

    cancelarAtual = () => {
      if (terminou) return;
      encerrar();
      void invoke("cancelar_login_navegador");
      reject(new LoginCancelado());
    };

    listen<EventoLogin>("login-navegador", (evento) => {
      if (terminou || evento.payload.codigo !== inicio.codigo) return;
      encerrar();
      if (evento.payload.tipo !== "sucesso" || !evento.payload.dados) {
        reject(new LoginCancelado());
        return;
      }
      try {
        resolve(JSON.parse(evento.payload.dados) as DadosRetorno);
      } catch {
        reject(new Error("retorno-invalido"));
      }
    })
      .then((parar) => {
        if (terminou) parar();
        else pararDeOuvir = parar;
        return openUrl("http://localhost:" + inicio.porta + "/entrar?codigo=" + inicio.codigo);
      })
      .catch((e: unknown) => {
        encerrar();
        void invoke("cancelar_login_navegador");
        reject(e instanceof Error ? e : new Error("navegador-nao-abriu"));
      });
  });

  const credencial =
    provedor === "google"
      ? GoogleAuthProvider.credential(retorno.idToken ?? null, retorno.accessToken ?? null)
      : FacebookAuthProvider.credential(retorno.accessToken ?? "");

  await setPersistence(a, browserLocalPersistence);
  return signInWithCredential(a, credencial);
}

/** Cancela o login que está esperando o navegador */
export function cancelarLoginNavegador() {
  cancelarAtual?.();
}
