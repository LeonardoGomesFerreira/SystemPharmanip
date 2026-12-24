import { useNavigate } from "react-router";
import { motion, type Variants } from "motion/react";
import NumberFlow from "@number-flow/react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  ArrowRight,
  Building2,
  FileText,
  FileUp,
  Sparkles,
  Store,
  Truck,
  UserCog,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { useSessao, type DadosFarmacia } from "@/hooks/useSessao";
import { useSaudacao } from "@/hooks/useSaudacao";
import { useContagens } from "@/hooks/useContagens";
import { formatarCnpj } from "@/lib/validacoes";
import { nomeUnidade, ROTULO_TIPO } from "@/lib/unidades";
import { cn } from "@/lib/utils";
import logo from "@/assets/images/marca/Logo.png";

const sequencia: Variants = {
  oculto: {},
  visivel: { transition: { staggerChildren: 0.06 } },
};

const item: Variants = {
  oculto: { opacity: 0, y: 16 },
  visivel: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
};

// ─── Cadastro da farmácia ────────────────────────────────────────
const ITENS_CADASTRO: { chave: keyof DadosFarmacia; texto: string }[] = [
  { chave: "nome", texto: "Nome" },
  { chave: "cnpj", texto: "CNPJ" },
  { chave: "telefone", texto: "Telefone" },
  { chave: "endereco", texto: "Endereço" },
  { chave: "crf", texto: "CRF" },
  { chave: "responsavelTecnico", texto: "Responsável técnico" },
  { chave: "logoUrl", texto: "Logo" },
];

// ─── Resumo (contado direto do banco) ────────────────────────────
const COLECOES = ["funcionarios", "fornecedores", "/xmls"] as const;

const RESUMO: { colecao: (typeof COLECOES)[number]; titulo: string; icone: LucideIcon; caminho: string; cor: string }[] = [
  { colecao: "funcionarios", titulo: "Funcionários", icone: UserCog, caminho: "/funcionarios", cor: "from-teal-400 to-cyan-400" },
  { colecao: "fornecedores", titulo: "Fornecedores", icone: Truck, caminho: "/fornecedores", cor: "from-emerald-400 to-teal-400" },
  { colecao: "/xmls", titulo: "Notas fiscais (XML)", icone: FileText, caminho: "/notas-fiscais", cor: "from-cyan-400 to-sky-400" },
];

// ─── Atalhos ─────────────────────────────────────────────────────
const ATALHOS: { titulo: string; texto: string; icone: LucideIcon; caminho: string }[] = [
  { titulo: "Minha farmácia", texto: "Endereço, CRF, responsável e logo", icone: Building2, caminho: "/minha-farmacia" },
  { titulo: "Cadastrar funcionário", texto: "Adicione a equipe e defina acessos", icone: UserPlus, caminho: "/funcionarios" },
  { titulo: "Cadastrar fornecedor", texto: "Contatos e dados dos fornecedores", icone: Truck, caminho: "/fornecedores" },
  { titulo: "Importar nota XML", texto: "Arquivo ou código da NF-e", icone: FileUp, caminho: "/notas-fiscais" },
];

function AnelProgresso({ valor }: { valor: number }) {
  const raio = 30;
  const circunferencia = 2 * Math.PI * raio;
  return (
    <div className="relative flex size-20 shrink-0 items-center justify-center">
      <svg viewBox="0 0 72 72" className="absolute inset-0 -rotate-90">
        <circle cx="36" cy="36" r={raio} fill="none" strokeWidth="6" className="stroke-white/10" />
        <motion.circle
          cx="36"
          cy="36"
          r={raio}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          className="stroke-teal-400"
          strokeDasharray={circunferencia}
          initial={{ strokeDashoffset: circunferencia }}
          animate={{ strokeDashoffset: circunferencia * (1 - valor / 100) }}
          transition={{ duration: 1.2, ease: "easeOut", delay: 0.3 }}
        />
      </svg>
      <span className="text-lg font-bold text-white">{valor}%</span>
    </div>
  );
}

export default function HomePage() {
  const navegar = useNavigate();
  const saudacao = useSaudacao();
  const { perfil, farmacia, empresa, unidades } = useSessao();
  const { valores, carregando } = useContagens(empresa.id, COLECOES);

  const primeiroNome = perfil.nome.split(" ")[0];
  const hoje = format(new Date(), "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR });

  const faltando = ITENS_CADASTRO.filter((i) => {
    const valor = farmacia[i.chave];
    return valor && typeof valor === "object" ? !Object.values(valor).some(Boolean) : !valor;
  });
  const progresso = Math.round(((ITENS_CADASTRO.length - faltando.length) / ITENS_CADASTRO.length) * 100);

  return (
    <motion.div variants={sequencia} initial="oculto" animate="visivel" className="mx-auto max-w-7xl space-y-6 p-6 lg:p-8">
      {/* ───── Boas-vindas ───── */}
      <motion.section
        variants={item}
        className="relative overflow-hidden rounded-3xl border border-white/10 bg-linear-to-br from-teal-500/15 via-slate-900/70 to-emerald-500/10 p-8"
      >
        <motion.img
          src={logo}
          alt=""
          draggable={false}
          className="pointer-events-none absolute -right-6 -bottom-10 hidden w-72 opacity-20 md:block"
          animate={{ y: [0, -10, 0], rotate: [0, 2, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="relative max-w-2xl">
          <p className="text-xs font-semibold tracking-wide text-teal-300 capitalize">{hoje}</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">
            {saudacao}, {primeiroNome}! 👋
          </h2>
          <p className="mt-2 text-slate-300">
            {farmacia.nome ? (
              <>
                Este é o painel da <span className="font-semibold text-white">{farmacia.nome}</span>.
              </>
            ) : (
              "Bem-vindo ao SystemPharmanip! Complete os dados da sua farmácia quando quiser."
            )}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {unidades.length > 1 && (
              <span className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
                <Store className="size-3" />
                {ROTULO_TIPO[farmacia.tipo]} {nomeUnidade(farmacia)} · rede com {unidades.length} unidades
              </span>
            )}
            {farmacia.cnpj && (
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
                CNPJ {formatarCnpj(farmacia.cnpj)}
              </span>
            )}
            <span className="flex items-center gap-1 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-xs font-medium text-teal-300">
              <Sparkles className="size-3" />
              Plano {empresa.plano}
            </span>
          </div>

          <button
            type="button"
            onClick={() => void navegar("/notas-fiscais")}
            className="group mt-6 flex items-center gap-2 rounded-xl bg-linear-to-r from-teal-400 to-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-teal-500/25 transition hover:shadow-teal-400/40 active:scale-[0.98]"
          >
            <FileUp className="size-4.5" />
            Importar nota XML
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </motion.section>

      {/* ───── Completar cadastro ───── */}
      {faltando.length > 0 && (
        <motion.section
          variants={item}
          className="flex flex-col gap-5 rounded-2xl border border-teal-400/20 bg-teal-400/5 p-5 md:flex-row md:items-center"
        >
          <AnelProgresso valor={progresso} />
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-white">Complete o cadastro da farmácia</h3>
            <p className="mt-0.5 text-sm text-slate-400">
              Esses dados aparecem nos rótulos, orçamentos e documentos. Falta pouco:
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {faltando.map((f) => (
                <span key={f.chave} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-slate-300">
                  {f.texto}
                </span>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void navegar("/minha-farmacia")}
            className="shrink-0 rounded-xl border border-teal-400/30 bg-teal-400/10 px-4 py-2.5 text-sm font-semibold text-teal-200 transition hover:bg-teal-400/20"
          >
            Completar agora
          </button>
        </motion.section>
      )}

      {/* ───── Resumo ───── */}
      <motion.section variants={sequencia} className="grid gap-4 sm:grid-cols-3">
        {RESUMO.map(({ colecao, titulo, icone: Icone, caminho, cor }) => {
          const valor = valores[colecao];
          return (
            <motion.button
              key={colecao}
              type="button"
              variants={item}
              whileHover={{ y: -4 }}
              onClick={() => void navegar(caminho)}
              className="group relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/60 p-5 text-left backdrop-blur-md transition-colors hover:border-white/20"
            >
              <div className={cn("absolute -top-8 -right-8 size-24 rounded-full bg-linear-to-br opacity-15 blur-2xl transition-opacity group-hover:opacity-30", cor)} />
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-400">{titulo}</span>
                <div className={cn("rounded-xl bg-linear-to-br p-2 text-slate-950", cor)}>
                  <Icone className="size-4" />
                </div>
              </div>
              <div className="mt-3 h-9">
                {carregando ? (
                  <div className="h-8 w-16 animate-pulse rounded-lg bg-white/10" />
                ) : valor === null || valor === undefined ? (
                  <span className="text-3xl font-bold text-slate-600" title="Sem conexão com o banco">
                    —
                  </span>
                ) : (
                  <NumberFlow value={valor} className="text-3xl font-bold text-white tabular-nums" />
                )}
              </div>
              <span className="mt-2 flex items-center gap-1 text-xs text-slate-500 transition-colors group-hover:text-teal-300">
                Ver todos <ArrowRight className="size-3" />
              </span>
            </motion.button>
          );
        })}
      </motion.section>

      {/* ───── Atalhos ───── */}
      <motion.section variants={item}>
        <h3 className="mb-3 text-sm font-semibold text-slate-300">Atalhos rápidos</h3>
        <motion.div variants={sequencia} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {ATALHOS.map(({ titulo, texto, icone: Icone, caminho }) => (
            <motion.button
              key={titulo}
              type="button"
              variants={item}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => void navegar(caminho)}
              className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-slate-900/50 p-4 text-left backdrop-blur-md transition-colors hover:border-teal-400/30 hover:bg-slate-900/80"
            >
              <div className="rounded-xl bg-teal-500/10 p-3 transition-colors group-hover:bg-teal-500/20">
                <Icone className="size-5 text-teal-300" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-white">{titulo}</p>
                <p className="truncate text-xs text-slate-400">{texto}</p>
              </div>
              <ArrowRight className="size-4 text-slate-600 transition-all group-hover:translate-x-1 group-hover:text-teal-300" />
            </motion.button>
          ))}
        </motion.div>
      </motion.section>
    </motion.div>
  );
}
