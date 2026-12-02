-- =====================================================================
-- MetaLeite - Script do banco de dados (PostgreSQL / Supabase)
-- Baseado no DER do Capitulo 3 do TCC + requisitos RF01 a RF10.
-- Como usar: Supabase > SQL Editor > New query > colar tudo > Run.
-- Pode ser executado mais de uma vez sem erro (usa IF NOT EXISTS / OR REPLACE).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) PRODUTOR  (a senha fica no Supabase Auth, criptografada com bcrypt)
-- ---------------------------------------------------------------------
create table if not exists public.produtores (
  id        uuid primary key references auth.users (id) on delete cascade,
  nome      text not null,
  email     text not null,
  criado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2) ANIMAL  (RF01, RF10)
--    brinco_numero e unico POR produtor (CT02: bloqueia brinco duplicado)
-- ---------------------------------------------------------------------
create table if not exists public.animais (
  id                 bigint generated always as identity primary key,
  id_produtor        uuid not null default auth.uid()
                       references public.produtores (id) on delete cascade,
  brinco_numero      text not null,
  nome               text,
  raca               text not null,
  data_nascimento    date,
  status_produtivo   text not null default 'Lactacao'
                       check (status_produtivo in ('Lactacao', 'Seca', 'Novilha', 'Bezerro')),
  estado_reprodutivo text not null default 'Vazia'
                       check (estado_reprodutivo in ('Vazia', 'Inseminada', 'Prenhe')),
  data_inseminacao   date,
  criado_em          timestamptz not null default now(),
  unique (id_produtor, brinco_numero)
);

-- ---------------------------------------------------------------------
-- 3) PRODUCAO_LEITE  (RF02)  - id_animal vazio = producao do rebanho/lote
--    (tabela necessaria para o RF02; incluir no DER da Figura 2)
-- ---------------------------------------------------------------------
create table if not exists public.producao_leite (
  id          bigint generated always as identity primary key,
  id_produtor uuid not null default auth.uid()
                references public.produtores (id) on delete cascade,
  id_animal   bigint references public.animais (id) on delete set null,
  data        date not null default current_date,
  litros      numeric(8, 2) not null check (litros > 0),
  criado_em   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 4) VACINA_APLICADA  (RF03)
--    aplicada = false -> agendada | true -> ja aplicada
-- ---------------------------------------------------------------------
create table if not exists public.vacinas_aplicadas (
  id             bigint generated always as identity primary key,
  id_produtor    uuid not null default auth.uid()
                   references public.produtores (id) on delete cascade,
  id_animal      bigint not null references public.animais (id) on delete cascade,
  nome_vacina    text not null,
  data_aplicacao date not null,
  data_reforco   date,
  aplicada       boolean not null default false,
  criado_em      timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 5) INSUMO  (RF04, RF05)  - alerta quando quantidade <= qtd_minima
-- ---------------------------------------------------------------------
create table if not exists public.insumos (
  id             bigint generated always as identity primary key,
  id_produtor    uuid not null default auth.uid()
                   references public.produtores (id) on delete cascade,
  nome           text not null,
  categoria      text not null default 'Racao'
                   check (categoria in ('Racao', 'Volumoso', 'Vacina', 'Medicamento', 'Outro')),
  quantidade     numeric(10, 2) not null default 0 check (quantidade >= 0),
  unidade_medida text not null default 'kg',
  qtd_minima     numeric(10, 2) not null default 0 check (qtd_minima >= 0),
  criado_em      timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 6) LANCAMENTO_FINANCEIRO  (RF06, RF07)  - tipo: E = entrada, S = saida
-- ---------------------------------------------------------------------
create table if not exists public.lancamentos_financeiros (
  id          bigint generated always as identity primary key,
  id_produtor uuid not null default auth.uid()
                references public.produtores (id) on delete cascade,
  tipo        text not null check (tipo in ('E', 'S')),
  valor       numeric(12, 2) not null check (valor > 0),
  descricao   text not null,
  data        date not null default current_date,
  criado_em   timestamptz not null default now()
);

-- Indices para deixar as consultas rapidas (RNF02)
create index if not exists idx_animais_produtor   on public.animais (id_produtor);
create index if not exists idx_producao_data      on public.producao_leite (id_produtor, data);
create index if not exists idx_vacinas_animal     on public.vacinas_aplicadas (id_animal);
create index if not exists idx_insumos_produtor   on public.insumos (id_produtor);
create unique index if not exists insumos_nome_unico
  on public.insumos (id_produtor, categoria, lower(btrim(nome)));
create index if not exists idx_lanc_data          on public.lancamentos_financeiros (id_produtor, data);

-- ---------------------------------------------------------------------
-- 7) CADASTRO AUTOMATICO DO PRODUTOR (RF09)
--    Quando alguem cria conta no Supabase Auth, a linha em "produtores"
--    e criada sozinha, usando o nome enviado pelo aplicativo.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.produtores (id, nome, email)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nome', ''), 'Produtor'),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 8) SEGURANCA (RNF06) - Row Level Security
--    Cada produtor so enxerga e altera os PROPRIOS dados.
-- ---------------------------------------------------------------------
alter table public.produtores               enable row level security;
alter table public.animais                  enable row level security;
alter table public.producao_leite           enable row level security;
alter table public.vacinas_aplicadas        enable row level security;
alter table public.insumos                  enable row level security;
alter table public.lancamentos_financeiros  enable row level security;

drop policy if exists "produtor_proprio" on public.produtores;
create policy "produtor_proprio" on public.produtores
  for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "dono_animais" on public.animais;
create policy "dono_animais" on public.animais
  for all to authenticated
  using (id_produtor = auth.uid()) with check (id_produtor = auth.uid());

drop policy if exists "dono_producao" on public.producao_leite;
create policy "dono_producao" on public.producao_leite
  for all to authenticated
  using (id_produtor = auth.uid()) with check (id_produtor = auth.uid());

drop policy if exists "dono_vacinas" on public.vacinas_aplicadas;
create policy "dono_vacinas" on public.vacinas_aplicadas
  for all to authenticated
  using (id_produtor = auth.uid()) with check (id_produtor = auth.uid());

drop policy if exists "dono_insumos" on public.insumos;
create policy "dono_insumos" on public.insumos
  for all to authenticated
  using (id_produtor = auth.uid()) with check (id_produtor = auth.uid());

drop policy if exists "dono_lancamentos" on public.lancamentos_financeiros;
create policy "dono_lancamentos" on public.lancamentos_financeiros
  for all to authenticated
  using (id_produtor = auth.uid()) with check (id_produtor = auth.uid());

-- Permissoes para usuarios logados (o RLS acima continua filtrando por dono)
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.produtores,
  public.animais,
  public.producao_leite,
  public.vacinas_aplicadas,
  public.insumos,
  public.lancamentos_financeiros
to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- ---------------------------------------------------------------------
-- 9) PARAMETROS DO DESEMPENHO POR ANIMAL
-- ---------------------------------------------------------------------
create table if not exists public.parametros_desempenho (
  id_produtor         uuid primary key default auth.uid()
                        references public.produtores (id) on delete cascade,
  preco_litro         numeric(10, 2) not null default 0 check (preco_litro >= 0),
  litros_por_kg_racao numeric(10, 2) not null default 3 check (litros_por_kg_racao > 0),
  preco_kg_racao      numeric(10, 2) not null default 0 check (preco_kg_racao >= 0),
  kg_volumoso_dia     numeric(10, 2) not null default 0 check (kg_volumoso_dia >= 0),
  preco_kg_volumoso   numeric(10, 2) not null default 0 check (preco_kg_volumoso >= 0),
  atualizado_em       timestamptz not null default now()
);

alter table public.parametros_desempenho enable row level security;

drop policy if exists "dono_parametros" on public.parametros_desempenho;
create policy "dono_parametros" on public.parametros_desempenho
  for all to authenticated
  using (id_produtor = auth.uid()) with check (id_produtor = auth.uid());
