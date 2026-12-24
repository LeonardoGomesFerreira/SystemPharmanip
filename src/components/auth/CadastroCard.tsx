import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "motion/react";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Eye,
  EyeOff,
  FileBadge,
  LoaderCircle,
  Lock,
  Mail,
  Phone,
  Sparkles,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { FirebaseError } from "firebase/app";
import CardAuth, { itemCard, useTremor } from "@/components/auth/CardAuth";
import AlertaAuth from "@/components/auth/AlertaAuth";
import CampoTexto from "@/components/auth/CampoTexto";
import ForcaSenha from "@/components/auth/ForcaSenha";
import { CAMPOS_ETAPA_1, cadastroSchema, type CadastroDados } from "@/schemas/auth";
import { criarConta, traduzirErroAuth } from "@/services/auth";
import { firebaseConfigurado } from "@/services/firebase";
import { formatarCnpj, formatarTelefone } from "@/lib/validacoes";
import { cn } from "@/lib/utils";

const ETAPAS = ["Seus dados", "Sua farmácia"];

interface CadastroCardProps {
  aoEntrar: () => void;
}

export default function CadastroCard({ aoEntrar }: CadastroCardProps) {
  const { controles, tremer } = useTremor();
  const [etapa, setEtapa] = useState<1 | 2>(1);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    trigger,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CadastroDados>({
    resolver: zodResolver(cadastroSchema),
    defaultValues: { nome: "", email: "", telefone: "", senha: "", confirmar: "", farmacia: "", cnpj: "", termos: false },
    mode: "onTouched",
  });

  async function continuar() {
    setErroGeral(null);
    const ok = await trigger([...CAMPOS_ETAPA_1]);
    if (ok) setEtapa(2);
    else tremer();
  }

  async function cadastrar(dados: CadastroDados) {
    setErroGeral(null);
    try {
      await criarConta(dados);
      void confetti({
        particleCount: 140,
        spread: 90,
        origin: { y: 0.6 },
        colors: ["#2dd4bf", "#34d399", "#5eead4", "#a7f3d0", "#ffffff"],
      });
      toast.success("Conta criada! Bem-vindo ao SystemPharmanip.", {
        description: "Enviamos um e-mail para você confirmar seu endereço.",
      });
    } catch (e) {
      if (e instanceof FirebaseError && e.code === "auth/email-already-in-use") {
        setEtapa(1);
        setError("email", { message: "Já existe uma conta com este e-mail." });
        tremer();
        return;
      }
      setErroGeral(traduzirErroAuth(e));
      tremer();
    }
  }

  function aoErroValidacao() {
    // Se o erro estiver na etapa 1 (ex.: e-mail), volta para ela
    if (CAMPOS_ETAPA_1.some((campo) => errors[campo])) setEtapa(1);
    tremer();
  }

  const botaoOlho = (
    <button
      type="button"
      onClick={() => setMostrarSenha((v) => !v)}
      className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
      aria-label={mostrarSenha ? "Esconder senha" : "Mostrar senha"}
    >
      {mostrarSenha ? <Eye className="size-4.5" /> : <EyeOff className="size-4.5" />}
    </button>
  );

  return (
    <CardAuth tremor={controles}>
      {/* Cabeçalho */}
      <motion.div variants={itemCard} className="mb-4 baixo:mb-3">
        <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.25em] text-teal-300">
          <Sparkles className="size-3.5" />
          CRIAR CONTA GRÁTIS
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white">Comece agora</h1>
        <p className="mt-1 text-sm text-slate-400">Cadastre-se e organize sua farmácia em minutos.</p>
      </motion.div>

      {/* Etapas */}
      <motion.div variants={itemCard} className="mb-5 flex items-center gap-3 baixo:mb-3">
        {ETAPAS.map((nome, i) => {
          const numero = i + 1;
          const feita = etapa > numero;
          const atual = etapa === numero;
          return (
            <div key={nome} className="flex flex-1 items-center gap-2.5">
              <motion.div
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition-colors",
                  feita && "border-teal-400 bg-teal-400 text-slate-950",
                  atual && "border-teal-400 bg-teal-400/15 text-teal-200 shadow-[0_0_14px_rgba(45,212,191,0.5)]",
                  !feita && !atual && "border-white/15 text-slate-500",
                )}
                animate={{ scale: atual ? 1.08 : 1 }}
              >
                {feita ? <Check className="size-4" /> : numero}
              </motion.div>
              <span className={cn("text-xs font-medium", atual || feita ? "text-slate-200" : "text-slate-500")}>
                {nome}
              </span>
              {numero < ETAPAS.length && (
                <div className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    className="h-full bg-linear-to-r from-teal-400 to-emerald-400"
                    animate={{ width: etapa > numero ? "100%" : "0%" }}
                    transition={{ duration: 0.4 }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </motion.div>

      {!firebaseConfigurado && (
        <AlertaAuth tipo="aviso">O Firebase ainda não está configurado. Preencha o arquivo .env.</AlertaAuth>
      )}
      {erroGeral && (
        <AlertaAuth key={erroGeral} tipo="erro">
          {erroGeral}
        </AlertaAuth>
      )}

      <form onSubmit={handleSubmit(cadastrar, aoErroValidacao)} noValidate>
        <AnimatePresence mode="wait" initial={false}>
          {etapa === 1 ? (
            <motion.div
              key="etapa1"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.25 }}
              className="space-y-3 baixo:space-y-2"
            >
              <CampoTexto
                id="nome"
                rotulo="Nome completo"
                icone={User}
                autoComplete="name"
                maxLength={80}
                autoFocus
                placeholder="Seu nome e sobrenome"
                erro={errors.nome?.message}
                {...register("nome")}
              />
              <CampoTexto
                id="email-cadastro"
                rotulo="E-mail"
                icone={Mail}
                type="email"
                autoComplete="email"
                placeholder="voce@farmacia.com.br"
                maxLength={254}
                erro={errors.email?.message}
                {...register("email")}
              />
              <Controller
                name="telefone"
                control={control}
                render={({ field, fieldState }) => (
                  <CampoTexto
                    id="telefone"
                    rotulo="Telefone / WhatsApp"
                    icone={Phone}
                    inputMode="numeric"
                    autoComplete="tel"
                    placeholder="(00) 00000-0000"
                    erro={fieldState.error?.message}
                    name={field.name}
                    ref={field.ref}
                    value={field.value}
                    onBlur={field.onBlur}
                    onChange={(e) => field.onChange(formatarTelefone(e.target.value))}
                  />
                )}
              />
              <div className="grid grid-cols-2 gap-3">
                <CampoTexto
                  id="senha-cadastro"
                  rotulo="Senha"
                  icone={Lock}
                  type={mostrarSenha ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Crie uma senha forte"
                  erro={errors.senha?.message}
                  {...register("senha", { deps: ["confirmar"] })}
                />
                <CampoTexto
                  id="confirmar"
                  rotulo="Confirmar senha"
                  icone={Lock}
                  type={mostrarSenha ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Repita a senha"
                  erro={errors.confirmar?.message}
                  direita={botaoOlho}
                  onPaste={(e) => {
                    e.preventDefault();
                    toast.info("Digite a senha de novo para confirmar.");
                  }}
                  {...register("confirmar")}
                />
              </div>
              <ForcaSenha senha={watch("senha")} />

              <button
                type="button"
                onClick={() => void continuar()}
                disabled={!firebaseConfigurado}
                className="group relative mt-2 flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-linear-to-r from-teal-400 via-emerald-400 to-teal-300 font-semibold text-slate-950 shadow-lg shadow-teal-500/30 transition-all duration-300 hover:shadow-xl hover:shadow-teal-400/40 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 baixo:h-10"
              >
                <span className="absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-white/40 transition-all duration-700 group-hover:left-full" />
                Continuar
                <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="etapa2"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              transition={{ duration: 0.25 }}
              className="space-y-3 baixo:space-y-2"
            >
              <CampoTexto
                id="farmacia"
                rotulo="Nome da farmácia"
                icone={Building2}
                autoComplete="organization"
                maxLength={100}
                autoFocus
                placeholder="Ex.: Farmácia Vida & Fórmula"
                erro={errors.farmacia?.message}
                {...register("farmacia")}
              />
              <Controller
                name="cnpj"
                control={control}
                render={({ field, fieldState }) => (
                  <CampoTexto
                    id="cnpj"
                    rotulo="CNPJ"
                    icone={FileBadge}
                    placeholder="00.000.000/0000-00"
                    erro={fieldState.error?.message}
                    name={field.name}
                    ref={field.ref}
                    value={field.value}
                    onBlur={field.onBlur}
                    onChange={(e) => field.onChange(formatarCnpj(e.target.value))}
                  />
                )}
              />

              <p className="rounded-xl border border-teal-400/15 bg-teal-400/5 p-3 text-xs leading-relaxed text-slate-300">
                Endereço, CRF, responsável técnico e logo da farmácia você completa depois, nas configurações.
              </p>

              <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-sm text-slate-300 select-none">
                <input type="checkbox" className="peer sr-only" {...register("termos")} />
                <span
                  className={cn(
                    "mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-md border bg-white/5 transition peer-checked:border-teal-400 peer-checked:bg-teal-400 peer-focus-visible:ring-4 peer-focus-visible:ring-teal-400/20 [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100",
                    errors.termos ? "border-rose-400/70" : "border-white/20",
                  )}
                >
                  <Check className="size-3 text-slate-950 transition-opacity" strokeWidth={3} />
                </span>
                <span>
                  Li e aceito os <span className="font-medium text-teal-300">Termos de uso</span> e a{" "}
                  <span className="font-medium text-teal-300">Política de privacidade</span>.
                </span>
              </label>
              {errors.termos && <p className="pl-7 text-xs text-rose-300">{errors.termos.message}</p>}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEtapa(1)}
                  disabled={isSubmitting}
                  className="flex h-12 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 text-sm font-medium text-slate-200 transition hover:bg-white/10 disabled:opacity-50 baixo:h-10"
                >
                  <ArrowLeft className="size-4.5" />
                  Voltar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !firebaseConfigurado}
                  className="group relative flex h-12 flex-1 items-center justify-center gap-2 overflow-hidden rounded-xl bg-linear-to-r from-teal-400 via-emerald-400 to-teal-300 font-semibold text-slate-950 shadow-lg shadow-teal-500/30 transition-all duration-300 hover:shadow-xl hover:shadow-teal-400/40 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 baixo:h-10"
                >
                  <span className="absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-white/40 transition-all duration-700 group-hover:left-full" />
                  {isSubmitting ? (
                    <>
                      <LoaderCircle className="size-5 animate-spin" />
                      Criando sua conta...
                    </>
                  ) : (
                    <>
                      Criar minha conta
                      <Sparkles className="size-4.5" />
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </form>

      <motion.p variants={itemCard} className="mt-5 text-center text-sm text-slate-400 baixo:mt-3">
        Já tem conta?{" "}
        <button
          type="button"
          onClick={aoEntrar}
          className="font-semibold text-teal-300 transition hover:text-teal-200 hover:underline"
        >
          Entrar
        </button>
      </motion.p>
    </CardAuth>
  );
}
