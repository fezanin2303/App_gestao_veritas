-- Banco local do consultório. O arquivo inteiro vive no IndexedDB fluxo-consultorio.
-- A nuvem só espelha. Trocar a versão do programa não apaga este banco.

create table if not exists contas (
  codigo text primary key,
  nome text not null,
  detalhe text not null default '',
  saldo_inicial real not null default 0,
  updated_at text,
  device_id text,
  sync_status text not null default 'pending',
  deleted_at text
);

create table if not exists categorias (
  codigo text primary key,
  nome text not null,
  grupo text not null,
  direcao text not null,
  updated_at text,
  device_id text,
  sync_status text not null default 'pending',
  deleted_at text
);

create table if not exists cadastros (
  codigo text primary key,
  grupo text not null,
  valor text not null,
  pai text not null default '',
  updated_at text,
  device_id text,
  sync_status text not null default 'pending',
  deleted_at text
);

create table if not exists convenios (
  codigo text primary key,
  nome text not null,
  conta text not null default '',
  forma text not null default '',
  prazo integer not null default 0,
  updated_at text,
  device_id text,
  sync_status text not null default 'pending',
  deleted_at text
);

create table if not exists formas (
  codigo text primary key,
  nome text not null,
  conta text not null default '',
  conciliacao real not null default 0,
  maquina real not null default 0,
  prazo integer not null default 0,
  antecipa integer not null default 0,
  taxa_antecipa real not null default 0,
  updated_at text,
  device_id text,
  sync_status text not null default 'pending',
  deleted_at text
);

create table if not exists socios (
  codigo text primary key,
  nome text not null,
  cota real not null,
  updated_at text,
  device_id text,
  sync_status text not null default 'pending',
  deleted_at text
);

create table if not exists regras (
  codigo text primary key,
  servico text not null,
  convenio text not null,
  forma text not null,
  conta text not null,
  valor real not null,
  updated_at text,
  device_id text,
  sync_status text not null default 'pending',
  deleted_at text
);

create table if not exists recorrentes (
  codigo text primary key,
  dia integer not null,
  valor real not null,
  categoria text not null,
  forma text not null,
  conta text not null,
  centro text not null,
  descricao text not null,
  parte text not null default '',
  varia integer not null default 0,
  updated_at text,
  device_id text,
  sync_status text not null default 'pending',
  deleted_at text
);

create table if not exists lancamentos (
  codigo text primary key,
  data text not null,
  hora text not null,
  direcao text not null,
  natureza text not null,
  valor real not null,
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
  taxa real not null default 0,
  previsao text not null default '',
  recebido text not null default '',
  cobrado real not null default 0,
  nf_numero text not null default '',
  lote text not null default '',
  paciente text not null default '',
  orcamento text not null default '',
  sessao text not null default '',
  updated_at text,
  device_id text,
  sync_status text not null default 'pending',
  deleted_at text
);

create index if not exists idx_lancamentos_data on lancamentos (data);

create table if not exists comprovantes (
  codigo text primary key,
  nome text not null default '',
  conteudo text not null default '',
  updated_at text,
  device_id text,
  sync_status text not null default 'pending',
  deleted_at text
);

create table if not exists estoque (
  codigo text primary key,
  nome text not null,
  grupo text not null,
  unidade text not null,
  minimo real not null,
  custo real not null,
  lote text not null default '',
  validade text not null default '',
  updated_at text,
  device_id text,
  sync_status text not null default 'pending',
  deleted_at text
);

create table if not exists estoque_mov (
  codigo text primary key,
  data text not null,
  item text not null,
  quantidade real not null,
  nota text not null default '',
  movimento text not null default '',
  updated_at text,
  device_id text,
  sync_status text not null default 'pending',
  deleted_at text
);

create table if not exists auditoria (
  codigo text primary key,
  quando text not null,
  papel text not null,
  texto text not null,
  updated_at text,
  device_id text,
  sync_status text not null default 'pending',
  deleted_at text
);

create table if not exists configuracoes (
  chave text primary key,
  valor text not null,
  updated_at text,
  device_id text,
  sync_status text not null default 'pending',
  deleted_at text
);
