import type { ComponentProps } from "react";
import { useController, type FieldPathByValue } from "react-hook-form";
import CampoTexto from "@/components/auth/CampoTexto";
import type { FarmaciaForm } from "@/schemas/farmacia";

type CampoFormProps = Omit<ComponentProps<typeof CampoTexto>, "value" | "onChange" | "erro" | "name"> & {
  nome: FieldPathByValue<FarmaciaForm, string>;
  /** Formata enquanto digita (CNPJ, telefone, CEP...) */
  mascara?: (valor: string) => string;
  /** Chamado depois de cada mudança, já com o valor formatado */
  aoMudar?: (valor: string) => void;
};

/** Campo de texto ligado ao formulário da farmácia */
export default function CampoForm({ nome, mascara, aoMudar, onBlur, ...props }: CampoFormProps) {
  const { field, fieldState } = useController<FarmaciaForm, typeof nome>({ name: nome });

  return (
    <CampoTexto
      {...props}
      ref={field.ref}
      name={field.name}
      value={field.value}
      erro={fieldState.error?.message}
      onBlur={(e) => {
        field.onBlur();
        onBlur?.(e);
      }}
      onChange={(e) => {
        const valor = mascara ? mascara(e.target.value) : e.target.value;
        field.onChange(valor);
        aoMudar?.(valor);
      }}
    />
  );
}
