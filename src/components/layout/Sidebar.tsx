import { useState } from "react";
import { Link, useMatch } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { Tooltip } from "radix-ui";
import { ChevronLeft, LogOut } from "lucide-react";
import { MENU, type ItemMenu } from "@/routes/menu";
import { useLayoutStore } from "@/stores/useLayoutStore";
import { useSessao } from "@/hooks/useSessao";
import SairDialog from "@/components/layout/SairDialog";
import { cn } from "@/lib/utils";
import logo from "@/assets/images/marca/Logo.png";

const LARGURA_ABERTA = 264;
const LARGURA_FECHADA = 80;

function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/);
  return ((partes[0]?.[0] ?? "") + (partes.length > 1 ? partes[partes.length - 1][0] : "")).toUpperCase();
}

const CARGOS: Record<string, string> = {
  dono: "Proprietário",
  gerente: "Gerente",
  administrador: "Administrador",
  farmaceutico: "Farmacêutico",
  atendente: "Atendente",
  financeiro: "Financeiro",
};

function ItemNav({ item, recolhida }: { item: ItemMenu; recolhida: boolean }) {
  const Icone = item.icone;
  const ativo = useMatch({ path: item.caminho, end: item.caminho === "/" }) !== null;

  return (
    <Tooltip.Root open={recolhida ? undefined : false}>
      <Tooltip.Trigger asChild>
        <Link
          to={item.caminho}
          aria-current={ativo ? "page" : undefined}
          className={cn(
            "group relative flex h-[clamp(1.75rem,calc((100dvh_-_275px)/10),2.75rem)] items-center gap-3.5 rounded-xl px-3.5 text-[15px] font-medium transition-colors",
            ativo ? "text-white" : "text-slate-400 hover:bg-white/5 hover:text-slate-100",
            recolhida && "mx-auto w-11 justify-center gap-0 px-0",
          )}
        >
          {ativo && (
            <motion.span
              layoutId="menu-ativo"
              className="absolute inset-0 rounded-xl border border-teal-400/20 bg-linear-to-r from-teal-500/20 to-emerald-500/5 shadow-[0_0_20px_rgba(45,212,191,0.12)]"
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
            />
          )}
          {ativo && !recolhida && (
            <motion.span
              layoutId="menu-barra"
              className="absolute inset-y-[22%] -left-3 w-1 rounded-r-full bg-teal-300 shadow-[0_0_10px_rgba(94,234,212,0.9)]"
            />
          )}
          <Icone
            className={cn(
              "relative size-5.5 shrink-0 transition-colors",
              ativo ? "text-teal-300" : "text-slate-500 group-hover:text-slate-300",
            )}
          />
          {!recolhida && (
            <motion.span
              className="relative truncate"
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.15, delay: 0.05 }}
            >
              {item.titulo}
            </motion.span>
          )}
        </Link>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="right"
          sideOffset={12}
          className="z-50 rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs font-medium text-white shadow-xl data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95"
        >
          {item.titulo}
          <Tooltip.Arrow className="fill-slate-900" />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export default function Sidebar() {
  const recolhida = useLayoutStore((s) => s.sidebarRecolhida);
  const alternar = useLayoutStore((s) => s.alternarSidebar);
  const { perfil } = useSessao();
  const [sairAberto, setSairAberto] = useState(false);

  return (
    <motion.aside
      className="relative z-20 flex h-full shrink-0 flex-col border-r border-white/5 bg-slate-950/90 backdrop-blur-xl"
      initial={false}
      animate={{ width: recolhida ? LARGURA_FECHADA : LARGURA_ABERTA }}
      transition={{ type: "spring", stiffness: 300, damping: 32 }}
    >
      {/* Marca */}
      <div className={cn("flex h-16 shrink-0 items-center gap-3 border-b border-white/5 px-5", recolhida && "justify-center px-0")}>
        <img src={logo} alt="" draggable={false} className="h-9 w-auto drop-shadow-[0_0_12px_rgba(45,212,191,0.45)]" />
        <AnimatePresence initial={false}>
          {!recolhida && (
            <motion.p
              className="text-lg font-bold tracking-tight whitespace-nowrap text-white"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.15 }}
            >
              System<span className="bg-linear-to-r from-teal-300 to-emerald-300 bg-clip-text text-transparent">Pharmanip</span>
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Botão recolher */}
      <button
        type="button"
        onClick={alternar}
        aria-label={recolhida ? "Expandir menu" : "Recolher menu"}
        className="absolute top-5 -right-3 z-30 flex size-6 items-center justify-center rounded-full border border-white/10 bg-slate-900 text-slate-400 shadow-lg transition hover:border-teal-400/40 hover:text-teal-300"
      >
        <motion.span animate={{ rotate: recolhida ? 180 : 0 }} transition={{ duration: 0.25 }}>
          <ChevronLeft className="size-3.5" />
        </motion.span>
      </button>

      {/* Navegação */}
      <nav className="flex-1 space-y-[clamp(0.5rem,1.8dvh,1rem)] overflow-x-hidden overflow-y-auto px-3 py-[clamp(0.5rem,1.8dvh,1rem)] [scrollbar-width:none]">
        {MENU.map((grupo) => (
          <div key={grupo.grupo}>
            {recolhida ? (
              <div className="mx-auto mb-2 h-px w-8 bg-white/10" />
            ) : (
              <p className="mb-1.5 px-3 text-[10px] font-bold tracking-[0.2em] text-slate-500 uppercase">{grupo.grupo}</p>
            )}
            <div className="space-y-0.5">
              {grupo.itens.map((item) => (
                <ItemNav key={item.caminho} item={item} recolhida={recolhida} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Usuário */}
      <div className="shrink-0 border-t border-white/5 p-3">
        <div className={cn("flex items-center gap-3 rounded-xl p-2", recolhida && "flex-col gap-2 px-0")}>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-teal-400 to-emerald-500 text-sm font-bold text-slate-950">
            {iniciais(perfil.nome)}
          </div>
          {!recolhida && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{perfil.nome}</p>
              <p className="truncate text-xs text-slate-500">{CARGOS[perfil.cargo] ?? perfil.cargo}</p>
            </div>
          )}
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <button
                type="button"
                onClick={() => setSairAberto(true)}
                aria-label="Sair"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300"
              >
                <LogOut className="size-4.5" />
              </button>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                side="right"
                sideOffset={10}
                className="z-50 rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs font-medium text-white shadow-xl"
              >
                Sair
                <Tooltip.Arrow className="fill-slate-900" />
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
        </div>
      </div>

      <SairDialog aberto={sairAberto} aoMudar={setSairAberto} />
    </motion.aside>
  );
}
