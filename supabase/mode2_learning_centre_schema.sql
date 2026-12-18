-- TIAKI_LEARN — Mode 2, Phase 7: Complete Learning Centre Supabase Schema
-- Additive & idempotent migration: preserves all Mode 1, Phase 1–5 Stock, and Phase 6 Mutual Fund tables.
-- Educational literacy platform only; certificates reflect educational completion, not professional accreditation.

create extension if not exists pgcrypto;

-- 1. Public Read-Only Courses Catalogue
create table if not exists public.learning_courses (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  slug text not null unique,
  title text not null,
  description text not null,
  level text not null check (level in ('Beginner', 'Intermediate', 'Advanced')),
  estimated_duration text not null,
  objectives jsonb not null default '[]'::jsonb,
  thumbnail_theme text not null,
  created_at timestamptz not null default now()
);

-- 2. Public Read-Only Lessons Catalogue
create table if not exists public.learning_lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.learning_courses (id) on delete cascade,
  order_index integer not null check (order_index > 0),
  title text not null,
  description text not null,
  estimated_minutes integer not null check (estimated_minutes > 0),
  is_mandatory boolean not null default true,
  created_at timestamptz not null default now(),
  unique (course_id, order_index)
);

-- 3. Public Read-Only Quiz Questions (answer keys protected from user modification)
create table if not exists public.learning_quiz_questions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.learning_courses (id) on delete cascade,
  order_index integer not null check (order_index > 0),
  prompt text not null,
  options jsonb not null,
  correct_option_index integer not null check (correct_option_index between 0 and 3),
  explanation text not null,
  unique (course_id, order_index)
);

-- 4. User Course Enrollments
create table if not exists public.learning_enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references public.learning_courses (id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  last_accessed_lesson_id uuid null references public.learning_lessons (id) on delete set null,
  last_accessed_at timestamptz not null default now(),
  unique (user_id, course_id)
);

-- 5. User Lesson Completion & Access Progress
create table if not exists public.learning_lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references public.learning_courses (id) on delete cascade,
  lesson_id uuid not null references public.learning_lessons (id) on delete cascade,
  completed boolean not null default false,
  completed_at timestamptz null,
  last_viewed_at timestamptz not null default now(),
  unique (user_id, lesson_id)
);

-- 6. User Immutable Quiz Attempts
create table if not exists public.learning_quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references public.learning_courses (id) on delete cascade,
  score integer not null check (score >= 0),
  total_questions integer not null check (total_questions > 0),
  score_pct integer not null check (score_pct between 0 and 100),
  passed boolean not null,
  selected_answers jsonb not null default '{}'::jsonb,
  submitted_at timestamptz not null default now()
);

-- 7. User Bookmarked Lessons
create table if not exists public.learning_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references public.learning_courses (id) on delete cascade,
  lesson_id uuid not null references public.learning_lessons (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, lesson_id)
);

-- 8. User Verified Course Completion Certificates
create table if not exists public.learning_certificates (
  id uuid primary key default gen_random_uuid(),
  certificate_code text not null unique,
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references public.learning_courses (id) on delete cascade,
  course_title text not null,
  student_name text not null check (length(trim(student_name)) > 0),
  best_quiz_score_pct integer not null check (best_quiz_score_pct between 70 and 100),
  issued_at timestamptz not null default now(),
  unique (user_id, course_id)
);

-- 9. User Practical Learning Activity Progress
create table if not exists public.learning_activity_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  activity_id text not null,
  completed boolean not null default true,
  score integer not null check (score >= 0),
  max_score integer not null check (max_score > 0),
  last_completed_at timestamptz not null default now(),
  unique (user_id, activity_id)
);

-- Indexes
create index if not exists idx_learning_lessons_course on public.learning_lessons (course_id, order_index);
create index if not exists idx_learning_enrollments_user on public.learning_enrollments (user_id, last_accessed_at desc);
create index if not exists idx_learning_progress_user_course on public.learning_lesson_progress (user_id, course_id);
create index if not exists idx_learning_quiz_attempts_user_course on public.learning_quiz_attempts (user_id, course_id, submitted_at desc);
create index if not exists idx_learning_bookmarks_user on public.learning_bookmarks (user_id, created_at desc);
create index if not exists idx_learning_certificates_user on public.learning_certificates (user_id, issued_at desc);
create index if not exists idx_learning_activity_user on public.learning_activity_progress (user_id, last_completed_at desc);

-- Server-side trigger verifying certificate eligibility before insert
create or replace function public.verify_learning_certificate_eligibility()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_mandatory_total integer;
  v_mandatory_done integer;
  v_best_score integer;
begin
  select count(*)
    into v_mandatory_total
    from public.learning_lessons
   where course_id = new.course_id
     and is_mandatory = true;

  if v_mandatory_total = 0 then
    raise exception 'Course has no mandatory lessons configured.';
  end if;

  select count(*)
    into v_mandatory_done
    from public.learning_lessons l
    join public.learning_lesson_progress p
      on p.lesson_id = l.id
     and p.user_id = new.user_id
   where l.course_id = new.course_id
     and l.is_mandatory = true
     and p.completed = true;

  if v_mandatory_done < v_mandatory_total then
    raise exception 'Certificate blocked: all mandatory lessons must be completed (% of % done).', v_mandatory_done, v_mandatory_total;
  end if;

  select coalesce(max(score_pct), 0)
    into v_best_score
    from public.learning_quiz_attempts
   where user_id = new.user_id
     and course_id = new.course_id;

  if v_best_score < 70 then
    raise exception 'Certificate blocked: minimum 70%% quiz score required (best recorded: % %%).', v_best_score;
  end if;

  new.best_quiz_score_pct := v_best_score;
  return new;
end;
$$;

drop trigger if exists trg_verify_learning_certificate on public.learning_certificates;
create trigger trg_verify_learning_certificate
  before insert on public.learning_certificates
  for each row
  execute function public.verify_learning_certificate_eligibility();

-- Enable Row Level Security on all tables
alter table public.learning_courses enable row level security;
alter table public.learning_lessons enable row level security;
alter table public.learning_quiz_questions enable row level security;
alter table public.learning_enrollments enable row level security;
alter table public.learning_lesson_progress enable row level security;
alter table public.learning_quiz_attempts enable row level security;
alter table public.learning_bookmarks enable row level security;
alter table public.learning_certificates enable row level security;
alter table public.learning_activity_progress enable row level security;

-- Public Read-Only Policies (No INSERT/UPDATE/DELETE policies for regular users)
drop policy if exists "learning_courses_public_read" on public.learning_courses;
create policy "learning_courses_public_read"
  on public.learning_courses for select
  to anon, authenticated
  using (true);

drop policy if exists "learning_lessons_public_read" on public.learning_lessons;
create policy "learning_lessons_public_read"
  on public.learning_lessons for select
  to anon, authenticated
  using (true);

drop policy if exists "learning_quiz_questions_public_read" on public.learning_quiz_questions;
create policy "learning_quiz_questions_public_read"
  on public.learning_quiz_questions for select
  to anon, authenticated
  using (true);

-- User-Scoped Policies: learning_enrollments
drop policy if exists "learning_enrollments_select_own" on public.learning_enrollments;
create policy "learning_enrollments_select_own"
  on public.learning_enrollments for select
  using (auth.uid() = user_id);

drop policy if exists "learning_enrollments_insert_own" on public.learning_enrollments;
create policy "learning_enrollments_insert_own"
  on public.learning_enrollments for insert
  with check (auth.uid() = user_id);

drop policy if exists "learning_enrollments_update_own" on public.learning_enrollments;
create policy "learning_enrollments_update_own"
  on public.learning_enrollments for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- User-Scoped Policies: learning_lesson_progress
drop policy if exists "learning_lesson_progress_select_own" on public.learning_lesson_progress;
create policy "learning_lesson_progress_select_own"
  on public.learning_lesson_progress for select
  using (auth.uid() = user_id);

drop policy if exists "learning_lesson_progress_insert_own" on public.learning_lesson_progress;
create policy "learning_lesson_progress_insert_own"
  on public.learning_lesson_progress for insert
  with check (auth.uid() = user_id);

drop policy if exists "learning_lesson_progress_update_own" on public.learning_lesson_progress;
create policy "learning_lesson_progress_update_own"
  on public.learning_lesson_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- User-Scoped Policies: learning_quiz_attempts (append-only)
drop policy if exists "learning_quiz_attempts_select_own" on public.learning_quiz_attempts;
create policy "learning_quiz_attempts_select_own"
  on public.learning_quiz_attempts for select
  using (auth.uid() = user_id);

drop policy if exists "learning_quiz_attempts_insert_own" on public.learning_quiz_attempts;
create policy "learning_quiz_attempts_insert_own"
  on public.learning_quiz_attempts for insert
  with check (auth.uid() = user_id);

-- User-Scoped Policies: learning_bookmarks
drop policy if exists "learning_bookmarks_select_own" on public.learning_bookmarks;
create policy "learning_bookmarks_select_own"
  on public.learning_bookmarks for select
  using (auth.uid() = user_id);

drop policy if exists "learning_bookmarks_insert_own" on public.learning_bookmarks;
create policy "learning_bookmarks_insert_own"
  on public.learning_bookmarks for insert
  with check (auth.uid() = user_id);

drop policy if exists "learning_bookmarks_delete_own" on public.learning_bookmarks;
create policy "learning_bookmarks_delete_own"
  on public.learning_bookmarks for delete
  using (auth.uid() = user_id);

-- User-Scoped Policies: learning_certificates (select + gated insert only)
drop policy if exists "learning_certificates_select_own" on public.learning_certificates;
create policy "learning_certificates_select_own"
  on public.learning_certificates for select
  using (auth.uid() = user_id);

drop policy if exists "learning_certificates_insert_own" on public.learning_certificates;
create policy "learning_certificates_insert_own"
  on public.learning_certificates for insert
  with check (auth.uid() = user_id);

-- User-Scoped Policies: learning_activity_progress
drop policy if exists "learning_activity_select_own" on public.learning_activity_progress;
create policy "learning_activity_select_own"
  on public.learning_activity_progress for select
  using (auth.uid() = user_id);

drop policy if exists "learning_activity_insert_own" on public.learning_activity_progress;
create policy "learning_activity_insert_own"
  on public.learning_activity_progress for insert
  with check (auth.uid() = user_id);

drop policy if exists "learning_activity_update_own" on public.learning_activity_progress;
create policy "learning_activity_update_own"
  on public.learning_activity_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Idempotent Seed Data for 10 Courses and 30 Mandatory Lessons (keeps FK integrity)
insert into public.learning_courses (id, code, slug, title, description, level, estimated_duration, thumbnail_theme) values
  ('10000000-0000-4000-8000-000000000001', 'A', 'financial-literacy-fundamentals', 'Financial Literacy Fundamentals', 'Inflation, real returns, compounding, and saving vs. investing.', 'Beginner', '35 mins', 'literacy'),
  ('10000000-0000-4000-8000-000000000002', 'B', 'indian-stock-market-basics', 'Indian Stock Market Basics', 'IPOs, NSE/BSE, Demat accounts, SEBI oversight, and T+1 settlement.', 'Beginner', '40 mins', 'markets'),
  ('10000000-0000-4000-8000-000000000003', 'C', 'understanding-nifty-50-and-sensex', 'Understanding NIFTY 50 and SENSEX', 'Index composition, free-float weighting, and TRI benchmarking.', 'Beginner', '30 mins', 'indices'),
  ('10000000-0000-4000-8000-000000000004', 'D', 'fundamental-analysis', 'Fundamental Analysis', 'Valuation multiples (P/E, P/B), ROE, ROCE, and leverage analysis.', 'Intermediate', '50 mins', 'fundamental'),
  ('10000000-0000-4000-8000-000000000005', 'E', 'technical-analysis', 'Technical Analysis', 'Candlesticks, volume, SMA/EMA overlays, and RSI 14 limitations.', 'Intermediate', '45 mins', 'technical'),
  ('10000000-0000-4000-8000-000000000006', 'F', 'mutual-funds-fundamentals', 'Mutual Funds Fundamentals', 'NAV pricing, Direct vs. Regular expense ratios, and SEBI Riskometer.', 'Beginner', '40 mins', 'mutual-funds'),
  ('10000000-0000-4000-8000-000000000007', 'G', 'risk-and-diversification', 'Risk and Diversification', 'Systematic vs. company risk, drawdown math, and rebalancing.', 'Intermediate', '35 mins', 'diversification'),
  ('10000000-0000-4000-8000-000000000008', 'H', 'personal-finance-and-budgeting', 'Personal Finance and Budgeting', '50-30-20 budgeting, emergency funds, debt priority, and pure protection.', 'Beginner', '35 mins', 'budgeting'),
  ('10000000-0000-4000-8000-000000000009', 'I', 'financial-statements-for-beginners', 'Financial Statements for Beginners', 'Reading P&L, Balance Sheet, and Operating Cash Flow together.', 'Intermediate', '50 mins', 'statements'),
  ('10000000-0000-4000-8000-000000000010', 'J', 'responsible-investing-and-investor-awareness', 'Responsible Investing and Investor Awareness', 'Scam red flags, behavioral biases, F&O risks, and SEBI SCORES.', 'Advanced', '40 mins', 'awareness')
on conflict (id) do nothing;

insert into public.learning_lessons (id, course_id, order_index, title, description, estimated_minutes, is_mandatory) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 1, 'Inflation and Real Purchasing Power', 'CPI inflation and real returns.', 10, true),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 2, 'Simple Interest vs. Compounding & Rule of 72', 'Exponential growth and Rule of 72.', 12, true),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 3, 'Saving vs. Investing: Matching Horizon to Goal', 'Liquidity vs. growth horizons.', 13, true),
  ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000002', 1, 'Primary Market (IPOs) vs. Secondary Market (NSE & BSE)', 'Capital raising vs. trading.', 14, true),
  ('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000002', 2, 'Demat, Trading Accounts, Depositories, and SEBI', '3-in-1 Indian market accounts.', 13, true),
  ('20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000002', 3, 'Market Orders, Limit Orders, and T+1 Settlement', 'Order priority and settlement.', 13, true),
  ('20000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000003', 1, 'What Market Indices Measure: NIFTY 50 vs. SENSEX', 'India flagship benchmarks.', 10, true),
  ('20000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000003', 2, 'Free-Float Market Capitalization Explained', 'Publicly tradable float weighting.', 10, true),
  ('20000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000003', 3, 'Using Indices as Benchmarks (TRI vs. Price Index)', 'Total return benchmarking.', 10, true),
  ('20000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000004', 1, 'Valuation Multiples: P/E and P/B Ratios', 'Earnings and book value multiples.', 17, true),
  ('20000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000004', 2, 'Capital Efficiency: ROE and ROCE', 'Equity vs. capital employed.', 17, true),
  ('20000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000004', 3, 'Leverage Check: Debt-to-Equity and Economic Moats', 'Balance-sheet durability.', 16, true),
  ('20000000-0000-4000-8000-000000000013', '10000000-0000-4000-8000-000000000005', 1, 'OHLC Candlesticks, Volume, and Support/Resistance', 'Price action & volume basics.', 15, true),
  ('20000000-0000-4000-8000-000000000014', '10000000-0000-4000-8000-000000000005', 2, 'Trend Overlays: SMA 20/50 and EMA 20/50', 'Moving-average mechanics.', 15, true),
  ('20000000-0000-4000-8000-000000000015', '10000000-0000-4000-8000-000000000005', 3, 'Momentum Oscillator: RSI 14 and Chart Traps', 'Momentum zones & false signals.', 15, true),
  ('20000000-0000-4000-8000-000000000016', '10000000-0000-4000-8000-000000000006', 1, 'How Mutual Funds Pool Capital and Price Units (NAV)', 'Unit allotment math.', 14, true),
  ('20000000-0000-4000-8000-000000000017', '10000000-0000-4000-8000-000000000006', 2, 'Expense Ratio, Direct vs. Regular Plans, and Exit Load', 'Cost drag over time.', 13, true),
  ('20000000-0000-4000-8000-000000000018', '10000000-0000-4000-8000-000000000006', 3, 'Equity, Debt, Hybrid, Index Funds & SEBI Riskometer', 'Matching category to horizon.', 13, true),
  ('20000000-0000-4000-8000-000000000019', '10000000-0000-4000-8000-000000000007', 1, 'Systematic Risk vs. Unsystematic (Company) Risk', 'What diversification reduces.', 12, true),
  ('20000000-0000-4000-8000-000000000020', '10000000-0000-4000-8000-000000000007', 2, 'Concentration, Drawdown Math, and Position Sizing', 'Asymmetry of losses.', 12, true),
  ('20000000-0000-4000-8000-000000000021', '10000000-0000-4000-8000-000000000007', 3, 'Asset Allocation & Rebalancing Discipline', 'Resetting portfolio drift.', 11, true),
  ('20000000-0000-4000-8000-000000000022', '10000000-0000-4000-8000-000000000008', 1, '50-30-20 Cash Flow Budgeting & Pay-Yourself-First', 'Monthly cash-flow structure.', 12, true),
  ('20000000-0000-4000-8000-000000000023', '10000000-0000-4000-8000-000000000008', 2, 'Building a 6-Month Emergency Fund & Clearing Bad Debt', 'Shock absorbers before risk.', 12, true),
  ('20000000-0000-4000-8000-000000000024', '10000000-0000-4000-8000-000000000008', 3, 'Protection First: Health Insurance & Pure Term Life Cover', 'Separating insurance & investing.', 11, true),
  ('20000000-0000-4000-8000-000000000025', '10000000-0000-4000-8000-000000000009', 1, 'Reading the Income Statement (Profit & Loss)', 'Revenue, EBIT, and net profit.', 17, true),
  ('20000000-0000-4000-8000-000000000026', '10000000-0000-4000-8000-000000000009', 2, 'The Balance Sheet: Assets = Liabilities + Equity', 'Financial position snapshot.', 17, true),
  ('20000000-0000-4000-8000-000000000027', '10000000-0000-4000-8000-000000000009', 3, 'Cash Flow Statement: Why Cash Beats Paper Profit', 'Operating cash conversion.', 16, true),
  ('20000000-0000-4000-8000-000000000028', '10000000-0000-4000-8000-000000000010', 1, 'Spotting Guaranteed-Return Scams & Unregistered Tips', 'Fraud & tipster red flags.', 14, true),
  ('20000000-0000-4000-8000-000000000029', '10000000-0000-4000-8000-000000000010', 2, 'Behavioral Traps: FOMO, Herd Mentality & F&O Risks', 'Biases and leverage risk.', 13, true),
  ('20000000-0000-4000-8000-000000000030', '10000000-0000-4000-8000-000000000010', 3, 'Verifying Facts, Process Checklists & SCORES Grievance Redressal', 'Due diligence and SEBI SCORES.', 13, true)
on conflict (id) do nothing;
