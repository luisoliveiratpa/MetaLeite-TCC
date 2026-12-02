-- =====================================================================
-- MetaLeite - Atualizacao 1: data da inseminacao (controle do periodo seco)
-- Como usar: Supabase > SQL Editor > New query > colar tudo > Run.
-- Pode ser executado mais de uma vez sem erro.
-- Os animais ja cadastrados ficam com a data vazia; edite-os no app.
-- =====================================================================
alter table public.animais
  add column if not exists data_inseminacao date;

comment on column public.animais.data_inseminacao is
  'Data da inseminacao; mesma data usada ao confirmar a prenhez. Parto previsto = +283 dias; secagem = parto - 60 dias.';
