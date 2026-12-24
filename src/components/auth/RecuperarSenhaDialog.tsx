import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog } from "radix-ui";
import { motion } from "motion/react";
import { CircleCheck, KeyRound, LoaderCircle, Mail, X } from "lucide-react";
import { toast } from "sonner";
import CampoTexto from "@/components/auth/CampoTexto";
import { recuperarSenhaSchema, type RecuperarSenhaDados } from "@/schemas/auth";
import { enviarRecuperacaoSenha, traduzirErroAuth } from "@/services/auth";
import { FirebaseError } from "firebase/app";

interface RecuperarSenhaDialogProps {
  aberto: boolean;
  aoMudar: (aberto: boolean) => void;
  emailInicial: string;
}

export default function RecuperarSenhaDialog({ aberto, aoMudar, emailInicial }: RecuperarSenhaDialogProps) {
  const [enviadoPara, setEnviadoPara] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RecuperarSenhaDados>({
    resolver: zodResolver(recuperarSenhaSchema),
    values: { email: emailInicial },
    mode: "onTouched",
  });

  function mudar(abrir: boolean) {
    if (!abrir) setEnviadoPara(null);
    aoMudar(abrir);
  }

  async function enviar(dados: RecuperarSenhaDados) {
    try {
      await enviarRecuperacaoSenha(dados.email);
      setEnviadoPara(dados.email);
    } catch (e) {
      // Por segurança, não revelamos se o e-mail existe ou não
      if (e instanceof FirebaseError && e.code === "auth/user-not-found") {
        setEnviadoPara(dados.email);
        return;
      }
      toast.error(traduzirErroAuth(e));
    }
  }

  return (
    <Dialog.Root open={aberto} onOpenChange={mudar}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />

        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[min(440px,92vw)] -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-white/10 bg-slate-900/95 p-8 shadow-2xl shadow-black/50 backdrop-blur-xl data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
          <Dialog.Close className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white">
            <X className="size-4.5" />
            <span className="sr-only">Fechar</span>
          </Dialog.Close>

          {enviadoPara ? (
            <div className="flex flex-col items-center text-center">
              <motion.div
                initial={{ scale: 0, rotate: -90 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 14 }}
                className="mb-5 rounded-full bg-emerald-500/15 p-4"
              >
                <CircleCheck className="size-10 text-emerald-400" />
              </motion.div>

              <Dialog.Title className="text-xl font-semibold text-white">Verifique seu e-mail</Dialog.Title>
              <Dialog.Description className="mt-2 text-sm leading-relaxed text-slate-400">
                Se <span className="font-medium text-slate-200">{enviadoPara}</span> estiver cadastrado, você vai
                receber um link para criar uma nova senha. Confira também a caixa de spam.
              </Dialog.Description>

              <button
                type="button"
                onClick={() => mudar(false)}
                className="mt-7 h-11 w-full rounded-xl bg-white/10 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                Voltar ao login
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(enviar)} noValidate>
              <div className="mb-6 flex flex-col items-center text-center">
                <div className="mb-4 rounded-2xl bg-teal-500/15 p-3.5">
                  <KeyRound className="size-7 text-teal-300" />
                </div>
                <Dialog.Title className="text-xl font-semibold text-white">Esqueceu sua senha?</Dialog.Title>
                <Dialog.Description className="mt-2 text-sm text-slate-400">
                  Digite seu e-mail e enviaremos um link para você criar uma nova senha.
                </Dialog.Description>
              </div>

              <CampoTexto
                id="email-recuperar"
                rotulo="E-mail"
                icone={Mail}
                type="email"
                autoComplete="email"
                placeholder="seu@email.com"
                erro={errors.email?.message}
                {...register("email")}
              />

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-teal-500 to-emerald-500 text-sm font-semibold text-slate-950 shadow-lg shadow-teal-500/25 transition hover:brightness-110 disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircle className="size-4.5 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  "Enviar link"
                )}
              </button>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
