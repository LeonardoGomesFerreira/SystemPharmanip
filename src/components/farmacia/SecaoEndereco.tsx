import { useController, useFormContext, useWatch } from "react-hook-form";
import { AnimatePresence, motion } from "motion/react";
import { CircleAlert, CircleCheck, ExternalLink, Hash, Home, LoaderCircle, Map as IconeMapa, MapPin, MapPinned, Navigation, Signpost } from "lucide-react";
import CampoForm from "@/components/farmacia/CampoForm";
import { CampoSelect, MarcadorCampo } from "@/components/farmacia/Controles";
import type { EstadoConsulta } from "@/components/farmacia/tipos";
import { abrirLink } from "@/lib/abrirLink";
import { formatarCep, UFS } from "@/lib/farmacia";
import { apenasDigitos } from "@/lib/validacoes";
import { useOnline } from "@/hooks/useOnline";
import type { EnderecoCep } from "@/services/consultas";
import type { FarmaciaForm } from "@/schemas/farmacia";

interface SecaoEnderecoProps {
  consulta: EstadoConsulta<EnderecoCep>;
  aoConsultar: (cep: string) => void;
}

export default function SecaoEndereco({ consulta, aoConsultar }: SecaoEnderecoProps) {
  const { control, formState, trigger } = useFormContext<FarmaciaForm>();
  const online = useOnline();
  const { field: semNumero } = useController<FarmaciaForm, "endereco.semNumero">({ name: "endereco.semNumero" });
  const { field: uf, fieldState: ufEstado } = useController<FarmaciaForm, "endereco.uf">({ name: "endereco.uf" });
  const endereco = useWatch({ control, name: "endereco" });

  const completo = Boolean(endereco.logradouro && endereco.cidade && endereco.uf);
  const busca = [endereco.logradouro, endereco.semNumero ? "" : endereco.numero, endereco.bairro, endereco.cidade, endereco.uf, "Brasil"]
    .filter(Boolean)
    .join(", ");
  const urlMapa = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(busca);

  return (
    <div className="grid h-full grid-cols-[1fr_280px] gap-6 baixo:gap-4">
      <div className="space-y-4 baixo:space-y-3">
        <div className="grid grid-cols-[180px_1fr] gap-4 baixo:gap-3">
          <div>
            <CampoForm
              nome="endereco.cep"
              id="f-cep"
              rotulo="CEP"
              icone={MapPin}
              placeholder="00000-000"
              inputMode="numeric"
              mascara={formatarCep}
              aoMudar={(v) => {
                if (apenasDigitos(v).length === 8) aoConsultar(v);
              }}
              direita={<StatusCep consulta={consulta} />}
            />
          </div>
          <CampoForm nome="endereco.logradouro" id="f-rua" rotulo="Rua / Avenida" icone={Signpost} placeholder="Preenchido pelo CEP" />
        </div>

        <AnimatePresence initial={false}>
          {consulta.tipo === "erro" && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="-mt-2 flex items-center gap-1.5 pl-1 text-xs text-amber-300"
            >
              <CircleAlert className="size-3.5" />
              {consulta.mensagem}
            </motion.p>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-[180px_1fr] gap-4 baixo:gap-3">
          <CampoForm
            nome="endereco.numero"
            id="f-numero"
            rotulo="Número"
            icone={Hash}
            placeholder={semNumero.value ? "S/N" : "123"}
            disabled={semNumero.value}
            mascara={(v) => v.slice(0, 10)}
            className="pr-20 disabled:cursor-not-allowed disabled:opacity-50"
            direita={
              <MarcadorCampo
                ativo={semNumero.value}
                aoMudar={(v) => {
                  semNumero.onChange(v);
                  if (formState.isSubmitted) void trigger("endereco.numero");
                }}
              >
                S/N
              </MarcadorCampo>
            }
          />
          <CampoForm nome="endereco.complemento" id="f-compl" rotulo="Complemento (opcional)" icone={Home} placeholder="Sala, loja, bloco..." />
        </div>

        <div className="grid grid-cols-[1fr_1fr_120px] gap-4 baixo:gap-3">
          <CampoForm nome="endereco.bairro" id="f-bairro" rotulo="Bairro" icone={Navigation} placeholder="Bairro" />
          <CampoForm nome="endereco.cidade" id="f-cidade" rotulo="Cidade" icone={MapPinned} placeholder="Cidade" />
          <CampoSelect
            id="f-uf"
            rotulo="Estado"
            icone={IconeMapa}
            opcoes={UFS}
            vazio="UF"
            name={uf.name}
            ref={uf.ref}
            value={uf.value}
            onChange={(e) => uf.onChange(e.target.value)}
            onBlur={uf.onBlur}
            erro={ufEstado.error?.message}
          />
        </div>

        <button
          type="button"
          onClick={() => abrirLink("https://buscacepinter.correios.com.br/app/endereco/index.php")}
          className="flex items-center gap-1.5 text-xs text-slate-500 transition hover:text-teal-300"
        >
          Não sabe o CEP? Procure nos Correios
          <ExternalLink className="size-3" />
        </button>
      </div>

      <div className="flex min-h-0 flex-col">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-medium tracking-wide text-slate-400">
          <MapPin className="size-3.5" />
          Localização
        </p>
        <div className="relative min-h-40 flex-1 overflow-hidden rounded-2xl border border-white/10 bg-white/3">
          {completo && online ? (
            <iframe
              key={busca}
              title="Mapa da farmácia"
              src={"https://maps.google.com/maps?q=" + encodeURIComponent(busca) + "&z=16&output=embed"}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="absolute inset-0 size-full border-0 [filter:invert(0.9)_hue-rotate(180deg)_saturate(0.7)_brightness(0.95)]"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_center,rgba(45,212,191,0.08),transparent_70%)] p-6 text-center">
              <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}>
                <MapPinned className="size-9 text-teal-300/60" />
              </motion.div>
              <p className="text-xs text-slate-500">
                {online ? "Digite o CEP e o mapa aparece aqui." : "O mapa aparece quando a internet voltar."}
              </p>
            </div>
          )}
        </div>
        <button
          type="button"
          disabled={!completo}
          onClick={() => abrirLink(urlMapa)}
          className="mt-2 flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2 text-xs font-medium text-slate-300 transition hover:border-teal-300/40 hover:text-teal-200 disabled:pointer-events-none disabled:opacity-40"
        >
          <ExternalLink className="size-3.5" />
          Abrir no Google Maps
        </button>
      </div>
    </div>
  );
}

function StatusCep({ consulta }: { consulta: EstadoConsulta<EnderecoCep> }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      {consulta.tipo === "buscando" && (
        <motion.span key="b" initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5 }} className="mr-2 block">
          <LoaderCircle className="size-4.5 animate-spin text-teal-300" />
        </motion.span>
      )}
      {consulta.tipo === "ok" && (
        <motion.span key="o" initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5 }} className="mr-2 block">
          <CircleCheck className="size-4.5 text-emerald-400" />
        </motion.span>
      )}
      {consulta.tipo === "erro" && (
        <motion.span key="e" initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5 }} className="mr-2 block">
          <CircleAlert className="size-4.5 text-amber-300" />
        </motion.span>
      )}
    </AnimatePresence>
  );
}
