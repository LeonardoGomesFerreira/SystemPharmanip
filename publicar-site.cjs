/* =====================================================================
   SystemPharmanip — PUBLICAR A VERSÃO WEB (Cloudflare Pages, grátis)

   COMO USAR (dentro da pasta SystemPharmanip):
       node publicar-site.cjs

   O que ele faz:
   1. Gera a versão web com o seu .env (pnpm build -> pasta dist)
   2. Na 1ª vez, abre o navegador para você entrar no Cloudflare e cria o site
   3. Envia o site e mostra o endereço (ex.: https://systempharmanip.pages.dev)
   Use sempre que quiser atualizar o site. Este arquivo não se apaga.
   ===================================================================== */
"use strict";
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const RAIZ = process.cwd();
const PROJETO = "systempharmanip";
const NOME = "SystemPharmanip";
const WIN = process.platform === "win32";
const PNPM = WIN ? "pnpm.cmd" : "pnpm";
const NPX = WIN ? "npx.cmd" : "npx";

const cor = (c) => (t) => `\x1b[${c}m${t}\x1b[0m`;
const verde = cor(32), vermelho = cor(31), amarelo = cor(33), negrito = cor(1), ciano = cor(36);
const ok = (t) => console.log(`  ${verde("✓")} ${t}`);
const etapa = (n, t) => console.log(`\n${negrito(ciano(`[${n}/3]`))} ${negrito(t)}`);
function parar(texto, dica) {
  console.log(`\n  ${vermelho("✗")} ${texto}`);
  if (dica) console.log(`    ${dica.split("\n").join("\n    ")}`);
  console.log(`\n  Mande esta tela para o Claude.\n`);
  process.exit(1);
}
function rodar(comando, mostrar = false) {
  const r = spawnSync(comando, { shell: true, encoding: "utf8", cwd: RAIZ, stdio: mostrar ? "inherit" : "pipe" });
  return { ok: r.status === 0, saida: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}
const WRANGLER = `${NPX} --yes wrangler@4`;

console.log(`\n${negrito(`${NOME} — publicando o site`)}`);

/* ------------------------------------------------------------------ */
etapa(1, "Gerando a versão web");
if (!fs.existsSync(path.join(RAIZ, "package.json"))) parar(`Rode dentro da pasta ${NOME} (onde fica o package.json).`);
const env = [".env", ".env.local", ".env.production"].map((n) => path.join(RAIZ, n)).find((c) => fs.existsSync(c));
if (!env || !/VITE_FIREBASE_API_KEY\s*=\s*\S+/.test(fs.readFileSync(env, "utf8"))) {
  parar("Não achei as chaves do Firebase no .env.", "Sem elas o site abre mas não consegue entrar.");
}
if (!rodar(`${PNPM} build`, true).ok) parar("A geração da versão web falhou (veja as linhas vermelhas acima).");
if (!fs.existsSync(path.join(RAIZ, "dist", "index.html"))) parar("Não achei a pasta dist depois do build.");
ok("Versão web gerada (pasta dist)");

/* ------------------------------------------------------------------ */
etapa(2, "Entrando no Cloudflare");
if (!rodar(`${WRANGLER} whoami`).saida.match(/associated with the email|You are logged in/i)) {
  console.log("  Vai abrir o navegador: entre na sua conta do Cloudflare e clique em Allow.\n");
  if (!rodar(`${WRANGLER} login`, true).ok) parar("Não consegui entrar no Cloudflare.");
}
ok("Conectado ao Cloudflare");

const lista = rodar(`${WRANGLER} pages project list`);
if (!new RegExp(`\\b${PROJETO}\\b`).test(lista.saida)) {
  const criado = rodar(`${WRANGLER} pages project create ${PROJETO} --production-branch main`, true);
  if (!criado.ok) parar("Não consegui criar o site no Cloudflare.");
  ok(`Site "${PROJETO}" criado`);
} else ok(`Site "${PROJETO}" já existe`);

/* ------------------------------------------------------------------ */
etapa(3, "Enviando o site");
// Envia de dentro da pasta dist: assim o Cloudflare manda só o site pronto
// (nada do código-fonte, do src-tauri ou do .env vai junto).
// O Cloudflare às vezes responde "500 Internal Server Error" no meio do envio (falha do lado dele).
// Tenta de novo sozinho algumas vezes antes de desistir.
function esperar(segundos) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, segundos * 1000);
}
const TENTATIVAS = 4;
let envio;
for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa += 1) {
  envio = spawnSync(`${WRANGLER} pages deploy . --project-name ${PROJETO} --branch main --commit-dirty=true`, {
    shell: true,
    encoding: "utf8",
    cwd: path.join(RAIZ, "dist"),
    stdio: ["inherit", "pipe", "pipe"],
  });
  const saida = `${envio.stdout ?? ""}${envio.stderr ?? ""}`;
  process.stdout.write(saida);
  if (envio.status === 0) break;
  const temporario = /500 Internal Server Error|malformed response|ETIMEDOUT|ECONNRESET|503|502|504|Failed to upload/i.test(saida);
  if (!temporario || tentativa === TENTATIVAS) break;
  const pausa = tentativa * 10;
  console.log(`\n  ${amarelo("!")} O Cloudflare falhou do lado dele. Tentando de novo em ${pausa} s (tentativa ${tentativa + 1} de ${TENTATIVAS})...\n`);
  esperar(pausa);
}
if (envio.status !== 0) {
  parar(
    "O envio falhou (veja a mensagem acima).",
    "Se for \"500 Internal Server Error\", é instabilidade do Cloudflare: espere uns minutos e rode de novo.\nStatus do Cloudflare: https://www.cloudflarestatus.com",
  );
}

console.log(`\n${verde(negrito("Site no ar!"))}  ${negrito(`https://${PROJETO}.pages.dev`)}`);
console.log(`  (o endereço exato também aparece logo acima, em "Deployment complete")\n`);
console.log(negrito("Só na 1ª vez — liberar o login (e o Google/Facebook) nesse endereço:"));
console.log("  Firebase Console -> Authentication -> Configurações -> Domínios autorizados");
console.log(`  -> Adicionar domínio ->  ${negrito(`${PROJETO}.pages.dev`)}\n`);
console.log(negrito("No Facebook (se usar o login do Facebook):"));
console.log("  developers.facebook.com -> seu app -> Login do Facebook -> Configurações");
console.log(`  -> adicione  https://${PROJETO}.pages.dev  nos domínios do app\n`);
console.log(amarelo("Para atualizar o site depois:  node publicar-site.cjs\n"));
