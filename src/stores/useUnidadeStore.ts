import { create } from "zustand";
import { persist } from "zustand/middleware";

interface EstadoUnidade {
  /** Última unidade usada em cada empresa (para abrir o programa já nela) */
  porEmpresa: Record<string, string>;
  escolher: (empresaId: string, unidadeId: string) => void;
}

export const useUnidadeStore = create<EstadoUnidade>()(
  persist(
    (set) => ({
      porEmpresa: {},
      escolher: (empresaId, unidadeId) => set((s) => ({ porEmpresa: { ...s.porEmpresa, [empresaId]: unidadeId } })),
    }),
    { name: "systempharmanip-unidade" },
  ),
);
