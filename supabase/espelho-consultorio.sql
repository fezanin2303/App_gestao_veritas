-- Espelho do consultório. Projeto App_gestao_veritas (vaphsayxfslosnvyngop).
-- Não usar o projeto hikgutvdbtckxggblpab (controle financeiro pessoal).
-- A chave publicável não executa este arquivo. Rode no SQL Editor.
-- Idempotente.

create extension if not exists pgcrypto;

create table if not exists public.contas (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  codigo text not null,
  nome text not null,
  detalhe text not null default '',
  saldo_inicial double precision not null default 0,
  updated_at timestamptz not null default now(),
  device_id text,
  sync_status text not null default 'pending',
  deleted_at timestamptz,
  primary key (user_id, codigo)
);

create table if not exists public.categorias (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  codigo text not null,
  nome text not null,
  grupo text not null,
  direcao text not null,
  updated_at timestamptz not null default now(),
  device_id text,
  sync_status text not null default 'pending',
  deleted_at timestamptz,
  primary key (user_id, codigo)
);

create table if not exists public.cadastros (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  codigo text not null,
  grupo text not null,
  valor text not null,
  updated_at timestamptz not null default now(),
  device_id text,
  sync_status text not null default 'pending',
  deleted_at timestamptz,
  primary key (user_id, codigo)
);

create table if not exists public.convenios (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  codigo text not null,
  nome text not null,
  conta text not null default '',
  forma text not null default '',
  prazo integer not null default 0,
  updated_at timestamptz not null default now(),
  device_id text,
  sync_status text not null default 'pending',
  deleted_at timestamptz,
  primary key (user_id, codigo)
);

create table if not exists public.formas (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  codigo text not null,
  nome text not null,
  conta text not null default '',
  conciliacao double precision not null default 0,
  maquina double precision not null default 0,
  prazo integer not null default 0,
  antecipa integer not null default 0,
  taxa_antecipa double precision not null default 0,
  updated_at timestamptz not null default now(),
  device_id text,
  sync_status text not null default 'pending',
  deleted_at timestamptz,
  primary key (user_id, codigo)
);

create table if not exists public.socios (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  codigo text not null,
  nome text not null,
  cota double precision not null,
  updated_at timestamptz not null default now(),
  device_id text,
  sync_status text not null default 'pending',
  deleted_at timestamptz,
  primary key (user_id, codigo)
);

create table if not exists public.regras (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  codigo text not null,
  servico text not null,
  convenio text not null,
  forma text not null,
  conta text not null,
  valor double precision not null,
  updated_at timestamptz not null default now(),
  device_id text,
  sync_status text not null default 'pending',
  deleted_at timestamptz,
  primary key (user_id, codigo)
);

create table if not exists public.recorrentes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  codigo text not null,
  dia integer not null,
  valor double precision not null,
  categoria text not null,
  forma text not null,
  conta text not null,
  centro text not null,
  descricao text not null,
  parte text not null default '',
  varia integer not null default 0,
  updated_at timestamptz not null default now(),
  device_id text,
  sync_status text not null default 'pending',
  deleted_at timestamptz,
  primary key (user_id, codigo)
);

create table if not exists public.lancamentos (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  codigo text not null,
  data text not null,
  hora text not null,
  direcao text not null,
  natureza text not null,
  valor double precision not null,
  categoria text not null default '',
  forma text not null default '',
  conta text not null,
  conta_destino text not null default '',
  centro text not null default '',
  descricao text not null,
  parte text not null default '',
  servico text not null default '',
  convenio text not null default '',
  socio text not null default '',
  nf text not null default 'nao',
  recorrente text not null default '',
  subcategoria text not null default '',
  fornecedor text not null default '',
  comprovante text not null default '',
  updated_at timestamptz not null default now(),
  device_id text,
  sync_status text not null default 'pending',
  deleted_at timestamptz,
  primary key (user_id, codigo)
);

create table if not exists public.comprovantes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  codigo text not null,
  nome text not null default '',
  conteudo text not null default '',
  updated_at timestamptz not null default now(),
  device_id text,
  sync_status text not null default 'pending',
  deleted_at timestamptz,
  primary key (user_id, codigo)
);

create table if not exists public.estoque (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  codigo text not null,
  nome text not null,
  grupo text not null,
  unidade text not null,
  minimo double precision not null,
  custo double precision not null,
  updated_at timestamptz not null default now(),
  device_id text,
  sync_status text not null default 'pending',
  deleted_at timestamptz,
  primary key (user_id, codigo)
);

create table if not exists public.estoque_mov (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  codigo text not null,
  data text not null,
  item text not null,
  quantidade double precision not null,
  nota text not null default '',
  updated_at timestamptz not null default now(),
  device_id text,
  sync_status text not null default 'pending',
  deleted_at timestamptz,
  primary key (user_id, codigo)
);

create table if not exists public.auditoria (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  codigo text not null,
  quando text not null,
  papel text not null,
  texto text not null,
  updated_at timestamptz not null default now(),
  device_id text,
  sync_status text not null default 'pending',
  deleted_at timestamptz,
  primary key (user_id, codigo)
);

create table if not exists public.configuracoes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chave text not null,
  valor text not null,
  updated_at timestamptz not null default now(),
  device_id text,
  sync_status text not null default 'pending',
  deleted_at timestamptz,
  primary key (user_id, chave)
);

do $$
declare
  t text;
begin
  alter table public.lancamentos add column if not exists subcategoria text not null default '';
  alter table public.lancamentos add column if not exists fornecedor text not null default '';
  alter table public.lancamentos add column if not exists comprovante text not null default '';
  alter table public.lancamentos add column if not exists taxa double precision not null default 0;
  alter table public.lancamentos add column if not exists previsao text not null default '';
  alter table public.lancamentos add column if not exists recebido text not null default '';
  foreach t in array array[
    'contas','categorias','cadastros','convenios','formas','socios','regras','recorrentes','lancamentos','comprovantes',
    'estoque','estoque_mov','auditoria','configuracoes'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, public', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists cf_select_own on public.%I', t);
    execute format('drop policy if exists cf_insert_own on public.%I', t);
    execute format('drop policy if exists cf_update_own on public.%I', t);
    execute format('drop policy if exists cf_delete_own on public.%I', t);
    execute format('create policy cf_select_own on public.%I for select to authenticated using (auth.uid() = user_id and deleted_at is null)', t);
    execute format('create policy cf_insert_own on public.%I for insert to authenticated with check (auth.uid() = user_id)', t);
    execute format('create policy cf_update_own on public.%I for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
    execute format('create policy cf_delete_own on public.%I for delete to authenticated using (auth.uid() = user_id)', t);
  end loop;
end $$;

notify pgrst, 'reload schema';
