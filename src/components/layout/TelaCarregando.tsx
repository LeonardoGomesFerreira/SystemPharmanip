import { motion } from "motion/react";

export default function TelaCarregando({ texto }: { texto?: string }) {
  return (
    <motion.div
      className="flex h-screen flex-col items-center justify-center gap-4 bg-slate-950"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="size-10 animate-spin rounded-full border-2 border-teal-400/20 border-t-teal-400" />
      {texto && <p className="text-sm text-slate-400">{texto}</p>}
    </motion.div>
  );
}
