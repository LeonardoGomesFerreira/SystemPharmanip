import { Building2, FileText, House, Truck, UserCog, type LucideIcon } from "lucide-react";

export interface ItemMenu {
  caminho: string;
  titulo: string;
  descricao: string;
  icone: LucideIcon;
}

export interface GrupoMenu {
  grupo: string;
  itens: ItemMenu[];
}

/** Menu lateral do sistema. Cada item vira uma rota. */
export const MENU: GrupoMenu[] = [
  {
    grupo: "Principal",
    itens: [{ caminho: "/", titulo: "Início", descricao: "Painel com o resumo da farmácia", icone: House }],
  },
  {
    grupo: "Cadastros",
    itens: [
      { caminho: "/minha-farmacia", titulo: "Minha farmácia", descricao: "Dados, endereço, CRF e logo da sua farmácia", icone: Building2 },
      { caminho: "/funcionarios", titulo: "Funcionários", descricao: "Equipe e permissões de acesso", icone: UserCog },
      { caminho: "/fornecedores", titulo: "Fornecedores", descricao: "Quem fornece seus insumos", icone: Truck },
    ],
  },
  {
    grupo: "Fiscal",
    itens: [{ caminho: "/notas-fiscais", titulo: "Notas fiscais (XML)", descricao: "Importação e consulta de NF-e", icone: FileText }],
  },
];

export const TODAS_AS_ROTAS = MENU.flatMap((g) => g.itens);

export function acharRota(caminho: string) {
  return TODAS_AS_ROTAS.find((r) => r.caminho === caminho) ?? TODAS_AS_ROTAS[0];
}
