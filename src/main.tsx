import React from "react";
import ReactDOM from "react-dom/client";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import App from "./App";
import SplashScreen from "@/components/splash/SplashScreen";
import "./index.css";

// A janela "splashscreen" mostra só a splash; a janela principal mostra o sistema
const ehJanelaSplash = isTauri() && getCurrentWindow().label === "splashscreen";

if (ehJanelaSplash) {
  document.documentElement.classList.add("janela-splash");
}

function abrirSistema() {
  void invoke("fechar_splash");
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>{ehJanelaSplash ? <SplashScreen onFinish={abrirSistema} /> : <App />}</React.StrictMode>,
);
