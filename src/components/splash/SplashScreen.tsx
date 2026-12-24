import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import NumberFlow from "@number-flow/react";
import { getVersion } from "@tauri-apps/api/app";
import { cn } from "@/lib/utils";
import imgSplash from "@/assets/images/splash/ImgSplashScreen.png";
import logo from "@/assets/images/marca/Logo.png";

/** Quanto tempo a logo fica sozinha na tela */
const DURACAO_LOGO_MS = 5000;
/** Quanto tempo leva o carregamento */
const DURACAO_PROGRESSO_MS = 5000;

const ETAPAS = [
  { ate: 20, texto: "Iniciando o sistema" },
  { ate: 45, texto: "Carregando módulos" },
  { ate: 70, texto: "Conectando ao banco de dados" },
  { ate: 95, texto: "Preparando suas fórmulas" },
  { ate: 100, texto: "Tudo pronto" },
];

const TAMANHOS = ["size-1", "size-1.5", "size-2"];

const PARTICULAS = Array.from({ length: 26 }, (_, i) => ({
  id: i,
  left: `${(i * 37 + 7) % 100}%`,
  top: `${(i * 53 + 11) % 100}%`,
  tamanho: TAMANHOS[i % TAMANHOS.length],
  duracao: 4 + (i % 5),
  atraso: (i % 7) * 0.35,
}));

// ─── Hélice de DNA ───────────────────────────────────────────────
const COLUNAS_DNA = 40;
const VOLTAS_DNA = 2;
const AMPLITUDE = 18;
const PASSOS = 8;

const arred = (n: number) => Math.round(n * 100) / 100;

/** Cada coluna tem dois pontos que giram em volta um do outro, com uma ligação no meio */
const DNA = Array.from({ length: COLUNAS_DNA }, (_, i) => {
  const fase = (i / COLUNAS_DNA) * VOLTAS_DNA * Math.PI * 2;
  const angulos = Array.from({ length: PASSOS + 1 }, (_, k) => (k / PASSOS) * Math.PI * 2 + fase);
  return {
    id: i,
    limite: ((i + 1) / COLUNAS_DNA) * 100,
    yCima: angulos.map((a) => arred(AMPLITUDE * Math.sin(a))),
    yBaixo: angulos.map((a) => arred(-AMPLITUDE * Math.sin(a))),
    escalaCima: angulos.map((a) => arred(0.7 + 0.3 * Math.cos(a))),
    escalaBaixo: angulos.map((a) => arred(0.7 - 0.3 * Math.cos(a))),
    ligacao: angulos.map((a) => arred(Math.abs(Math.sin(a)))),
  };
});

const GIRO = { duration: 2.6, repeat: Infinity, ease: "linear" } as const;

interface SplashScreenProps {
  onFinish: () => void;
}

export default function SplashScreen({ onFinish }: SplashScreenProps) {
  const [fase, setFase] = useState<"logo" | "cena">("logo");
  const [progresso, setProgresso] = useState(0);
  const [saindo, setSaindo] = useState(false);
  const [versao, setVersao] = useState("");

  useEffect(() => {
    getVersion()
      .then(setVersao)
      .catch(() => setVersao(""));
  }, []);

  // Logo sozinha → cena
  useEffect(() => {
    const timer = setTimeout(() => setFase("cena"), DURACAO_LOGO_MS);
    return () => clearTimeout(timer);
  }, []);

  // Progresso suave
  useEffect(() => {
    if (fase !== "cena") return;

    const inicio = performance.now() + 700; // espera a cena entrar
    let frame = 0;

    const animar = (agora: number) => {
      const t = Math.min(Math.max((agora - inicio) / DURACAO_PROGRESSO_MS, 0), 1);
      const suave = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      setProgresso(Math.round(suave * 100));
      if (t < 1) frame = requestAnimationFrame(animar);
    };

    frame = requestAnimationFrame(animar);
    return () => cancelAnimationFrame(frame);
  }, [fase]);

  // 100% → saída
  useEffect(() => {
    if (progresso < 100) return;
    const timer = setTimeout(() => setSaindo(true), 700);
    return () => clearTimeout(timer);
  }, [progresso]);

  const etapa = ETAPAS.find((e) => progresso <= e.ate) ?? ETAPAS[ETAPAS.length - 1];

  return (
    <motion.div
      className="fixed inset-0 select-none"
      animate={saindo ? { opacity: 0, scale: 0.96, filter: "blur(8px)" } : { opacity: 1 }}
      transition={{ duration: 0.5, ease: "easeInOut" }}
      onAnimationComplete={() => {
        if (saindo) onFinish();
      }}
    >
      <AnimatePresence mode="wait">
        {fase === "logo" ? (
          /* ───────────── LOGO SOZINHA (como um PNG solto na tela) ───────────── */
          <motion.div
            key="logo"
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0, scale: 0.85, filter: "blur(12px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 1.08, filter: "blur(12px)" }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Flutuando de leve */}
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            >
              {/* Brilho que segue o contorno da logo */}
              <motion.img
                src={logo}
                alt="SystemPharmanip"
                draggable={false}
                className="w-96"
                animate={{
                  filter: [
                    "drop-shadow(0 0 0px rgba(45,212,191,0))",
                    "drop-shadow(0 0 28px rgba(45,212,191,0.65))",
                    "drop-shadow(0 0 0px rgba(45,212,191,0))",
                  ],
                }}
                transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
              />
            </motion.div>
          </motion.div>
        ) : (
          /* ───────────── CENA ───────────── */
          <motion.div
            key="cena"
            className="absolute inset-0 overflow-hidden rounded-2xl border border-white/10 bg-slate-950"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Imagem entrando com zoom e foco */}
            <motion.img
              src={imgSplash}
              alt=""
              draggable={false}
              className="absolute inset-0 size-full object-cover"
              initial={{ scale: 1.25, filter: "blur(16px)" }}
              animate={{ scale: 1.02, filter: "blur(0px)" }}
              transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }}
            />

            {/* Vinheta e escurecimento embaixo */}
            <div className="absolute inset-0 bg-radial from-transparent via-transparent to-slate-950/70" />
            <div className="absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-slate-950 via-slate-950/85 to-transparent" />

            {/* Feixe de luz */}
            <motion.div
              className="absolute inset-y-0 w-1/4 -skew-x-12 bg-linear-to-r from-transparent via-white/15 to-transparent"
              initial={{ x: "-200%" }}
              animate={{ x: "600%" }}
              transition={{ duration: 2.4, delay: 0.9, ease: "easeInOut" }}
            />

            {/* Partículas */}
            {PARTICULAS.map((p) => (
              <motion.span
                key={p.id}
                className={cn(
                  "absolute rounded-full bg-teal-300 shadow-[0_0_10px_rgba(94,234,212,0.9)]",
                  p.tamanho,
                )}
                initial={{ left: p.left, top: p.top, opacity: 0 }}
                animate={{ y: [0, -50, 0], opacity: [0, 1, 0] }}
                transition={{ duration: p.duracao, delay: p.atraso, repeat: Infinity, ease: "easeInOut" }}
              />
            ))}

            {/* ───── Progresso: hélice de DNA ───── */}
            <motion.div
              className="absolute inset-x-0 bottom-8 flex flex-col items-center gap-1"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.6, ease: "easeOut" }}
            >
              {/* Etapa + porcentagem */}
              <div className="flex w-[min(600px,84vw)] items-end justify-between">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={etapa.texto}
                    className="text-sm font-medium tracking-wide text-teal-50/90"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.25 }}
                  >
                    {etapa.texto}
                  </motion.span>
                </AnimatePresence>

                <NumberFlow
                  value={progresso}
                  suffix="%"
                  className="text-3xl font-bold text-teal-300 tabular-nums drop-shadow-[0_0_10px_rgba(45,212,191,0.8)]"
                />
              </div>

              {/* Hélice */}
              <div className="flex h-14 w-[min(600px,84vw)] items-center justify-between">
                {DNA.map((c) => {
                  const ativo = progresso >= c.limite;
                  return (
                    <div key={c.id} className="relative flex h-full w-1.5 items-center justify-center">
                      {/* Ligação entre as fitas */}
                      <motion.span
                        className={cn(
                          "absolute h-9 w-px transition-colors duration-300",
                          ativo ? "bg-teal-300/60" : "bg-white/10",
                        )}
                        animate={{ scaleY: c.ligacao }}
                        transition={GIRO}
                      />
                      {/* Fita de cima */}
                      <motion.span
                        className={cn(
                          "absolute size-1.5 rounded-full transition-colors duration-300",
                          ativo ? "bg-teal-300 shadow-[0_0_8px_rgba(94,234,212,0.95)]" : "bg-slate-500/50",
                        )}
                        animate={{ y: c.yCima, scale: c.escalaCima }}
                        transition={GIRO}
                      />
                      {/* Fita de baixo */}
                      <motion.span
                        className={cn(
                          "absolute size-1.5 rounded-full transition-colors duration-300",
                          ativo ? "bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.95)]" : "bg-slate-500/50",
                        )}
                        animate={{ y: c.yBaixo, scale: c.escalaBaixo }}
                        transition={GIRO}
                      />
                    </div>
                  );
                })}
              </div>
            </motion.div>

            {/* Rodapé */}
            <motion.div
              className="absolute inset-x-5 bottom-2 flex justify-between text-[11px] text-slate-400"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
            >
              <span>© {new Date().getFullYear()} SystemPharmanip</span>
              {versao && <span>Versão {versao}</span>}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
