import { create } from "zustand";
import { persist } from "zustand/middleware";

interface EstadoLayout {
  sidebarRecolhida: boolean;
  alternarSidebar: () => void;
}

/** Preferências de layout que ficam salvas entre uma abertura e outra do programa */
export const useLayoutStore = create<EstadoLayout>()(
  persist(
    (set) => ({
      sidebarRecolhida: false,
      alternarSidebar: () => set((s) => ({ sidebarRecolhida: !s.sidebarRecolhida })),
    }),
    { name: "systempharmanip-layout" },
  ),
);
