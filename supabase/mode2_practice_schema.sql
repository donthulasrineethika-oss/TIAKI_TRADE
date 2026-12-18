-- TIME MACHINE — Mode 2 (Smart Investment Practice) Supabase Schema
-- Educational virtual trading tables with strict Row Level Security (RLS).
-- Virtual money only; no real brokerage integration.

create table if not exists public.practice_portfolios (
  user_id uuid primary key references auth.users (id) on delete cascade,
  cash_balance numeric(14, 2) not null default 100000.00 check (cash_balance >= 0),
  realised_pnl numeric(14, 2) not null default 0.00,
  updated_at timestamptz not null default now()
);

create table if not exists public.practice_holdings (
  user_id uuid not null references auth.users (id) on delete cascade,
  company_id text not null,
  ticker text not null,
  company_name text not null,
  sector text not null,
  quantity integer not null check (quantity > 0),
  avg_buy_price numeric(12, 2) not null check (avg_buy_price > 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, company_id)
);

create table if not exists public.practice_orders (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  company_id text not null,
  ticker text not null,
  company_name text not null,
  side text not null check (side in ('BUY', 'SELL')),
  order_type text not null check (order_type in ('MARKET', 'LIMIT')),
  quantity integer not null check (quantity > 0),
  limit_price numeric(12, 2) null check (limit_price is null or limit_price > 0),
  execution_price numeric(12, 2) null check (execution_price is null or execution_price > 0),
  total_value numeric(14, 2) not null check (total_value >= 0),
  simulated_fee numeric(10, 2) not null default 0.00 check (simulated_fee >= 0),
  status text not null check (status in ('PENDING', 'EXECUTED', 'CANCELLED')),
  realised_pnl numeric(14, 2) null,
  status_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Read-only historical ledger (append-only: SELECT and INSERT policies only)
create table if not exists public.practice_transactions (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  order_id text not null references public.practice_orders (id) on delete restrict,
  company_id text not null,
  ticker text not null,
  company_name text not null,
  side text not null check (side in ('BUY', 'SELL')),
  order_type text not null check (order_type in ('MARKET', 'LIMIT')),
  quantity integer not null check (quantity > 0),
  price numeric(12, 2) not null check (price > 0),
  total_value numeric(14, 2) not null check (total_value >= 0),
  simulated_fee numeric(10, 2) not null default 0.00 check (simulated_fee >= 0),
  realised_pnl numeric(14, 2) null,
  cash_after numeric(14, 2) not null check (cash_after >= 0),
  timestamp timestamptz not null default now()
);

create index if not exists idx_practice_orders_user_updated
  on public.practice_orders (user_id, updated_at desc);

create index if not exists idx_practice_transactions_user_time
  on public.practice_transactions (user_id, timestamp desc);

alter table public.practice_portfolios enable row level security;
alter table public.practice_holdings enable row level security;
alter table public.practice_orders enable row level security;
alter table public.practice_transactions enable row level security;

-- Portfolios RLS
create policy "practice_portfolios_select_own"
  on public.practice_portfolios for select
  using (auth.uid() = user_id);

create policy "practice_portfolios_insert_own"
  on public.practice_portfolios for insert
  with check (auth.uid() = user_id);

create policy "practice_portfolios_update_own"
  on public.practice_portfolios for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Holdings RLS
create policy "practice_holdings_select_own"
  on public.practice_holdings for select
  using (auth.uid() = user_id);

create policy "practice_holdings_insert_own"
  on public.practice_holdings for insert
  with check (auth.uid() = user_id);

create policy "practice_holdings_update_own"
  on public.practice_holdings for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "practice_holdings_delete_own"
  on public.practice_holdings for delete
  using (auth.uid() = user_id);

-- Orders RLS
create policy "practice_orders_select_own"
  on public.practice_orders for select
  using (auth.uid() = user_id);

create policy "practice_orders_insert_own"
  on public.practice_orders for insert
  with check (auth.uid() = user_id);

create policy "practice_orders_update_own"
  on public.practice_orders for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Transactions RLS (Read-only historical records: no UPDATE or DELETE policies)
create policy "practice_transactions_select_own"
  on public.practice_transactions for select
  using (auth.uid() = user_id);

create policy "practice_transactions_insert_own"
  on public.practice_transactions for insert
  with check (auth.uid() = user_id);
