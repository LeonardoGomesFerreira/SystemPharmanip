import { AnimatePresence, motion } from "motion/react";
import { CloudOff } from "lucide-react";
import { useOnline } from "@/hooks/useOnline";
import { useSincronizacaoStore } from "@/stores/useSincronizacaoStore";

/** Faixa no topo do conteúdo enquanto estiver sem internet */
export default function AvisoOffline() {
  const online = useOnline();
  const pendentes = useSincronizacaoStore((s) => s.pendentes);

  return (
    <AnimatePresence initial={false}>
      {!online && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="relative z-10 shrink-0 overflow-hidden border-b border-amber-400/20 bg-amber-400/10"
        >
          <div className="flex items-center justify-center gap-2.5 px-6 py-2 text-xs text-amber-200">
            <CloudOff className="size-4 shrink-0 text-amber-300" />
            <span>
              <b className="font-semibold">Modo offline.</b> Pode continuar trabalhando: suas alterações ficam salvas neste
              computador e vão para a nuvem quando a internet voltar.
              {pendentes > 0 && (
                <span className="ml-1.5 rounded-full bg-amber-400/20 px-2 py-0.5 font-semibold">
                  {pendentes} {pendentes === 1 ? "pendente" : "pendentes"}
                </span>
              )}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
