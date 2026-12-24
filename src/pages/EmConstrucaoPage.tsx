import { useLocation, useNavigate } from "react-router";
import { motion } from "motion/react";
import { ArrowLeft, Hammer } from "lucide-react";
import { acharRota } from "@/routes/menu";

/** Tela provisória das partes do sistema que ainda vamos construir */
export default function EmConstrucaoPage() {
  const { pathname } = useLocation();
  const navegar = useNavigate();
  const rota = acharRota(pathname);
  const Icone = rota.icone;

  return (
    <div className="flex min-h-full items-center justify-center p-8">
      <div className="max-w-md text-center">
        <motion.div
          className="relative mx-auto mb-6 w-fit"
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 180, damping: 14 }}
        >
          <div className="absolute inset-0 rounded-3xl bg-teal-500/30 blur-2xl" />
          <motion.div
            className="relative rounded-3xl border border-teal-400/30 bg-slate-900/80 p-6"
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          >
            <Icone className="size-12 text-teal-300" />
          </motion.div>
          <motion.div
            className="absolute -right-3 -bottom-3 rounded-xl border border-white/10 bg-slate-900 p-2"
            animate={{ rotate: [0, -20, 0] }}
            transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 1 }}
          >
            <Hammer className="size-4 text-amber-300" />
          </motion.div>
        </motion.div>

        <h2 className="text-2xl font-bold text-white">{rota.titulo}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          {rota.descricao}. Esta tela está sendo preparada e chega nas próximas etapas.
        </p>

        <button
          type="button"
          onClick={() => void navegar("/")}
          className="mx-auto mt-6 flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-medium transition hover:bg-white/10"
        >
          <ArrowLeft className="size-4" />
          Voltar ao início
        </button>
      </div>
    </div>
  );
}
