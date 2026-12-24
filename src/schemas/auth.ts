import { z } from "zod";
import {
  REQUISITOS_SENHA,
  formatoEmailValido,
  validarCnpj,
  validarEmail,
  validarNome,
  validarNomeFarmacia,
  validarSenhaCompleta,
  validarTelefone,
} from "@/lib/validacoes";

/** Liga uma função "validar..." (que devolve a mensagem de erro) ao Zod */
function regra(validar: (valor: string) => string | null) {
  return (valor: string, ctx: z.RefinementCtx) => {
    const erro = validar(valor);
    if (erro) ctx.addIssue({ code: "custom", message: erro });
  };
}

const emailLogin = z
  .string()
  .trim()
  .min(1, "Informe seu e-mail.")
  .max(254, "E-mail longo demais.")
  .refine(formatoEmailValido, "Digite um e-mail válido.");

export const loginSchema = z.object({
  email: emailLogin,
  senha: z.string().min(1, "Informe sua senha.").max(64, "Senha longa demais."),
  lembrar: z.boolean(),
});

export type LoginDados = z.infer<typeof loginSchema>;

export const recuperarSenhaSchema = z.object({ email: emailLogin });

export type RecuperarSenhaDados = z.infer<typeof recuperarSenhaSchema>;

const senhaForte = z
  .string()
  .min(1, "Crie uma senha.")
  .max(64, "A senha pode ter no máximo 64 caracteres.")
  .refine((s) => !/\s/.test(s), "Não use espaços na senha.")
  .superRefine((s, ctx) => {
    const faltando = REQUISITOS_SENHA.find((r) => !r.teste(s));
    if (faltando) ctx.addIssue({ code: "custom", message: "Falta: " + faltando.texto.toLowerCase() + "." });
  });

export const cadastroSchema = z
  .object({
    // Etapa 1 — seus dados
    nome: z.string().superRefine(regra(validarNome)),
    email: z.string().superRefine(regra(validarEmail)),
    telefone: z.string().superRefine(regra(validarTelefone)),
    senha: senhaForte,
    confirmar: z.string().min(1, "Confirme sua senha."),

    // Etapa 2 — sua farmácia
    farmacia: z.string().superRefine(regra(validarNomeFarmacia)),
    cnpj: z.string().superRefine(regra(validarCnpj)),
    termos: z.boolean().refine((v) => v, "Aceite os termos para continuar."),
  })
  .superRefine((d, ctx) => {
    if (d.senha && d.confirmar && d.senha !== d.confirmar) {
      ctx.addIssue({ code: "custom", path: ["confirmar"], message: "As senhas não são iguais." });
    }
    const erroSenha = d.senha ? validarSenhaCompleta(d.senha, d.nome, d.email) : null;
    if (erroSenha) ctx.addIssue({ code: "custom", path: ["senha"], message: erroSenha });
  });

export type CadastroDados = z.infer<typeof cadastroSchema>;

export const CAMPOS_ETAPA_1 = ["nome", "email", "telefone", "senha", "confirmar"] as const;
