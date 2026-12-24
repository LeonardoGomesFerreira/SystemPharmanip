import { useEffect, useState, type KeyboardEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "motion/react";
import { ArrowRight, Eye, EyeOff, LoaderCircle, Lock, Mail, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import CardAuth, { itemCard, useTremor } from "@/components/auth/CardAuth";
import AlertaAuth from "@/components/auth/AlertaAuth";
import CampoTexto from "@/components/auth/CampoTexto";
import BotaoSocial, { IconeFacebook, IconeGoogle } from "@/components/auth/BotaoSocial";
import RecuperarSenhaDialog from "@/components/auth/RecuperarSenhaDialog";
import { loginSchema, type LoginDados } from "@/schemas/auth";
import { entrarComEmail, entrarComFacebook, entrarComGoogle, foiCancelado, traduzirErroAuth } from "@/services/auth";
import { cancelarLoginNavegador } from "@/services/loginNavegador";
import IconeLoginNavegador from "@/components/auth/AvisoLoginNavegador";
import { isTauri } from "@tauri-apps/api/core";
import { firebaseConfigurado } from "@/services/firebase";
import { FirebaseError } from "firebase/app";
import { useSaudacao } from "@/hooks/useSaudacao";
import logoComEscrita from "@/assets/images/marca/LogoComEscrita.png";

type Provedor = "google" | "facebook";

/** Depois de 5 senhas erradas seguidas, o login trava por 30 segundos */
const MAX_TENTATIVAS = 5;
const ESPERA_MS = 30_000;
const ERROS_DE_SENHA = ["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found"];

interface LoginCardProps {
  aoCriarConta: () => void;
}

export default function LoginCard({ aoCriarConta }: LoginCardProps) {
  const saudacao = useSaudacao();
  const { controles, tremer } = useTremor();
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [capsLigado, setCapsLigado] = useState(false);
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [provedorCarregando, setProvedorCarregando] = useState<Provedor | null>(null);
  const [recuperarAberto, setRecuperarAberto] = useState(false);
  const [falhas, setFalhas] = useState(0);
  const [bloqueadoAte, setBloqueadoAte] = useState<number | null>(null);
  const [agora, setAgora] = useState(() => Date.now());

  // Contagem regressiva do bloqueio
  useEffect(() => {
    if (!bloqueadoAte) return;
    const timer = setInterval(() => {
      const instante = Date.now();
      setAgora(instante);
      if (instante >= bloqueadoAte) {
        setBloqueadoAte(null);
        setFalhas(0);
        setErroGeral(null);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [bloqueadoAte]);

  const segundosRestantes = bloqueadoAte ? Math.max(0, Math.ceil((bloqueadoAte - agora) / 1000)) : 0;
  const bloqueado = segundosRestantes > 0;

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<LoginDados>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", senha: "", lembrar: true },
    mode: "onTouched",
  });

  const ocupado = isSubmitting || provedorCarregando !== null;
  const desativado = ocupado || bloqueado || !firebaseConfigurado;

  function verificarCaps(e: KeyboardEvent<HTMLInputElement>) {
    setCapsLigado(e.getModifierState("CapsLock"));
  }

  async function entrar(dados: LoginDados) {
    setErroGeral(null);
    if (bloqueado) return;
    try {
      await entrarComEmail(dados.email, dados.senha, dados.lembrar);
      setFalhas(0);
      toast.success("Bem-vindo de volta!");
    } catch (e) {
      tremer();
      if (e instanceof FirebaseError && ERROS_DE_SENHA.includes(e.code)) {
        const total = falhas + 1;
        setFalhas(total);
        if (total >= MAX_TENTATIVAS) {
          const instante = Date.now();
          setAgora(instante);
          setBloqueadoAte(instante + ESPERA_MS);
          setErroGeral("Muitas tentativas erradas. Por segurança, aguarde 30 segundos ou use \"Esqueci minha senha\".");
          return;
        }
        const restam = MAX_TENTATIVAS - total;
        setErroGeral(
          "E-mail ou senha incorretos." +
            (restam <= 2 ? " Restam " + restam + (restam === 1 ? " tentativa." : " tentativas.") : ""),
        );
        return;
      }
      setErroGeral(traduzirErroAuth(e));
    }
  }

  async function entrarSocial(provedor: Provedor) {
    setErroGeral(null);
    setProvedorCarregando(provedor);
    // No desktop o login continua no navegador: avisa e deixa cancelar
    const aviso = isTauri()
      ? toast("Continue o login no navegador", {
          description: "Escolha sua conta e volte para cá.",
          icon: <IconeLoginNavegador provedor={provedor} />,
          duration: Infinity,
          action: { label: "Cancelar", onClick: () => cancelarLoginNavegador() },
        })
      : undefined;
    try {
      await (provedor === "google" ? entrarComGoogle() : entrarComFacebook());
      if (aviso !== undefined) toast.dismiss(aviso);
      toast.success("Bem-vindo!");
    } catch (e) {
      if (!foiCancelado(e)) {
        setErroGeral(traduzirErroAuth(e));
        tremer();
      }
    } finally {
      if (aviso !== undefined) toast.dismiss(aviso);
      setProvedorCarregando(null);
    }
  }

  return (
    <>
      <CardAuth tremor={controles} direcao={-1}>
        <motion.div variants={itemCard} className="-mt-2 mb-3 flex justify-center baixo:-mt-1 baixo:mb-2">
          <img
            src={logoComEscrita}
            alt="SystemPharmanip"
            draggable={false}
            className="h-24 w-auto object-contain drop-shadow-[0_0_24px_rgba(45,212,191,0.35)] baixo:h-18"
          />
        </motion.div>

        <motion.div variants={itemCard} className="mb-5 baixo:mb-3">
          <p className="text-[11px] font-bold tracking-[0.25em] text-teal-300">{saudacao.toUpperCase()}</p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white">Bem-vindo de volta</h1>
          <p className="mt-1 text-sm text-slate-400">Entre para acessar a sua farmácia.</p>
        </motion.div>

        {!firebaseConfigurado && (
          <AlertaAuth tipo="aviso">
            O Firebase ainda não está configurado. Copie o <b>.env.example</b> para <b>.env</b>, preencha com os
            dados do seu projeto e reinicie o app.
          </AlertaAuth>
        )}
        {erroGeral && (
          <AlertaAuth key={erroGeral} tipo="erro">
            {erroGeral}
          </AlertaAuth>
        )}

        <form onSubmit={handleSubmit(entrar)} noValidate className="space-y-3.5 baixo:space-y-2.5">
          <motion.div variants={itemCard}>
            <CampoTexto
              id="email"
              rotulo="E-mail"
              icone={Mail}
              type="email"
              autoComplete="email"
              autoFocus
              placeholder="voce@farmacia.com.br"
              maxLength={254}
              erro={errors.email?.message}
              {...register("email")}
            />
          </motion.div>

          <motion.div variants={itemCard}>
            <CampoTexto
              id="senha"
              rotulo="Senha"
              icone={Lock}
              type={mostrarSenha ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Sua senha"
              erro={errors.senha?.message}
              onKeyDown={verificarCaps}
              onKeyUp={verificarCaps}
              direita={
                <button
                  type="button"
                  onClick={() => setMostrarSenha((v) => !v)}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
                  aria-label={mostrarSenha ? "Esconder senha" : "Mostrar senha"}
                >
                  {mostrarSenha ? <Eye className="size-4.5" /> : <EyeOff className="size-4.5" />}
                </button>
              }
              {...register("senha")}
            />
            {capsLigado && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-1.5 flex items-center gap-1.5 pl-1 text-xs text-amber-300"
              >
                <TriangleAlert className="size-3.5" />
                Caps Lock está ligado
              </motion.p>
            )}
          </motion.div>

          <motion.div variants={itemCard} className="flex items-center justify-between pt-1">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-300 select-none">
              <input type="checkbox" className="peer sr-only" {...register("lembrar")} />
              <span className="flex size-4.5 items-center justify-center rounded-md border border-white/20 bg-white/5 transition peer-checked:border-teal-400 peer-checked:bg-teal-400 peer-focus-visible:ring-4 peer-focus-visible:ring-teal-400/20 [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100">
                <svg viewBox="0 0 12 12" className="size-3 text-slate-950 transition-opacity" aria-hidden="true">
                  <path
                    d="M2.5 6.5l2.2 2.2 4.8-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              Manter conectado
            </label>

            <button
              type="button"
              onClick={() => setRecuperarAberto(true)}
              className="text-sm font-medium text-teal-300 transition hover:text-teal-200 hover:underline"
            >
              Esqueci minha senha
            </button>
          </motion.div>

          <motion.div variants={itemCard} className="pt-2">
            <button
              type="submit"
              disabled={desativado}
              className="group relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-linear-to-r from-teal-400 via-emerald-400 to-teal-300 font-semibold text-slate-950 shadow-lg shadow-teal-500/30 transition-all duration-300 hover:shadow-xl hover:shadow-teal-400/40 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 baixo:h-10"
            >
              <span className="absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-white/40 transition-all duration-700 group-hover:left-full" />
              {bloqueado ? (
                <>
                  <Lock className="size-5" />
                  Aguarde {segundosRestantes}s
                </>
              ) : isSubmitting ? (
                <>
                  <LoaderCircle className="size-5 animate-spin" />
                  Entrando...
                </>
              ) : (
                <>
                  Entrar
                  <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
                </>
              )}
            </button>
          </motion.div>
        </form>

        <motion.div variants={itemCard} className="my-5 flex items-center gap-4 baixo:my-3">
          <span className="h-px flex-1 bg-linear-to-r from-transparent to-white/15" />
          <span className="text-xs text-slate-500">ou continue com</span>
          <span className="h-px flex-1 bg-linear-to-l from-transparent to-white/15" />
        </motion.div>

        <motion.div variants={itemCard} className="grid grid-cols-2 gap-3">
          <BotaoSocial
            rotulo="Google"
            icone={<IconeGoogle />}
            carregando={provedorCarregando === "google"}
            desativado={desativado}
            onClick={() => void entrarSocial("google")}
          />
          <BotaoSocial
            rotulo="Facebook"
            icone={<IconeFacebook />}
            carregando={provedorCarregando === "facebook"}
            desativado={desativado}
            onClick={() => void entrarSocial("facebook")}
          />
        </motion.div>

        <motion.p variants={itemCard} className="mt-5 text-center text-sm text-slate-400 baixo:mt-3">
          Ainda não tem conta?{" "}
          <button
            type="button"
            onClick={aoCriarConta}
            className="font-semibold text-teal-300 transition hover:text-teal-200 hover:underline"
          >
            Criar conta grátis
          </button>
        </motion.p>
      </CardAuth>

      <RecuperarSenhaDialog aberto={recuperarAberto} aoMudar={setRecuperarAberto} emailInicial={watch("email")} />
    </>
  );
}
