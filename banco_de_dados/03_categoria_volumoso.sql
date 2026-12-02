-- =====================================================================
-- MetaLeite - Atualizacao 2: nova categoria de insumo "Volumoso"
-- Como usar: Supabase > SQL Editor > New query > colar tudo > Run.
-- Pode ser executado mais de uma vez sem erro.
-- Os insumos ja cadastrados nao sao alterados.
-- =====================================================================
alter table public.insumos drop constraint if exists insumos_categoria_check;

alter table public.insumos
  add constraint insumos_categoria_check
  check (categoria in ('Racao', 'Volumoso', 'Vacina', 'Medicamento', 'Outro'));
