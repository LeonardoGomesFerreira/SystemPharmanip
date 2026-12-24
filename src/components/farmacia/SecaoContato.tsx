import { useFormContext, useWatch } from "react-hook-form";
import { AtSign, Copy, Globe, Mail, MessageCircle, Phone, UserRound } from "lucide-react";
import { useSessao } from "@/hooks/useSessao";
import CampoForm from "@/components/farmacia/CampoForm";
import PreviaRotulo from "@/components/farmacia/PreviaRotulo";
import { apenasDigitos, formatarTelefone } from "@/lib/validacoes";
import type { FarmaciaForm } from "@/schemas/farmacia";

export default function SecaoContato() {
  const { setValue, control } = useFormContext<FarmaciaForm>();
  const { usuario } = useSessao();
  const [telefone, email] = useWatch({ control, name: ["telefone", "email"] });
  const ehCelular = apenasDigitos(telefone).length === 11;

  return (
    <div className="grid h-full grid-cols-[1fr_300px] gap-6 baixo:gap-4">
      <div className="space-y-4 baixo:space-y-3">
        <div className="grid grid-cols-2 gap-4 baixo:gap-3">
          <CampoForm nome="telefone" id="f-tel" rotulo="Telefone" icone={Phone} placeholder="(00) 0000-0000" mascara={formatarTelefone} />
          <CampoForm
            nome="whatsapp"
            id="f-whats"
            rotulo="WhatsApp (opcional)"
            icone={MessageCircle}
            placeholder="(00) 00000-0000"
            mascara={formatarTelefone}
            direita={
              ehCelular ? (
                <button
                  type="button"
                  title="Usar o mesmo número do telefone"
                  onClick={() => setValue("whatsapp", telefone, { shouldDirty: true, shouldValidate: true })}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-teal-300"
                >
                  <Copy className="size-4" />
                </button>
              ) : undefined
            }
          />
        </div>
        <CampoForm
          nome="email"
          id="f-email"
          rotulo="E-mail da farmácia"
          icone={Mail}
          type="email"
          placeholder="contato@suafarmacia.com.br"
          className={!email && usuario.email ? "pr-40" : undefined}
          direita={
            !email && usuario.email ? (
              <button
                type="button"
                onClick={() => setValue("email", usuario.email ?? "", { shouldDirty: true, shouldValidate: true })}
                className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-teal-300/40 hover:text-teal-200"
              >
                <UserRound className="size-3.5" />
                Usar meu e-mail
              </button>
            ) : undefined
          }
        />
        <div className="grid grid-cols-2 gap-4 baixo:gap-3">
          <CampoForm nome="site" id="f-site" rotulo="Site (opcional)" icone={Globe} placeholder="www.suafarmacia.com.br" />
          <CampoForm nome="instagram" id="f-insta" rotulo="Instagram (opcional)" icone={AtSign} placeholder="@suafarmacia" />
        </div>
      </div>

      <PreviaRotulo />
    </div>
  );
}
