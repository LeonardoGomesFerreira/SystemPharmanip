import type { ReactNode } from "react";
import { motion, type Variants } from "motion/react";
import { FileText, Package, Pill, ShieldCheck, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import imgFundo from "@/assets/images/telas/ImgLogin.png";
import logoIcone from "@/assets/images/marca/Logo.png";

const RECURSOS: { icone: LucideIcon; titulo: string; texto: string }[] = [
  { icone: Pill, titulo: "Fórmulas e receitas", texto: "Ordens de manipulação sem erro" },
  { icone: Package, titulo: "Estoque e lotes", texto: "Validade e rastreio de lotes" },
  { icone: FileText, titulo: "Notas fiscais XML", texto: "Importação direto do fornecedor" },
  { icone: ShieldCheck, titulo: "Dados protegidos", texto: "Cada farmácia vê só os seus" },
];

const TAMANHOS = ["size-1", "size-1.5", "size-2"];

const PARTICULAS = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: ((i * 41 + 13) % 100) + "%",
  top: ((i * 59 + 7) % 100) + "%",
  tamanho: TAMANHOS[i % TAMANHOS.length],
  duracao: 6 + (i % 5),
  atraso: (i % 6) * 0.6,
}));

const sequencia: Variants = {
  oculto: {},
  visivel: { transition: { staggerChildren: 0.08, delayChildren: 0.3 } },
};

const item: Variants = {
  oculto: { opacity: 0, y: 18 },
  visivel: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
};

interface AuthLayoutProps {
  children: ReactNode;
}

/** Fundo + apresentação da marca. O card (login ou cadastro) entra no lado direito. */
export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <motion.main
      className="relative h-screen w-full overflow-hidden bg-slate-950"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02, filter: "blur(6px)" }}
      transition={{ duration: 0.5 }}
    >
      {/* ───── Fundo ───── */}
      <motion.img
        src={imgFundo}
        alt=""
        draggable={false}
        className="absolute inset-0 size-full object-cover select-none"
        initial={{ scale: 1.12 }}
        animate={{ scale: 1 }}
        transition={{ duration: 12, ease: "easeOut" }}
      />
      <div className="absolute inset-0 bg-slate-950/35" />
      <div className="absolute inset-0 bg-linear-to-r from-slate-950/80 via-slate-950/15 to-slate-950/75" />
      <div className="absolute inset-0 bg-linear-to-t from-slate-950/85 via-transparent to-slate-950/30" />

      <motion.div
        className="absolute top-1/4 left-1/3 size-96 rounded-full bg-teal-500/15 blur-3xl"
        animate={{ x: [0, 60, -30, 0], y: [0, -40, 30, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute right-10 bottom-10 size-80 rounded-full bg-emerald-500/10 blur-3xl"
        animate={{ x: [0, -50, 20, 0], y: [0, 30, -20, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
      />

      {PARTICULAS.map((p) => (
        <motion.span
          key={p.id}
          className={cn("absolute rounded-full bg-teal-300/80 shadow-[0_0_10px_rgba(94,234,212,0.9)]", p.tamanho)}
          initial={{ left: p.left, top: p.top, opacity: 0 }}
          animate={{ y: [0, -60, 0], opacity: [0, 0.8, 0] }}
          transition={{ duration: p.duracao, delay: p.atraso, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}

      {/* ───── Conteúdo ───── */}
      <div className="relative z-10 mx-auto flex h-full w-full max-w-7xl items-center gap-12 px-6 py-8 lg:px-14 baixo:py-5">
        {/* Lado esquerdo */}
        <motion.section
          variants={sequencia}
          initial="oculto"
          animate="visivel"
          className="hidden flex-1 flex-col justify-between self-stretch lg:flex"
        >
          <motion.div variants={item} className="flex items-center gap-3.5">
            <img
              src={logoIcone}
              alt=""
              draggable={false}
              className="h-14 w-auto drop-shadow-[0_0_18px_rgba(45,212,191,0.45)]"
            />
            <div>
              <p className="text-2xl font-bold tracking-tight text-white">
                System
                <span className="bg-linear-to-r from-teal-300 to-emerald-300 bg-clip-text text-transparent">Pharmanip</span>
              </p>
              <p className="mt-0.5 text-[11px] font-semibold tracking-[0.3em] text-slate-300/80">
                GESTÃO MAGISTRAL INTELIGENTE
              </p>
            </div>
          </motion.div>

          <div className="max-w-xl">
            <motion.h2
              variants={item}
              className="text-4xl leading-tight font-bold tracking-tight text-white xl:text-5xl baixo:text-3xl"
            >
              Sua farmácia,{" "}
              <motion.span
                className="bg-linear-to-r from-teal-300 via-emerald-200 to-teal-300 bg-[length:200%_auto] bg-clip-text text-transparent"
                animate={{ backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              >
                organizada
              </motion.span>
              <br />
              da receita à entrega.
            </motion.h2>

            <motion.p variants={item} className="mt-5 text-base leading-relaxed text-slate-300 baixo:mt-3 baixo:text-sm">
              Fórmulas, estoque, orçamentos, notas fiscais e financeiro conectados, atualizando em tempo real para
              toda a equipe.
            </motion.p>

            <motion.div variants={sequencia} className="mt-8 grid grid-cols-2 gap-3 baixo:mt-5">
              {RECURSOS.map(({ icone: Icone, titulo, texto }) => (
                <motion.div
                  key={titulo}
                  variants={item}
                  whileHover={{ y: -4 }}
                  className="group flex items-center gap-3.5 rounded-2xl border border-white/10 bg-slate-950/50 p-4 backdrop-blur-md transition-colors hover:border-teal-400/30 hover:bg-slate-900/60 baixo:p-3"
                >
                  <div className="rounded-xl bg-teal-500/10 p-2.5 transition-colors group-hover:bg-teal-500/20">
                    <Icone className="size-5 text-teal-300" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{titulo}</p>
                    <p className="text-xs text-slate-400">{texto}</p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </motion.section>

        {/* Lado direito: card */}
        <div className="mx-auto w-full max-w-md lg:mx-0">
          {children}

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2 }}
            className="mt-4 text-center text-xs text-slate-500 baixo:mt-2"
          >
            © {new Date().getFullYear()} SystemPharmanip · Dados protegidos · Privacidade · Termos de uso
          </motion.p>
        </div>
      </div>
    </motion.main>
  );
}
