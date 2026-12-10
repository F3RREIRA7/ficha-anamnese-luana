"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2, MessageCircle } from "lucide-react";
import { Field, YesNo } from "@/components/Field";
import { Stepper } from "@/components/Stepper";
import { ESCOLARIDADES, GENEROS, ORIGENS, UFS, emptyForm, type NovaAnamnese } from "@/lib/types";
import { digits, maskCEP, maskCPF, maskDate, maskPhone, waLink } from "@/lib/masks";
import { LIMITS, fieldErrors, sanitizeForm } from "@/lib/sanitize";
import { saveAnamnese } from "@/lib/storage";

type Errors = Partial<Record<keyof NovaAnamnese, string>>;
const STEP_KEYS: (keyof NovaAnamnese)[][] = [
  ["motivo"],
  ["nome", "email", "celular", "nascimento", "cpf"],
  ["parente_telefone", "responsavel_cpf", "lgpd"],
];

export default function Home() {
  const [step, setStep] = useState(0);
  const [f, setF] = useState<NovaAnamnese>(emptyForm);
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [done, setDone] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);

  const set = <K extends keyof NovaAnamnese>(k: K, v: NovaAnamnese[K]) => {
    setF((p) => ({ ...p, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  function validate(s: number): Errors {
    const all = fieldErrors(sanitizeForm(f));
    const e: Errors = {};
    STEP_KEYS[s].forEach((k) => { if (all[k]) e[k] = all[k]; });
    return e;
  }

  function next() {
    const e = validate(step);
    setErrors(e);
    if (Object.keys(e).length) return;
    setStep((s) => s + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function back() {
    setStep((s) => Math.max(0, s - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function onCep(v: string) {
    const masked = maskCEP(v);
    set("cep", masked);
    if (digits(masked).length === 8) {
      setCepLoading(true);
      try {
        const r = await fetch(`https://viacep.com.br/ws/${digits(masked)}/json/`);
        const d = await r.json();
        if (!d.erro) setF((p) => ({ ...p, cep: masked, cidade: d.localidade || p.cidade, estado: d.uf || p.estado, endereco: d.logradouro || p.endereco, bairro: d.bairro || p.bairro }));
      } catch { /* preenchimento manual */ }
      setCepLoading(false);
    }
  }

  async function submit() {
    const all = fieldErrors(sanitizeForm(f));
    const bad = STEP_KEYS.findIndex((ks) => ks.some((k) => all[k]));
    if (bad !== -1) {
      setErrors(all);
      if (bad !== 2) { setStep(bad); window.scrollTo({ top: 0, behavior: "smooth" }); }
      return;
    }
    setSending(true); setSendError("");
    try { await saveAnamnese(f); setDone(true); window.scrollTo({ top: 0, behavior: "smooth" }); }
    catch { setSendError("Não foi possível enviar sua ficha agora. Verifique sua conexão e tente novamente."); }
    setSending(false);
  }

  const primeiroNome = f.nome.trim().split(" ")[0];

  if (done) {
    const clinic = process.env.NEXT_PUBLIC_CLINIC_WHATSAPP || "559591424940";
    const msg = `Olá! Acabei de preencher minha ficha de anamnese (${f.nome}).`;
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-5 py-12">
        <div className="card flex flex-col items-center p-8 text-center sm:p-10">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-olive text-white"><Check size={22} strokeWidth={3} /></div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Ficha recebida, {primeiroNome}.</h1>
          <p className="mt-2 max-w-sm text-taupe">Entraremos em contato em breve, ou mande mensagem no WhatsApp.</p>
          <a className="btn-primary mt-7 w-full sm:w-auto sm:px-8" target="_blank" rel="noreferrer" href={waLink(clinic, msg)}>
            <MessageCircle size={18} /> Avisar no WhatsApp
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 pb-16 pt-8 sm:px-6 sm:pt-10">
      <img src="/logo.png" alt="Luana Araújo, Psicóloga" className="mx-auto mb-6 h-24 w-auto object-contain sm:h-28" />
      <header className="mb-8">
        <h1 className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">Ficha de cadastro e anamnese</h1>
        <p className="mt-2 max-w-md text-taupe">Leva cerca de 5 minutos. Suas respostas ajudam a preparar um atendimento cuidadoso.</p>
      </header>

      <div className="mb-6"><Stepper step={step} onGo={setStep} /></div>

      <form className="card space-y-5 p-5 sm:p-8" onSubmit={(e) => { e.preventDefault(); step < 2 ? next() : submit(); }} noValidate>
        {step === 0 && (<>
          <Field label="Motivo principal da consulta" required>
            <textarea className="inp min-h-[96px] resize-y" rows={3} placeholder="Qual é a sua queixa principal?" value={f.motivo} maxLength={LIMITS.motivo} onChange={(e) => set("motivo", e.target.value)} />
            {errors.motivo && <Err>{errors.motivo}</Err>}
          </Field>
          <Field label="Já realizou acompanhamento ou tratamento anterior?">
            <YesNo name="Acompanhamento anterior" value={f.acompanhamento_anterior} onChange={(v) => set("acompanhamento_anterior", v)} />
            {f.acompanhamento_anterior === "Sim" && <input className="inp mt-3" placeholder="Qual?" value={f.acompanhamento_qual} maxLength={LIMITS.acompanhamento_qual} onChange={(e) => set("acompanhamento_qual", e.target.value)} />}
          </Field>
          <Field label="Faz uso de medicação contínua ou possui alergia?">
            <YesNo name="Medicação ou alergia" value={f.medicacao_alergia} onChange={(v) => set("medicacao_alergia", v)} />
            {f.medicacao_alergia === "Sim" && <input className="inp mt-3" placeholder="Quais?" value={f.medicacao_quais} maxLength={LIMITS.medicacao_quais} onChange={(e) => set("medicacao_quais", e.target.value)} />}
          </Field>
          <Field label="Observações importantes de saúde" hint="Opcional. Histórico relevante, cirurgias, condições crônicas.">
            <textarea className="inp min-h-[96px] resize-y" rows={3} value={f.observacoes} maxLength={LIMITS.observacoes} onChange={(e) => set("observacoes", e.target.value)} />
          </Field>
        </>)}

        {step === 1 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nome completo" required className="sm:col-span-2">
              <input className="inp" autoComplete="name" value={f.nome} maxLength={LIMITS.nome} onChange={(e) => set("nome", e.target.value)} />
              {errors.nome && <Err>{errors.nome}</Err>}
            </Field>
            <Field label="E-mail" required>
              <input className="inp" type="email" inputMode="email" autoComplete="email" value={f.email} maxLength={LIMITS.email} onChange={(e) => set("email", e.target.value)} />
              {errors.email && <Err>{errors.email}</Err>}
            </Field>
            <Field label="Celular / WhatsApp" required>
              <input className="inp" inputMode="tel" autoComplete="tel" placeholder="(99) 99999-9999" value={f.celular} onChange={(e) => set("celular", maskPhone(e.target.value))} />
              {errors.celular && <Err>{errors.celular}</Err>}
            </Field>
            <Field label="Data de nascimento">
              <input className="inp" inputMode="numeric" placeholder="DD/MM/AAAA" value={f.nascimento} onChange={(e) => set("nascimento", maskDate(e.target.value))} />
              {errors.nascimento && <Err>{errors.nascimento}</Err>}
            </Field>
            <Field label="Gênero">
              <select className="inp" value={f.genero} onChange={(e) => set("genero", e.target.value)}>
                <option value="">Selecione</option>{GENEROS.map((g) => <option key={g}>{g}</option>)}
              </select>
            </Field>
            <Field label="CPF">
              <input className="inp" inputMode="numeric" placeholder="000.000.000-00" value={f.cpf} onChange={(e) => set("cpf", maskCPF(e.target.value))} />
              {errors.cpf && <Err>{errors.cpf}</Err>}
            </Field>
            <Field label="RG"><input className="inp" value={f.rg} maxLength={LIMITS.rg} onChange={(e) => set("rg", e.target.value)} /></Field>
            <Field label="Naturalidade" hint="Cidade / Estado" className="sm:col-span-2">
              <input className="inp" value={f.naturalidade} maxLength={LIMITS.naturalidade} onChange={(e) => set("naturalidade", e.target.value)} />
            </Field>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-5 sm:grid-cols-6">
            <Field label="País" className="sm:col-span-3"><input className="inp" value={f.pais} maxLength={LIMITS.pais} onChange={(e) => set("pais", e.target.value)} /></Field>
            <Field label="CEP" className="sm:col-span-3" hint="Preenchemos o endereço automaticamente.">
              <div className="relative">
                <input className="inp" inputMode="numeric" placeholder="00000-000" value={f.cep} onChange={(e) => onCep(e.target.value)} />
                {cepLoading && <Loader2 size={16} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-taupe" />}
              </div>
            </Field>
            <Field label="Cidade" className="sm:col-span-4"><input className="inp" value={f.cidade} maxLength={LIMITS.cidade} onChange={(e) => set("cidade", e.target.value)} /></Field>
            <Field label="Estado" className="sm:col-span-2">
              <select className="inp" value={f.estado} onChange={(e) => set("estado", e.target.value)}>
                <option value="">UF</option>{UFS.map((u) => <option key={u}>{u}</option>)}
              </select>
            </Field>
            <Field label="Endereço" className="sm:col-span-4"><input className="inp" autoComplete="street-address" value={f.endereco} maxLength={LIMITS.endereco} onChange={(e) => set("endereco", e.target.value)} /></Field>
            <Field label="Número" className="sm:col-span-2"><input className="inp" value={f.numero} maxLength={LIMITS.numero} onChange={(e) => set("numero", e.target.value)} /></Field>
            <Field label="Bairro" className="sm:col-span-3"><input className="inp" value={f.bairro} maxLength={LIMITS.bairro} onChange={(e) => set("bairro", e.target.value)} /></Field>
            <Field label="Complemento" className="sm:col-span-3"><input className="inp" value={f.complemento} maxLength={LIMITS.complemento} onChange={(e) => set("complemento", e.target.value)} /></Field>
            <Field label="Escolaridade" className="sm:col-span-3">
              <select className="inp" value={f.escolaridade} onChange={(e) => set("escolaridade", e.target.value)}>
                <option value="">Selecione</option>{ESCOLARIDADES.map((x) => <option key={x}>{x}</option>)}
              </select>
            </Field>
            <Field label="Profissão" className="sm:col-span-3"><input className="inp" value={f.profissao} maxLength={LIMITS.profissao} onChange={(e) => set("profissao", e.target.value)} /></Field>

            <Divider>Contato de emergência</Divider>
            <Field label="Nome de um parente" className="sm:col-span-3"><input className="inp" value={f.parente_nome} maxLength={LIMITS.parente_nome} onChange={(e) => set("parente_nome", e.target.value)} /></Field>
            <Field label="Telefone do parente" className="sm:col-span-3"><input className="inp" inputMode="tel" placeholder="(99) 99999-9999" value={f.parente_telefone} onChange={(e) => set("parente_telefone", maskPhone(e.target.value))} />{errors.parente_telefone && <Err>{errors.parente_telefone}</Err>}</Field>

            <Divider>Responsável legal (para menores de idade)</Divider>
            <Field label="Nome do responsável" className="sm:col-span-3"><input className="inp" value={f.responsavel_nome} maxLength={LIMITS.responsavel_nome} onChange={(e) => set("responsavel_nome", e.target.value)} /></Field>
            <Field label="CPF do responsável" className="sm:col-span-3"><input className="inp" inputMode="numeric" placeholder="000.000.000-00" value={f.responsavel_cpf} onChange={(e) => set("responsavel_cpf", maskCPF(e.target.value))} />{errors.responsavel_cpf && <Err>{errors.responsavel_cpf}</Err>}</Field>

            <Field label="Onde nos conheceu?" className="sm:col-span-6">
              <select className="inp" value={f.origem} onChange={(e) => set("origem", e.target.value)}>
                <option value="">Selecione</option>{ORIGENS.map((o) => <option key={o}>{o}</option>)}
              </select>
            </Field>

            <div className="sm:col-span-6">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-alabaster/60 p-4 text-sm font-normal leading-relaxed text-taupe">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-olive" checked={f.lgpd} onChange={(e) => set("lgpd", e.target.checked)} />
                <span>Estou ciente que o tratamento dos meus dados pessoais será realizado de acordo com a Política de Privacidade e Termos de Uso.</span>
              </label>
              {errors.lgpd && <Err>{errors.lgpd}</Err>}
            </div>
          </div>
        )}

        {sendError && <p role="alert" className="rounded-xl bg-[#F8E9E3] px-4 py-3 text-sm text-[#7A3520]">{sendError}</p>}

        <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
          {step > 0 ? <button type="button" className="btn-ghost w-full sm:w-auto" onClick={back}><ArrowLeft size={16} /> Voltar</button> : <span className="hidden sm:block" />}
          {step < 2
            ? <button type="submit" className="btn-primary w-full sm:w-auto">Próximo <ArrowRight size={16} /></button>
            : <button type="submit" className="btn-primary w-full sm:w-auto" disabled={sending}>{sending ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Concluir</button>}
        </div>
      </form>
    </main>
  );
}

function Err({ children }: { children: React.ReactNode }) {
  return <p role="alert" className="mt-1.5 text-xs font-medium text-[#9A4A2E]">{children}</p>;
}
function Divider({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-2 border-t border-line pt-5 text-sm font-bold text-olive-soft sm:col-span-6">{children}</h2>;
}
