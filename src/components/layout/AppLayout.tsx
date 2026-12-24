import { useState } from "react";
import { useLocation, useOutlet } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { useHotkeys } from "react-hotkeys-hook";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";
import PaletaComandos from "@/components/layout/PaletaComandos";
import { useSessao } from "@/hooks/useSessao";
import AvisoOffline from "@/components/layout/AvisoOffline";

/** Estrutura de todas as telas internas: menu lateral + barra superior + conteúdo */
export default function AppLayout() {
  const { pathname } = useLocation();
  const tela = useOutlet();
  const { farmacia } = useSessao();
  const [buscaAberta, setBuscaAberta] = useState(false);

  useHotkeys("mod+k", () => setBuscaAberta((v) => !v), { preventDefault: true, enableOnFormTags: true });

  return (
    <motion.div
      className="flex h-screen overflow-hidden bg-slate-950 text-slate-100"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <Sidebar />

      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Luzes de fundo */}
        <div className="pointer-events-none absolute -top-40 right-0 size-130 rounded-full bg-teal-500/8 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/4 size-100 rounded-full bg-emerald-500/6 blur-3xl" />

        <Topbar aoAbrirBusca={() => setBuscaAberta(true)} />
        <AvisoOffline />

        <main className="relative flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname + farmacia.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="min-h-full"
            >
              {tela}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <PaletaComandos aberto={buscaAberta} aoMudar={setBuscaAberta} />
    </motion.div>
  );
}
