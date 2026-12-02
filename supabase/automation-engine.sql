-- Motor de execução da Lyne: histórico auditável e proteção contra duplicidade.
-- Execute este arquivo no SQL Editor do Supabase antes de publicar a Edge Function atualizada.

create table if not exists public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  automation_id uuid not null references public.automations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  scheduled_for timestamptz,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null default 'processing'
    check (status in ('processing','success','failed','needs_action')),
  action_type text not null,
  result_message text,
  error_message text,
  attempt integer not null default 1 check (attempt > 0),
  created_at timestamptz not null default now()
);

alter table public.automation_runs enable row level security;
drop policy if exists "Users can view their own automation runs" on public.automation_runs;
create policy "Users can view their own automation runs"
  on public.automation_runs for select
  using (auth.uid() = user_id);

create index if not exists automation_runs_user_created_idx
  on public.automation_runs(user_id, created_at desc);
create index if not exists automation_runs_automation_created_idx
  on public.automation_runs(automation_id, created_at desc);

-- Uma automação só pode ter uma execução por horário agendado.
create unique index if not exists automation_runs_once_per_schedule_idx
  on public.automation_runs(automation_id, scheduled_for)
  where scheduled_for is not null and status in ('processing','success','needs_action');

-- Controle de tentativas e última execução.
alter table public.automations
  add column if not exists last_run_status text,
  add column if not exists last_run_message text,
  add column if not exists retry_count integer not null default 0;

