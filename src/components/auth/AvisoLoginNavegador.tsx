import { LoaderCircle } from "lucide-react";
import { IconeFacebook, IconeGoogle } from "@/components/auth/BotaoSocial";
import type { ProvedorSocial } from "@/services/loginNavegador";

/** Ícone da notificação "Continue o login no navegador": logo do Google/Facebook com um spinner no canto */
export default function IconeLoginNavegador({ provedor }: { provedor: ProvedorSocial }) {
  return (
    <div className="relative">
      <div className="flex size-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 [&_svg]:size-5">
        {provedor === "google" ? <IconeGoogle /> : <IconeFacebook />}
      </div>
      <span className="absolute -right-1.5 -bottom-1.5 flex size-5 items-center justify-center rounded-full border-2 border-slate-900 bg-slate-800">
        <LoaderCircle className="size-3 animate-spin text-teal-300" />
      </span>
    </div>
  );
}
