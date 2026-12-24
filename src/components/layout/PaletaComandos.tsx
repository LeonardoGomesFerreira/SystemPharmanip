import { Command } from "cmdk";
import { useNavigate } from "react-router";
import { CornerDownLeft, Search, Store } from "lucide-react";
import { useSessao } from "@/hooks/useSessao";
import { nomeUnidade, ROTULO_TIPO } from "@/lib/unidades";
import { MENU } from "@/routes/menu";

interface PaletaComandosProps {
  aberto: boolean;
  aoMudar: (aberto: boolean) => void;
}

/** Busca rápida (Ctrl + K): digite o nome de uma tela e aperte Enter */
export default function PaletaComandos({ aberto, aoMudar }: PaletaComandosProps) {
  const navegar = useNavigate();
  const { unidades, farmacia, trocarUnidade } = useSessao();

  function ir(caminho: string) {
    aoMudar(false);
    void navegar(caminho);
  }

  return (
    <Command.Dialog
      open={aberto}
      onOpenChange={aoMudar}
      label="Busca rápida"
      overlayClassName="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm"
      contentClassName="fixed top-[18%] left-1/2 z-50 w-[min(600px,92vw)] -translate-x-1/2 overflow-hidden rounded-2xl border border-white/10 bg-slate-900/95 shadow-2xl shadow-black/60 backdrop-blur-xl"
    >
      <div className="flex items-center gap-3 border-b border-white/10 px-4">
        <Search className="size-5 text-slate-500" />
        <Command.Input
          placeholder="Para onde você quer ir?"
          className="h-14 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
        />
        <kbd className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-400">ESC</kbd>
      </div>

      <Command.List className="max-h-80 overflow-y-auto p-2">
        <Command.Empty className="py-10 text-center text-sm text-slate-500">Nada encontrado.</Command.Empty>

        {MENU.map((grupo) => (
          <Command.Group
            key={grupo.grupo}
            heading={grupo.grupo}
            className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:tracking-[0.2em] [&_[cmdk-group-heading]]:text-slate-500 [&_[cmdk-group-heading]]:uppercase"
          >
            {grupo.itens.map(({ caminho, titulo, descricao, icone: Icone }) => (
              <Command.Item
                key={caminho}
                value={titulo + " " + descricao}
                onSelect={() => ir(caminho)}
                className="group flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 data-[selected=true]:bg-teal-500/15 data-[selected=true]:text-white"
              >
                <div className="rounded-lg bg-white/5 p-2 group-data-[selected=true]:bg-teal-500/20">
                  <Icone className="size-4 text-slate-400 group-data-[selected=true]:text-teal-300" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{titulo}</p>
                  <p className="truncate text-xs text-slate-500">{descricao}</p>
                </div>
                <CornerDownLeft className="size-4 text-slate-500 opacity-0 group-data-[selected=true]:opacity-100" />
              </Command.Item>
            ))}
          </Command.Group>
        ))}

        {unidades.length > 1 && (
          <Command.Group
            heading="Trocar de unidade"
            className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:tracking-[0.2em] [&_[cmdk-group-heading]]:text-slate-500 [&_[cmdk-group-heading]]:uppercase"
          >
            {unidades
              .filter((u) => u.id !== farmacia.id)
              .map((u) => (
                <Command.Item
                  key={u.id}
                  value={"unidade " + nomeUnidade(u) + " " + (u.endereco?.cidade ?? "")}
                  onSelect={() => {
                    aoMudar(false);
                    trocarUnidade(u.id);
                  }}
                  className="group flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 data-[selected=true]:bg-teal-500/15 data-[selected=true]:text-white"
                >
                  <div className="rounded-lg bg-white/5 p-2 group-data-[selected=true]:bg-teal-500/20">
                    <Store className="size-4 text-slate-400 group-data-[selected=true]:text-teal-300" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{nomeUnidade(u)}</p>
                    <p className="truncate text-xs text-slate-500">
                      {ROTULO_TIPO[u.tipo]}
                      {u.endereco?.cidade && " · " + u.endereco.cidade + "/" + u.endereco.uf}
                    </p>
                  </div>
                  <CornerDownLeft className="size-4 text-slate-500 opacity-0 group-data-[selected=true]:opacity-100" />
                </Command.Item>
              ))}
          </Command.Group>
        )}
      </Command.List>
    </Command.Dialog>
  );
}
