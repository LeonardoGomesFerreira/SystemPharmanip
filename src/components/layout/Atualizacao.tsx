import { useEffect, useRef } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";
import { toast } from "sonner";

/**
 * Atualização automática do programa instalado.
 * Alguns segundos depois de abrir, procura uma versão nova nos Releases do GitHub.
 * Se tiver, mostra um aviso; ao clicar em "Atualizar agora", baixa, instala e reinicia.
 * Não faz nada na versão web, no "pnpm tauri dev" nem sem internet.
 */
export default function Atualizacao() {
  const verificado = useRef(false);

  useEffect(() => {
    if (!isTauri() || !import.meta.env.PROD || getCurrentWindow().label !== "main") return;
    const timer = setTimeout(() => {
      if (verificado.current) return;
      verificado.current = true;
      void procurarAtualizacao();
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  return null;
}

async function procurarAtualizacao() {
  if (!navigator.onLine) return;
  let atualizacao: Update | null = null;
  try {
    atualizacao = await check();
  } catch {
    return; // sem internet, GitHub fora do ar etc.: tenta na próxima abertura
  }
  if (!atualizacao) return;
  const nova = atualizacao;

  toast("Nova versão disponível", {
    description: "O SystemPharmanip " + nova.version + " está pronto para instalar. Leva menos de um minuto.",
    duration: Infinity,
    action: { label: "Atualizar agora", onClick: () => void instalar(nova) },
    cancel: { label: "Depois", onClick: () => undefined },
  });
}

async function instalar(atualizacao: Update) {
  const aviso = toast.loading("Baixando a atualização...", { description: "0%", duration: Infinity });
  let total = 0;
  let baixado = 0;

  try {
    await atualizacao.downloadAndInstall((evento) => {
      if (evento.event === "Started") {
        total = evento.data.contentLength ?? 0;
      } else if (evento.event === "Progress") {
        baixado += evento.data.chunkLength;
        if (total) toast.loading("Baixando a atualização...", { id: aviso, description: Math.min(100, Math.round((baixado / total) * 100)) + "%" });
      } else {
        toast.loading("Instalando...", { id: aviso, description: "O programa vai reiniciar sozinho." });
      }
    });
    await relaunch();
  } catch {
    toast.error("Não foi possível atualizar agora", { id: aviso, description: "Tente de novo mais tarde. Seus dados não foram afetados." });
  }
}
