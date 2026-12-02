-- =====================================================================
-- MetaLeite - Atualizacao 3: estoque sem insumos duplicados
-- 1) Junta os insumos repetidos (mesmo nome na mesma categoria) somando
--    as quantidades; fica a linha mais antiga.
-- 2) Cria uma regra para o banco nao aceitar mais repetidos.
-- Como usar: Supabase > SQL Editor > New query > colar tudo > Run.
-- =====================================================================

-- 1a) soma as quantidades na linha mais antiga de cada grupo repetido
with grupos as (
  select id_produtor, categoria, lower(btrim(nome)) as chave,
         min(id) as manter, sum(quantidade) as total
  from public.insumos
  group by id_produtor, categoria, lower(btrim(nome))
  having count(*) > 1
)
update public.insumos i
set quantidade = g.total
from grupos g
where i.id = g.manter;

-- 1b) apaga as linhas repetidas (todas, menos a mais antiga)
delete from public.insumos i
using (
  select id_produtor, categoria, lower(btrim(nome)) as chave, min(id) as manter
  from public.insumos
  group by id_produtor, categoria, lower(btrim(nome))
  having count(*) > 1
) g
where i.id_produtor = g.id_produtor
  and i.categoria = g.categoria
  and lower(btrim(i.nome)) = g.chave
  and i.id <> g.manter;

-- 2) regra: nao pode haver dois insumos com o mesmo nome na mesma categoria
create unique index if not exists insumos_nome_unico
  on public.insumos (id_produtor, categoria, lower(btrim(nome)));
