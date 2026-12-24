import type { ReactNode } from "react";
import { motion, useAnimationControls, type Variants } from "motion/react";

export const sequenciaCard: Variants = {
  oculto: {},
  visivel: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } },
};

export const itemCard: Variants = {
  oculto: { opacity: 0, y: 16 },
  visivel: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
};

/** Faz o card tremer quando algo dá errado */
export function useTremor() {
  const controles = useAnimationControls();
  const tremer = () => {
    void controles.start({ x: [0, -10, 10, -7, 7, -3, 3, 0], transition: { duration: 0.5 } });
  };
  return { controles, tremer };
}

interface CardAuthProps {
  children: ReactNode;
  tremor: ReturnType<typeof useAnimationControls>;
  /** Direção da entrada: 1 = vem da direita, -1 = vem da esquerda */
  direcao?: 1 | -1;
}

/** Card de vidro com borda de luz girando, usado no login e no cadastro */
export default function CardAuth({ children, tremor, direcao = 1 }: CardAuthProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 50 * direcao, scale: 0.97 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: -50 * direcao, scale: 0.97 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      <motion.div animate={tremor} className="relative">
        <div className="absolute -inset-px overflow-hidden rounded-3xl">
          <motion.div
            className="absolute -inset-[60%] bg-conic from-transparent via-teal-300/50 to-transparent"
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
          />
        </div>

        <motion.div
          variants={sequenciaCard}
          initial="oculto"
          animate="visivel"
          className="relative rounded-3xl border border-white/10 bg-slate-950/85 p-8 shadow-2xl shadow-black/60 backdrop-blur-2xl sm:p-9 baixo:px-7 baixo:py-5"
        >
          {children}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
