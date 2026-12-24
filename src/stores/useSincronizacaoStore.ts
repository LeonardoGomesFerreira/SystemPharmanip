import { create } from "zustand";

interface EstadoSincronizacao {
  /** Alterações feitas que ainda não chegaram na nuvem */
  pendentes: number;
  /** Quando a última alteração foi confirmada pela nuvem */
  ultimaSincronizacao: number | null;
  adicionarPendente: () => void;
  concluirPendente: (sucesso: boolean) => void;
  marcarSincronizado: () => void;
}

export const useSincronizacaoStore = create<EstadoSincronizacao>()((set) => ({
  pendentes: 0,
  ultimaSincronizacao: null,
  adicionarPendente: () => set((s) => ({ pendentes: s.pendentes + 1 })),
  concluirPendente: (sucesso) =>
    set((s) => ({
      pendentes: Math.max(0, s.pendentes - 1),
      ultimaSincronizacao: sucesso ? Date.now() : s.ultimaSincronizacao,
    })),
  marcarSincronizado: () => set({ pendentes: 0, ultimaSincronizacao: Date.now() }),
}));
