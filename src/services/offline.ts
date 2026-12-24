import { waitForPendingWrites } from "firebase/firestore";
import { toast } from "sonner";
import { db } from "@/services/firebase";
import { useSincronizacaoStore } from "@/stores/useSincronizacaoStore";

/**
 * Grava no Firestore sem travar a tela quando estiver sem internet.
 *
 * O Firestore já guarda a alteração neste computador na hora (cache offline).
 * Esta função NÃO espera a nuvem responder: a tela segue normalmente e,
 * quando a internet voltar, o Firebase envia tudo sozinho.
 *
 * Uso nas telas:
 *   salvarComSincronizacao(setDoc(doc(db, "..."), dados));
 *   toast.success("Salvo!");
 */
export function salvarComSincronizacao(gravacao: Promise<unknown>) {
  const store = useSincronizacaoStore.getState();
  store.adicionarPendente();

  gravacao
    .then(() => useSincronizacaoStore.getState().concluirPendente(true))
    .catch(() => {
      useSincronizacaoStore.getState().concluirPendente(false);
      toast.error("Uma alteração foi recusada pela nuvem.", {
        description: "Confira os dados e tente salvar de novo.",
      });
    });
}

/** Espera tudo que foi feito offline chegar na nuvem */
export async function esperarSincronizacao() {
  if (!db) return;
  await waitForPendingWrites(db);
  useSincronizacaoStore.getState().marcarSincronizado();
}
