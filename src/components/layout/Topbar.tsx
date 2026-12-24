import { useLocation } from "react-router";
import { Bell, Search } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { acharRota } from "@/routes/menu";
import { useSessao } from "@/hooks/useSessao";
import StatusConexao from "@/components/layout/StatusConexao";
import SeletorUnidade from "@/components/unidades/SeletorUnidade";
import { nomeUnidade } from "@/lib/unidades";

interface TopbarProps {
  aoAbrirBusca: () => void;
}

export default function Topbar({ aoAbrirBusca }: TopbarProps) {
  const { pathname } = useLocation();
  const { farmacia, unidades } = useSessao();
  const rota = acharRota(pathname);
  const hoje = format(new Date(), "EEE, d 'de' MMM", { locale: ptBR });

  return (
    <header className="relative z-10 flex h-16 shrink-0 items-center gap-4 border-b border-white/5 bg-slate-950/60 px-6 backdrop-blur-xl">
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-lg font-semibold text-white">{rota.titulo}</h1>
        <p className="truncate text-xs text-slate-500">
          {farmacia.nome || "Minha farmácia"}
          {unidades.length > 1 && " · " + nomeUnidade(farmacia)}
        </p>
      </div>

      <button
        type="button"
        onClick={aoAbrirBusca}
        className="hidden h-10 w-72 items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 text-sm text-slate-500 transition hover:border-white/20 hover:bg-white/8 md:flex"
      >
        <Search className="size-4" />
        <span className="flex-1 text-left">Buscar ou ir para...</span>
        <kbd className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-400">Ctrl K</kbd>
      </button>

      <SeletorUnidade />

      <StatusConexao />

      <span className="hidden text-xs text-slate-400 capitalize lg:block">{hoje}</span>

      <button
        type="button"
        aria-label="Notificações"
        className="relative rounded-xl border border-white/10 bg-white/5 p-2.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
      >
        <Bell className="size-4.5" />
      </button>
    </header>
  );
}
