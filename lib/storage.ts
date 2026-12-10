import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Anamnese, NovaAnamnese } from "./types";
import { sanitizeForm } from "./sanitize";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const hasSupabase = Boolean(url && key && url.startsWith("http"));

let client: SupabaseClient | null = null;
function sb() {
  if (!client && hasSupabase) client = createClient(url!, key!);
  return client!;
}

export function getSupabase(): SupabaseClient | null {
  return hasSupabase ? sb() : null;
}

const LS_KEY = "anamneses";
function readLocal(): Anamnese[] {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || "[]"); } catch { return []; }
}
function writeLocal(list: Anamnese[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(list));
}

export async function saveAnamnese(input: NovaAnamnese): Promise<void> {
  const data = sanitizeForm(input);
  if (hasSupabase) {
    const { error } = await sb().from("anamneses").insert({ ...data, status: "Novo" });
    if (error) throw new Error(error.message);
    return;
  }
  // Sem Supabase, o localStorage só é usado em desenvolvimento; em produção os dados seriam perdidos.
  if (process.env.NODE_ENV === "production") throw new Error("Armazenamento não configurado.");
  const item: Anamnese = { ...data, id: crypto.randomUUID(), status: "Novo", created_at: new Date().toISOString() };
  writeLocal([item, ...readLocal()]);
}

export async function listAnamneses(): Promise<Anamnese[]> {
  if (hasSupabase) {
    const { data, error } = await sb().from("anamneses").select("*").order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Anamnese[];
  }
  return readLocal();
}

export async function deleteAnamnese(id: string): Promise<void> {
  if (hasSupabase) {
    // .select() devolve as linhas apagadas: com RLS, um delete sem permissão não dá erro, apenas apaga 0 linhas
    const { data, error } = await sb().from("anamneses").delete().eq("id", id).select("id");
    if (error) throw new Error("delete_failed");
    if (!data || data.length === 0) throw new Error("not_deleted");
    return;
  }
  writeLocal(readLocal().filter((a) => a.id !== id));
}
