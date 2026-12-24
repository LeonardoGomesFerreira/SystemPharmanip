export type EstadoConsulta<T> =
  | { tipo: "ocioso" }
  | { tipo: "buscando" }
  | { tipo: "ok"; dados: T }
  | { tipo: "erro"; mensagem: string };
