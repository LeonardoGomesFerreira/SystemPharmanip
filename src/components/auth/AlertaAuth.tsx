import { motion } from "motion/react";
import { TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

interface AlertaAuthProps {
  tipo: "erro" | "aviso";
  children: React.ReactNode;
}

export default function AlertaAuth({ tipo, children }: AlertaAuthProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "mb-4 flex gap-3 rounded-xl border p-3.5 text-sm leading-relaxed baixo:mb-3 baixo:p-3",
        tipo === "erro"
          ? "border-rose-400/30 bg-rose-500/10 text-rose-200"
          : "border-amber-400/30 bg-amber-400/10 text-xs text-amber-200",
      )}
    >
      <TriangleAlert className={cn("mt-0.5 size-4.5 shrink-0", tipo === "erro" ? "text-rose-300" : "text-amber-300")} />
      <span>{children}</span>
    </motion.div>
  );
}
