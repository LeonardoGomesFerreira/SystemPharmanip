import { useState } from "react";
import { Popover } from "radix-ui";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronsUpDown, MapPin, Plus, Store } from "lucide-react";
import { useSessao, type DadosFarmacia } from "@/hooks/useSessao";
import { nomeUnidade, ROTULO_TIPO } from "@/lib/unidades";
import { formatarCnpj } from "@/lib/validacoes";
import { cn } from "@/lib/utils";
import NovaUnidadeDialog from "@/components/unidades/NovaUnidadeDialog";

const CORES_TIPO = {
  matriz: "bg-teal-400/15 text-teal-300",
  filial: "bg-sky-400/15 text-sky-300",
  "outra-empresa": "bg-violet-400/15 text-violet-300",
} as const;

function IconeUnidade({ unidade, grande = false }: { unidade: DadosFarmacia; grande?: boolean }) {
  return unidade.logoUrl ? (
    <img src={unidade.logoUrl} alt="" className={cn("shrink-0 rounded-lg object-cover", grande ? "size-9" : "size-6")} />
  ) : (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-teal-400/25 to-emerald-400/10 text-teal-300",
        grande ? "size-9" : "size-6",
      )}
    >
      <Store className={grande ? "size-4.5" : "size-3.5"} />
    </div>
  );
}

/** Mostra a unidade atual na barra superior e troca entre as unidades da rede */
export default function SeletorUnidade() {
  const { farmacia, unidades, trocarUnidade, ehDono } = useSessao();
  const [aberto, setAberto] = useState(false);
  const [criando, setCriando] = useState(false);

  return (
    <>
      <Popover.Root open={aberto} onOpenChange={setAberto}>
        <Popover.Trigger asChild>
          <button
            type="button"
            className="group flex h-10 max-w-60 items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 pr-2.5 pl-2 text-left transition hover:border-teal-300/30 hover:bg-white/8 data-[state=open]:border-teal-300/40 data-[state=open]:bg-white/8"
          >
            <IconeUnidade unidade={farmacia} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs leading-tight font-semibold text-white">{nomeUnidade(farmacia)}</span>
              <span className="block truncate text-[10px] leading-tight text-slate-500">
                {unidades.length > 1 ? unidades.length + " unidades" : ROTULO_TIPO[farmacia.tipo]}
              </span>
            </span>
            <ChevronsUpDown className="size-3.5 shrink-0 text-slate-500 transition group-hover:text-slate-300" />
          </button>
        </Popover.Trigger>

        <AnimatePresence>
          {aberto && (
            <Popover.Portal forceMount>
              <Popover.Content asChild sideOffset={8} align="end" forceMount>
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: 0.15 }}
                  className="z-50 w-80 overflow-hidden rounded-2xl border border-white/10 bg-slate-900/95 shadow-2xl shadow-black/60 backdrop-blur-xl"
                >
                  <div className="border-b border-white/5 px-4 py-3">
                    <p className="text-[10px] font-bold tracking-[0.2em] text-slate-500 uppercase">Unidades da farmácia</p>
                  </div>

                  <div className="max-h-80 space-y-1 overflow-y-auto p-2">
                    {unidades.map((u) => {
                      const atual = u.id === farmacia.id;
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            trocarUnidade(u.id);
                            setAberto(false);
                          }}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition",
                            atual ? "bg-teal-400/10" : "hover:bg-white/5",
                          )}
                        >
                          <IconeUnidade unidade={u} grande />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-semibold text-white">{nomeUnidade(u)}</span>
                              <span className={cn("shrink-0 rounded-full px-1.5 py-px text-[9px] font-bold tracking-wide uppercase", CORES_TIPO[u.tipo])}>
                                {ROTULO_TIPO[u.tipo]}
                              </span>
                            </span>
                            <span className="flex items-center gap-1 truncate text-[11px] text-slate-500">
                              {u.endereco?.cidade ? (
                                <>
                                  <MapPin className="size-3 shrink-0" />
                                  {[u.endereco.bairro, u.endereco.cidade + "/" + u.endereco.uf].filter(Boolean).join(" · ")}
                                </>
                              ) : u.cnpj ? (
                                "CNPJ " + formatarCnpj(u.cnpj)
                              ) : (
                                "Cadastro a completar"
                              )}
                            </span>
                          </span>
                          {atual && <Check className="size-4 shrink-0 text-teal-300" />}
                        </button>
                      );
                    })}
                  </div>

                  {ehDono && (
                    <div className="border-t border-white/5 p-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAberto(false);
                          setCriando(true);
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-teal-300 transition hover:bg-teal-400/10"
                      >
                        <div className="flex size-9 items-center justify-center rounded-lg border border-dashed border-teal-300/40">
                          <Plus className="size-4.5" />
                        </div>
                        <span>
                          <span className="block">Adicionar unidade</span>
                          <span className="block text-[11px] font-normal text-slate-500">Filial ou outra empresa sua</span>
                        </span>
                      </button>
                    </div>
                  )}
                </motion.div>
              </Popover.Content>
            </Popover.Portal>
          )}
        </AnimatePresence>
      </Popover.Root>

      <NovaUnidadeDialog aberto={criando} aoMudar={setCriando} />
    </>
  );
}
