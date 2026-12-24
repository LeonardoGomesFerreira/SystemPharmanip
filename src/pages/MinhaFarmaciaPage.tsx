import { useEffect, useMemo, useRef, useState } from "react";
import { FormProvider, useForm, type FieldErrors, type FieldPathByValue } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "motion/react";
import NumberFlow from "@number-flow/react";
import confetti from "canvas-confetti";
import { toast } from "sonner";
import { useHotkeys } from "react-hotkeys-hook";
import {
  BadgeCheck,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  FlaskConical,
  MapPin,
  Phone,
  Save,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { useSessao } from "@/hooks/useSessao";
import { useOnline } from "@/hooks/useOnline";
import { farmaciaSchema, secoesCompletas, CAMPOS_POR_SECAO, type FarmaciaForm, type IdSecao } from "@/schemas/farmacia";
import { farmaciaParaForm, salvarFarmacia } from "@/services/farmacia";
import { buscarCep, buscarCnpj, ErroConsulta, type DadosCnpj, type EnderecoCep } from "@/services/consultas";
import { traduzirErroAuth } from "@/services/auth";
import { capitalizar, formatarCep } from "@/lib/farmacia";
import { apenasDigitos, cnpjValido, formatarTelefone, validarEmail, validarTelefone } from "@/lib/validacoes";
import { cn } from "@/lib/utils";
import { nomeUnidade, ROTULO_TIPO } from "@/lib/unidades";
import type { EstadoConsulta } from "@/components/farmacia/tipos";
import LogoFarmacia from "@/components/farmacia/LogoFarmacia";
import SecaoEmpresa from "@/components/farmacia/SecaoEmpresa";
import SecaoContato from "@/components/farmacia/SecaoContato";
import SecaoEndereco from "@/components/farmacia/SecaoEndereco";
import SecaoResponsavel from "@/components/farmacia/SecaoResponsavel";
import SecaoManipulacao from "@/components/farmacia/SecaoManipulacao";
import SecaoHorarios from "@/components/farmacia/SecaoHorarios";

const SECOES: { id: IdSecao; titulo: string; descricao: string; icone: LucideIcon }[] = [
  { id: "empresa", titulo: "Empresa", descricao: "CNPJ, razão social e inscrições", icone: Building2 },
  { id: "contato", titulo: "Contato", descricao: "Telefone, WhatsApp e e-mail", icone: Phone },
  { id: "endereco", titulo: "Endereço", descricao: "Preenchido automático pelo CEP", icone: MapPin },
  { id: "responsavel", titulo: "Responsável técnico", descricao: "Farmacêutico, CRF e licenças", icone: BadgeCheck },
  { id: "manipulacao", titulo: "Manipulação", descricao: "Classes e formas farmacêuticas", icone: FlaskConical },
  { id: "horarios", titulo: "Funcionamento", descricao: "Dias e horários de atendimento", icone: Clock },
];

function contarErros(erros: FieldErrors<FarmaciaForm>, secao: IdSecao) {
  return CAMPOS_POR_SECAO[secao].reduce((total, campo) => {
    const erro = erros[campo] as Record<string, unknown> | undefined;
    if (!erro) return total;
    const internos = Object.values(erro).filter((v) => v !== null && typeof v === "object" && "message" in v).length;
    return total + Math.max(1, internos);
  }, 0);
}

function mensagemConsulta(e: unknown, tipo: "cep" | "cnpj") {
  const t = e instanceof ErroConsulta ? e.tipo : "indisponivel";
  if (t === "sem-conexao") return "Sem internet: preencha manualmente. Tudo bem, salva do mesmo jeito.";
  if (t === "nao-encontrado")
    return tipo === "cep" ? "CEP não encontrado. Confira os números ou preencha o endereço." : "CNPJ não encontrado na Receita Federal.";
  return tipo === "cep" ? "Busca de CEP indisponível agora. Preencha manualmente." : "Consulta da Receita indisponível agora. Tente mais tarde.";
}

export default function MinhaFarmaciaPage() {
  const { farmacia, empresa, unidades } = useSessao();
  const online = useOnline();
  const valoresBanco = useMemo(() => farmaciaParaForm(farmacia), [farmacia]);

  const form = useForm<FarmaciaForm>({
    resolver: zodResolver(farmaciaSchema),
    values: valoresBanco,
    resetOptions: { keepDirtyValues: true },
    mode: "onTouched",
  });
  const { formState, getValues, setValue, setFocus } = form;

  const [secao, setSecao] = useState<IdSecao>("empresa");
  const [direcao, setDirecao] = useState(1);
  const indice = SECOES.findIndex((s) => s.id === secao);

  // ─── Consultas automáticas (CNPJ e CEP) ───────────────────────
  const cnpjInicial = valoresBanco.cnpj.replace(/[^0-9A-Z]/gi, "");
  const consultarAoAbrir = useRef(/^\d{14}$/.test(cnpjInicial) && cnpjValido(cnpjInicial) && navigator.onLine);
  const [consultaCnpj, setConsultaCnpj] = useState<EstadoConsulta<DadosCnpj>>(() =>
    consultarAoAbrir.current ? { tipo: "buscando" } : { tipo: "ocioso" },
  );
  const [consultaCep, setConsultaCep] = useState<EstadoConsulta<EnderecoCep>>({ tipo: "ocioso" });
  const tokenCnpj = useRef(0);
  const tokenCep = useRef(0);

  /** Preenche um campo (só se estiver vazio, a menos que "sobrescrever") */
  function preencher(campo: FieldPathByValue<FarmaciaForm, string>, valor: string, sobrescrever: boolean) {
    if (!valor) return false;
    const atual = getValues(campo);
    if (atual === valor || (!sobrescrever && atual.trim())) return false;
    setValue(campo, valor, { shouldDirty: true, shouldValidate: true });
    return true;
  }

  async function consultarCep(cep: string, { sobrescrever = true, focar = true } = {}) {
    const token = ++tokenCep.current;
    setConsultaCep({ tipo: "buscando" });
    try {
      const e = await buscarCep(cep);
      if (token !== tokenCep.current) return null;
      let n = 0;
      if (preencher("endereco.logradouro", e.logradouro, sobrescrever)) n++;
      if (preencher("endereco.bairro", e.bairro, sobrescrever)) n++;
      if (preencher("endereco.cidade", e.cidade, sobrescrever)) n++;
      if (preencher("endereco.uf", e.uf, sobrescrever)) n++;
      preencher("crfUf", e.uf, false); // o CRF quase sempre é do mesmo estado
      setConsultaCep({ tipo: "ok", dados: e });
      if (focar) {
        const proximo = !e.logradouro ? "endereco.logradouro" : getValues("endereco.semNumero") ? "endereco.complemento" : "endereco.numero";
        setTimeout(() => setFocus(proximo), 60);
      }
      return n;
    } catch (err) {
      if (token === tokenCep.current) setConsultaCep({ tipo: "erro", mensagem: mensagemConsulta(err, "cep") });
      return null;
    }
  }

  async function consultarCnpj(cnpj: string, sobrescrever = false) {
    const token = ++tokenCnpj.current;
    setConsultaCnpj({ tipo: "buscando" });
    try {
      const d = await buscarCnpj(cnpj);
      if (token !== tokenCnpj.current) return;

      let n = 0;
      const p = (campo: FieldPathByValue<FarmaciaForm, string>, valor: string) => {
        if (preencher(campo, valor, sobrescrever)) n++;
      };
      p("razaoSocial", d.razaoSocial);
      p("nome", d.nomeFantasia ? capitalizar(d.nomeFantasia) : "");
      if (d.telefone && !validarTelefone(d.telefone)) p("telefone", formatarTelefone(d.telefone));
      if (d.email && !validarEmail(d.email)) p("email", d.email);

      if (d.cep.length === 8 && (sobrescrever || !apenasDigitos(getValues("endereco.cep")))) {
        p("endereco.cep", formatarCep(d.cep));
        // Endereço pelo CEP (vem com acentos certinhos); se falhar, usa o da Receita
        const doCep = await consultarCep(d.cep, { sobrescrever, focar: false });
        if (token !== tokenCnpj.current) return;
        if (doCep === null) {
          p("endereco.logradouro", capitalizar(d.logradouro));
          p("endereco.bairro", capitalizar(d.bairro));
          p("endereco.cidade", capitalizar(d.cidade));
          p("endereco.uf", d.uf);
        } else n += doCep;
      }
      if (/^\d+[A-Z]?$/i.test(d.numero)) p("endereco.numero", d.numero);
      else if (/^S\/?N$/i.test(d.numero) && !getValues("endereco.numero")) setValue("endereco.semNumero", true, { shouldDirty: true });
      p("endereco.complemento", capitalizar(d.complemento));

      setConsultaCnpj({ tipo: "ok", dados: d });
      if (n > 0)
        toast.success("Dados encontrados na Receita Federal", {
          description: "Preenchemos " + n + (n === 1 ? " campo" : " campos") + " automaticamente. Confira e salve.",
        });
      else if (sobrescrever) toast.info("Os dados já estão iguais aos da Receita Federal.");
    } catch (err) {
      if (token === tokenCnpj.current) setConsultaCnpj({ tipo: "erro", mensagem: mensagemConsulta(err, "cnpj") });
    }
  }

  // Ao abrir: consulta o CNPJ já cadastrado (mostra a situação e completa o que estiver vazio)
  useEffect(() => {
    if (!consultarAoAbrir.current) return;
    const timer = setTimeout(() => void consultarCnpj(cnpjInicial), 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── Progresso ────────────────────────────────────────────────
  const valores = form.watch();
  const completas = secoesCompletas(valores);
  const totalCompletas = SECOES.filter((s) => completas[s.id]).length;
  const progresso = Math.round((totalCompletas / SECOES.length) * 100);

  // ─── Navegação e salvar ───────────────────────────────────────
  function irPara(destino: IdSecao) {
    setDirecao(SECOES.findIndex((s) => s.id === destino) >= indice ? 1 : -1);
    setSecao(destino);
  }

  const salvar = form.handleSubmit(
    (dados) => {
      try {
        salvarFarmacia(empresa.id, farmacia, dados, unidades.find((u) => u.tipo === "matriz")?.cnpj ?? "");
      } catch (e) {
        toast.error(traduzirErroAuth(e));
        return;
      }
      form.reset(dados);
      if (online) toast.success("Dados da farmácia salvos", { description: "Tudo sincronizado com a nuvem." });
      else toast.success("Salvo neste computador", { description: "Vai para a nuvem assim que a internet voltar." });
      void confetti({ particleCount: 90, spread: 70, origin: { y: 0.75 }, colors: ["#2dd4bf", "#34d399", "#5eead4", "#ffffff"] });
    },
    (erros) => {
      const comErro = SECOES.filter((s) => contarErros(erros, s.id) > 0);
      const total = comErro.reduce((t, s) => t + contarErros(erros, s.id), 0);
      if (comErro[0] && !comErro.some((s) => s.id === secao)) irPara(comErro[0].id);
      toast.error("Confira os campos destacados", {
        description:
          total + (total === 1 ? " campo precisa" : " campos precisam") + " de atenção em: " + comErro.map((s) => s.titulo).join(", ") + ".",
      });
    },
  );

  useHotkeys("mod+s", () => void salvar(), { preventDefault: true, enableOnFormTags: true });

  const SecaoAtual = {
    empresa: <SecaoEmpresa consulta={consultaCnpj} aoConsultar={(c, s) => void consultarCnpj(c, s)} />,
    contato: <SecaoContato />,
    endereco: <SecaoEndereco consulta={consultaCep} aoConsultar={(c) => void consultarCep(c)} />,
    responsavel: <SecaoResponsavel />,
    manipulacao: <SecaoManipulacao />,
    horarios: <SecaoHorarios />,
  }[secao];

  const atual = SECOES[indice];
  const IconeAtual = atual.icone;
  const situacao = consultaCnpj.tipo === "ok" ? consultaCnpj.dados.situacao : "";

  return (
    <FormProvider {...form}>
      <form
        onSubmit={(e) => void salvar(e)}
        noValidate
        className="flex h-[calc(100dvh-4rem)] flex-col gap-5 p-6 baixo:gap-3 baixo:p-4"
      >
        {/* ─── Cabeçalho ─── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative flex shrink-0 items-center gap-5 overflow-hidden rounded-3xl border border-white/10 bg-linear-to-br from-teal-500/12 via-slate-900/70 to-emerald-500/8 px-6 py-4 baixo:gap-4 baixo:rounded-2xl baixo:py-3"
        >
          <div className="pointer-events-none absolute -top-20 -right-10 size-60 rounded-full bg-teal-400/10 blur-3xl" />
          <LogoFarmacia valor={valores.logoUrl} aoMudar={(v) => setValue("logoUrl", v, { shouldDirty: true })} />

          <div className="relative min-w-0 flex-1">
            <h2 className="truncate text-2xl font-bold tracking-tight text-white baixo:text-xl">
              {valores.nome || "Sua farmácia de manipulação"}
            </h2>
            <p className="truncate text-sm text-slate-400 uppercase">{valores.razaoSocial || "Complete os dados para usar em rótulos, receitas e notas"}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {unidades.length > 1 && (
                <span className="rounded-full bg-sky-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
                  {ROTULO_TIPO[farmacia.tipo]} · {nomeUnidade(farmacia)}
                </span>
              )}
              {valores.cnpj && (
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-slate-300">CNPJ {valores.cnpj}</span>
              )}
              {valores.endereco.cidade && (
                <span className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-slate-300">
                  <MapPin className="size-3" />
                  {valores.endereco.cidade}
                  {valores.endereco.uf && "/" + valores.endereco.uf}
                </span>
              )}
              {situacao && (
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                    situacao.toUpperCase() === "ATIVA" ? "bg-emerald-400/15 text-emerald-300" : "bg-rose-400/15 text-rose-300",
                  )}
                >
                  Receita: {situacao}
                </span>
              )}
            </div>
          </div>

          <div className="relative flex items-center gap-3.5">
            <AnelProgresso valor={progresso} />
            <div className="hidden xl:block">
              <p className="text-sm font-semibold text-white">{progresso === 100 ? "Cadastro completo!" : "Cadastro da farmácia"}</p>
              <p className="text-xs text-slate-400">
                {totalCompletas} de {SECOES.length} etapas completas
              </p>
            </div>
          </div>
        </motion.div>

        {/* ─── Etapas + conteúdo ─── */}
        <div className="grid min-h-0 flex-1 grid-cols-[250px_1fr] gap-5 baixo:grid-cols-[220px_1fr] baixo:gap-3">
          <nav className="flex flex-col gap-1.5 baixo:gap-1">
            {SECOES.map((s, i) => {
              const ativo = s.id === secao;
              const erros = contarErros(formState.errors, s.id);
              const Icone = s.icone;
              return (
                <motion.button
                  key={s.id}
                  type="button"
                  onClick={() => irPara(s.id)}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * i }}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors baixo:py-2",
                    !ativo && "hover:bg-white/4",
                  )}
                >
                  {ativo && (
                    <motion.div
                      layoutId="etapa-ativa"
                      className="absolute inset-0 rounded-2xl border border-teal-400/25 bg-linear-to-r from-teal-400/12 to-transparent"
                      transition={{ type: "spring", stiffness: 400, damping: 34 }}
                    />
                  )}
                  <div
                    className={cn(
                      "relative flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors baixo:size-8",
                      ativo ? "bg-linear-to-br from-teal-400 to-emerald-400 text-slate-950 shadow-lg shadow-teal-500/25" : "bg-white/5 text-slate-400 group-hover:text-slate-200",
                    )}
                  >
                    <Icone className="size-4.5" />
                  </div>
                  <div className="relative min-w-0 flex-1">
                    <p className={cn("truncate text-sm font-semibold", ativo ? "text-white" : "text-slate-300")}>{s.titulo}</p>
                    <p className="truncate text-[11px] text-slate-500">{s.descricao}</p>
                  </div>
                  <span className="relative">
                    {erros > 0 ? (
                      <motion.span
                        key={erros}
                        initial={{ scale: 0.4 }}
                        animate={{ scale: 1 }}
                        className="flex size-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white"
                      >
                        {erros}
                      </motion.span>
                    ) : completas[s.id] ? (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="flex size-5 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300"
                      >
                        <Check className="size-3" strokeWidth={3.5} />
                      </motion.span>
                    ) : (
                      <span className="block size-5 rounded-full border-2 border-dashed border-white/15" />
                    )}
                  </span>
                </motion.button>
              );
            })}

            <div className="mt-auto rounded-2xl border border-white/5 bg-white/2 p-3.5 text-[11px] leading-relaxed text-slate-500 baixo:hidden">
              <span className="font-semibold text-slate-400">Dica:</span> digite o CNPJ e o CEP que o sistema preenche o resto. Salve a
              qualquer momento com <kbd className="rounded border border-white/10 bg-white/5 px-1 text-slate-300">Ctrl S</kbd>.
            </div>
          </nav>

          <section className="relative flex min-h-0 flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-900/50 backdrop-blur-xl baixo:rounded-2xl">
            <header className="flex shrink-0 items-center gap-3.5 border-b border-white/5 px-6 py-4 baixo:px-5 baixo:py-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-teal-400/10 text-teal-300 baixo:size-9">
                <IconeAtual className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-semibold text-white">{atual.titulo}</h3>
                <p className="text-xs text-slate-400">{atual.descricao}</p>
              </div>
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                Etapa {indice + 1} de {SECOES.length}
              </span>
            </header>

            <div className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-6 py-5 baixo:px-5 baixo:py-3.5">
              <AnimatePresence mode="wait" initial={false} custom={direcao}>
                <motion.div
                  key={secao}
                  custom={direcao}
                  initial={{ opacity: 0, x: 24 * direcao }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -24 * direcao }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="h-full"
                >
                  {SecaoAtual}
                </motion.div>
              </AnimatePresence>
            </div>

            <footer className="flex shrink-0 items-center gap-3 border-t border-white/5 bg-slate-950/30 px-6 py-3.5 baixo:px-5 baixo:py-2.5">
              <AnimatePresence mode="wait" initial={false}>
                {formState.isDirty ? (
                  <motion.div key="sujo" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="flex items-center gap-3">
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-400 opacity-60" />
                      <span className="relative inline-flex size-2 rounded-full bg-amber-400" />
                    </span>
                    <span className="text-xs font-medium text-amber-200">Alterações não salvas</span>
                    <button
                      type="button"
                      onClick={() => {
                        form.reset(valoresBanco);
                        toast("Alterações descartadas");
                      }}
                      className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-400 transition hover:bg-white/5 hover:text-white"
                    >
                      <Undo2 className="size-3.5" />
                      Descartar
                    </button>
                  </motion.div>
                ) : (
                  <motion.span key="limpo" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Check className="size-3.5 text-emerald-400" />
                    Tudo salvo
                  </motion.span>
                )}
              </AnimatePresence>

              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  disabled={indice === 0}
                  onClick={() => irPara(SECOES[indice - 1].id)}
                  className="flex h-10 items-center gap-1 rounded-xl px-3 text-sm font-medium text-slate-300 transition hover:bg-white/5 disabled:pointer-events-none disabled:opacity-30"
                >
                  <ChevronLeft className="size-4" />
                  Anterior
                </button>
                {indice < SECOES.length - 1 && (
                  <button
                    type="button"
                    onClick={() => irPara(SECOES[indice + 1].id)}
                    className="flex h-10 items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-4 text-sm font-medium text-slate-200 transition hover:bg-white/10"
                  >
                    Próxima
                    <ChevronRight className="size-4" />
                  </button>
                )}
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  className="group relative flex h-10 items-center gap-2 overflow-hidden rounded-xl bg-linear-to-r from-teal-400 to-emerald-400 px-5 text-sm font-semibold text-slate-950 shadow-lg shadow-teal-500/25 transition hover:shadow-teal-400/40"
                >
                  <span className="absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                  <Save className="relative size-4" />
                  <span className="relative">Salvar</span>
                </motion.button>
              </div>
            </footer>
          </section>
        </div>
      </form>
    </FormProvider>
  );
}

function AnelProgresso({ valor }: { valor: number }) {
  const raio = 26;
  const circunferencia = 2 * Math.PI * raio;
  return (
    <div className="relative flex size-16 shrink-0 items-center justify-center baixo:size-14">
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90">
        <defs>
          <linearGradient id="anel-farmacia" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2dd4bf" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r={raio} fill="none" strokeWidth="5" className="stroke-white/10" />
        <motion.circle
          cx="32"
          cy="32"
          r={raio}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          stroke="url(#anel-farmacia)"
          strokeDasharray={circunferencia}
          initial={{ strokeDashoffset: circunferencia }}
          animate={{ strokeDashoffset: circunferencia * (1 - valor / 100) }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </svg>
      <span className="text-sm font-bold text-white">
        <NumberFlow value={valor} suffix="%" />
      </span>
    </div>
  );
}
