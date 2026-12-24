import { useState } from "react";
import { AnimatePresence } from "motion/react";
import AuthLayout from "@/components/auth/AuthLayout";
import LoginCard from "@/components/auth/LoginCard";
import CadastroCard from "@/components/auth/CadastroCard";

/** Login e cadastro dividem o mesmo fundo; só o card troca, com animação */
export default function AuthPage() {
  const [modo, setModo] = useState<"login" | "cadastro">("login");

  return (
    <AuthLayout>
      <AnimatePresence mode="wait" initial={false}>
        {modo === "login" ? (
          <LoginCard key="login" aoCriarConta={() => setModo("cadastro")} />
        ) : (
          <CadastroCard key="cadastro" aoEntrar={() => setModo("login")} />
        )}
      </AnimatePresence>
    </AuthLayout>
  );
}
