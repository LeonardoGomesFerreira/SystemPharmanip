import { createContext, useContext } from "react";
import type { User } from "firebase/auth";

export type Papel = "dono" | "gerente" | "farmaceutico" | "atendente";

export interface PerfilUsuario {
  nome: string;
  email: string;
  telefone?: string;
  empresaId: string;
  /** Papel dentro da empresa (vem de empresas/{id}/membros/{uid}) */
  cargo: Papel;
  /** IDs das unidades que pode acessar; "*" = todas */
  unidadesPermitidas: string[];
}

/** A conta da farmácia (rede). Uma empresa tem uma ou mais unidades. */
export interface DadosEmpresa {
  id: string;
  nome: string;
  donoUid: string;
  plano: string;
}

export type TipoUnidade = "matriz" | "filial" | "outra-empresa";

export interface EnderecoFarmacia {
  cep: string;
  logradouro: string;
  numero: string;
  semNumero?: boolean;
  complemento?: string;
  bairro: string;
  cidade: string;
  uf: string;
}

export interface HorarioFarmacia {
  aberto: boolean;
  abre: string;
  fecha: string;
}

/** Uma unidade (loja) da farmácia, com os próprios dados, endereço e responsável técnico */
export interface DadosFarmacia {
  id: string;
  nome: string;
  cnpj: string;
  telefone: string;
  tipo: TipoUnidade;
  ativa: boolean;
  /** Como a unidade é chamada dentro da rede (ex.: "Centro", "Shopping") */
  apelido?: string;
  razaoSocial?: string;
  inscricaoEstadual?: string;
  ieIsento?: boolean;
  inscricaoMunicipal?: string;
  whatsapp?: string;
  email?: string;
  site?: string;
  instagram?: string;
  endereco?: EnderecoFarmacia;
  responsavelTecnico?: string;
  crf?: string;
  crfUf?: string;
  afe?: string;
  licencaSanitaria?: string;
  licencaValidade?: string;
  manipulaControlados?: boolean;
  autorizacaoEspecial?: string;
  classes?: string[];
  formas?: string[];
  horarios?: Record<string, HorarioFarmacia>;
  logoUrl?: string;
}

export interface Sessao {
  usuario: User;
  perfil: PerfilUsuario;
  empresa: DadosEmpresa;
  /** Unidades que este usuário pode acessar (matriz primeiro) */
  unidades: DadosFarmacia[];
  /** Unidade em que está trabalhando agora */
  farmacia: DadosFarmacia;
  trocarUnidade: (unidadeId: string) => void;
  /** Só o dono cria e organiza unidades */
  ehDono: boolean;
}

export const SessaoContext = createContext<Sessao | null>(null);

/** Quem está logado, a empresa, as unidades e a unidade atual — disponível em qualquer tela */
export function useSessao() {
  const sessao = useContext(SessaoContext);
  if (!sessao) throw new Error("useSessao precisa estar dentro do SessaoProvider");
  return sessao;
}
