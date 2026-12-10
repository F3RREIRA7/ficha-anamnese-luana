"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Loader2, LogOut, MessageCircle, Search, X, Eye } from "lucide-react";
import { STATUS, type Anamnese, type Status } from "@/lib/types";
import { digits, waLink } from "@/lib/masks";
import { getSupabase, hasSupabase, listAnamneses, updateStatus } from "@/lib/storage";
import { downloadFichaPdf } from "@/lib/pdf";

const badge: Record<Status, string> = {
  "Novo": "bg-rose-tint text-rose-deep",
  "Em atendimento": "bg-olive-tint text-olive-soft",
  "Arquivado": "bg-[#EEECE8] text-taupe",
};

const waMsg = (nome: string) =>
  `Olá ${nome}, recebemos sua ficha de cadastro e anamnese! Tudo certo para o nosso atendimento. Qualquer dúvida, estamos à disposição.`;

export default function Admin() {
  const [session, setSession] = useState<"loading" | "in" | "out">("loading");

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) { setSession("out"); return; }
    let alive = true;
    (async () => {
      const { data } = await sb.auth.getSession();
      if (!data.session) { if (alive) setSession("out"); return; }
      // valida o token no servidor do Supabase antes de liberar qualquer dado
      const { data: u, error } = await sb.auth.getUser();
      if (error || !u.user) { await sb.auth.signOut(); if (alive) setSession("out"); return; }
      if (alive) setSession("in");
    })();
    // o listener só pode derrubar a sessão; quem libera o painel é a validação acima ou o login
    const { data: sub } = sb.auth.onAuthStateChange((_e, sess) => { if (!sess) setSession("out"); });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);

  if (session === "loading") return null;
  if (!hasSupabase) return <Shell><p className="card p-7 text-sm text-taupe">O painel exige o Supabase configurado. Preencha <code>NEXT_PUBLIC_SUPABASE_URL</code> e <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> no <code>.env.local</code> e reinicie o servidor.</p></Shell>;
  if (session === "out") return <Login onDone={() => setSession("in")} />;
  return <Panel onLogout={() => { getSupabase()?.auth.signOut(); }} />;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-5">
      <img src="/logo.png" alt="Luana Araújo, Psicóloga" className="mx-auto mb-6 h-28 w-auto object-contain" />
      {children}
    </main>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState(""); const [pass, setPass] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const { error } = await getSupabase()!.auth.signInWithPassword({ email: email.trim(), password: pass });
    if (error) {
      setErr(
        error.status === 429 ? "Muitas tentativas. Aguarde um instante e tente novamente."
        : error.status && error.status >= 500 ? "Serviço indisponível. Tente novamente em instantes."
        : "E-mail ou senha incorretos."
      );
      setBusy(false);
      return;
    }
    onDone();
  }

  return (
    <Shell>
      <form className="card space-y-5 p-7" onSubmit={submit}>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Área restrita</h1>
          <p className="mt-1 text-sm text-taupe">Entre para ver as fichas recebidas.</p>
        </div>
        <div><label className="mb-1.5 block text-[13px] font-semibold">E-mail</label>
          <input className="inp" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setErr(""); }} /></div>
        <div><label className="mb-1.5 block text-[13px] font-semibold">Senha</label>
          <input className="inp" type="password" autoComplete="current-password" value={pass} onChange={(e) => { setPass(e.target.value); setErr(""); }} /></div>
        {err && <p role="alert" className="text-xs font-medium text-[#9A4A2E]">{err}</p>}
        <button className="btn-primary w-full" type="submit" disabled={busy || !email || !pass}>
          {busy && <Loader2 size={16} className="animate-spin" />} Entrar
        </button>
      </form>
    </Shell>
  );
}

function Panel({ onLogout }: { onLogout: () => void }) {
  const [items, setItems] = useState<Anamnese[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Status | "Todos">("Todos");
  const [open, setOpen] = useState<Anamnese | null>(null);
  const [pdfId, setPdfId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setItems(await listAnamneses()); } catch { setError("Não foi possível carregar as fichas. Atualize a página ou entre novamente."); }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase(), td = digits(q);
    return items.filter((a) =>
      (filter === "Todos" || a.status === filter) &&
      (!t || a.nome.toLowerCase().includes(t) || (td && digits(a.cpf).includes(td))));
  }, [items, q, filter]);

  async function changeStatus(a: Anamnese, status: Status) {
    try {
      await updateStatus(a.id, status);
      setItems((l) => l.map((x) => (x.id === a.id ? { ...x, status } : x)));
      setOpen((o) => (o && o.id === a.id ? { ...o, status } : o));
    } catch { setError("Não foi possível atualizar o status."); }
  }
  async function pdf(a: Anamnese) {
    setPdfId(a.id);
    try { await downloadFichaPdf(a); } catch { setError("Não foi possível gerar o PDF."); } finally { setPdfId(null); }
  }

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Fichas recebidas</h1>
          <p className="mt-1 text-sm text-taupe">
            {items.length} {items.length === 1 ? "ficha" : "fichas"} · armazenamento: {hasSupabase ? "Supabase" : "este navegador (localStorage)"}
          </p>
        </div>
        <button className="btn-ghost" onClick={onLogout}><LogOut size={16} /> Sair</button>
      </header>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-taupe" />
          <input className="inp pl-10" placeholder="Buscar por nome ou CPF" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="inp sm:w-52" value={filter} onChange={(e) => setFilter(e.target.value as Status | "Todos")} aria-label="Filtrar por status">
          <option>Todos</option>{STATUS.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      {error && <p role="alert" className="mb-4 rounded-xl bg-[#F8E9E3] px-4 py-3 text-sm text-[#7A3520]">{error}</p>}

      <div className="card overflow-hidden">
        {loading ? (
          <p className="flex items-center gap-2 p-8 text-sm text-taupe"><Loader2 size={16} className="animate-spin" /> Carregando fichas…</p>
        ) : shown.length === 0 ? (
          <p className="p-8 text-sm text-taupe">{items.length ? "Nenhuma ficha corresponde à busca." : "Nenhuma ficha recebida ainda. Quando alguém concluir o formulário, ela aparece aqui."}</p>
        ) : (
          <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-line bg-alabaster/70 text-xs text-taupe">
                <tr><th className="px-5 py-3 font-semibold">Paciente</th><th className="px-3 py-3 font-semibold">Contato</th><th className="px-3 py-3 font-semibold">Recebida em</th><th className="px-3 py-3 font-semibold">Status</th><th className="px-5 py-3 text-right font-semibold">Ações</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.map((a) => (
                  <tr key={a.id} className="hover:bg-alabaster/50">
                    <td className="px-5 py-3.5"><p className="font-semibold">{a.nome}</p><p className="text-xs text-taupe">{a.cpf || "CPF não informado"}</p></td>
                    <td className="px-3 py-3.5 text-taupe"><p>{a.celular}</p><p className="text-xs">{a.email}</p></td>
                    <td className="px-3 py-3.5 text-taupe">{new Date(a.created_at).toLocaleDateString("pt-BR")}</td>
                    <td className="px-3 py-3.5"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badge[a.status]}`}>{a.status}</span></td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <IconBtn label="Ver ficha" onClick={() => setOpen(a)}><Eye size={16} /></IconBtn>
                        <a aria-label="Enviar WhatsApp" title="Enviar WhatsApp" target="_blank" rel="noreferrer" href={waLink(a.celular, waMsg(a.nome))} className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-olive-soft transition hover:bg-olive-tint"><MessageCircle size={16} /></a>
                        <IconBtn label="Baixar Ficha PDF" onClick={() => pdf(a)}>{pdfId === a.id ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}</IconBtn>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="divide-y divide-line md:hidden">
            {shown.map((a) => (
              <li key={a.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{a.nome}</p>
                    <p className="mt-0.5 text-xs text-taupe">{a.celular} · {new Date(a.created_at).toLocaleDateString("pt-BR")}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${badge[a.status]}`}>{a.status}</span>
                </div>
                <div className="flex gap-2">
                  <button type="button" className="btn-ghost flex-1 px-3" onClick={() => setOpen(a)}><Eye size={16} /> Ver</button>
                  <a aria-label="Enviar WhatsApp" target="_blank" rel="noreferrer" href={waLink(a.celular, waMsg(a.nome))} className="btn-ghost px-4"><MessageCircle size={16} /></a>
                  <button type="button" className="btn-primary flex-1 px-3" onClick={() => pdf(a)} disabled={pdfId === a.id}>
                    {pdfId === a.id ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} PDF
                  </button>
                </div>
              </li>
            ))}
          </ul>
          </>
        )}
      </div>

      {open && <Drawer a={open} onClose={() => setOpen(null)} onStatus={changeStatus} onPdf={pdf} pdfBusy={pdfId === open.id} />}
    </main>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-olive-soft transition hover:bg-olive-tint">{children}</button>;
}

function Drawer({ a, onClose, onStatus, onPdf, pdfBusy }: { a: Anamnese; onClose: () => void; onStatus: (a: Anamnese, s: Status) => void; onPdf: (a: Anamnese) => void; pdfBusy: boolean }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  const end = [a.endereco, a.numero && `nº ${a.numero}`, a.complemento, a.bairro].filter(Boolean).join(", ");
  const groups: [string, [string, string][]][] = [
    ["Anamnese", [
      ["Motivo da consulta", a.motivo],
      ["Acompanhamento anterior", a.acompanhamento_anterior === "Sim" ? `Sim — ${a.acompanhamento_qual || "não especificado"}` : "Não"],
      ["Medicação ou alergia", a.medicacao_alergia === "Sim" ? `Sim — ${a.medicacao_quais || "não especificado"}` : "Não"],
      ["Observações", a.observacoes]]],
    ["Dados pessoais", [["E-mail", a.email], ["Celular", a.celular], ["Nascimento", a.nascimento], ["Gênero", a.genero], ["CPF", a.cpf], ["RG", a.rg], ["Naturalidade", a.naturalidade], ["Escolaridade", a.escolaridade], ["Profissão", a.profissao], ["Onde nos conheceu", a.origem]]],
    ["Endereço", [["Endereço", end], ["CEP", a.cep], ["Cidade / UF", [a.cidade, a.estado].filter(Boolean).join(" / ")], ["País", a.pais]]],
    ["Emergência e responsável", [["Parente", a.parente_nome], ["Telefone do parente", a.parente_telefone], ["Responsável legal", a.responsavel_nome], ["CPF do responsável", a.responsavel_cpf]]],
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`Ficha de ${a.nome}`}>
      <div className="absolute inset-0 bg-carbon/40" onClick={onClose} />
      <aside className="relative flex h-[100dvh] w-full max-w-lg flex-col bg-alabaster shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-line bg-white px-6 py-5">
          <div>
            <h2 className="text-xl font-bold tracking-tight">{a.nome}</h2>
            <p className="mt-0.5 text-xs text-taupe">Recebida em {new Date(a.created_at).toLocaleString("pt-BR")}</p>
          </div>
          <button aria-label="Fechar" onClick={onClose} className="rounded-lg p-1.5 text-taupe hover:bg-alabaster"><X size={20} /></button>
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold">Status</label>
            <select className="inp" value={a.status} onChange={(e) => onStatus(a, e.target.value as Status)}>{STATUS.map((s) => <option key={s}>{s}</option>)}</select>
          </div>
          {groups.map(([title, rows]) => (
            <section key={title}>
              <h3 className="mb-2 text-sm font-bold text-olive-soft">{title}</h3>
              <dl className="divide-y divide-line rounded-xl border border-line bg-white text-sm">
                {rows.map(([k, v]) => (
                  <div key={k} className="px-4 py-2.5"><dt className="text-xs text-taupe">{k}</dt><dd className="mt-0.5 whitespace-pre-wrap">{v || "—"}</dd></div>
                ))}
              </dl>
            </section>
          ))}
        </div>

        <footer className="flex gap-3 border-t border-line bg-white px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
          <a className="btn-ghost flex-1 px-3" target="_blank" rel="noreferrer" href={waLink(a.celular, waMsg(a.nome))}><MessageCircle size={16} /> WhatsApp</a>
          <button className="btn-primary flex-1 px-3" onClick={() => onPdf(a)} disabled={pdfBusy}>
            {pdfBusy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} Baixar Ficha PDF
          </button>
        </footer>
      </aside>
    </div>
  );
}
