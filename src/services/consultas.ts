import { apenasDigitos } from "@/lib/validacoes";

/** Erro amigável das consultas automáticas (CEP e CNPJ) */
export class ErroConsulta extends Error {
  constructor(public tipo: "nao-encontrado" | "sem-conexao" | "indisponivel") {
    super(tipo);
  }
}

async function buscarJson<T>(url: string, tempoMs = 6000): Promise<{ status: number; dados: T | null }> {
  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), tempoMs);
  try {
    const resposta = await fetch(url, { signal: controle.signal, headers: { Accept: "application/json" } });
    const dados = resposta.ok ? ((await resposta.json()) as T) : null;
    return { status: resposta.status, dados };
  } finally {
    clearTimeout(timer);
  }
}

// ─── CEP (ViaCEP, com BrasilAPI de reserva) ──────────────────────
export interface EnderecoCep {
  cep: string;
  logradouro: string;
  bairro: string;
  cidade: string;
  uf: string;
}

interface RespostaViaCep {
  erro?: boolean | string;
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
}

interface RespostaBrasilApiCep {
  street?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
}

export async function buscarCep(valor: string): Promise<EnderecoCep> {
  const cep = apenasDigitos(valor);
  if (cep.length !== 8) throw new ErroConsulta("nao-encontrado");
  if (!navigator.onLine) throw new ErroConsulta("sem-conexao");

  try {
    const { dados } = await buscarJson<RespostaViaCep>("https://viacep.com.br/ws/" + cep + "/json/");
    if (dados && !dados.erro && dados.localidade) {
      return {
        cep,
        logradouro: dados.logradouro ?? "",
        bairro: dados.bairro ?? "",
        cidade: dados.localidade,
        uf: dados.uf ?? "",
      };
    }
    if (dados?.erro) throw new ErroConsulta("nao-encontrado");
  } catch (e) {
    if (e instanceof ErroConsulta) throw e;
    // ViaCEP fora do ar: tenta a BrasilAPI
  }

  try {
    const { status, dados } = await buscarJson<RespostaBrasilApiCep>("https://brasilapi.com.br/api/cep/v2/" + cep);
    if (status === 404) throw new ErroConsulta("nao-encontrado");
    if (!dados?.city) throw new ErroConsulta("indisponivel");
    return {
      cep,
      logradouro: dados.street ?? "",
      bairro: dados.neighborhood ?? "",
      cidade: dados.city,
      uf: dados.state ?? "",
    };
  } catch (e) {
    if (e instanceof ErroConsulta) throw e;
    throw new ErroConsulta(navigator.onLine ? "indisponivel" : "sem-conexao");
  }
}

// ─── CNPJ (Receita Federal via BrasilAPI) ────────────────────────
/** CNAE 4771-7/02: comércio varejista de produtos farmacêuticos, com manipulação de fórmulas */
export const CNAE_MANIPULACAO = 4771702;

export interface DadosCnpj {
  razaoSocial: string;
  nomeFantasia: string;
  situacao: string;
  abertura: string;
  cnaePrincipal: string;
  manipulacao: "principal" | "secundario" | "nao";
  telefone: string;
  email: string;
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
}

interface RespostaCnpj {
  razao_social?: string;
  nome_fantasia?: string;
  descricao_situacao_cadastral?: string;
  data_inicio_atividade?: string;
  cnae_fiscal?: number;
  cnae_fiscal_descricao?: string;
  cnaes_secundarios?: { codigo?: number }[];
  ddd_telefone_1?: string;
  email?: string | null;
  cep?: string;
  descricao_tipo_de_logradouro?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  municipio?: string;
  uf?: string;
}

export async function buscarCnpj(valor: string): Promise<DadosCnpj> {
  const cnpj = valor.toUpperCase().replace(/[^0-9A-Z]/g, "");
  // CNPJ alfanumérico (a partir de 2026) ainda não está na base pública
  if (!/^\d{14}$/.test(cnpj)) throw new ErroConsulta("nao-encontrado");
  if (!navigator.onLine) throw new ErroConsulta("sem-conexao");

  let resposta: { status: number; dados: RespostaCnpj | null };
  try {
    resposta = await buscarJson<RespostaCnpj>("https://brasilapi.com.br/api/cnpj/v1/" + cnpj, 10000);
  } catch {
    throw new ErroConsulta(navigator.onLine ? "indisponivel" : "sem-conexao");
  }
  if (resposta.status === 404 || resposta.status === 400) throw new ErroConsulta("nao-encontrado");
  const d = resposta.dados;
  if (!d?.razao_social) throw new ErroConsulta("indisponivel");

  const secundario = (d.cnaes_secundarios ?? []).some((c) => c.codigo === CNAE_MANIPULACAO);
  const tipo = (d.descricao_tipo_de_logradouro ?? "").trim();
  const rua = (d.logradouro ?? "").trim();

  return {
    razaoSocial: d.razao_social.trim(),
    nomeFantasia: (d.nome_fantasia ?? "").trim(),
    situacao: (d.descricao_situacao_cadastral ?? "").trim(),
    abertura: d.data_inicio_atividade ?? "",
    cnaePrincipal: d.cnae_fiscal_descricao ?? "",
    manipulacao: d.cnae_fiscal === CNAE_MANIPULACAO ? "principal" : secundario ? "secundario" : "nao",
    telefone: apenasDigitos(d.ddd_telefone_1 ?? ""),
    email: (d.email ?? "").trim().toLowerCase(),
    cep: apenasDigitos(d.cep ?? ""),
    logradouro: tipo && !rua.toUpperCase().startsWith(tipo.toUpperCase()) ? tipo + " " + rua : rua,
    numero: (d.numero ?? "").trim(),
    complemento: (d.complemento ?? "").trim(),
    bairro: (d.bairro ?? "").trim(),
    cidade: (d.municipio ?? "").trim(),
    uf: (d.uf ?? "").trim(),
  };
}
