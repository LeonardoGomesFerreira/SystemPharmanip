import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { collection, doc, onSnapshot, type DocumentSnapshot, type Unsubscribe } from "firebase/firestore";
import type { User } from "firebase/auth";
import { FirebaseError } from "firebase/app";
import { motion } from "motion/react";
import { toast } from "sonner";
import { LogOut, RefreshCw, TriangleAlert, UserX } from "lucide-react";
import { db } from "@/services/firebase";
import { criarEmpresaAutomatica, migrarEstruturaAntiga, sair, traduzirErroAuth } from "@/services/auth";
import {
  SessaoContext,
  type DadosEmpresa,
  type DadosFarmacia,
  type Papel,
  type PerfilUsuario,
  type Sessao,
} from "@/hooks/useSessao";
import { useUnidadeStore } from "@/stores/useUnidadeStore";
import { nomeUnidade, ordenarUnidades } from "@/lib/unidades";
import TelaCarregando from "@/components/layout/TelaCarregando";

interface SessaoProviderProps {
  usuario: User;
  children: ReactNode;
}

interface PerfilBase {
  nome: string;
  email: string;
  telefone?: string;
  empresaId?: string;
  /** Estrutura antiga (antes das unidades) */
  farmaciaId?: string;
}

interface Membro {
  papel: Papel;
  unidades: string[];
  ativo: boolean;
}

/** Cadastro com e-mail feito agora há pouco: a tela de cadastro ainda pode estar gravando */
function cadastroEmailRecente(usuario: User) {
  const porEmail = usuario.providerData.some((p) => p.providerId === "password");
  const criadaEm = usuario.metadata.creationTime ? new Date(usuario.metadata.creationTime).getTime() : 0;
  return porEmail && Date.now() - criadaEm < 60_000;
}

function paraUnidade(snap: DocumentSnapshot): DadosFarmacia & { criadoEmMs: number } {
  const dados = snap.data({ serverTimestamps: "estimate" }) ?? {};
  const criadoEm = dados.criadoEm as { toMillis?: () => number } | undefined;
  return {
    ...(dados as Omit<DadosFarmacia, "id">),
    id: snap.id,
    tipo: dados.tipo ?? "matriz",
    ativa: dados.ativa !== false,
    criadoEmMs: criadoEm?.toMillis?.() ?? Date.now(),
  };
}

/**
 * Carrega (ao vivo) quem está logado, a empresa, o papel dele e as unidades que pode acessar.
 * Estrutura: usuarios/{uid} → empresas/{empresaId} → membros/{uid} + unidades/{id}
 */
export default function SessaoProvider({ usuario, children }: SessaoProviderProps) {
  const [perfil, setPerfil] = useState<PerfilBase | null>(null);
  const [perfilCarregado, setPerfilCarregado] = useState(false);
  const [empresa, setEmpresa] = useState<DadosEmpresa | null>(null);
  const [empresaCarregada, setEmpresaCarregada] = useState(false);
  const [membro, setMembro] = useState<Membro | null>(null);
  const [membroCarregado, setMembroCarregado] = useState(false);
  const [unidades, setUnidades] = useState<(DadosFarmacia & { criadoEmMs: number })[] | null>(null);
  const [semPermissao, setSemPermissao] = useState(false);
  const [caminhoRecusado, setCaminhoRecusado] = useState("");
  // Releitura depois de uma recusa (o servidor pode ainda não ter recebido o cadastro)
  const [recarga, setRecarga] = useState(0);
  const recusas = useRef(0);
  const [perfilConfirmado, setPerfilConfirmado] = useState(false);

  const [aguardandoCadastro, setAguardandoCadastro] = useState(() => cadastroEmailRecente(usuario));
  const [erroCriacao, setErroCriacao] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const criando = useRef(false);

  /**
   * Recusa do banco: tenta de novo algumas vezes antes de mostrar o erro.
   * Logo depois do cadastro, a cópia local já tem os dados, mas o servidor pode levar
   * um instante para gravá-los; nesse intervalo as regras recusam a leitura.
   */
  const aoErro = useCallback((caminho: string) => {
    return (e: unknown) => {
      if (!(e instanceof FirebaseError && e.code === "permission-denied")) return;
      if (recusas.current < 4) {
        recusas.current++;
        setTimeout(() => setRecarga((r) => r + 1), 1200 * recusas.current);
        return;
      }
      setCaminhoRecusado(caminho);
      setSemPermissao(true);
    };
  }, []);

  useEffect(() => {
    if (!aguardandoCadastro) return;
    const timer = setTimeout(() => setAguardandoCadastro(false), 6000);
    return () => clearTimeout(timer);
  }, [aguardandoCadastro]);

  // 1) Perfil do login
  useEffect(() => {
    if (!db) return;
    const erro = aoErro("usuarios/" + usuario.uid);
    return onSnapshot(
      doc(db, "usuarios", usuario.uid),
      { includeMetadataChanges: true },
      (snap) => {
        setPerfil(snap.exists() ? (snap.data() as PerfilBase) : null);
        // Só segue para a empresa quando o servidor já confirmou o cadastro
        setPerfilConfirmado(!snap.metadata.hasPendingWrites);
        setPerfilCarregado(true);
      },
      (e) => {
        erro(e);
        setPerfilCarregado(true);
      },
    );
  }, [usuario.uid, aoErro, recarga]);

  const empresaId = perfilConfirmado ? perfil?.empresaId : undefined;

  // 2) Empresa e o papel deste usuário nela
  useEffect(() => {
    if (!db || !empresaId) return;
    const banco = db;
    const erroEmpresa = aoErro("empresas/" + empresaId);
    const erroMembro = aoErro("empresas/" + empresaId + "/membros/" + usuario.uid);
    const pararEmpresa = onSnapshot(
      doc(banco, "empresas", empresaId),
      (snap) => {
        setEmpresa(snap.exists() ? { id: snap.id, ...(snap.data() as Omit<DadosEmpresa, "id">) } : null);
        setEmpresaCarregada(true);
      },
      (e) => {
        erroEmpresa(e);
        if (recusas.current >= 4) setEmpresaCarregada(true);
      },
    );
    const pararMembro = onSnapshot(
      doc(banco, "empresas", empresaId, "membros", usuario.uid),
      (snap) => {
        recusas.current = 0;
        setMembro(snap.exists() ? (snap.data() as Membro) : null);
        setMembroCarregado(true);
      },
      (e) => {
        erroMembro(e);
        if (recusas.current >= 4) setMembroCarregado(true);
      },
    );
    return () => {
      pararEmpresa();
      pararMembro();
    };
  }, [empresaId, usuario.uid, aoErro, recarga]);

  // 3) Unidades: todas (dono/gerente geral) ou só as liberadas para este usuário
  const chaveUnidades = membro?.ativo ? membro.unidades.join(",") : "";
  useEffect(() => {
    if (!db || !empresaId || !chaveUnidades) return;
    const banco = db;
    const ordenar = (lista: (DadosFarmacia & { criadoEmMs: number })[]) =>
      ordenarUnidades([...lista].sort((a, b) => a.criadoEmMs - b.criadoEmMs)) as (DadosFarmacia & { criadoEmMs: number })[];

    if (chaveUnidades.split(",").includes("*")) {
      return onSnapshot(
        collection(banco, "empresas", empresaId, "unidades"),
        (snap) => setUnidades(ordenar(snap.docs.map(paraUnidade))),
        aoErro("empresas/" + empresaId + "/unidades"),
      );
    }

    const mapa = new Map<string, DadosFarmacia & { criadoEmMs: number }>();
    const ids = chaveUnidades.split(",");
    const paradas: Unsubscribe[] = ids.map((id) =>
      onSnapshot(
        doc(banco, "empresas", empresaId, "unidades", id),
        (snap) => {
          if (snap.exists()) mapa.set(id, paraUnidade(snap));
          else mapa.delete(id);
          setUnidades(ordenar([...mapa.values()]));
        },
        aoErro("empresas/" + empresaId + "/unidades/" + id),
      ),
    );
    return () => paradas.forEach((p) => p());
  }, [empresaId, chaveUnidades, aoErro, recarga]);

  // Conta nova (Google/Facebook) ou estrutura antiga: monta tudo sozinho
  const precisaCriar = perfilCarregado && !perfil;
  const precisaMigrar = perfilCarregado && !!perfil && !perfil.empresaId;

  useEffect(() => {
    if (aguardandoCadastro || semPermissao || criando.current || (!precisaCriar && !precisaMigrar)) return;
    criando.current = true;
    (precisaMigrar ? migrarEstruturaAntiga() : criarEmpresaAutomatica())
      .then(() => setErroCriacao(null))
      .catch((e: unknown) => setErroCriacao(traduzirErroAuth(e)))
      .finally(() => {
        criando.current = false;
      });
  }, [aguardandoCadastro, semPermissao, precisaCriar, precisaMigrar, tentativa]);

  // Unidade atual (lembrada entre aberturas do programa)
  const escolhida = useUnidadeStore((s) => (empresaId ? s.porEmpresa[empresaId] : undefined));
  const escolher = useUnidadeStore((s) => s.escolher);
  const ativas = useMemo(() => (unidades ?? []).filter((u) => u.ativa), [unidades]);
  const atual = ativas.find((u) => u.id === escolhida) ?? ativas[0];

  const trocarUnidade = useCallback(
    (id: string) => {
      if (!empresaId) return;
      const destino = ativas.find((u) => u.id === id);
      if (!destino || destino.id === atual?.id) return;
      escolher(empresaId, id);
      toast.success("Unidade " + nomeUnidade(destino), { description: "Agora você está trabalhando nesta unidade." });
    },
    [empresaId, ativas, atual?.id, escolher],
  );

  const sessao = useMemo<Sessao | null>(() => {
    if (!perfil?.empresaId || !empresa || !membro?.ativo || !atual) return null;
    const perfilCompleto: PerfilUsuario = {
      nome: perfil.nome,
      email: perfil.email,
      telefone: perfil.telefone,
      empresaId: perfil.empresaId,
      cargo: membro.papel,
      unidadesPermitidas: membro.unidades,
    };
    return {
      usuario,
      perfil: perfilCompleto,
      empresa,
      unidades: ativas,
      farmacia: atual,
      trocarUnidade,
      ehDono: empresa.donoUid === usuario.uid,
    };
  }, [perfil, empresa, membro, atual, ativas, usuario, trocarUnidade]);

  // ─── Telas de estado ──────────────────────────────────────────
  if (semPermissao) {
    return (
      <ErroPermissao
        caminho={caminhoRecusado}
        aoTentar={() => {
          recusas.current = 0;
          setSemPermissao(false);
          setRecarga((r) => r + 1);
        }}
      />
    );
  }
  if (erroCriacao) return <ErroCriacao mensagem={erroCriacao} aoTentar={() => setTentativa((t) => t + 1)} />;
  if (!perfilCarregado || precisaCriar || precisaMigrar || (perfil?.empresaId && !perfilConfirmado)) {
    return <TelaCarregando texto={precisaMigrar ? "Atualizando a estrutura da sua farmácia..." : "Preparando sua farmácia..."} />;
  }
  if (!empresaCarregada || !membroCarregado || (membro?.ativo && unidades === null)) {
    return <TelaCarregando texto="Carregando sua farmácia..." />;
  }
  if (!membro?.ativo) return <SemAcesso />;
  if (!sessao) return <SemAcesso semUnidade />;

  return <SessaoContext.Provider value={sessao}>{children}</SessaoContext.Provider>;
}

function SemAcesso({ semUnidade = false }: { semUnidade?: boolean }) {
  return (
    <div className="flex h-screen items-center justify-center bg-slate-950 p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md rounded-3xl border border-white/10 bg-white/5 p-10 text-center backdrop-blur-xl"
      >
        <div className="mx-auto mb-5 w-fit rounded-2xl bg-amber-400/10 p-4">
          <UserX className="size-8 text-amber-300" />
        </div>
        <h1 className="text-xl font-semibold text-white">{semUnidade ? "Nenhuma unidade liberada" : "Acesso desativado"}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          {semUnidade
            ? "Sua conta ainda não tem nenhuma unidade da farmácia liberada. Peça ao responsável para liberar o acesso."
            : "Seu acesso a esta farmácia foi desativado pelo responsável. Se acha que é um engano, fale com ele."}
        </p>
        <button
          type="button"
          onClick={() => void sair()}
          className="mx-auto mt-7 flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-medium transition hover:bg-white/10"
        >
          <LogOut className="size-4" />
          Sair
        </button>
      </motion.div>
    </div>
  );
}

function ErroPermissao({ caminho, aoTentar }: { caminho: string; aoTentar: () => void }) {
  return (
    <div className="flex h-screen items-center justify-center bg-slate-950 p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md rounded-3xl border border-white/10 bg-white/5 p-10 text-center backdrop-blur-xl"
      >
        <div className="mx-auto mb-5 w-fit rounded-2xl bg-amber-400/10 p-4">
          <TriangleAlert className="size-8 text-amber-300" />
        </div>
        <h1 className="text-xl font-semibold text-white">O banco recusou o acesso</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          Confira se o arquivo firestore.rules mais recente foi publicado no Console do Firebase (Firestore Database ›
          Regras › Publicar). Depois de publicar, espere alguns segundos e tente de novo.
        </p>
        {caminho && (
          <p className="mx-auto mt-4 w-fit rounded-lg border border-white/10 bg-slate-950/60 px-3 py-1.5 font-mono text-[11px] text-slate-400">
            {caminho}
          </p>
        )}
        <div className="mt-7 flex justify-center gap-3">
          <button
            type="button"
            onClick={aoTentar}
            className="flex items-center gap-2 rounded-xl bg-linear-to-r from-teal-400 to-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition active:scale-[0.98]"
          >
            <RefreshCw className="size-4" />
            Tentar de novo
          </button>
          <button
            type="button"
            onClick={() => void sair()}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-medium transition hover:bg-white/10"
          >
            <LogOut className="size-4" />
            Sair
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function ErroCriacao({ mensagem, aoTentar }: { mensagem: string; aoTentar: () => void }) {
  return (
    <div className="flex h-screen items-center justify-center bg-slate-950 p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md rounded-3xl border border-white/10 bg-white/5 p-10 text-center backdrop-blur-xl"
      >
        <div className="mx-auto mb-5 w-fit rounded-2xl bg-rose-400/10 p-4">
          <TriangleAlert className="size-8 text-rose-300" />
        </div>
        <h1 className="text-xl font-semibold text-white">Não foi possível preparar sua farmácia</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">{mensagem}</p>
        <div className="mt-7 flex justify-center gap-3">
          <button
            type="button"
            onClick={aoTentar}
            className="flex items-center gap-2 rounded-xl bg-linear-to-r from-teal-400 to-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition active:scale-[0.98]"
          >
            <RefreshCw className="size-4" />
            Tentar de novo
          </button>
          <button
            type="button"
            onClick={() => void sair()}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-medium transition hover:bg-white/10"
          >
            <LogOut className="size-4" />
            Sair
          </button>
        </div>
      </motion.div>
    </div>
  );
}
