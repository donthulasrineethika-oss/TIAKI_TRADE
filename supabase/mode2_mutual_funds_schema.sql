-- TIAKI_LEARN — Mode 2, Phase 6: Mutual Funds Module Supabase Schema
-- Additive migration: preserves all existing Mode 1 and Mode 2 stock tables.
-- Educational virtual simulation only; no real brokerage or payment integration.

-- 1. Public Read-Only Mutual Fund Catalog
create table if not exists public.mf_catalog (
  id text primary key,
  name text not null,
  amc_name text not null,
  broad_category text not null check (broad_category in ('Equity', 'Debt', 'Hybrid', 'Index')),
  sub_category text not null,
  categories text[] not null default '{}',
  fund_type text not null,
  plan_type text not null check (plan_type in ('Direct', 'Regular')),
  nav numeric(12, 4) not null check (nav > 0),
  nav_date date not null,
  aum_cr numeric(14, 2) not null check (aum_cr >= 0),
  expense_ratio_pct numeric(6, 3) not null check (expense_ratio_pct >= 0),
  risk_level text not null,
  unit_precision integer not null default 3 check (unit_precision between 0 and 4),
  minimum_investment numeric(12, 2) not null check (minimum_investment > 0),
  exit_load text not null default '',
  benchmark text not null default '',
  fund_manager text not null default '',
  inception_date date null,
  objective text not null default '',
  data_source_label text not null default 'Simulated Educational Data',
  updated_at timestamptz not null default now()
);

-- 2. Public Read-Only Historical NAV Timeline
create table if not exists public.mf_nav_history (
  fund_id text not null references public.mf_catalog (id) on delete cascade,
  nav_date date not null,
  nav numeric(12, 4) not null check (nav > 0),
  primary key (fund_id, nav_date)
);

-- 3. Per-User Virtual Mutual Fund Portfolio (Separate ₹1,00,000 balance + quiz progress)
create table if not exists public.mf_portfolios (
  user_id uuid primary key references auth.users (id) on delete cascade,
  cash_balance numeric(14, 2) not null default 100000.00 check (cash_balance >= 0),
  realised_pnl numeric(14, 2) not null default 0.00,
  recently_viewed text[] not null default '{}',
  quiz_progress jsonb not null default '{"completedActivityIds":[],"quizScores":{}}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 4. Per-User Virtual Mutual Fund Holdings
create table if not exists public.mf_holdings (
  user_id uuid not null references auth.users (id) on delete cascade,
  fund_id text not null,
  fund_name text not null,
  amc_name text not null,
  broad_category text not null check (broad_category in ('Equity', 'Debt', 'Hybrid', 'Index')),
  plan_type text not null check (plan_type in ('Direct', 'Regular')),
  units numeric(14, 4) not null check (units > 0),
  avg_buy_nav numeric(12, 4) not null check (avg_buy_nav > 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, fund_id)
);

-- 5. Append-Only Virtual Mutual Fund Transactions (preserves transaction-time NAV)
create table if not exists public.mf_transactions (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  fund_id text not null,
  fund_name text not null,
  plan_type text not null check (plan_type in ('Direct', 'Regular')),
  side text not null check (side in ('PURCHASE', 'REDEMPTION')),
  amount numeric(14, 2) not null check (amount > 0),
  nav numeric(12, 4) not null check (nav > 0),
  units numeric(14, 4) not null check (units > 0),
  realised_pnl numeric(14, 2) null,
  cash_after numeric(14, 2) not null check (cash_after >= 0),
  data_note text not null default 'Simulated Educational Transaction',
  timestamp timestamptz not null default now()
);

-- 6. Per-User Saved / Bookmarked Mutual Funds
create table if not exists public.mf_saved_funds (
  user_id uuid not null references auth.users (id) on delete cascade,
  fund_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, fund_id)
);

create index if not exists idx_mf_nav_history_fund_date
  on public.mf_nav_history (fund_id, nav_date asc);

create index if not exists idx_mf_transactions_user_time
  on public.mf_transactions (user_id, timestamp desc);

create index if not exists idx_mf_saved_funds_user
  on public.mf_saved_funds (user_id, created_at desc);

alter table public.mf_catalog enable row level security;
alter table public.mf_nav_history enable row level security;
alter table public.mf_portfolios enable row level security;
alter table public.mf_holdings enable row level security;
alter table public.mf_transactions enable row level security;
alter table public.mf_saved_funds enable row level security;

-- Public Read-Only Policies for Catalog & NAV History (no public write policies)
create policy "mf_catalog_public_read"
  on public.mf_catalog for select
  to anon, authenticated
  using (true);

create policy "mf_nav_history_public_read"
  on public.mf_nav_history for select
  to anon, authenticated
  using (true);

-- User-Scoped Portfolio Policies
create policy "mf_portfolios_select_own"
  on public.mf_portfolios for select
  using (auth.uid() = user_id);

create policy "mf_portfolios_insert_own"
  on public.mf_portfolios for insert
  with check (auth.uid() = user_id);

create policy "mf_portfolios_update_own"
  on public.mf_portfolios for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- User-Scoped Holdings Policies
create policy "mf_holdings_select_own"
  on public.mf_holdings for select
  using (auth.uid() = user_id);

create policy "mf_holdings_insert_own"
  on public.mf_holdings for insert
  with check (auth.uid() = user_id);

create policy "mf_holdings_update_own"
  on public.mf_holdings for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "mf_holdings_delete_own"
  on public.mf_holdings for delete
  using (auth.uid() = user_id);

-- User-Scoped Immutable Transaction Ledger (SELECT + INSERT only)
create policy "mf_transactions_select_own"
  on public.mf_transactions for select
  using (auth.uid() = user_id);

create policy "mf_transactions_insert_own"
  on public.mf_transactions for insert
  with check (auth.uid() = user_id);

-- User-Scoped Saved Funds Policies
create policy "mf_saved_funds_select_own"
  on public.mf_saved_funds for select
  using (auth.uid() = user_id);

create policy "mf_saved_funds_insert_own"
  on public.mf_saved_funds for insert
  with check (auth.uid() = user_id);

create policy "mf_saved_funds_delete_own"
  on public.mf_saved_funds for delete
  using (auth.uid() = user_id);
