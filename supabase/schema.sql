-- Student Expense Tracker — Supabase schema
-- Run this in: Supabase Dashboard → SQL Editor → New query → Run
--
-- Also recommended (Auth → Providers → Email):
--   turn OFF "Confirm email" while testing, so register logs you in immediately.

create extension if not exists "pgcrypto";

do $$ begin
  create type public.budget_bucket as enum (
    'NEEDS',
    'WANTS',
    'SAVINGS_INVESTING',
    'DEBT_GIVING',
    'OTHER'
  );
exception
  when duplicate_object then null;
end $$;

create table if not exists public.categories (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0 and char_length(name) <= 64),
  bucket public.budget_bucket not null default 'OTHER',
  created_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  category_id bigint references public.categories (id) on delete set null,
  amount numeric(12, 2) not null check (amount >= 0.01),
  date date not null,
  note text check (note is null or char_length(note) <= 256),
  created_at timestamptz not null default now()
);

create index if not exists categories_user_id_idx on public.categories (user_id);
create index if not exists expenses_user_id_date_idx on public.expenses (user_id, date);

alter table public.categories enable row level security;
alter table public.expenses enable row level security;

drop policy if exists "categories_select_own" on public.categories;
drop policy if exists "categories_insert_own" on public.categories;
drop policy if exists "categories_update_own" on public.categories;
drop policy if exists "categories_delete_own" on public.categories;

create policy "categories_select_own"
  on public.categories for select
  using (auth.uid() = user_id);

create policy "categories_insert_own"
  on public.categories for insert
  with check (auth.uid() = user_id);

create policy "categories_update_own"
  on public.categories for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "categories_delete_own"
  on public.categories for delete
  using (auth.uid() = user_id);

drop policy if exists "expenses_select_own" on public.expenses;
drop policy if exists "expenses_insert_own" on public.expenses;
drop policy if exists "expenses_update_own" on public.expenses;
drop policy if exists "expenses_delete_own" on public.expenses;

create policy "expenses_select_own"
  on public.expenses for select
  using (auth.uid() = user_id);

create policy "expenses_insert_own"
  on public.expenses for insert
  with check (auth.uid() = user_id);

create policy "expenses_update_own"
  on public.expenses for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "expenses_delete_own"
  on public.expenses for delete
  using (auth.uid() = user_id);
