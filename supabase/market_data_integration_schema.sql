-- ============================================================================
-- TIAKI_LEARN — Phase 1 Stock Market Data Integration (Zero API Budget)
-- Additive migration ONLY: creates market data instrument, OHLCV, provider,
-- ingestion audit log, and public source-status attribution tables.
-- Preserves all existing Mode 1 & Mode 2 (Phases 1-7 + AI Tutor) tables.
-- ============================================================================

-- 1. Stock Instrument Mapping
create table if not exists public.market_instruments (
  id uuid primary key default gen_random_uuid(),
  instrument_key text not null unique, -- e.g. 'NSE:ABCTECH'
  symbol text not null,
  company_name text not null,
  exchange text not null check (exchange in ('NSE', 'BSE', 'NASDAQ')),
  isin_placeholder text,
  sector text not null,
  currency text not null default 'INR' check (currency in ('INR', 'USD')),
  app_module_origin text not null check (app_module_origin in ('mode2_practice', 'mode1_historical')),
  linked_app_id text not null,
  data_source_kind text not null default 'sample_development'
    check (data_source_kind in ('sample_development', 'authorised_delayed')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_market_instruments_symbol
  on public.market_instruments (symbol);
create index if not exists idx_market_instruments_linked_app
  on public.market_instruments (app_module_origin, linked_app_id);

-- 2. Historical & 30-Calendar-Day-Delayed OHLCV Records
create table if not exists public.market_ohlcv_records (
  id uuid primary key default gen_random_uuid(),
  instrument_id uuid not null references public.market_instruments(id) on delete cascade,
  original_exchange_date date not null,
  open_price numeric(14, 4) not null check (open_price > 0),
  high_price numeric(14, 4) not null check (high_price >= greatest(open_price, close_price)),
  low_price numeric(14, 4) not null check (low_price > 0 and low_price <= least(open_price, close_price)),
  close_price numeric(14, 4) not null check (close_price > 0),
  volume bigint not null check (volume >= 0),
  adjusted_close numeric(14, 4),
  corporate_action_note text,
  data_source_kind text not null default 'sample_development'
    check (data_source_kind in ('sample_development', 'authorised_delayed')),
  source_label text not null default 'Sample Historical Data (Development)',
  ingested_at timestamptz not null default now(),
  -- Enforce minimum 30-calendar-day lag between exchange trade date and ingestion timestamp
  constraint chk_ohlcv_min_30d_lag
    check (original_exchange_date <= ((ingested_at at time zone 'UTC')::date - 30)),
  unique (instrument_id, original_exchange_date, data_source_kind)
);

create index if not exists idx_market_ohlcv_instrument_date
  on public.market_ohlcv_records (instrument_id, original_exchange_date desc);

-- 3. Provider Configuration Metadata (NEVER store API keys or secrets here)
create table if not exists public.market_provider_configs (
  id uuid primary key default gen_random_uuid(),
  provider_id text not null unique,
  display_name text not null,
  adapter_kind text not null check (adapter_kind in ('sample_development', 'authorised_delayed_stub')),
  is_enabled boolean not null default false,
  written_permission_verified boolean not null default false,
  credentials_env_var text, -- Name of server-side env var only, never raw secret values
  min_lag_days integer not null default 30 check (min_lag_days >= 30),
  notes text,
  updated_at timestamptz not null default now(),
  -- External authorised adapters cannot be enabled without verified written permission
  constraint chk_external_provider_permission
    check (
      adapter_kind = 'sample_development'
      or (is_enabled = false or written_permission_verified = true)
    )
);

-- 4. Market Data Ingestion & Validation Audit Logs
create table if not exists public.market_data_ingestion_logs (
  id uuid primary key default gen_random_uuid(),
  provider_id text not null,
  data_source_kind text not null check (data_source_kind in ('sample_development', 'authorised_delayed')),
  records_received integer not null default 0 check (records_received >= 0),
  records_accepted integer not null default 0 check (records_accepted >= 0),
  records_rejected integer not null default 0 check (records_rejected >= 0),
  duplicates_skipped integer not null default 0 check (duplicates_skipped >= 0),
  stale_warnings integer not null default 0 check (stale_warnings >= 0),
  data_as_of_date date,
  status text not null check (status in ('success', 'partial', 'rejected', 'error')),
  error_summary text,
  details_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_market_ingestion_logs_created
  on public.market_data_ingestion_logs (created_at desc);

-- 5. Public Non-Secret Data Source & Compliance Status
create table if not exists public.market_data_source_status (
  status_key text primary key default 'primary',
  active_source_kind text not null default 'sample_development'
    check (active_source_kind in ('sample_development', 'authorised_delayed')),
  active_source_label text not null default 'Sample Historical Data (Development)',
  real_exchange_feed_connected boolean not null default false,
  min_lag_calendar_days integer not null default 30 check (min_lag_calendar_days >= 30),
  latest_data_as_of_date date,
  last_checked_at timestamptz not null default now(),
  compliance_note text not null default 'Zero-API-budget development sample data. External exchange feeds remain disabled until written permission and server-side credentials are configured.'
);

-- Seed non-secret default status row & safe provider metadata
insert into public.market_provider_configs (
  provider_id,
  display_name,
  adapter_kind,
  is_enabled,
  written_permission_verified,
  credentials_env_var,
  min_lag_days,
  notes
)
values
  (
    'tiaki_sample_dev',
    'TIAKI Sample Historical Dataset (Development)',
    'sample_development',
    true,
    true,
    null,
    30,
    'Clearly labelled educational sample OHLCV dataset obeying >= 30 calendar day lag.'
  ),
  (
    'authorised_delayed_eod_stub',
    'Authorised 30-Day-Delayed EOD Provider (Disabled Stub)',
    'authorised_delayed_stub',
    false,
    false,
    'MARKET_DATA_PROVIDER_API_KEY',
    30,
    'Hard-disabled in Phase 1 until written data-redistribution permission and server credentials are supplied.'
  )
on conflict (provider_id) do nothing;

insert into public.market_data_source_status (
  status_key,
  active_source_kind,
  active_source_label,
  real_exchange_feed_connected,
  min_lag_calendar_days,
  latest_data_as_of_date
)
values (
  'primary',
  'sample_development',
  'Sample Historical Data (Development)',
  false,
  30,
  null
)
on conflict (status_key) do nothing;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
alter table public.market_instruments enable row level security;
alter table public.market_ohlcv_records enable row level security;
alter table public.market_provider_configs enable row level security;
alter table public.market_data_ingestion_logs enable row level security;
alter table public.market_data_source_status enable row level security;

-- Read-only policies on educational catalog, compliant OHLCV records, and source status.
-- All writes remain restricted to backend service-role processes.
drop policy if exists "Read market instruments" on public.market_instruments;
create policy "Read market instruments"
  on public.market_instruments
  for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "Read market ohlcv records" on public.market_ohlcv_records;
create policy "Read market ohlcv records"
  on public.market_ohlcv_records
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Read market source status" on public.market_data_source_status;
create policy "Read market source status"
  on public.market_data_source_status
  for select
  to anon, authenticated
  using (true);

-- Note: market_provider_configs and market_data_ingestion_logs intentionally have
-- ZERO anon/authenticated policies (service-role server access only).
