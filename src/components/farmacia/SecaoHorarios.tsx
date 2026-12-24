import { useFormContext, useWatch } from "react-hook-form";
import { AnimatePresence, motion } from "motion/react";
import { Briefcase, CalendarClock, CopyCheck, Moon } from "lucide-react";
import { Interruptor, MensagemErro } from "@/components/farmacia/Controles";
import { DIAS_SEMANA, horarioComercial, type DiaSemana } from "@/lib/farmacia";
import type { FarmaciaForm } from "@/schemas/farmacia";
import { cn } from "@/lib/utils";

function minutos(hora: string) {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

function duracao(abre: string, fecha: string) {
  if (!abre || !fecha || fecha <= abre) return 0;
  return minutos(fecha) - minutos(abre);
}

function textoHoras(total: number) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? h + "h" + String(m).padStart(2, "0") : h + "h";
}

export default function SecaoHorarios() {
  const { control, setValue, formState } = useFormContext<FarmaciaForm>();
  const horarios = useWatch({ control, name: "horarios" });
  const erros = formState.errors.horarios;

  const abertos = DIAS_SEMANA.filter((d) => horarios[d.id].aberto);
  const totalSemana = abertos.reduce((t, d) => t + duracao(horarios[d.id].abre, horarios[d.id].fecha), 0);

  function mudar(dia: DiaSemana, campo: "aberto" | "abre" | "fecha", valor: boolean | string) {
    setValue("horarios", { ...horarios, [dia]: { ...horarios[dia], [campo]: valor } }, { shouldDirty: true, shouldValidate: formState.isSubmitted });
  }

  function aplicar(novos: FarmaciaForm["horarios"]) {
    setValue("horarios", novos, { shouldDirty: true, shouldValidate: formState.isSubmitted });
  }

  function copiarSegunda() {
    const seg = horarios.seg;
    aplicar({ ...horarios, ter: { ...seg }, qua: { ...seg }, qui: { ...seg }, sex: { ...seg } });
  }

  return (
    <div className="grid h-full grid-cols-[1fr_240px] gap-6 baixo:gap-4">
      <div>
        <div className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/10 bg-white/3">
          {DIAS_SEMANA.map((dia) => {
            const h = horarios[dia.id];
            const erro = erros?.[dia.id];
            return (
              <div key={dia.id} className={cn("flex h-12 items-center gap-4 px-4 transition-colors baixo:h-10.5", erro && "bg-rose-400/5")}>
                <Interruptor ligado={h.aberto} aoMudar={(v) => mudar(dia.id, "aberto", v)} rotulo={"Aberto " + dia.nome} />
                <span className={cn("w-28 text-sm font-medium", h.aberto ? "text-white" : "text-slate-500")}>{dia.nome}</span>
                <AnimatePresence mode="wait" initial={false}>
                  {h.aberto ? (
                    <motion.div
                      key="aberto"
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 8 }}
                      transition={{ duration: 0.15 }}
                      className="flex flex-1 items-center gap-2.5"
                    >
                      <input
                        type="time"
                        value={h.abre}
                        aria-label={"Abre " + dia.nome}
                        onChange={(e) => mudar(dia.id, "abre", e.target.value)}
                        className={cn("h-8.5 rounded-lg border bg-white/5 px-2.5 text-sm text-white outline-none transition focus:border-teal-400/70 focus:ring-4 focus:ring-teal-400/15", erro ? "border-rose-400/60" : "border-white/10")}
                      />
                      <span className="text-xs text-slate-500">até</span>
                      <input
                        type="time"
                        value={h.fecha}
                        aria-label={"Fecha " + dia.nome}
                        onChange={(e) => mudar(dia.id, "fecha", e.target.value)}
                        className={cn("h-8.5 rounded-lg border bg-white/5 px-2.5 text-sm text-white outline-none transition focus:border-teal-400/70 focus:ring-4 focus:ring-teal-400/15", erro ? "border-rose-400/60" : "border-white/10")}
                      />
                      <span className="ml-auto text-xs font-medium text-slate-500 tabular-nums">
                        {duracao(h.abre, h.fecha) ? textoHoras(duracao(h.abre, h.fecha)) : "—"}
                      </span>
                    </motion.div>
                  ) : (
                    <motion.span
                      key="fechado"
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 8 }}
                      transition={{ duration: 0.15 }}
                      className="flex items-center gap-1.5 text-xs text-slate-500"
                    >
                      <Moon className="size-3.5" />
                      Fechado
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
        <MensagemErro erro={erros?.message ?? DIAS_SEMANA.map((d) => erros?.[d.id]?.message).find(Boolean)} />
      </div>

      <div className="space-y-3">
        <div className="rounded-2xl border border-teal-400/20 bg-linear-to-br from-teal-400/10 to-transparent p-4">
          <CalendarClock className="size-5 text-teal-300" />
          <p className="mt-3 text-2xl font-bold text-white">{textoHoras(totalSemana)}</p>
          <p className="text-xs text-slate-400">
            por semana · aberto {abertos.length} {abertos.length === 1 ? "dia" : "dias"}
          </p>
        </div>

        <p className="pt-1 text-xs font-medium tracking-wide text-slate-400">Atalhos</p>
        <button
          type="button"
          onClick={() => aplicar(horarioComercial())}
          className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/3 px-3.5 py-2.5 text-left transition hover:border-teal-300/40 hover:bg-white/5"
        >
          <Briefcase className="size-4 text-teal-300" />
          <span>
            <span className="block text-sm font-medium text-slate-200">Horário comercial</span>
            <span className="block text-[11px] text-slate-500">Seg a sex 8h–18h · Sáb 8h–12h</span>
          </span>
        </button>
        <button
          type="button"
          onClick={copiarSegunda}
          className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/3 px-3.5 py-2.5 text-left transition hover:border-teal-300/40 hover:bg-white/5"
        >
          <CopyCheck className="size-4 text-teal-300" />
          <span>
            <span className="block text-sm font-medium text-slate-200">Copiar segunda-feira</span>
            <span className="block text-[11px] text-slate-500">Mesmo horário até sexta</span>
          </span>
        </button>
      </div>
    </div>
  );
}
