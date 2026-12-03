-- Tally v1 Initial Postgres Schema (Supabase-ready)
-- Strictly cents-based integer storage; extensible lens_type for v2 expansion.

create extension if not exists "pgcrypto";

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  business_name text not null default '',
  trade_type text not null default 'handyman',
  phone text,
  email text,
  license_number text,
  logo_url text,
  default_hourly_cents integer not null default 8500,
  default_markup_pct numeric(5,2) not null default 0,
  default_tax_rate_bps integer not null default 0,
  default_tax_mode text not null default 'materials_only'
    check (default_tax_mode in ('none', 'materials_only', 'materials_and_labor')),
  payment_methods_json jsonb not null default '{}'::jsonb,
  plan_tier text not null default 'free' check (plan_tier in ('free', 'pro')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.rate_presets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  label text not null,
  unit text not null check (unit in ('hr', 'ea', 'flat', 'mi')),
  rate_cents integer not null check (rate_cents >= 0),
  created_at timestamptz not null default now()
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  lens_type text not null default 'job_materials'
    check (lens_type in ('job_materials', 'services', 'group_split', 'project_ledger')),
  title text not null,
  client_name text not null,
  client_contact text,
  status text not null default 'draft' check (status in ('draft', 'sent', 'partial', 'paid')),
  tax_rate_bps integer not null default 0,
  tax_mode text not null default 'materials_only'
    check (tax_mode in ('none', 'materials_only', 'materials_and_labor')),
  discount_cents integer not null default 0,
  share_token text unique not null default encode(gen_random_bytes(12), 'hex'),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.evidence_items (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  type text not null check (type in ('receipt_photo', 'work_photo', 'voice_note', 'text')),
  storage_key text,
  status text not null default 'processing'
    check (status in ('queued_offline', 'uploading', 'processing', 'ready', 'failed')),
  vendor text,
  evidence_date date,
  printed_subtotal_cents integer,
  printed_tax_cents integer,
  printed_total_cents integer,
  pricing_mode text not null default 'transparent_fee'
    check (pricing_mode in ('transparent_fee', 'pass_through', 'markup', 'hidden')),
  markup_pct numeric(5,2) not null default 15,
  privacy_locked boolean not null default false,
  raw_ai_json jsonb,
  created_at timestamptz not null default now()
);

create table public.line_items (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  evidence_id uuid references public.evidence_items(id) on delete set null,
  section text not null check (section in ('labor', 'materials', 'other')),
  description text not null,
  raw_description text,
  item_date date,
  quantity numeric(10,3) not null default 1,
  unit text not null default 'ea' check (unit in ('hr', 'ea', 'flat', 'mi')),
  cost_cents integer not null default 0,
  markup_pct numeric(5,2) not null default 0,
  override_unit_cents integer,
  taxable boolean not null default true,
  excluded boolean not null default false,
  show_proof_to_client boolean not null default true,
  confidence_score numeric(4,3) not null default 1.0,
  bbox_json jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.clarification_cards (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  evidence_id uuid references public.evidence_items(id) on delete cascade,
  card_type text not null,
  prompt_text text not null,
  options_json jsonb not null,
  resolved_action text,
  status text not null default 'pending' check (status in ('pending', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  amount_cents integer not null check (amount_cents > 0),
  payment_type text not null check (payment_type in ('deposit', 'partial', 'full')),
  method text not null check (method in ('venmo', 'zelle', 'cash_app', 'paypal', 'check', 'cash', 'other')),
  paid_at timestamptz not null default now(),
  note text
);

create table public.bill_views (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  viewer_ip_hash text,
  user_agent text
);

create table public.agent_audit_log (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  action_summary text not null,
  before_snapshot_json jsonb,
  after_snapshot_json jsonb,
  undone boolean not null default false,
  created_at timestamptz not null default now()
);

-- Enable Row-Level Security (owners manage only their own records; public /b/[token] uses server service-role query)
alter table public.users enable row level security;
alter table public.rate_presets enable row level security;
alter table public.jobs enable row level security;
alter table public.evidence_items enable row level security;
alter table public.line_items enable row level security;
alter table public.clarification_cards enable row level security;
alter table public.payments enable row level security;
alter table public.bill_views enable row level security;
alter table public.agent_audit_log enable row level security;

create policy "users_own_profile" on public.users
  for all using (auth.uid() = id);

create policy "users_own_jobs" on public.jobs
  for all using (auth.uid() = user_id);
