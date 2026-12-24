import { useController, useFormContext } from "react-hook-form";
import { motion } from "motion/react";
import { Check } from "lucide-react";
import { MensagemErro } from "@/components/farmacia/Controles";
import { CLASSES_MANIPULACAO, FORMAS_FARMACEUTICAS } from "@/lib/farmacia";
import type { FarmaciaForm } from "@/schemas/farmacia";
import { cn } from "@/lib/utils";

export default function SecaoManipulacao() {
  const { setValue } = useFormContext<FarmaciaForm>();
  const { field: classes, fieldState: erroClasses } = useController<FarmaciaForm, "classes">({ name: "classes" });
  const { field: formas, fieldState: erroFormas } = useController<FarmaciaForm, "formas">({ name: "formas" });

  function alternarClasse(id: string) {
    const ligado = !classes.value.includes(id);
    classes.onChange(ligado ? [...classes.value, id] : classes.value.filter((c) => c !== id));
    // Mantém o "Manipula controlados" da aba Responsável igual
    if (id === "controlados") setValue("manipulaControlados", ligado, { shouldDirty: true });
  }

  function alternarForma(forma: string) {
    formas.onChange(formas.value.includes(forma) ? formas.value.filter((f) => f !== forma) : [...formas.value, forma]);
  }

  const todasFormas = formas.value.length === FORMAS_FARMACEUTICAS.length;

  return (
    <div className="space-y-5 baixo:space-y-3">
      <div>
        <div className="mb-2.5 flex items-baseline justify-between baixo:mb-2">
          <p className="text-xs font-medium tracking-wide text-slate-300">O que a farmácia manipula</p>
          <span className="text-[11px] text-slate-500">
            {classes.value.length} de {CLASSES_MANIPULACAO.length} selecionadas
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2.5 baixo:gap-2">
          {CLASSES_MANIPULACAO.map((c) => {
            const ativo = classes.value.includes(c.id);
            const Icone = c.icone;
            return (
              <motion.button
                key={c.id}
                type="button"
                whileTap={{ scale: 0.96 }}
                aria-pressed={ativo}
                onClick={() => alternarClasse(c.id)}
                className={cn(
                  "relative flex items-center gap-2.5 rounded-xl border py-2.5 pr-6 pl-3 text-left transition-all baixo:py-2",
                  ativo
                    ? "border-teal-300/50 bg-linear-to-br from-teal-400/15 to-emerald-400/5 shadow-lg shadow-teal-500/10"
                    : "border-white/10 bg-white/3 hover:border-white/20 hover:bg-white/5",
                )}
              >
                <div
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                    ativo ? "bg-teal-400 text-slate-950" : "bg-white/5 text-slate-400",
                  )}
                >
                  <Icone className="size-4" />
                </div>
                <div className="min-w-0">
                  <p className={cn("truncate text-[13px] font-semibold", ativo ? "text-white" : "text-slate-300")}>{c.titulo}</p>
                  <p className="truncate text-[11px] text-slate-500">{c.descricao}</p>
                </div>
                {ativo && (
                  <motion.span
                    layoutId={"marca-" + c.id}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-teal-300 text-slate-950"
                  >
                    <Check className="size-2.5" strokeWidth={4} />
                  </motion.span>
                )}
              </motion.button>
            );
          })}
        </div>
        <MensagemErro erro={erroClasses.error?.message} />
      </div>

      <div>
        <div className="mb-2.5 flex items-baseline justify-between baixo:mb-2">
          <p className="text-xs font-medium tracking-wide text-slate-300">Formas farmacêuticas</p>
          <button
            type="button"
            onClick={() => formas.onChange(todasFormas ? [] : [...FORMAS_FARMACEUTICAS])}
            className="text-[11px] font-medium text-teal-300 transition hover:text-teal-200"
          >
            {todasFormas ? "Limpar" : "Selecionar todas"}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {FORMAS_FARMACEUTICAS.map((forma) => {
            const ativo = formas.value.includes(forma);
            return (
              <motion.button
                key={forma}
                type="button"
                whileTap={{ scale: 0.94 }}
                aria-pressed={ativo}
                onClick={() => alternarForma(forma)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all",
                  ativo
                    ? "border-teal-300/50 bg-teal-400/15 text-teal-100"
                    : "border-white/10 bg-white/3 text-slate-400 hover:border-white/20 hover:text-slate-200",
                )}
              >
                {ativo && <Check className="size-3" strokeWidth={3} />}
                {forma}
              </motion.button>
            );
          })}
        </div>
        <MensagemErro erro={erroFormas.error?.message} />
      </div>
    </div>
  );
}
