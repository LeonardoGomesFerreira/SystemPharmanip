import { Toaster } from "sonner";
import { CircleCheck, CircleX, Info, LoaderCircle, TriangleAlert } from "lucide-react";

/** Notificações do sistema inteiro, no visual do SystemPharmanip */
export default function Notificacoes() {
  return (
    <Toaster
      position="top-right"
      theme="dark"
      offset={20}
      gap={10}
      visibleToasts={4}
      icons={{
        success: <CircleCheck className="size-5 text-emerald-400" />,
        error: <CircleX className="size-5 text-rose-400" />,
        warning: <TriangleAlert className="size-5 text-amber-300" />,
        info: <Info className="size-5 text-teal-300" />,
        loading: <LoaderCircle className="size-5 animate-spin text-teal-300" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-[400px] items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/95 p-4 font-sans shadow-2xl shadow-black/50 backdrop-blur-xl",
          icon: "shrink-0",
          content: "min-w-0 flex-1",
          title: "text-sm leading-snug font-semibold text-white",
          description: "mt-0.5 text-xs leading-relaxed text-slate-400",
          actionButton:
            "ml-1 shrink-0 self-center rounded-lg border border-teal-400/40 bg-teal-400/5 px-3 py-1.5 text-xs font-semibold text-teal-300 transition hover:bg-teal-400/15",
          cancelButton:
            "ml-1 shrink-0 self-center rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10",
          success: "border-emerald-400/25",
          error: "border-rose-400/30",
          warning: "border-amber-400/30",
          info: "border-teal-400/25",
        },
      }}
    />
  );
}
