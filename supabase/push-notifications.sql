-- Infraestrutura de notificações push da Lyne.
-- Execute no SQL Editor do Supabase depois de publicar os arquivos do projeto.

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  subscription jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;
-- A tabela é acessada somente pelas Edge Functions com a chave service_role.
-- Não criar políticas públicas para esta tabela.

alter table public.automations
  add column if not exists notification_sent_at timestamptz;

create index if not exists automations_due_notifications_idx
  on public.automations (scheduled_for)
  where status = 'active' and notification_sent_at is null;

create index if not exists push_subscriptions_user_id_idx
  on public.push_subscriptions (user_id);
