import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Tooltip } from "radix-ui";
import { toast } from "sonner";
import { Cloud, CloudOff, RefreshCw } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useOnline } from "@/hooks/useOnline";
import { useSincronizacaoStore } from "@/stores/useSincronizacaoStore";
import { esperarSincronizacao } from "@/services/offline";
import { cn } from "@/lib/utils";

type Estado = "online" | "sincronizando" | "offline";

const VISUAL: Record<Estado, { texto: string; classe: string; ponto: string; icone: typeof Cloud }> = {
  online: {
    texto: "Online",
    classe: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    ponto: "bg-emerald-400",
    icone: Cloud,
  },
  sincronizando: {
    texto: "Sincronizando",
    classe: "border-teal-400/30 bg-teal-400/10 text-teal-200",
    ponto: "bg-teal-300",
    icone: RefreshCw,
  },
  offline: {
    texto: "Offline",
    classe: "border-amber-400/30 bg-amber-400/10 text-amber-300",
    ponto: "bg-amber-400",
    icone: CloudOff,
  },
};

/** Indicador de internet + sincronização com a nuvem (com avisos quando cai ou volta) */
export default function StatusConexao() {
  const online = useOnline();
  const pendentes = useSincronizacaoStore((s) => s.pendentes);
  const ultima = useSincronizacaoStore((s) => s.ultimaSincronizacao);
  const anterior = useRef(online);

  // Avisa quando a internet cai ou volta, e confirma quando tudo foi para a nuvem
  useEffect(() => {
    if (anterior.current === online) return;
    anterior.current = online;

    if (!online) {
      toast.warning("Você está sem internet", {
        description: "Pode continuar trabalhando: tudo fica salvo neste computador e vai para a nuvem quando a conexão voltar.",
        duration: 6000,
      });
      return;
    }

    const aviso = toast.loading("Internet de volta", { description: "Enviando suas alterações para a nuvem..." });
    esperarSincronizacao()
      .then(() =>
        toast.success("Tudo salvo na nuvem", {
          id: aviso,
          description: "Seus dados estão sincronizados em todos os computadores.",
          duration: 4000,
        }),
      )
      .catch(() =>
        toast.error("Não foi possível sincronizar agora", {
          id: aviso,
          description: "Vamos tentar de novo automaticamente.",
        }),
      );
  }, [online]);

  const estado: Estado = !online ? "offline" : pendentes > 0 ? "sincronizando" : "online";
  const visual = VISUAL[estado];
  const Icone = visual.icone;

  const detalhe =
    estado === "offline"
      ? pendentes > 0
        ? pendentes + (pendentes === 1 ? " alteração salva" : " alterações salvas") + " neste computador, aguardando a internet."
        : "Modo offline: o que você fizer fica salvo neste computador."
      : estado === "sincronizando"
        ? "Enviando " + pendentes + (pendentes === 1 ? " alteração" : " alterações") + " para a nuvem..."
        : ultima
          ? "Tudo sincronizado. Última atualização " + formatDistanceToNow(ultima, { addSuffix: true, locale: ptBR }) + "."
          : "Conectado e sincronizado com a nuvem.";

  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <motion.div
          layout
          className={cn("flex cursor-default items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium", visual.classe)}
        >
          <span className="relative flex size-2">
            {estado !== "offline" && (
              <span className={cn("absolute inline-flex size-full animate-ping rounded-full opacity-60", visual.ponto)} />
            )}
            <span className={cn("relative inline-flex size-2 rounded-full", visual.ponto)} />
          </span>
          <Icone className={cn("size-3.5", estado === "sincronizando" && "animate-spin")} />
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={estado}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
            >
              {visual.texto}
              {estado === "offline" && pendentes > 0 && " · " + pendentes}
            </motion.span>
          </AnimatePresence>
        </motion.div>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="bottom"
          sideOffset={8}
          className="z-50 max-w-64 rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-xs leading-relaxed text-slate-200 shadow-xl"
        >
          {detalhe}
          <Tooltip.Arrow className="fill-slate-900" />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
