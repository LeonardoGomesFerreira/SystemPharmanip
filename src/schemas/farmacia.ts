import { z } from "zod";
import { apenasDigitos, validarCnpj, validarEmail, validarNome, validarNomeFarmacia, validarTelefone } from "@/lib/validacoes";
import { DIAS_SEMANA, UFS } from "@/lib/farmacia";

function regra(validar: (valor: string) => string | null) {
  return (valor: string, ctx: z.RefinementCtx) => {
    const erro = validar(valor);
    if (erro) ctx.addIssue({ code: "custom", message: erro });
  };
}

const opcional = (validar: (v: string) => string | null) => regra((v) => (v.trim() ? validar(v) : null));

const horarioDia = z.object({ aberto: z.boolean(), abre: z.string(), fecha: z.string() });

export const farmaciaSchema = z
  .object({
    // Empresa
    nome: z.string().superRefine(regra(validarNomeFarmacia)),
    razaoSocial: z
      .string()
      .trim()
      .min(1, "Informe a razão social.")
      .min(5, "Razão social curta demais.")
      .max(150, "Razão social longa demais."),
    cnpj: z.string().superRefine(regra(validarCnpj)),
    apelido: z.string().trim().max(40, "Use até 40 caracteres."),
    inscricaoEstadual: z.string(),
    ieIsento: z.boolean(),
    inscricaoMunicipal: z
      .string()
      .superRefine(opcional((v) => (/^[0-9A-Za-z.\-/]{3,20}$/.test(v.trim()) ? null : "Inscrição municipal inválida."))),

    // Contato
    telefone: z.string().superRefine(regra((v) => (apenasDigitos(v) ? validarTelefone(v) : "Informe o telefone da farmácia."))),
    whatsapp: z.string().superRefine(
      opcional((v) => {
        const erro = validarTelefone(v);
        if (erro) return erro;
        return apenasDigitos(v).length === 11 ? null : "WhatsApp precisa ser um celular (com o 9).";
      }),
    ),
    email: z.string().superRefine(regra((v) => (v.trim() ? validarEmail(v) : "Informe o e-mail da farmácia."))),
    site: z
      .string()
      .superRefine(
        opcional((v) =>
          /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/\S*)?$/i.test(v.trim()) ? null : "Endereço de site inválido (ex.: www.suafarmacia.com.br).",
        ),
      ),
    instagram: z
      .string()
      .superRefine(opcional((v) => (/^@?[a-z0-9._]{1,30}$/i.test(v.trim()) ? null : "Use só letras, números, ponto e _ (ex.: @suafarmacia)."))),

    // Endereço
    endereco: z.object({
      cep: z.string().superRefine(regra((v) => (apenasDigitos(v).length === 8 ? null : v ? "CEP incompleto." : "Informe o CEP."))),
      logradouro: z.string().trim().min(1, "Informe a rua.").max(120, "Nome da rua longo demais."),
      numero: z.string().max(10, "Número longo demais."),
      semNumero: z.boolean(),
      complemento: z.string().max(60, "Complemento longo demais."),
      bairro: z.string().trim().min(1, "Informe o bairro.").max(80, "Bairro longo demais."),
      cidade: z.string().trim().min(1, "Informe a cidade.").max(80, "Cidade longa demais."),
      uf: z.string().refine((v) => (UFS as readonly string[]).includes(v), "Selecione o estado."),
    }),

    // Responsável técnico e licenças
    responsavelTecnico: z
      .string()
      .superRefine(regra((v) => (v.trim() ? validarNome(v) : "Informe o farmacêutico responsável técnico."))),
    crf: z.string().superRefine(regra((v) => (/^\d{1,6}$/.test(v.trim()) ? null : v.trim() ? "Use só os números do CRF." : "Informe o número do CRF."))),
    crfUf: z.string().refine((v) => (UFS as readonly string[]).includes(v), "UF do CRF."),
    afe: z.string().superRefine(opcional((v) => (/^[0-9.\-/]{5,20}$/.test(v.trim()) ? null : "Número de AFE inválido."))),
    licencaSanitaria: z.string().max(30, "Número longo demais."),
    licencaValidade: z.string(),
    manipulaControlados: z.boolean(),
    autorizacaoEspecial: z.string(),

    // Manipulação
    classes: z.array(z.string()).min(1, "Selecione pelo menos uma classe que a farmácia manipula."),
    formas: z.array(z.string()).min(1, "Selecione pelo menos uma forma farmacêutica."),

    // Funcionamento
    horarios: z.object({
      seg: horarioDia,
      ter: horarioDia,
      qua: horarioDia,
      qui: horarioDia,
      sex: horarioDia,
      sab: horarioDia,
      dom: horarioDia,
    }),

    logoUrl: z.string(),
  })
  .superRefine((d, ctx) => {
    if (!d.ieIsento) {
      const ie = d.inscricaoEstadual.replace(/[.\-/\s]/g, "");
      if (!ie) ctx.addIssue({ code: "custom", path: ["inscricaoEstadual"], message: "Informe a inscrição estadual ou marque Isento." });
      else if (!/^\d{8,14}$/.test(ie)) ctx.addIssue({ code: "custom", path: ["inscricaoEstadual"], message: "Inscrição estadual tem de 8 a 14 números." });
    }

    if (!d.endereco.semNumero && !d.endereco.numero.trim())
      ctx.addIssue({ code: "custom", path: ["endereco", "numero"], message: "Informe o número ou marque S/N." });

    if (d.licencaSanitaria.trim() && !d.licencaValidade)
      ctx.addIssue({ code: "custom", path: ["licencaValidade"], message: "Informe a validade da licença." });
    if (d.licencaValidade && !d.licencaSanitaria.trim())
      ctx.addIssue({ code: "custom", path: ["licencaSanitaria"], message: "Informe o número da licença." });

    if (d.manipulaControlados && !/^[0-9A-Za-z.\-/]{4,20}$/.test(d.autorizacaoEspecial.trim()))
      ctx.addIssue({
        code: "custom",
        path: ["autorizacaoEspecial"],
        message: d.autorizacaoEspecial.trim() ? "Número de AE inválido." : "Informe a Autorização Especial (AE).",
      });

    const abertos = DIAS_SEMANA.filter((dia) => d.horarios[dia.id].aberto);
    if (!abertos.length) ctx.addIssue({ code: "custom", path: ["horarios"], message: "Marque pelo menos um dia de funcionamento." });
    for (const dia of abertos) {
      const h = d.horarios[dia.id];
      if (!h.abre || !h.fecha || h.fecha <= h.abre)
        ctx.addIssue({ code: "custom", path: ["horarios", dia.id], message: dia.nome + ": o fechamento precisa ser depois da abertura." });
    }

  });

export type FarmaciaForm = z.infer<typeof farmaciaSchema>;

// ─── Seções da tela (para o menu lateral e o progresso) ──────────
export type IdSecao = "empresa" | "contato" | "endereco" | "responsavel" | "manipulacao" | "horarios";

export const CAMPOS_POR_SECAO: Record<IdSecao, (keyof FarmaciaForm)[]> = {
  empresa: ["nome", "razaoSocial", "cnpj", "apelido", "inscricaoEstadual", "ieIsento", "inscricaoMunicipal", "logoUrl"],
  contato: ["telefone", "whatsapp", "email", "site", "instagram"],
  endereco: ["endereco"],
  responsavel: ["responsavelTecnico", "crf", "crfUf", "afe", "licencaSanitaria", "licencaValidade", "manipulaControlados", "autorizacaoEspecial"],
  manipulacao: ["classes", "formas"],
  horarios: ["horarios"],
};

/** Quais seções já estão completas (todos os obrigatórios passam na validação) */
export function secoesCompletas(valores: FarmaciaForm): Record<IdSecao, boolean> {
  const resultado = farmaciaSchema.safeParse(valores);
  const comErro = new Set(resultado.success ? [] : resultado.error.issues.map((i) => String(i.path[0])));
  const status = {} as Record<IdSecao, boolean>;
  for (const [secao, campos] of Object.entries(CAMPOS_POR_SECAO) as [IdSecao, string[]][]) {
    status[secao] = !campos.some((c) => comErro.has(c));
  }
  return status;
}
