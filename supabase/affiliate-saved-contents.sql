-- Lyne Automação: biblioteca de conteúdos sincronizada por conta
create table if not exists public.affiliate_saved_contents (
  id bigint not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  product text not null default '',
  platform text not null default 'Automático',
  format text not null default 'Formato automático',
  saved_at text not null default '',
  created_at timestamptz not null default now(),
  primary key (id, user_id)
);

create index if not exists affiliate_saved_contents_user_created_idx
  on public.affiliate_saved_contents (user_id, created_at desc);

alter table public.affiliate_saved_contents enable row level security;

drop policy if exists "Users can view own saved contents" on public.affiliate_saved_contents;
create policy "Users can view own saved contents"
  on public.affiliate_saved_contents for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own saved contents" on public.affiliate_saved_contents;
create policy "Users can insert own saved contents"
  on public.affiliate_saved_contents for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own saved contents" on public.affiliate_saved_contents;
create policy "Users can update own saved contents"
  on public.affiliate_saved_contents for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own saved contents" on public.affiliate_saved_contents;
create policy "Users can delete own saved contents"
  on public.affiliate_saved_contents for delete
  using (auth.uid() = user_id);
