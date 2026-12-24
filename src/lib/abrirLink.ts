import { isTauri } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";

/** Abre um site no navegador do computador (no desktop) ou numa nova aba (na web) */
export function abrirLink(url: string) {
  if (isTauri()) void openUrl(url);
  else window.open(url, "_blank", "noopener,noreferrer");
}
