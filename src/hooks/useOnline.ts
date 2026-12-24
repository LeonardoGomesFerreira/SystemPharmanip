import { useSyncExternalStore } from "react";

function assinar(avisar: () => void) {
  window.addEventListener("online", avisar);
  window.addEventListener("offline", avisar);
  return () => {
    window.removeEventListener("online", avisar);
    window.removeEventListener("offline", avisar);
  };
}

/** true quando o computador está com internet */
export function useOnline() {
  return useSyncExternalStore(
    assinar,
    () => navigator.onLine,
    () => true,
  );
}
