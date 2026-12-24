import { useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog } from "radix-ui";
import { AnimatePresence, motion } from "motion/react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { collection, doc, serverTimestamp, setDoc } from "firebase/firestore";
import {
  Building2,
  CircleAlert,
  FileDigit,
  GitBranch,
  Layers,
  LoaderCircle,
  Plus,
  Share2,
  Store,
  Tag,
  X,
} from "lucide-react";
import CampoTexto from "@/components/auth/CampoTexto";
import { MarcadorCampo } from "@/components/farmacia/Controles";
import { useSessao } from "@/hooks/useSessao";
import { useUnidadeStore } from "@/stores/useUnidadeStore";
import { db } from "@/services/firebase";
import { salvarComSincronizacao } from "@/services/offline";
import { buscarCnpj, type DadosCnpj } from "@/services/consultas";
import { capitalizar } from "@/lib/farmacia";
import { limparCnpj, nomeUnidade, raizCnpj, tipoPeloCnpj } from "@/lib/unidades";
import { cnpjValido, formatarCnpj, limparEspacos, validarCnpj, validarNomeFarmacia } from "@/lib/validacoes";
import { cn } from "@/lib/utils";

interface NovaUnidadeDialogProps {
  aberto: boolean;
  aoMudar: (aberto: boolean) => void;
}

interface Dados {
  semCnpj: boolean;
  cnpj: string;
  apelido: string;
  nome: string;
  confirmarMesmoCnpj: boolean;
}

/** Cadastra uma nova unidade: filial (mesma raiz de CNPJ), outra empresa do mesmo dono, ou mesmo CNPJ */
export default function NovaUnidadeDialog({ aberto, aoMudar }: NovaUnidadeDialogProps) {
  const { empresa, unidades } = useSessao();
  const escolher = useUnidadeStore((s) => s.escolher);
  const navegar = useNavigate();
  const matriz = unidades.find((u) => u.tipo === "matriz") ?? unidades[0];

  const schema = useMemo(
    () =>
      z
        .object({
          semCnpj: z.boolean(),
          cnpj: z.string(),
          apelido: z.string().trim().min(2, "Dê um nome para a unidade (ex.: Centro, Shopping).").max(40, "Use até 40 caracteres."),
          nome: z.string(),
          confirmarMesmoCnpj: z.boolean(),
        })
        .superRefine((d, ctx) => {
          if (!d.semCnpj) {
            const erro = validarCnpj(d.cnpj);
            if (erro) ctx.addIssue({ code: "custom", path: ["cnpj"], message: erro });
            const repetido = unidades.find((u) => u.cnpj && limparCnpj(u.cnpj) === limparCnpj(d.cnpj));
            if (!erro && repetido && !d.confirmarMesmoCnpj)
              ctx.addIssue({ code: "custom", path: ["confirmarMesmoCnpj"], message: "Confirme o uso do mesmo CNPJ." });
          }
          if (d.nome.trim()) {
            const erro = validarNomeFarmacia(d.nome);
            if (erro) ctx.addIssue({ code: "custom", path: ["nome"], message: erro });
          }
          const apelido = d.apelido.trim().toLowerCase();
          if (apelido && unidades.some((u) => nomeUnidade(u).toLowerCase() === apelido))
            ctx.addIssue({ code: "custom", path: ["apelido"], message: "Já existe uma unidade com esse nome." });
        }),
    [unidades],
  );

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    reset,
    control,
    formState: { errors, isSubmitted },
    trigger,
  } = useForm<Dados>({
    resolver: zodResolver(schema),
    defaultValues: { semCnpj: false, cnpj: "", apelido: "", nome: matriz?.nome ?? "", confirmarMesmoCnpj: false },
  });
  const [semCnpj, cnpj, confirmar] = useWatch({ control, name: ["semCnpj", "cnpj", "confirmarMesmoCnpj"] });

  const [receita, setReceita] = useState<{ tipo: "buscando" } | { tipo: "ok"; dados: DadosCnpj } | null>(null);
  const token = useRef(0);

  // ─── Relação do CNPJ digitado com as unidades que já existem ──
  const limpo = limparCnpj(cnpj);
  const completo = !semCnpj && limpo.length === 14 && cnpjValido(limpo);
  const repetido = completo ? unidades.find((u) => u.cnpj && limparCnpj(u.cnpj) === limpo) : undefined;
  const tipo = completo ? tipoPeloCnpj(limpo, matriz?.cnpj ?? "") : "filial";
  const matrizSemCnpj = !matriz?.cnpj;

  function consultar(valor: string) {
    const atual = ++token.current;
    setReceita({ tipo: "buscando" });
    buscarCnpj(valor)
      .then((dados) => {
        if (atual !== token.current) return;
        setReceita({ tipo: "ok", dados });
        const nome = getValues("nome");
        if (dados.nomeFantasia && (!nome.trim() || nome === matriz?.nome)) setValue("nome", capitalizar(dados.nomeFantasia));
        if (!getValues("apelido").trim() && dados.bairro) setValue("apelido", capitalizar(dados.bairro).slice(0, 40));
      })
      .catch(() => atual === token.current && setReceita(null));
  }

  function fechar(abrir: boolean) {
    aoMudar(abrir);
    if (!abrir) {
      token.current++;
      setReceita(null);
      reset({ semCnpj: false, cnpj: "", apelido: "", nome: matriz?.nome ?? "", confirmarMesmoCnpj: false });
    }
  }

  const criar = handleSubmit((d) => {
    if (!db) return;
    const referencia = doc(collection(db, "empresas", empresa.id, "unidades"));
    const cnpjFinal = d.semCnpj ? "" : limparCnpj(d.cnpj);
    salvarComSincronizacao(
      setDoc(referencia, {
        nome: limparEspacos(d.nome),
        apelido: limparEspacos(d.apelido),
        cnpj: cnpjFinal,
        telefone: "",
        tipo: cnpjFinal ? tipoPeloCnpj(cnpjFinal, matriz?.cnpj ?? "") : "filial",
        ativa: true,
        criadoEm: serverTimestamp(),
      }),
    );
    escolher(empresa.id, referencia.id);
    toast.success("Unidade " + limparEspacos(d.apelido) + " criada!", {
      description: "Agora complete o endereço, o responsável técnico e o funcionamento dela.",
    });
    fechar(false);
    void navegar("/minha-farmacia");
  });

  const cnpjCampo = register("cnpj");

  return (
    <Dialog.Root open={aberto} onOpenChange={fechar}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[94dvh] w-[min(560px,94vw)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl border border-white/10 bg-slate-900/95 p-7 shadow-2xl shadow-black/50 backdrop-blur-xl outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 baixo:p-5">
          <div className="mb-5 flex items-start gap-4 baixo:mb-4">
            <div className="relative flex size-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-teal-400 to-emerald-400 text-slate-950 shadow-lg shadow-teal-500/30">
              <Store className="size-6" />
              <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border-2 border-slate-900 bg-white text-teal-600">
                <Plus className="size-3" strokeWidth={3} />
              </span>
            </div>
            <div className="flex-1">
              <Dialog.Title className="text-lg font-semibold text-white">Nova unidade</Dialog.Title>
              <Dialog.Description className="mt-0.5 text-sm leading-relaxed text-slate-400">
                Cadastre uma filial ou outra farmácia sua. Você troca de unidade pela barra superior.
              </Dialog.Description>
            </div>
            <Dialog.Close className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white">
              <X className="size-4.5" />
            </Dialog.Close>
          </div>

          <form onSubmit={(e) => void criar(e)} noValidate className="space-y-4 baixo:space-y-3">
            <CampoTexto
              {...cnpjCampo}
              id="nu-cnpj"
              rotulo="CNPJ da unidade"
              icone={FileDigit}
              placeholder={semCnpj ? "Sem CNPJ por enquanto" : "00.000.000/0000-00"}
              disabled={semCnpj}
              erro={errors.cnpj?.message}
              className="pr-32 disabled:cursor-not-allowed disabled:opacity-50"
              onChange={(e) => {
                const valor = formatarCnpj(e.target.value);
                e.target.value = valor;
                void cnpjCampo.onChange(e);
                const l = limparCnpj(valor);
                if (l.length === 14 && cnpjValido(l)) consultar(valor);
                else setReceita(null);
              }}
              direita={
                receita?.tipo === "buscando" ? (
                  <LoaderCircle className="mr-2 size-4.5 animate-spin text-teal-300" />
                ) : (
                  <MarcadorCampo
                    ativo={semCnpj}
                    aoMudar={(v) => {
                      setValue("semCnpj", v);
                      if (v) setReceita(null);
                      if (isSubmitted) void trigger();
                    }}
                  >
                    SEM CNPJ
                  </MarcadorCampo>
                )
              }
            />

            <AnimatePresence mode="wait" initial={false}>
              {(completo || semCnpj) && (
                <motion.div
                  key={repetido ? "repetido" : semCnpj ? "sem" : tipo}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  {repetido ? (
                    <div className="rounded-2xl border border-amber-400/25 bg-amber-400/5 p-4">
                      <p className="flex items-center gap-2 text-sm font-semibold text-amber-200">
                        <CircleAlert className="size-4.5" />
                        Mesmo CNPJ da unidade {nomeUnidade(repetido)}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-amber-100/70">
                        Pela Receita, cada endereço costuma ter o próprio CNPJ (a filial muda o final, ex.: /0002). Se as duas
                        unidades usam mesmo o mesmo CNPJ, pode confirmar.
                      </p>
                      <div className="mt-3">
                        <MarcadorCampo ativo={confirmar} aoMudar={(v) => setValue("confirmarMesmoCnpj", v, { shouldValidate: isSubmitted })}>
                          USAR O MESMO CNPJ ASSIM MESMO
                        </MarcadorCampo>
                        {errors.confirmarMesmoCnpj && <p className="mt-1.5 text-xs text-rose-300">{errors.confirmarMesmoCnpj.message}</p>}
                      </div>
                    </div>
                  ) : (
                    <Relacao tipo={semCnpj ? "sem" : tipo} raiz={raizCnpj(limpo)} matrizSemCnpj={matrizSemCnpj} receita={receita?.tipo === "ok" ? receita.dados : null} />
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="grid grid-cols-2 gap-4 baixo:gap-3">
              <CampoTexto
                {...register("apelido")}
                id="nu-apelido"
                rotulo="Nome da unidade"
                icone={Tag}
                placeholder="Ex.: Centro, Shopping"
                maxLength={40}
                erro={errors.apelido?.message}
              />
              <CampoTexto
                {...register("nome")}
                id="nu-nome"
                rotulo="Nome fantasia (opcional)"
                icone={Building2}
                placeholder="Como aparece no rótulo"
                erro={errors.nome?.message}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/5 bg-white/2 p-4 baixo:p-3">
              <div className="flex gap-2.5">
                <Layers className="mt-0.5 size-4 shrink-0 text-teal-300" />
                <p className="text-xs leading-relaxed text-slate-400">
                  <span className="font-semibold text-slate-200">Separado por unidade:</span> endereço, responsável técnico,
                  licenças, horários e estoque.
                </p>
              </div>
              <div className="flex gap-2.5">
                <Share2 className="mt-0.5 size-4 shrink-0 text-sky-300" />
                <p className="text-xs leading-relaxed text-slate-400">
                  <span className="font-semibold text-slate-200">Compartilhado na rede:</span> fornecedores, funcionários e notas
                  XML.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-1">
              <Dialog.Close className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10">
                Cancelar
              </Dialog.Close>
              <motion.button
                type="submit"
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-2 rounded-xl bg-linear-to-r from-teal-400 to-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-teal-500/25 transition hover:shadow-teal-400/40"
              >
                <Plus className="size-4" />
                Criar unidade
              </motion.button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Relacao({
  tipo,
  raiz,
  matrizSemCnpj,
  receita,
}: {
  tipo: "filial" | "outra-empresa" | "sem";
  raiz: string;
  matrizSemCnpj: boolean;
  receita: DadosCnpj | null;
}) {
  const config = {
    filial: {
      icone: GitBranch,
      cor: "border-sky-400/25 bg-sky-400/5 text-sky-200",
      titulo: matrizSemCnpj ? "Filial" : "Filial da mesma empresa",
      texto: matrizSemCnpj
        ? "Preencha o CNPJ da matriz em Minha farmácia para o sistema confirmar a relação."
        : "Mesma raiz de CNPJ (" + raiz.slice(0, 2) + "." + raiz.slice(2, 5) + "." + raiz.slice(5, 8) + ") que a matriz.",
    },
    "outra-empresa": {
      icone: Building2,
      cor: "border-violet-400/25 bg-violet-400/5 text-violet-200",
      titulo: "Outra empresa, no mesmo login",
      texto: "CNPJ com raiz diferente da matriz. Fica como uma farmácia separada dentro da sua conta.",
    },
    sem: {
      icone: CircleAlert,
      cor: "border-white/10 bg-white/3 text-slate-200",
      titulo: "Unidade sem CNPJ por enquanto",
      texto: "Você pode informar o CNPJ depois em Minha farmácia. A relação com a matriz é ajustada sozinha.",
    },
  }[tipo];
  const Icone = config.icone;

  return (
    <div className={cn("flex gap-3 rounded-2xl border p-4", config.cor)}>
      <Icone className="mt-0.5 size-4.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-sm font-semibold">{config.titulo}</p>
        <p className="mt-0.5 text-xs leading-relaxed opacity-75">{config.texto}</p>
        {receita && (
          <p className="mt-2 truncate text-xs opacity-90">
            <span className="font-semibold">{receita.razaoSocial}</span>
            {receita.cidade && " · " + capitalizar(receita.cidade) + "/" + receita.uf}
            {receita.situacao && " · " + receita.situacao}
          </p>
        )}
      </div>
    </div>
  );
}
