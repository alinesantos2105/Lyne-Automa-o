-- Fila de ofertas sincronizada na nuvem
-- Execute este arquivo no SQL Editor do Supabase.

create table if not exists public.affiliate_offer_queue (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  product_name text not null,
  channel text not null default 'WhatsApp',
  scheduled_at timestamptz not null,
  shared_at timestamptz,
  message text not null,
  status text not null default 'pending'
    check (status in ('pending', 'shared')),
  created_at timestamptz not null default now()
);

create index if not exists affiliate_offer_queue_user_schedule_idx
  on public.affiliate_offer_queue (user_id, scheduled_at);

alter table public.affiliate_offer_queue enable row level security;

drop policy if exists "Users can view their own offer queue" on public.affiliate_offer_queue;
create policy "Users can view their own offer queue"
  on public.affiliate_offer_queue for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own offer queue" on public.affiliate_offer_queue;
create policy "Users can insert their own offer queue"
  on public.affiliate_offer_queue for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own offer queue" on public.affiliate_offer_queue;
create policy "Users can update their own offer queue"
  on public.affiliate_offer_queue for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own offer queue" on public.affiliate_offer_queue;
create policy "Users can delete their own offer queue"
  on public.affiliate_offer_queue for delete
  using (auth.uid() = user_id);
