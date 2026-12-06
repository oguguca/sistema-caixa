-- Banco na nuvem do Sistema de Caixa.
-- Rode uma vez no Supabase: SQL Editor > New query > cole este arquivo > Run.
--
-- Cada linha é um registro do aparelho (produto, venda, caixa...) guardado como JSON.
-- O dono é o usuário logado: a regra de acesso (RLS) impede que um usuário veja ou altere
-- os dados de outro, mesmo que alguém mexa no app.

create table if not exists public.registros (
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tabela text not null,
  id text not null,
  dados jsonb,
  excluido boolean not null default false,
  atualizado_em timestamptz not null default clock_timestamp(),
  primary key (usuario_id, tabela, id)
);

-- Busca rápida do que mudou desde a última sincronização.
create index if not exists registros_usuario_atualizado on public.registros (usuario_id, atualizado_em);

-- A hora da alteração é sempre a do servidor, nunca a do aparelho (que pode estar errada).
create or replace function public.registros_marcar_hora()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := clock_timestamp();
  return new;
end;
$$;

drop trigger if exists registros_marcar_hora on public.registros;
create trigger registros_marcar_hora
  before insert or update on public.registros
  for each row execute function public.registros_marcar_hora();

-- Regra de acesso: cada usuário só enxerga e altera as próprias linhas.
alter table public.registros enable row level security;

drop policy if exists "dono le" on public.registros;
create policy "dono le" on public.registros
  for select to authenticated using ((select auth.uid()) = usuario_id);

drop policy if exists "dono cria" on public.registros;
create policy "dono cria" on public.registros
  for insert to authenticated with check ((select auth.uid()) = usuario_id);

drop policy if exists "dono altera" on public.registros;
create policy "dono altera" on public.registros
  for update to authenticated
  using ((select auth.uid()) = usuario_id)
  with check ((select auth.uid()) = usuario_id);

-- Exclusões são marcadas (excluido = true) para chegarem aos outros aparelhos; não há delete pela API.
revoke all on public.registros from anon, authenticated;
grant select, insert, update on public.registros to authenticated;
