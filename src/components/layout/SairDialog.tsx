import { useState } from "react";
import { AlertDialog } from "radix-ui";
import { LoaderCircle, LogOut } from "lucide-react";
import { toast } from "sonner";
import { sair } from "@/services/auth";

interface SairDialogProps {
  aberto: boolean;
  aoMudar: (aberto: boolean) => void;
}

export default function SairDialog({ aberto, aoMudar }: SairDialogProps) {
  const [saindo, setSaindo] = useState(false);

  async function confirmar() {
    setSaindo(true);
    try {
      await sair();
      toast.success("Você saiu da sua conta. Até logo!");
    } catch {
      toast.error("Não foi possível sair agora.");
      setSaindo(false);
    }
  }

  return (
    <AlertDialog.Root open={aberto} onOpenChange={aoMudar}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 w-[min(400px,92vw)] -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-white/10 bg-slate-900/95 p-7 text-center shadow-2xl backdrop-blur-xl data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
          <div className="mx-auto mb-4 w-fit rounded-2xl bg-rose-500/10 p-3.5">
            <LogOut className="size-7 text-rose-300" />
          </div>
          <AlertDialog.Title className="text-lg font-semibold text-white">Sair do sistema?</AlertDialog.Title>
          <AlertDialog.Description className="mt-1.5 text-sm text-slate-400">
            Você vai precisar entrar de novo com seu e-mail e senha.
          </AlertDialog.Description>
          <div className="mt-6 flex gap-3">
            <AlertDialog.Cancel className="h-11 flex-1 rounded-xl border border-white/10 bg-white/5 text-sm font-medium text-slate-200 transition hover:bg-white/10">
              Cancelar
            </AlertDialog.Cancel>
            <button
              type="button"
              onClick={() => void confirmar()}
              disabled={saindo}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-rose-500 text-sm font-semibold text-white transition hover:bg-rose-400 disabled:opacity-60"
            >
              {saindo && <LoaderCircle className="size-4 animate-spin" />}
              Sair
            </button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
