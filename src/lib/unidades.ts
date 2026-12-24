import type { DadosFarmacia, TipoUnidade } from "@/hooks/useSessao";

/** Os 8 primeiros caracteres do CNPJ identificam a empresa; o resto, o estabelecimento */
export function raizCnpj(cnpj: string) {
  return cnpj.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 8);
}

export function limparCnpj(cnpj: string) {
  return cnpj.toUpperCase().replace(/[^0-9A-Z]/g, "");
}

/** Descobre a relação de um CNPJ com a matriz: filial da mesma empresa ou outra empresa */
export function tipoPeloCnpj(cnpj: string, cnpjMatriz: string): Exclude<TipoUnidade, "matriz"> {
  const raiz = raizCnpj(cnpj);
  const raizMatriz = raizCnpj(cnpjMatriz);
  if (raiz.length < 8 || raizMatriz.length < 8) return "filial";
  return raiz === raizMatriz ? "filial" : "outra-empresa";
}

export const ROTULO_TIPO: Record<TipoUnidade, string> = {
  matriz: "Matriz",
  filial: "Filial",
  "outra-empresa": "Outra empresa",
};

/** Nome curto para mostrar no seletor: "Centro", "Matriz"... */
export function nomeUnidade(u: DadosFarmacia) {
  return u.apelido?.trim() || (u.tipo === "matriz" ? "Matriz" : u.endereco?.bairro || u.nome || "Nova unidade");
}

/** Matriz primeiro; depois por ordem de criação (já vem ordenado do banco) */
export function ordenarUnidades(lista: DadosFarmacia[]) {
  return [...lista].sort((a, b) => (a.tipo === "matriz" ? -1 : b.tipo === "matriz" ? 1 : 0));
}
