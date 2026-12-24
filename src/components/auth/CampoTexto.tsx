import type { ComponentProps, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";

interface CampoTextoProps extends ComponentProps<"input"> {
  rotulo: string;
  icone: LucideIcon;
  erro?: string;
  /** Conteúdo à direita dentro do campo (ex.: botão de mostrar senha) */
  direita?: ReactNode;
}

export default function CampoTexto({ rotulo, icone: Icone, erro, direita, id, className, ...props }: CampoTextoProps) {
  return (
    <div className="space-y-1.5 baixo:space-y-1">
      <label htmlFor={id} className="text-xs font-medium tracking-wide text-slate-300">
        {rotulo}
      </label>

      <div className="group relative">
        <Icone
          className={cn(
            "pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 transition-colors",
            erro ? "text-rose-400" : "text-slate-500 group-focus-within:text-teal-300",
          )}
        />

        <input
          id={id}
          aria-invalid={erro ? true : undefined}
          className={cn(
            "h-11 w-full rounded-xl border bg-white/5 pr-12 pl-11 baixo:h-10 text-sm text-white outline-none transition-all duration-200 placeholder:text-slate-500",
            "focus:bg-white/8 focus:ring-4",
            erro
              ? "border-rose-400/60 focus:border-rose-400 focus:ring-rose-400/15"
              : "border-white/10 hover:border-white/20 focus:border-teal-400/70 focus:ring-teal-400/15",
            className,
          )}
          {...props}
        />

        {direita && <div className="absolute top-1/2 right-2 -translate-y-1/2">{direita}</div>}
      </div>

      <AnimatePresence initial={false}>
        {erro && (
          <motion.p
            key={erro}
            className="pl-1 text-xs text-rose-300"
            initial={{ opacity: 0, height: 0, y: -4 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -4 }}
            transition={{ duration: 0.2 }}
          >
            {erro}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
