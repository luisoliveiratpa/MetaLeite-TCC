-- =====================================================================
-- MetaLeite - Atualizacao 4: parametros do desempenho por animal
-- Guarda, por produtor, os valores usados para estimar receita e custo
-- de cada vaca (preco do litro, racao e volumoso).
-- Como usar: Supabase > SQL Editor > New query > colar tudo > Run.
-- Pode ser executado mais de uma vez sem erro.
-- =====================================================================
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
