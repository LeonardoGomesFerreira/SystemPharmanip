import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "@/services/firebase";
import { salvarComSincronizacao } from "@/services/offline";
import { apenasDigitos, formatarCnpj, formatarTelefone, limparEspacos } from "@/lib/validacoes";
import { DIAS_SEMANA, formatarCep, horarioComercial, type Horarios } from "@/lib/farmacia";
import type { DadosFarmacia } from "@/hooks/useSessao";
import { tipoPeloCnpj } from "@/lib/unidades";
import type { FarmaciaForm } from "@/schemas/farmacia";

/** Dados do banco → formulário (já com máscaras) */
export function farmaciaParaForm(f: DadosFarmacia): FarmaciaForm {
  const padrao = horarioComercial();
  const horarios = Object.fromEntries(
    DIAS_SEMANA.map((d) => [d.id, { ...padrao[d.id], ...(f.horarios?.[d.id] ?? {}) }]),
  ) as Horarios;

  return {
    nome: f.nome ?? "",
    razaoSocial: f.razaoSocial ?? "",
    cnpj: f.cnpj ? formatarCnpj(f.cnpj) : "",
    apelido: f.apelido ?? "",
    inscricaoEstadual: f.inscricaoEstadual ?? "",
    ieIsento: f.ieIsento ?? false,
    inscricaoMunicipal: f.inscricaoMunicipal ?? "",
    telefone: f.telefone ? formatarTelefone(f.telefone) : "",
    whatsapp: f.whatsapp ? formatarTelefone(f.whatsapp) : "",
    email: f.email ?? "",
    site: f.site ?? "",
    instagram: f.instagram ?? "",
    endereco: {
      cep: f.endereco?.cep ? formatarCep(f.endereco.cep) : "",
      logradouro: f.endereco?.logradouro ?? "",
      numero: f.endereco?.numero ?? "",
      semNumero: f.endereco?.semNumero ?? false,
      complemento: f.endereco?.complemento ?? "",
      bairro: f.endereco?.bairro ?? "",
      cidade: f.endereco?.cidade ?? "",
      uf: f.endereco?.uf ?? "",
    },
    responsavelTecnico: f.responsavelTecnico ?? "",
    crf: f.crf ?? "",
    crfUf: f.crfUf ?? f.endereco?.uf ?? "",
    afe: f.afe ?? "",
    licencaSanitaria: f.licencaSanitaria ?? "",
    licencaValidade: f.licencaValidade ?? "",
    manipulaControlados: f.manipulaControlados ?? false,
    autorizacaoEspecial: f.autorizacaoEspecial ?? "",
    classes: f.classes ?? [],
    formas: f.formas ?? [],
    horarios,
    logoUrl: f.logoUrl ?? "",
  };
}

/**
 * Formulário → banco (sem máscaras, sem espaços sobrando). Funciona offline.
 * Grava em empresas/{empresaId}/unidades/{unidadeId}. Se o CNPJ mudar, a relação com a matriz
 * (filial da mesma empresa ou outra empresa) é recalculada sozinha.
 */
export function salvarFarmacia(empresaId: string, unidade: DadosFarmacia, v: FarmaciaForm, cnpjMatriz: string) {
  if (!db) throw new Error("firebase-nao-configurado");

  const site = v.site.trim().replace(/\/+$/, "");
  const dados = {
    nome: limparEspacos(v.nome),
    razaoSocial: limparEspacos(v.razaoSocial).toUpperCase(),
    cnpj: v.cnpj.toUpperCase().replace(/[^0-9A-Z]/g, ""),
    apelido: limparEspacos(v.apelido),
    tipo: unidade.tipo === "matriz" ? "matriz" : tipoPeloCnpj(v.cnpj, cnpjMatriz),
    inscricaoEstadual: v.ieIsento ? "" : v.inscricaoEstadual.replace(/[.\-/\s]/g, ""),
    ieIsento: v.ieIsento,
    inscricaoMunicipal: v.inscricaoMunicipal.trim(),
    telefone: apenasDigitos(v.telefone),
    whatsapp: apenasDigitos(v.whatsapp),
    email: v.email.trim().toLowerCase(),
    site: site && !/^https?:\/\//i.test(site) ? "https://" + site : site,
    instagram: v.instagram.trim() ? "@" + v.instagram.trim().replace(/^@/, "").toLowerCase() : "",
    endereco: {
      cep: apenasDigitos(v.endereco.cep),
      logradouro: limparEspacos(v.endereco.logradouro),
      numero: v.endereco.semNumero ? "" : v.endereco.numero.trim(),
      semNumero: v.endereco.semNumero,
      complemento: limparEspacos(v.endereco.complemento),
      bairro: limparEspacos(v.endereco.bairro),
      cidade: limparEspacos(v.endereco.cidade),
      uf: v.endereco.uf,
    },
    responsavelTecnico: limparEspacos(v.responsavelTecnico),
    crf: v.crf.trim(),
    crfUf: v.crfUf,
    afe: v.afe.trim(),
    licencaSanitaria: v.licencaSanitaria.trim(),
    licencaValidade: v.licencaValidade,
    manipulaControlados: v.manipulaControlados,
    autorizacaoEspecial: v.manipulaControlados ? v.autorizacaoEspecial.trim() : "",
    classes: v.classes,
    formas: v.formas,
    horarios: v.horarios,
    logoUrl: v.logoUrl,
    atualizadoEm: serverTimestamp(),
  };

  salvarComSincronizacao(updateDoc(doc(db, "empresas", empresaId, "unidades", unidade.id), dados));
}
