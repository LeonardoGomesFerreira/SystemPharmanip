import { useFormContext, useWatch } from "react-hook-form";
import { motion } from "motion/react";
import { Eye, FlaskConical } from "lucide-react";
import type { FarmaciaForm } from "@/schemas/farmacia";

/** Mostra como os dados aparecem no cabeçalho do rótulo das fórmulas (RDC 67/2007) */
export default function PreviaRotulo() {
  const { control } = useFormContext<FarmaciaForm>();
  const [nome, razao, cnpj, telefone, endereco, rt, crf, crfUf, logo] = useWatch({
    control,
    name: ["nome", "razaoSocial", "cnpj", "telefone", "endereco", "responsavelTecnico", "crf", "crfUf", "logoUrl"],
  });

  const linhaEndereco = [
    [endereco.logradouro, endereco.semNumero ? "S/N" : endereco.numero].filter(Boolean).join(", "),
    endereco.bairro,
    [endereco.cidade, endereco.uf].filter(Boolean).join("/"),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex flex-col">
      <p className="mb-2 flex items-center gap-1.5 text-xs font-medium tracking-wide text-slate-400">
        <Eye className="size-3.5" />
        Prévia do rótulo das fórmulas
      </p>
      <motion.div
        layout
        className="relative overflow-hidden rounded-2xl bg-white p-4 text-slate-800 shadow-2xl shadow-teal-950/40"
      >
        <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-teal-400 to-emerald-400" />
        <div className="flex items-center gap-3 border-b border-dashed border-slate-300 pb-3">
          {logo ? (
            <img src={logo} alt="" className="size-11 rounded-lg object-cover" />
          ) : (
            <div className="flex size-11 items-center justify-center rounded-lg bg-teal-50">
              <FlaskConical className="size-5 text-teal-600" />
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{nome || "Nome da farmácia"}</p>
            <p className="truncate text-[10px] text-slate-500 uppercase">{razao || "Razão social"}</p>
          </div>
        </div>
        <div className="mt-2.5 space-y-1 text-[10.5px] leading-snug text-slate-600">
          <p className="line-clamp-2">{linhaEndereco || "Endereço completo"}</p>
          <p>
            CNPJ {cnpj || "00.000.000/0000-00"} {telefone && "· Tel. " + telefone}
          </p>
          <p className="font-medium text-slate-700">
            Farm. Resp.: {rt || "Nome do farmacêutico"} · CRF-{crfUf || "UF"} {crf || "00000"}
          </p>
        </div>
        <div className="mt-3 rounded-lg bg-slate-100 px-2.5 py-2 text-[10px] text-slate-400">
          Paciente · Fórmula · Posologia · Validade
        </div>
      </motion.div>
      <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
        Nome, endereço, CNPJ e farmacêutico responsável são obrigatórios no rótulo.
      </p>
    </div>
  );
}
