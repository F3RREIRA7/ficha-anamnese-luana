import { ESCOLARIDADES, GENEROS, ORIGENS, UFS, type NovaAnamnese } from "./types";
import { digits, isEmail, maskCEP, maskCPF, maskDate, maskPhone } from "./masks";

export const LIMITS = {
  motivo: 2000, acompanhamento_qual: 300, medicacao_quais: 500, observacoes: 3000,
  nome: 150, email: 200, celular: 15, nascimento: 10, genero: 30, cpf: 14, rg: 20, naturalidade: 100,
  pais: 60, cep: 9, cidade: 100, estado: 2, endereco: 200, numero: 15, bairro: 100, complemento: 100,
  escolaridade: 40, profissao: 100, parente_nome: 150, parente_telefone: 15,
  responsavel_nome: 150, responsavel_cpf: 14, origem: 30,
} as const;

const MULTILINE = new Set<string>(["motivo", "observacoes", "medicacao_quais", "acompanhamento_qual"]);

function clean(v: unknown, max: number, multi: boolean): string {
  let s = String(v ?? "")
    .normalize("NFC")
    // remove caracteres de controle e de direção de texto invisíveis (mantém \n e \t)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, "");
  s = multi ? s.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n") : s.replace(/\s+/g, " ");
  return s.trim().slice(0, max);
}

const oneOf = (v: string, list: string[]) => (list.includes(v) ? v : "");

export function sanitizeForm(f: NovaAnamnese): NovaAnamnese {
  const t = (k: keyof typeof LIMITS) => clean(f[k], LIMITS[k], MULTILINE.has(k));
  const sim = f.acompanhamento_anterior === "Sim";
  const med = f.medicacao_alergia === "Sim";
  return {
    motivo: t("motivo"),
    acompanhamento_anterior: sim ? "Sim" : "Não",
    acompanhamento_qual: sim ? t("acompanhamento_qual") : "",
    medicacao_alergia: med ? "Sim" : "Não",
    medicacao_quais: med ? t("medicacao_quais") : "",
    observacoes: t("observacoes"),
    nome: t("nome"),
    email: t("email").toLowerCase(),
    celular: maskPhone(digits(f.celular)),
    nascimento: maskDate(digits(f.nascimento)),
    genero: oneOf(f.genero, GENEROS),
    cpf: maskCPF(digits(f.cpf)),
    rg: t("rg"),
    naturalidade: t("naturalidade"),
    pais: t("pais"),
    cep: maskCEP(digits(f.cep)),
    cidade: t("cidade"),
    estado: oneOf(f.estado, UFS),
    endereco: t("endereco"),
    numero: t("numero"),
    bairro: t("bairro"),
    complemento: t("complemento"),
    escolaridade: oneOf(f.escolaridade, ESCOLARIDADES),
    profissao: t("profissao"),
    parente_nome: t("parente_nome"),
    parente_telefone: maskPhone(digits(f.parente_telefone)),
    responsavel_nome: t("responsavel_nome"),
    responsavel_cpf: maskCPF(digits(f.responsavel_cpf)),
    origem: oneOf(f.origem, ORIGENS),
    lgpd: f.lgpd === true,
  };
}

function validDate(v: string) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v);
  if (!m) return false;
  const d = +m[1], mo = +m[2], y = +m[3];
  const dt = new Date(y, mo - 1, d);
  return y >= 1900 && dt <= new Date() && dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d;
}
const phoneOk = (v: string) => [10, 11].includes(digits(v).length);

/** Recebe dados já sanitizados. */
export function fieldErrors(f: NovaAnamnese): Partial<Record<keyof NovaAnamnese, string>> {
  const e: Partial<Record<keyof NovaAnamnese, string>> = {};
  if (!f.motivo) e.motivo = "Conte brevemente o motivo da consulta.";
  if (f.nome.length < 3 || !f.nome.includes(" ")) e.nome = "Informe seu nome completo.";
  if (!isEmail(f.email)) e.email = "Informe um e-mail válido.";
  if (!phoneOk(f.celular)) e.celular = "Informe um celular com DDD.";
  if (f.nascimento && !validDate(f.nascimento)) e.nascimento = "Data inválida. Use DD/MM/AAAA.";
  if (f.cpf && digits(f.cpf).length !== 11) e.cpf = "CPF incompleto.";
  if (f.parente_telefone && !phoneOk(f.parente_telefone)) e.parente_telefone = "Telefone incompleto.";
  if (f.responsavel_cpf && digits(f.responsavel_cpf).length !== 11) e.responsavel_cpf = "CPF incompleto.";
  if (!f.lgpd) e.lgpd = "É necessário aceitar para concluir.";
  return e;
}
