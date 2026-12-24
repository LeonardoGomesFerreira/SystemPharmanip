import type { ComponentProps, ReactNode } from "react";
import { Switch } from "radix-ui";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Liga/desliga */
export function Interruptor({
  ligado,
  aoMudar,
  rotulo,
}: {
  ligado: boolean;
  aoMudar: (v: boolean) => void;
  rotulo: string;
}) {
  return (
    <Switch.Root
      checked={ligado}
      onCheckedChange={aoMudar}
      aria-label={rotulo}
      className="relative h-6 w-11 shrink-0 cursor-pointer rounded-full border border-white/10 bg-white/10 transition-colors outline-none focus-visible:ring-4 focus-visible:ring-teal-400/20 data-[state=checked]:border-teal-300/50 data-[state=checked]:bg-linear-to-r data-[state=checked]:from-teal-400 data-[state=checked]:to-emerald-400"
    >
      <Switch.Thumb className="block size-4.5 translate-x-0.5 rounded-full bg-white shadow-md shadow-black/30 transition-transform duration-200 data-[state=checked]:translate-x-5.5" />
    </Switch.Root>
  );
}

/** Botãozinho de marcar dentro de um campo (ex.: "Isento", "S/N") */
export function MarcadorCampo({ ativo, aoMudar, children }: { ativo: boolean; aoMudar: (v: boolean) => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={() => aoMudar(!ativo)}
      className={cn(
        "flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold tracking-wide transition-all",
        ativo
          ? "border-teal-300/40 bg-teal-400/15 text-teal-200"
          : "border-white/10 bg-white/5 text-slate-400 hover:border-white/20 hover:text-slate-200",
      )}
    >
      <span
        className={cn(
          "flex size-3.5 items-center justify-center rounded-[5px] border transition-colors",
          ativo ? "border-teal-300 bg-teal-400 text-slate-950" : "border-slate-500",
        )}
      >
        {ativo && <Check className="size-2.5" strokeWidth={4} />}
      </span>
      {children}
    </button>
  );
}

interface CampoSelectProps extends ComponentProps<"select"> {
  rotulo: string;
  icone: LucideIcon;
  erro?: string;
  opcoes: readonly string[];
  vazio: string;
}

/** Lista de opções no mesmo visual dos campos de texto */
export function CampoSelect({ rotulo, icone: Icone, erro, opcoes, vazio, id, className, ...props }: CampoSelectProps) {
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
        <select
          id={id}
          aria-invalid={erro ? true : undefined}
          className={cn(
            "h-11 w-full cursor-pointer appearance-none rounded-xl border bg-white/5 pr-10 pl-11 text-sm text-white outline-none transition-all duration-200 baixo:h-10",
            "focus:bg-white/8 focus:ring-4 [&>option]:bg-slate-900",
            erro
              ? "border-rose-400/60 focus:border-rose-400 focus:ring-rose-400/15"
              : "border-white/10 hover:border-white/20 focus:border-teal-400/70 focus:ring-teal-400/15",
            !props.value && "text-slate-500",
            className,
          )}
          {...props}
        >
          <option value="">{vazio}</option>
          {opcoes.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-slate-500" />
      </div>
      <MensagemErro erro={erro} />
    </div>
  );
}

export function MensagemErro({ erro }: { erro?: string }) {
  return (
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
  );
}
