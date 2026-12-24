import { HashRouter, Navigate, Route, Routes } from "react-router";
import AppLayout from "@/components/layout/AppLayout";
import HomePage from "@/pages/HomePage";
import EmConstrucaoPage from "@/pages/EmConstrucaoPage";
import MinhaFarmaciaPage from "@/pages/MinhaFarmaciaPage";
import { TODAS_AS_ROTAS } from "@/routes/menu";

/** Rotas de quem está logado */
export default function AreaLogada() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="/minha-farmacia" element={<MinhaFarmaciaPage />} />
          {TODAS_AS_ROTAS.filter((r) => r.caminho !== "/" && r.caminho !== "/minha-farmacia").map((r) => (
            <Route key={r.caminho} path={r.caminho} element={<EmConstrucaoPage />} />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
