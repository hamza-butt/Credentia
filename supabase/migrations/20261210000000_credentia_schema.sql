-- CREDENTIA schema (SPEC section 4).
-- The app reaches these tables only from the server with the service role. RLS is on everywhere with no
-- policies, so the anon and authenticated roles can read or write nothing; use cases do the authorisation.

create table public.organisations (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('university', 'company', 'training_provider')),
  name text not null check (length(trim(name)) between 2 and 200),
  domain text not null check (domain ~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$'),
  contact_email text not null unique check (contact_email = lower(trim(contact_email))),
  -- MVP: one organisation per account (no staff roles).
  owner_user_id uuid not null unique references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  rejection_reason text,
  did text unique,
  public_jwk jsonb,
  private_jwk_encrypted text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  constraint verified_has_stamp check (
    status <> 'verified'
    or (did is not null and public_jwk is not null and private_jwk_encrypted is not null and verified_at is not null)
  ),
  constraint rejected_has_reason check (status <> 'rejected' or rejection_reason is not null)
);
create index organisations_status_idx on public.organisations (status);

create table public.trust_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.credentials (
  id text primary key check (id ~ '^CRED-[A-Z0-9]+(-[A-Z0-9]+)+$'),
  organisation_id uuid not null references public.organisations (id) on delete restrict,
  holder_email text not null check (holder_email = lower(trim(holder_email))),
  holder_name text not null,
  title text not null,
  type text not null check (type in ('degree', 'certificate', 'experience_letter', 'award', 'other')),
  issued_at timestamptz not null,
  status text not null default 'valid' check (status in ('valid', 'revoked')),
  fingerprint char(64) not null unique check (fingerprint ~ '^[0-9a-f]{64}$'),
  signature text not null,
  pdf_path text not null,
  pdf_iv text not null,
  pdf_auth_tag text not null,
  wrapped_file_key text not null,
  page_count int not null check (page_count > 0),
  created_at timestamptz not null default now()
);
create index credentials_holder_email_idx on public.credentials (holder_email);
create index credentials_organisation_idx on public.credentials (organisation_id);

create table public.shares (
  id text primary key,
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  recipient text not null,
  token_hash char(64) not null unique,
  expires_at timestamptz not null,
  revoked boolean not null default false,
  open_count int not null default 0,
  last_opened_at timestamptz,
  created_at timestamptz not null default now()
);
create index shares_owner_idx on public.shares (owner_user_id);

create table public.share_items (
  share_id text not null references public.shares (id) on delete cascade,
  credential_id text not null references public.credentials (id) on delete cascade,
  primary key (share_id, credential_id)
);

create table public.ledger (
  seq bigserial primary key,
  fingerprint char(64) not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  organisation_did text not null,
  status text not null check (status in ('valid', 'revoked')),
  created_at timestamptz not null,
  -- unique prev_hash: two concurrent appends cannot both extend the same record (no forks).
  prev_hash char(64) not null unique,
  hash char(64) not null unique
);
create index ledger_fingerprint_idx on public.ledger (fingerprint, seq desc);

create function public.ledger_is_append_only() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'The ledger is append-only: % is not allowed. Revoking appends a new record.', tg_op;
end;
$$;

create trigger ledger_append_only
  before update or delete on public.ledger
  for each row execute function public.ledger_is_append_only();

create table public.demo_outbox (
  id uuid primary key default gen_random_uuid(),
  to_email text not null,
  subject text not null,
  body text not null,
  link text,
  created_at timestamptz not null default now()
);
create index demo_outbox_created_idx on public.demo_outbox (created_at desc);

alter table public.organisations enable row level security;
alter table public.trust_admins enable row level security;
alter table public.credentials enable row level security;
alter table public.shares enable row level security;
alter table public.share_items enable row level security;
alter table public.ledger enable row level security;
alter table public.demo_outbox enable row level security;

-- Does a confirmed account exist for this email? (decides between "new document" and "sign up" emails)
create function public.account_exists(p_email text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users
    where lower(email) = lower(trim(p_email)) and email_confirmed_at is not null
  );
$$;

-- Seed only: clears all demo data. TRUNCATE does not fire the ledger's row triggers.
create function public.reset_demo_data() returns void
language sql security definer set search_path = '' as $$
  truncate public.share_items, public.shares, public.credentials, public.ledger,
    public.demo_outbox, public.trust_admins, public.organisations restart identity;
$$;

-- Functions in public are executable by everyone by default: keep these for the service role only.
revoke execute on function public.account_exists(text) from public, anon, authenticated;
revoke execute on function public.reset_demo_data() from public, anon, authenticated;
revoke execute on function public.ledger_is_append_only() from public, anon, authenticated;
grant execute on function public.account_exists(text) to service_role;
grant execute on function public.reset_demo_data() to service_role;

-- Private bucket for encrypted PDFs (ciphertext only).
insert into storage.buckets (id, name, public, file_size_limit)
values ('credentials', 'credentials', false, 15728640)
on conflict (id) do nothing;
