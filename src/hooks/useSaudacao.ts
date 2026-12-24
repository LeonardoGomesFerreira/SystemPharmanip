import { useEffect, useState } from "react";

export type Saudacao = "Bom dia" | "Boa tarde" | "Boa noite";

/**
 * Saudação pelo horário do computador da farmácia:
 *  - 05:00 às 11:59 → Bom dia
 *  - 12:00 às 17:59 → Boa tarde
 *  - 18:00 às 04:59 → Boa noite
 */
export function calcularSaudacao(data = new Date()): Saudacao {
  const hora = data.getHours();
  if (hora >= 5 && hora < 12) return "Bom dia";
  if (hora >= 12 && hora < 18) return "Boa tarde";
  return "Boa noite";
}

/** Retorna a saudação atual e atualiza sozinho quando o período muda */
export function useSaudacao(): Saudacao {
  const [saudacao, setSaudacao] = useState<Saudacao>(() => calcularSaudacao());

  useEffect(() => {
    const timer = setInterval(() => setSaudacao(calcularSaudacao()), 30_000);
    return () => clearInterval(timer);
  }, []);

  return saudacao;
}
