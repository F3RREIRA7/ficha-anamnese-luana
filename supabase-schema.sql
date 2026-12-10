-- Execute no SQL Editor do Supabase
create extension if not exists "pgcrypto";

create table if not exists public.anamneses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  status text not null default 'Novo' check (status in ('Novo','Em atendimento','Arquivado')),

  -- Etapa 1
  motivo text not null,
  acompanhamento_anterior text not null default 'Não',
  acompanhamento_qual text,
  medicacao_alergia text not null default 'Não',
  medicacao_quais text,
  observacoes text,

  -- Etapa 2
  nome text not null,
  email text not null,
  celular text not null,
  nascimento text,
  genero text,
  cpf text,
  rg text,
  naturalidade text,

  -- Etapa 3
  pais text default 'Brasil',
  cep text,
  cidade text,
  estado text,
  endereco text,
  numero text,
  bairro text,
  complemento text,
  escolaridade text,
  profissao text,
  parente_nome text,
  parente_telefone text,
  responsavel_nome text,
  responsavel_cpf text,
  origem text,
  lgpd boolean not null default false
);

create index if not exists anamneses_nome_idx on public.anamneses (nome);
create index if not exists anamneses_cpf_idx on public.anamneses (cpf);

alter table public.anamneses enable row level security;

-- Remove políticas antigas de teste (caso já tenham sido criadas).
drop policy if exists "anon_insert" on public.anamneses;
drop policy if exists "anon_select_teste" on public.anamneses;
drop policy if exists "anon_update_teste" on public.anamneses;
drop policy if exists "admin_all" on public.anamneses;

-- Visitantes (formulário público) só podem ENVIAR fichas. Não conseguem ler nem editar.
create policy "anon_insert" on public.anamneses
  for insert to anon with check (status = 'Novo' and lgpd = true);

-- Usuários autenticados (Supabase Auth) têm acesso total, usado pelo painel /admin.
-- IMPORTANTE: desative "Allow new users to sign up" em Authentication > Sign In / Providers,
-- senão qualquer pessoa poderia criar uma conta e ler as fichas. Crie o usuário da psicóloga
-- manualmente em Authentication > Users > Add user (marque "Auto Confirm User").
create policy "admin_all" on public.anamneses
  for all to authenticated using (true) with check (true);

-- Limites de tamanho no servidor (defesa contra payloads abusivos enviados direto à API).
alter table public.anamneses drop constraint if exists anamneses_limites;
alter table public.anamneses add constraint anamneses_limites check (
  char_length(motivo) between 1 and 2000
  and char_length(nome) between 1 and 150
  and char_length(email) between 3 and 200
  and char_length(celular) <= 20
  and char_length(coalesce(acompanhamento_qual, '')) <= 300
  and char_length(coalesce(medicacao_quais, '')) <= 500
  and char_length(coalesce(observacoes, '')) <= 3000
  and char_length(coalesce(nascimento, '')) <= 10
  and char_length(coalesce(cpf, '')) <= 14
  and char_length(coalesce(responsavel_cpf, '')) <= 14
  and char_length(coalesce(rg, '')) <= 20
  and char_length(coalesce(naturalidade, '')) <= 100
  and char_length(coalesce(cidade, '')) <= 100
  and char_length(coalesce(endereco, '')) <= 200
  and char_length(coalesce(bairro, '')) <= 100
  and char_length(coalesce(complemento, '')) <= 100
  and char_length(coalesce(profissao, '')) <= 100
  and char_length(coalesce(parente_nome, '')) <= 150
  and char_length(coalesce(responsavel_nome, '')) <= 150
);
