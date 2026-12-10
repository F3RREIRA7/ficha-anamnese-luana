export type Status = "Novo" | "Em atendimento" | "Arquivado";
export const STATUS: Status[] = ["Novo", "Em atendimento", "Arquivado"];

export interface NovaAnamnese {
  motivo: string;
  acompanhamento_anterior: "Sim" | "Não";
  acompanhamento_qual: string;
  medicacao_alergia: "Sim" | "Não";
  medicacao_quais: string;
  observacoes: string;
  nome: string;
  email: string;
  celular: string;
  nascimento: string;
  genero: string;
  cpf: string;
  rg: string;
  naturalidade: string;
  pais: string;
  cep: string;
  cidade: string;
  estado: string;
  endereco: string;
  numero: string;
  bairro: string;
  complemento: string;
  escolaridade: string;
  profissao: string;
  parente_nome: string;
  parente_telefone: string;
  responsavel_nome: string;
  responsavel_cpf: string;
  origem: string;
  lgpd: boolean;
}

export interface Anamnese extends NovaAnamnese {
  id: string;
  status: Status;
  created_at: string;
}

export const emptyForm: NovaAnamnese = {
  motivo: "", acompanhamento_anterior: "Não", acompanhamento_qual: "",
  medicacao_alergia: "Não", medicacao_quais: "", observacoes: "",
  nome: "", email: "", celular: "", nascimento: "", genero: "", cpf: "", rg: "", naturalidade: "",
  pais: "Brasil", cep: "", cidade: "", estado: "", endereco: "", numero: "", bairro: "", complemento: "",
  escolaridade: "", profissao: "", parente_nome: "", parente_telefone: "",
  responsavel_nome: "", responsavel_cpf: "", origem: "", lgpd: false,
};

export const UFS = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];
export const GENEROS = ["Feminino", "Masculino", "Outro", "Prefiro não informar"];
export const ESCOLARIDADES = ["Fundamental incompleto", "Fundamental completo", "Médio incompleto", "Médio completo", "Superior incompleto", "Superior completo", "Pós-graduação", "Mestrado / Doutorado"];
export const ORIGENS = ["Instagram", "Indicação", "Google", "WhatsApp", "Outro"];
