import { useController, useFormContext, useWatch } from "react-hook-form";
import { AnimatePresence, motion } from "motion/react";
import { format, parseISO } from "date-fns";
import { BadgeCheck, CalendarClock, FileCheck2, IdCard, Lock, Map as IconeMapa, ScrollText, ShieldCheck, UserRound } from "lucide-react";
import CampoForm from "@/components/farmacia/CampoForm";
import { CampoSelect, Interruptor } from "@/components/farmacia/Controles";
import { situacaoLicenca, UFS } from "@/lib/farmacia";
import { formatarNome } from "@/lib/validacoes";
import type { FarmaciaForm } from "@/schemas/farmacia";
import { cn } from "@/lib/utils";

export default function SecaoResponsavel() {
  const { control, setValue, getValues } = useFormContext<FarmaciaForm>();
  const { field: crfUf, fieldState: crfUfEstado } = useController<FarmaciaForm, "crfUf">({ name: "crfUf" });
  const { field: controlados } = useController<FarmaciaForm, "manipulaControlados">({ name: "manipulaControlados" });
  const validade = useWatch({ control, name: "licencaValidade" });
  const situacao = situacaoLicenca(validade);

  function mudarControlados(ligado: boolean) {
    controlados.onChange(ligado);
    // Mantém a classe "Controlados" da aba Manipulação igual
    const classes = getValues("classes").filter((c) => c !== "controlados");
    setValue("classes", ligado ? [...classes, "controlados"] : classes, { shouldDirty: true });
  }

  return (
    <div className="space-y-4 baixo:space-y-3">
      <div className="grid grid-cols-[1fr_160px_130px] gap-4 baixo:gap-3">
        <CampoForm
          nome="responsavelTecnico"
          id="f-rt"
          rotulo="Farmacêutico responsável técnico"
          icone={UserRound}
          placeholder="Nome completo"
          onBlur={(e) => setValue("responsavelTecnico", formatarNome(e.target.value), { shouldDirty: true })}
        />
        <CampoForm nome="crf" id="f-crf" rotulo="Número do CRF" icone={IdCard} placeholder="00000" inputMode="numeric" mascara={(v) => v.replace(/\D/g, "").slice(0, 6)} />
        <CampoSelect
          id="f-crf-uf"
          rotulo="CRF de"
          icone={IconeMapa}
          opcoes={UFS}
          vazio="UF"
          name={crfUf.name}
          ref={crfUf.ref}
          value={crfUf.value}
          onChange={(e) => crfUf.onChange(e.target.value)}
          onBlur={crfUf.onBlur}
          erro={crfUfEstado.error?.message}
        />
      </div>

      <div className="grid grid-cols-3 gap-4 baixo:gap-3">
        <CampoForm nome="afe" id="f-afe" rotulo="AFE ANVISA (opcional)" icone={ShieldCheck} placeholder="0.00000-0" mascara={(v) => v.replace(/[^\d.\-/]/g, "").slice(0, 20)} />
        <CampoForm nome="licencaSanitaria" id="f-lic" rotulo="Licença sanitária (opcional)" icone={ScrollText} placeholder="Nº da licença / alvará" />
        <div>
          <CampoForm nome="licencaValidade" id="f-lic-val" rotulo="Validade da licença" icone={CalendarClock} type="date" className="pr-3" />
        </div>
      </div>

      <AnimatePresence initial={false}>
        {situacao && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div
              className={cn(
                "flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs",
                situacao.tipo === "valida" && "border-emerald-400/20 bg-emerald-400/5 text-emerald-200",
                situacao.tipo === "vencendo" && "border-amber-400/25 bg-amber-400/5 text-amber-200",
                situacao.tipo === "vencida" && "border-rose-400/25 bg-rose-400/5 text-rose-200",
              )}
            >
              <FileCheck2 className="size-4 shrink-0" />
              {situacao.tipo === "valida" && "Licença sanitária válida até " + format(parseISO(validade), "dd/MM/yyyy") + "."}
              {situacao.tipo === "vencendo" &&
                (situacao.dias === 0 ? "A licença sanitária vence hoje!" : "A licença sanitária vence em " + situacao.dias + (situacao.dias === 1 ? " dia." : " dias.")) +
                  " Já providencie a renovação."}
              {situacao.tipo === "vencida" && "Licença sanitária vencida há " + Math.abs(situacao.dias) + " dias. Renove o quanto antes."}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div
        className={cn(
          "rounded-2xl border p-4 transition-colors baixo:p-3",
          controlados.value ? "border-teal-400/30 bg-teal-400/5" : "border-white/10 bg-white/3",
        )}
      >
        <div className="flex items-center gap-4">
          <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors", controlados.value ? "bg-teal-400/15 text-teal-300" : "bg-white/5 text-slate-500")}>
            <Lock className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white">Manipula substâncias controladas</p>
            <p className="text-xs text-slate-400">Portaria SVS/MS 344/98: exige Autorização Especial (AE) da ANVISA.</p>
          </div>
          <Interruptor ligado={controlados.value} aoMudar={mudarControlados} rotulo="Manipula substâncias controladas" />
        </div>

        <AnimatePresence initial={false}>
          {controlados.value && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="grid grid-cols-2 gap-4 pt-4 baixo:pt-3">
                <CampoForm
                  nome="autorizacaoEspecial"
                  id="f-ae"
                  rotulo="Número da Autorização Especial (AE)"
                  icone={BadgeCheck}
                  placeholder="0.00000-0"
                  mascara={(v) => v.replace(/[^0-9A-Za-z.\-/]/g, "").slice(0, 20)}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
