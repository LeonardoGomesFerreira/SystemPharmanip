import { differenceInCalendarDays, parseISO } from "date-fns";
import {
  Baby,
  Droplets,
  FlaskConical,
  Flower2,
  Leaf,
  Lock,
  PawPrint,
  Pill,
  ShieldAlert,
  Sparkles,
  Syringe,
  Venus,
  type LucideIcon,
} from "lucide-react";
import { apenasDigitos } from "@/lib/validacoes";

export const UFS = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
  "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;

export function formatarCep(valor: string) {
  const v = apenasDigitos(valor).slice(0, 8);
  return v.length > 5 ? v.slice(0, 5) + "-" + v.slice(5) : v;
}

/** "SAO PAULO" → "Sao Paulo" (usado só quando a busca do CEP falha) */
export function capitalizar(valor: string) {
  const minusculas = new Set(["da", "de", "do", "das", "dos", "e"]);
  return valor
    .toLowerCase()
    .split(" ")
    .filter(Boolean)
    .map((p, i) => (i > 0 && minusculas.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)))
    .join(" ");
}

// ─── Classes de manipulação (RDC 67/2007) ────────────────────────
export const CLASSES_MANIPULACAO: { id: string; titulo: string; descricao: string; icone: LucideIcon }[] = [
  { id: "alopaticos", titulo: "Alopáticos", descricao: "Fórmulas magistrais em geral", icone: Pill },
  { id: "fitoterapicos", titulo: "Fitoterápicos", descricao: "Extratos e drogas vegetais", icone: Leaf },
  { id: "homeopaticos", titulo: "Homeopáticos", descricao: "Dinamizações e matrizes", icone: Droplets },
  { id: "dermocosmeticos", titulo: "Dermocosméticos", descricao: "Cremes, séruns e loções", icone: Sparkles },
  { id: "hormonios", titulo: "Hormônios", descricao: "Baixo índice terapêutico", icone: Venus },
  { id: "antibioticos", titulo: "Antibióticos", descricao: "Área de pesagem exclusiva", icone: ShieldAlert },
  { id: "citostaticos", titulo: "Citostáticos", descricao: "Antineoplásicos", icone: FlaskConical },
  { id: "estereis", titulo: "Estéreis", descricao: "Injetáveis e colírios", icone: Syringe },
  { id: "controlados", titulo: "Controlados", descricao: "Portaria SVS/MS 344/98", icone: Lock },
  { id: "pediatricos", titulo: "Pediátricos", descricao: "Doses e veículos infantis", icone: Baby },
  { id: "veterinarios", titulo: "Veterinários", descricao: "Fórmulas para animais", icone: PawPrint },
  { id: "florais", titulo: "Florais", descricao: "Essências florais", icone: Flower2 },
];

export const FORMAS_FARMACEUTICAS = [
  "Cápsulas", "Sachês", "Comprimidos", "Pós", "Cremes", "Géis", "Pomadas", "Loções", "Séruns",
  "Shampoos", "Soluções", "Xaropes", "Suspensões", "Gotas", "Óvulos", "Supositórios",
  "Filmes orais", "Gomas", "Tinturas", "Spray",
] as const;

// ─── Horário de funcionamento ────────────────────────────────────
export const DIAS_SEMANA = [
  { id: "seg", nome: "Segunda-feira", curto: "Seg" },
  { id: "ter", nome: "Terça-feira", curto: "Ter" },
  { id: "qua", nome: "Quarta-feira", curto: "Qua" },
  { id: "qui", nome: "Quinta-feira", curto: "Qui" },
  { id: "sex", nome: "Sexta-feira", curto: "Sex" },
  { id: "sab", nome: "Sábado", curto: "Sáb" },
  { id: "dom", nome: "Domingo", curto: "Dom" },
] as const;

export type DiaSemana = (typeof DIAS_SEMANA)[number]["id"];

export interface HorarioDia {
  aberto: boolean;
  abre: string;
  fecha: string;
}

export type Horarios = Record<DiaSemana, HorarioDia>;

export function horarioComercial(): Horarios {
  const util = { aberto: true, abre: "08:00", fecha: "18:00" };
  return {
    seg: { ...util },
    ter: { ...util },
    qua: { ...util },
    qui: { ...util },
    sex: { ...util },
    sab: { aberto: true, abre: "08:00", fecha: "12:00" },
    dom: { aberto: false, abre: "08:00", fecha: "12:00" },
  };
}

// ─── Licença sanitária ───────────────────────────────────────────
export type SituacaoLicenca = { tipo: "valida" | "vencendo" | "vencida"; dias: number };

export function situacaoLicenca(validade: string): SituacaoLicenca | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(validade)) return null;
  const dias = differenceInCalendarDays(parseISO(validade), new Date());
  if (dias < 0) return { tipo: "vencida", dias };
  if (dias <= 60) return { tipo: "vencendo", dias };
  return { tipo: "valida", dias };
}
