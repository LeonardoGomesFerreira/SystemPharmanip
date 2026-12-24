import { useController, useFormContext } from "react-hook-form";
import { AnimatePresence, motion } from "motion/react";
import { format, parseISO } from "date-fns";
import {
  BadgeCheck,
  Building,
  Building2,
  CircleAlert,
  FileBadge,
  FileDigit,
  Landmark,
  LoaderCircle,
  RefreshCw,
  Search,
  Store,
  Tag,
  TriangleAlert,
} from "lucide-react";
import CampoForm from "@/components/farmacia/CampoForm";
import { MarcadorCampo } from "@/components/farmacia/Controles";
import type { EstadoConsulta } from "@/components/farmacia/tipos";
import { formatarCnpj } from "@/lib/validacoes";
import type { DadosCnpj } from "@/services/consultas";
import type { FarmaciaForm } from "@/schemas/farmacia";
import { cn } from "@/lib/utils";
import { useSessao } from "@/hooks/useSessao";

interface SecaoEmpresaProps {
  consulta: EstadoConsulta<DadosCnpj>;
  aoConsultar: (cnpj: string, sobrescrever?: boolean) => void;
}

export default function SecaoEmpresa({ consulta, aoConsultar }: SecaoEmpresaProps) {
  const { getValues, formState, trigger } = useFormContext<FarmaciaForm>();
  const { unidades } = useSessao();
  const { field: isento } = useController<FarmaciaForm, "ieIsento">({ name: "ieIsento" });

  return (
    <div className="space-y-4 baixo:space-y-3">
      <div className="grid grid-cols-2 gap-4 baixo:gap-3">
        <CampoForm
          nome="cnpj"
          id="f-cnpj"
          rotulo="CNPJ"
          icone={FileDigit}
          placeholder="00.000.000/0000-00"
          mascara={formatarCnpj}
          aoMudar={(v) => {
            if (v.replace(/[^0-9A-Z]/gi, "").length === 14) aoConsultar(v);
          }}
          direita={
            consulta.tipo === "buscando" ? (
              <LoaderCircle className="mr-2 size-4.5 animate-spin text-teal-300" />
            ) : (
              <button
                type="button"
                title="Consultar na Receita Federal"
                onClick={() => aoConsultar(getValues("cnpj"))}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-teal-300"
              >
                <Search className="size-4" />
              </button>
            )
          }
        />
        <CampoForm nome="nome" id="f-nome" rotulo="Nome fantasia" icone={Store} placeholder="Ex.: Fórmula Viva Farmácia de Manipulação" />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {consulta.tipo !== "ocioso" && (
          <motion.div
            key={consulta.tipo}
            initial={{ opacity: 0, y: -6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -6, height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <CartaoReceita consulta={consulta} aoRepetir={() => aoConsultar(getValues("cnpj"))} aoSubstituir={() => aoConsultar(getValues("cnpj"), true)} />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-[2fr_1fr] gap-4 baixo:gap-3">
        <CampoForm
          nome="razaoSocial"
          id="f-razao"
          rotulo="Razão social"
          icone={Building2}
          placeholder="Como está no cartão CNPJ"
          className="uppercase placeholder:normal-case"
        />
        <CampoForm
          nome="apelido"
          id="f-apelido"
          rotulo="Nome da unidade (opcional)"
          icone={Tag}
          placeholder={unidades.length > 1 ? "Ex.: Centro, Shopping" : "Ex.: Matriz"}
          maxLength={40}
        />
      </div>

      <div className="grid grid-cols-2 gap-4 baixo:gap-3">
        <CampoForm
          nome="inscricaoEstadual"
          id="f-ie"
          rotulo="Inscrição estadual"
          icone={Landmark}
          placeholder={isento.value ? "Isento" : "Somente números"}
          disabled={isento.value}
          mascara={(v) => v.replace(/[^\d.\-/]/g, "").slice(0, 18)}
          className="pr-28 disabled:cursor-not-allowed disabled:opacity-50"
          direita={
            <MarcadorCampo
              ativo={isento.value}
              aoMudar={(v) => {
                isento.onChange(v);
                if (formState.isSubmitted) void trigger("inscricaoEstadual");
              }}
            >
              ISENTO
            </MarcadorCampo>
          }
        />
        <CampoForm
          nome="inscricaoMunicipal"
          id="f-im"
          rotulo="Inscrição municipal (opcional)"
          icone={Building}
          placeholder="Número do alvará / CCM"
        />
      </div>
    </div>
  );
}

function CartaoReceita({
  consulta,
  aoRepetir,
  aoSubstituir,
}: {
  consulta: EstadoConsulta<DadosCnpj>;
  aoRepetir: () => void;
  aoSubstituir: () => void;
}) {
  if (consulta.tipo === "buscando") {
    return (
      <div className="relative flex items-center gap-3 overflow-hidden rounded-2xl border border-teal-400/20 bg-teal-400/5 px-4 py-3">
        <motion.div
          className="absolute inset-y-0 w-1/3 bg-linear-to-r from-transparent via-teal-300/10 to-transparent"
          animate={{ x: ["-100%", "400%"] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
        />
        <LoaderCircle className="size-4.5 animate-spin text-teal-300" />
        <p className="text-sm text-teal-100">Consultando o CNPJ na Receita Federal...</p>
      </div>
    );
  }

  if (consulta.tipo === "erro") {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-amber-400/20 bg-amber-400/5 px-4 py-3">
        <CircleAlert className="size-4.5 shrink-0 text-amber-300" />
        <p className="flex-1 text-sm text-amber-100">{consulta.mensagem}</p>
        <button
          type="button"
          onClick={aoRepetir}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-400/10"
        >
          <RefreshCw className="size-3.5" />
          Tentar de novo
        </button>
      </div>
    );
  }

  if (consulta.tipo !== "ok") return null;
  const d = consulta.dados;
  const ativa = d.situacao.toUpperCase() === "ATIVA";

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/3 px-4 py-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-400/10">
        <FileBadge className="size-5 text-teal-300" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[11px] font-bold tracking-wide",
              ativa ? "bg-emerald-400/15 text-emerald-300" : "bg-rose-400/15 text-rose-300",
            )}
          >
            {d.situacao || "SITUAÇÃO DESCONHECIDA"}
          </span>
          {d.abertura && (
            <span className="text-xs text-slate-400">Aberta em {format(parseISO(d.abertura), "dd/MM/yyyy")}</span>
          )}
        </div>
        <p
          className={cn(
            "mt-1 flex items-center gap-1.5 truncate text-xs",
            d.manipulacao === "nao" ? "text-amber-300" : "text-emerald-300",
          )}
        >
          {d.manipulacao === "nao" ? <TriangleAlert className="size-3.5 shrink-0" /> : <BadgeCheck className="size-3.5 shrink-0" />}
          {d.manipulacao === "principal" && "Atividade principal: manipulação de fórmulas (CNAE 4771-7/02)"}
          {d.manipulacao === "secundario" && "Manipulação de fórmulas como atividade secundária (CNAE 4771-7/02)"}
          {d.manipulacao === "nao" && "CNAE de manipulação (4771-7/02) não encontrado. Confira com seu contador."}
        </p>
      </div>

      <button
        type="button"
        onClick={aoSubstituir}
        title="Troca razão social, nome fantasia, contato e endereço pelos dados da Receita"
        className="shrink-0 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-teal-300/40 hover:text-teal-200"
      >
        Usar dados da Receita
      </button>
    </div>
  );
}
