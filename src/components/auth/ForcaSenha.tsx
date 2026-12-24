import { motion } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { REQUISITOS_SENHA, forcaSenha } from "@/lib/validacoes";

const CORES = ["bg-rose-500", "bg-rose-500", "bg-orange-400", "bg-amber-300", "bg-teal-400", "bg-emerald-400"];
const NOMES = ["Muito fraca", "Muito fraca", "Fraca", "Razoável", "Boa", "Forte"];

/** Barra de força + lista de requisitos que vão ficando verdes enquanto a pessoa digita */
export default function ForcaSenha({ senha }: { senha: string }) {
  const pontos = forcaSenha(senha);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <div className="flex flex-1 gap-1">
          {REQUISITOS_SENHA.map((r, i) => (
            <div key={r.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
              <motion.div
                className={cn("h-full rounded-full", CORES[pontos])}
                initial={false}
                animate={{ width: i < pontos ? "100%" : "0%" }}
                transition={{ duration: 0.25 }}
              />
            </div>
          ))}
        </div>
        {senha && <span className="w-20 text-right text-[11px] font-medium text-slate-300">{NOMES[pontos]}</span>}
      </div>

      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {REQUISITOS_SENHA.map((r) => {
          const ok = r.teste(senha);
          return (
            <span
              key={r.id}
              className={cn(
                "flex items-center gap-1 text-[11px] transition-colors",
                ok ? "text-emerald-300" : "text-slate-500",
              )}
            >
              <span
                className={cn(
                  "flex size-3 items-center justify-center rounded-full border transition-colors",
                  ok ? "border-emerald-400 bg-emerald-400" : "border-slate-600",
                )}
              >
                {ok && <Check className="size-2 text-slate-950" strokeWidth={4} />}
              </span>
              {r.texto}
            </span>
          );
        })}
      </div>
    </div>
  );
}
