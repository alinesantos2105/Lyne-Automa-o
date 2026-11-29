-- Tabela de automações da Lyne Automação
-- Armazena regras e agendamentos; a execução externa será conectada em etapa posterior.
create table if not exists public.automations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  action_type text not null default 'prepare_post'
    check (action_type in ('prepare_post', 'send_reminder', 'share_link')),
  product_id uuid null references public.products(id) on delete set null,
  platform text not null default 'Outra',
  scheduled_for timestamptz,
  status text not null default 'draft'
    check (status in ('draft', 'active', 'paused')),
  message text,
  created_at timestamptz not null default now()
);

-- Compatibilidade com a tabela criada pela migration inicial antiga.
-- CREATE TABLE IF NOT EXISTS não adiciona colunas a uma tabela já existente.
alter table public.automations
  add column if not exists action_type text not null default 'prepare_post',
  add column if not exists product_id uuid null references public.products(id) on delete set null,
  add column if not exists platform text not null default 'Outra',
  add column if not exists scheduled_for timestamptz,
  add column if not exists status text not null default 'draft',
  add column if not exists message text;

alter table public.automations enable row level security;
drop policy if exists "Users can view their own automations" on public.automations;
create policy "Users can view their own automations" on public.automations for select using (auth.uid() = user_id);
drop policy if exists "Users can insert their own automations" on public.automations;
create policy "Users can insert their own automations" on public.automations for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update their own automations" on public.automations;
create policy "Users can update their own automations" on public.automations for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own automations" on public.automations;
create policy "Users can delete their own automations" on public.automations for delete using (auth.uid() = user_id);
create index if not exists automations_user_id_created_at_idx on public.automations (user_id, created_at desc);
