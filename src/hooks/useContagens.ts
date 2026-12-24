import { useEffect, useState } from "react";
import { collection, getCountFromServer } from "firebase/firestore";
import { db } from "@/services/firebase";

/**
 * Conta quantos documentos existem em cada coleção da empresa (direto do banco, sem número inventado).
 * Passe a lista de coleções como constante fora do componente.
 * Nome comum = coleção da empresa, vale para todas as unidades (ex.: "fornecedores"); começando com "/" = coleção geral (ex.: "/xmls").
 */
export function useContagens(empresaId: string, colecoes: readonly string[]) {
  const [valores, setValores] = useState<Record<string, number | null>>({});
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const banco = db;
    if (!banco) return;
    let ativo = true;

    void Promise.all(
      colecoes.map(async (nome) => {
        try {
          const referencia = nome.startsWith("/")
            ? collection(banco, nome.slice(1))
            : collection(banco, "empresas", empresaId, nome);
          const resultado = await getCountFromServer(referencia);
          return [nome, resultado.data().count] as const;
        } catch {
          return [nome, null] as const; // sem internet ou sem permissão
        }
      }),
    ).then((lista) => {
      if (!ativo) return;
      setValores(Object.fromEntries(lista));
      setCarregando(false);
    });

    return () => {
      ativo = false;
    };
  }, [empresaId, colecoes]);

  return { valores, carregando };
}
