import { useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth, firebaseConfigurado } from "@/services/firebase";

/** Acompanha quem está logado. "carregando" é true até o Firebase responder. */
export function useAuth() {
  const [usuario, setUsuario] = useState<User | null>(null);
  const [carregando, setCarregando] = useState(firebaseConfigurado);

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (u) => {
      setUsuario(u);
      setCarregando(false);
    });
  }, []);

  return { usuario, carregando };
}
