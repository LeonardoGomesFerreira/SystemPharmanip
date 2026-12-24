// ─────────────────────────────────────────────────────────────────
// Validações rigorosas do SystemPharmanip
// Cada função "validar..." devolve a mensagem de erro, ou null se estiver tudo certo.
// ─────────────────────────────────────────────────────────────────

/** Deixa só números */
export function apenasDigitos(valor: string) {
  return valor.replace(/\D/g, "");
}

/** Remove espaços duplicados e das pontas */
export function limparEspacos(valor: string) {
  return valor.replace(/\s+/g, " ").trim();
}

// ─── Nome ───────────────────────────────────────────────────────
const CONECTORES = new Set(["da", "de", "do", "das", "dos", "e", "di", "du", "del", "van", "von"]);

export function validarNome(valor: string): string | null {
  const nome = limparEspacos(valor);
  if (!nome) return "Informe seu nome completo.";
  if (nome.length > 80) return "O nome pode ter no máximo 80 caracteres.";
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/.test(nome)) return "Use apenas letras no nome (sem números ou símbolos).";
  if (/(.)\1\1/i.test(nome.replace(/\s/g, ""))) return "O nome tem letras repetidas demais.";

  const partes = nome.split(" ").filter((p) => !CONECTORES.has(p.toLowerCase()));
  if (partes.length < 2) return "Digite nome e sobrenome.";
  if (partes.some((p) => p.replace(/['-]/g, "").length < 2)) return "Escreva o nome completo, sem abreviações.";
  return null;
}

/** "joão DA silva" → "João da Silva" */
export function formatarNome(valor: string) {
  return limparEspacos(valor)
    .toLowerCase()
    .split(" ")
    .map((p, i) => (i > 0 && CONECTORES.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)))
    .join(" ");
}

// ─── E-mail ─────────────────────────────────────────────────────
const FORMATO_EMAIL =
  /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;

const EMAILS_TEMPORARIOS = new Set([
  "mailinator.com",
  "yopmail.com",
  "10minutemail.com",
  "guerrillamail.com",
  "tempmail.com",
  "temp-mail.org",
  "trashmail.com",
  "getnada.com",
  "sharklasers.com",
  "dispostable.com",
  "maildrop.cc",
  "throwawaymail.com",
  "fakeinbox.com",
  "emailondeck.com",
  "mohmal.com",
]);

const ERROS_COMUNS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.com.br": "gmail.com",
  "hotmial.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "hotmail.co": "hotmail.com",
  "outlok.com": "outlook.com",
  "outllok.com": "outlook.com",
  "outlook.con": "outlook.com",
  "yaho.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "icloud.con": "icloud.com",
};

/** Só o formato (usado no login, para não barrar contas antigas) */
export function formatoEmailValido(valor: string) {
  const email = valor.trim().toLowerCase();
  return email.length <= 254 && !email.includes("..") && FORMATO_EMAIL.test(email);
}

/** Formato + e-mails temporários + erros de digitação comuns (usado no cadastro) */
export function validarEmail(valor: string): string | null {
  const email = valor.trim().toLowerCase();
  if (!email) return "Informe seu e-mail.";
  if (/\s/.test(valor.trim())) return "O e-mail não pode ter espaços.";
  if (!formatoEmailValido(email)) return "Digite um e-mail válido (ex.: voce@farmacia.com.br).";

  const [usuario, dominio] = email.split("@");
  if (EMAILS_TEMPORARIOS.has(dominio)) return "E-mails temporários não são aceitos. Use um e-mail permanente.";
  if (ERROS_COMUNS[dominio]) return "Você quis dizer " + usuario + "@" + ERROS_COMUNS[dominio] + "?";
  return null;
}

// ─── Telefone ───────────────────────────────────────────────────
const DDDS = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 28, 31, 32, 33, 34, 35, 37, 38, 41, 42, 43, 44, 45, 46, 47, 48,
  49, 51, 53, 54, 55, 61, 62, 63, 64, 65, 66, 67, 68, 69, 71, 73, 74, 75, 77, 79, 81, 82, 83, 84, 85, 86, 87, 88, 89,
  91, 92, 93, 94, 95, 96, 97, 98, 99,
]);

export function validarTelefone(valor: string): string | null {
  const tel = apenasDigitos(valor);
  if (!tel) return "Informe seu telefone.";
  if (tel.length < 10) return "Telefone incompleto.";
  if (tel.length > 11) return "Telefone com números a mais.";
  if (!DDDS.has(Number(tel.slice(0, 2)))) return "DDD inválido.";
  if (/^(\d)\1+$/.test(tel.slice(2))) return "Telefone inválido.";
  if (tel.length === 11 && tel[2] !== "9") return "Celular deve começar com 9 depois do DDD.";
  if (tel.length === 10 && !/[2-5]/.test(tel[2])) return "Número fixo inválido. Se for celular, inclua o 9.";
  return null;
}

/** (00) 00000-0000 ou (00) 0000-0000 */
export function formatarTelefone(valor: string) {
  const v = apenasDigitos(valor).slice(0, 11);
  if (v.length <= 2) return v.length ? "(" + v : "";
  if (v.length <= 6) return "(" + v.slice(0, 2) + ") " + v.slice(2);
  if (v.length <= 10) return "(" + v.slice(0, 2) + ") " + v.slice(2, 6) + "-" + v.slice(6);
  return "(" + v.slice(0, 2) + ") " + v.slice(2, 7) + "-" + v.slice(7);
}

// ─── Senha ──────────────────────────────────────────────────────
export const REQUISITOS_SENHA = [
  { id: "tamanho", texto: "8+ caracteres", teste: (s: string) => s.length >= 8 },
  { id: "maiuscula", texto: "Letra maiúscula", teste: (s: string) => /[A-ZÀ-Ö]/.test(s) },
  { id: "minuscula", texto: "Letra minúscula", teste: (s: string) => /[a-zà-ö]/.test(s) },
  { id: "numero", texto: "Número", teste: (s: string) => /\d/.test(s) },
  { id: "simbolo", texto: "Símbolo (!@#$…)", teste: (s: string) => /[^A-Za-zÀ-ÖØ-öø-ÿ0-9\s]/.test(s) },
] as const;

const SENHAS_COMUNS = new Set([
  "12345678",
  "123456789",
  "senha123",
  "senha@123",
  "password",
  "password1",
  "qwerty123",
  "abc12345",
  "admin123",
  "farmacia123",
  "brasil123",
  "mudar123",
]);

const SEQUENCIAS = ["0123", "1234", "2345", "3456", "4567", "5678", "6789", "9876", "8765", "7654", "6543", "5432", "4321", "abcd", "bcde", "cdef", "qwer", "wert", "asdf", "zxcv"];

/** Regras que dependem de outros campos (nome e e-mail) */
export function validarSenhaCompleta(senha: string, nome: string, email: string): string | null {
  const s = senha.toLowerCase();
  if (SENHAS_COMUNS.has(s)) return "Essa senha é muito comum. Escolha outra.";
  if (SEQUENCIAS.some((seq) => s.includes(seq))) return "Evite sequências como 1234 ou abcd.";
  if (/(.)\1\1/.test(s)) return "Evite repetir o mesmo caractere 3 vezes seguidas.";

  const partesNome = limparEspacos(nome)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(" ")
    .filter((p) => p.length >= 3);
  const senhaSemAcento = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (partesNome.some((p) => senhaSemAcento.includes(p))) return "A senha não pode conter seu nome.";

  const usuarioEmail = email.trim().toLowerCase().split("@")[0];
  if (usuarioEmail.length >= 4 && s.includes(usuarioEmail)) return "A senha não pode conter seu e-mail.";
  return null;
}

/** Força da senha de 0 a 5 (quantos requisitos cumpre) */
export function forcaSenha(senha: string) {
  return REQUISITOS_SENHA.filter((r) => r.teste(senha)).length;
}

// ─── Farmácia ───────────────────────────────────────────────────
export function validarNomeFarmacia(valor: string): string | null {
  const nome = limparEspacos(valor);
  if (!nome) return "Informe o nome da farmácia.";
  if (nome.length < 3) return "O nome da farmácia é muito curto.";
  if (nome.length > 100) return "O nome pode ter no máximo 100 caracteres.";
  if (!/^[0-9A-Za-zÀ-ÖØ-öø-ÿ&'.,()/ -]+$/.test(nome)) return "Use apenas letras, números e & . , - ' ( ) /";
  if ((nome.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g) ?? []).length < 3) return "O nome precisa ter pelo menos 3 letras.";
  if (/(.)\1{3}/i.test(nome)) return "O nome tem caracteres repetidos demais.";
  return null;
}

// ─── CNPJ ───────────────────────────────────────────────────────
/**
 * Valida CNPJ, incluindo o novo CNPJ alfanumérico da Receita Federal
 * (letras nas 12 primeiras posições; os 2 dígitos finais continuam numéricos).
 */
export function cnpjValido(valor: string) {
  const cnpj = valor.toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(cnpj)) return false;
  if (/^(\w)\1{13}$/.test(cnpj)) return false;

  const valores = cnpj.split("").map((c) => c.charCodeAt(0) - 48);

  const digito = (tamanho: number) => {
    const pesos = tamanho === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const soma = pesos.reduce((total, peso, i) => total + valores[i] * peso, 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };

  return digito(12) === valores[12] && digito(13) === valores[13];
}

export function validarCnpj(valor: string): string | null {
  const cnpj = valor.toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (!cnpj) return "Informe o CNPJ.";
  if (cnpj.length < 14) return "CNPJ incompleto.";
  if (!cnpjValido(cnpj)) return "CNPJ inválido. Confira os números.";
  return null;
}

/** 00.000.000/0000-00 (aceita letras no novo CNPJ alfanumérico) */
export function formatarCnpj(valor: string) {
  const v = valor
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "")
    .slice(0, 14);
  return v
    .replace(/^(\w{2})(\w)/, "$1.$2")
    .replace(/^(\w{2})\.(\w{3})(\w)/, "$1.$2.$3")
    .replace(/\.(\w{3})(\w)/, ".$1/$2")
    .replace(/(\w{4})(\w)/, "$1-$2");
}
