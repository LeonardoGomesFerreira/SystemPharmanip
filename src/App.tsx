import { AnimatePresence } from "motion/react";
import { Tooltip } from "radix-ui";
import { useAuth } from "@/hooks/useAuth";
import AuthPage from "@/pages/AuthPage";
import AreaLogada from "@/routes/AreaLogada";
import SessaoProvider from "@/components/layout/SessaoProvider";
import TelaCarregando from "@/components/layout/TelaCarregando";
import Notificacoes from "@/components/layout/Notificacoes";
import Atualizacao from "@/components/layout/Atualizacao";

function App() {
  const { usuario, carregando } = useAuth();

  return (
    <Tooltip.Provider delayDuration={250}>
      <Notificacoes />
      <Atualizacao />
      <AnimatePresence mode="wait">
        {carregando ? (
          <TelaCarregando key="carregando" />
        ) : usuario ? (
          <SessaoProvider key={usuario.uid} usuario={usuario}>
            <AreaLogada />
          </SessaoProvider>
        ) : (
          <AuthPage key="auth" />
        )}
      </AnimatePresence>
    </Tooltip.Provider>
  );
}

export default App;
