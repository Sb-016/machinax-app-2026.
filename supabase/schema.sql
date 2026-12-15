-- MACHINAX PostgreSQL Schema, Triggers, Indexes, Atomic RPCs & Row Level Security (RLS)
-- Run this entire script once in your Supabase Dashboard -> SQL Editor.

create extension if not exists pgcrypto;

-- 1. PROFILES (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  member_id text unique not null,
  full_name text not null,
  phone_number text unique,
  email text unique not null,
  role text not null default 'member'
    check (role in ('member', 'super_admin', 'finance_admin', 'operations_admin')),
  verification_status text not null default 'UNVERIFIED'
    check (verification_status in ('UNVERIFIED', 'VERIFIED', 'REJECTED')),
  kyc_document_ref text not null default '',
  kyc_rejection_reason text not null default '',
  kyc_reviewed_at timestamptz,
  kyc_reviewed_by uuid references public.profiles(id),
  kyc_reviewed_by_name text not null default '',
  mpesa_number text not null default '',
  referral_code text unique not null,
  referred_by_code text,
  is_suspended boolean not null default false,
  suspension_reason text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists kyc_rejection_reason text not null default '';
alter table public.profiles add column if not exists kyc_reviewed_at timestamptz;
alter table public.profiles add column if not exists kyc_reviewed_by uuid references public.profiles(id);
alter table public.profiles add column if not exists kyc_reviewed_by_name text not null default '';
update public.profiles set verification_status = 'UNVERIFIED' where verification_status = 'PENDING_REVIEW';
alter table public.profiles drop constraint if exists profiles_verification_status_check;
alter table public.profiles add constraint profiles_verification_status_check
  check (verification_status in ('UNVERIFIED', 'VERIFIED', 'REJECTED'));
update public.profiles set role = lower(trim(role)) where role <> lower(trim(role));

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_referral_code on public.profiles(referral_code);
create index if not exists idx_profiles_created_at on public.profiles(created_at desc);

-- 2. WALLETS (Authoritative server-managed balances; members have SELECT-only access)
create table if not exists public.wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  available_balance_kes numeric(14,2) not null default 0 check (available_balance_kes >= 0),
  pending_balance_kes numeric(14,2) not null default 0 check (pending_balance_kes >= 0),
  verified_deposits_kes numeric(14,2) not null default 0 check (verified_deposits_kes >= 0),
  total_distributions_kes numeric(14,2) not null default 0 check (total_distributions_kes >= 0),
  total_withdrawals_kes numeric(14,2) not null default 0 check (total_withdrawals_kes >= 0),
  total_invested_kes numeric(14,2) not null default 0 check (total_invested_kes >= 0),
  referral_bonus_earned_kes numeric(14,2) not null default 0 check (referral_bonus_earned_kes >= 0),
  updated_at timestamptz not null default now()
);

-- 3. PLATFORM CONFIGURATION (Singleton row id = 1)
create table if not exists public.platform_config (
  id int primary key default 1 check (id = 1),
  payment_gateway_configured boolean not null default false,
  min_withdrawal_kes numeric(14,2) not null default 250,
  max_platform_daily_withdrawal_kes numeric(14,2) not null default 350000,
  withdrawal_day_one text not null default 'Tuesday',
  withdrawal_day_two text not null default 'Friday',
  marketing_budget_kes numeric(14,2) not null default 500000,
  marketing_budget_spent_kes numeric(14,2) not null default 0,
  referral_bonus_kes numeric(14,2) not null default 150,
  verified_business_revenue_kes numeric(14,2) not null default 0,
  operating_expenses_kes numeric(14,2) not null default 0,
  updated_at timestamptz not null default now()
);

insert into public.platform_config (id, payment_gateway_configured)
values (1, false)
on conflict (id) do nothing;

-- 4. MACHINE PACKAGES CATALOG (12 packages, KSh 200 to KSh 100,000)
create table if not exists public.machines (
  id text primary key,
  code text unique not null,
  name text not null,
  category text not null check (category in ('STARTER', 'STANDARD', 'ADVANCED', 'PREMIUM', 'VIP', 'ENTERPRISE')),
  purchase_price_kes numeric(14,2) not null check (purchase_price_kes > 0),
  duration_days int not null check (duration_days between 1 and 60),
  estimated_total_payout_kes numeric(14,2) not null,
  projected_daily_distribution_kes numeric(14,2) not null,
  description text not null,
  revenue_source_summary text not null,
  contract_terms text not null,
  available_units int not null default 0 check (available_units >= 0),
  total_sold_units int not null default 0 check (total_sold_units >= 0),
  visual_type text not null,
  tier_image_key text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 5. USER MACHINE CONTRACTS
create table if not exists public.user_machines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  machine_id text not null references public.machines(id),
  machine_name text not null,
  category text not null,
  visual_type text not null,
  purchase_price_kes numeric(14,2) not null,
  duration_days int not null,
  estimated_total_payout_kes numeric(14,2) not null,
  projected_daily_distribution_kes numeric(14,2) not null,
  actual_distributed_kes numeric(14,2) not null default 0,
  days_paid int not null default 0,
  contract_reference text unique not null,
  is_completed boolean not null default false,
  purchased_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists idx_user_machines_user on public.user_machines(user_id, purchased_at desc);

-- 6. IMMUTABLE TRANSACTIONS LEDGER
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  deposit_id uuid,
  type text not null,
  amount_kes numeric(14,2) not null,
  balance_after_kes numeric(14,2) not null,
  status text not null,
  reference_code text not null,
  description text not null,
  immutable_hash text not null,
  created_at timestamptz not null default now()
);

alter table public.transactions add column if not exists deposit_id uuid;
create index if not exists idx_transactions_user on public.transactions(user_id, created_at desc);
create index if not exists idx_transactions_created_at on public.transactions(created_at desc);
create index if not exists idx_transactions_reference_code on public.transactions(reference_code);
create unique index if not exists idx_transactions_deposit_id_unique on public.transactions(deposit_id) where deposit_id is not null;

-- 7. M-PESA DEPOSITS (Submitted by member via Send Money 0748185616; credited only on admin approval)
create table if not exists public.deposits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  mpesa_phone text not null,
  amount_kes numeric(14,2) not null check (amount_kes > 0),
  checkout_request_id text unique,
  merchant_request_id text,
  mpesa_receipt_number text unique,
  mpesa_sms_message text not null default '',
  status text not null default 'PENDING_CONFIRMATION',
  failure_reason text not null default '',
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  verified_at timestamptz,
  verified_by uuid references public.profiles(id),
  verified_by_name text not null default ''
);

alter table public.deposits alter column status set default 'PENDING_CONFIRMATION';
alter table public.deposits add column if not exists admin_note text not null default '';
alter table public.deposits add column if not exists verified_by_name text not null default '';
alter table public.deposits add column if not exists mpesa_sms_message text not null default '';

create index if not exists idx_deposits_user on public.deposits(user_id, created_at desc);
create index if not exists idx_deposits_status_created on public.deposits(status, created_at desc);
create unique index if not exists idx_deposits_verified_code_unique
  on public.deposits (upper(regexp_replace(trim(mpesa_receipt_number), '\s+', '', 'g')))
  where status in ('VERIFIED_CREDITED', 'APPROVED')
    and mpesa_receipt_number is not null
    and length(trim(mpesa_receipt_number)) > 0;

-- 8. WITHDRAWALS
create table if not exists public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  mpesa_phone text not null,
  amount_kes numeric(14,2) not null check (amount_kes > 0),
  status text not null default 'PENDING_APPROVAL'
    check (status in ('PENDING_APPROVAL', 'APPROVED', 'PAID', 'REJECTED')),
  idempotency_key text unique not null,
  scheduled_window text not null,
  admin_note text not null default '',
  rejection_reason text not null default '',
  mpesa_b2c_receipt text not null default '',
  requested_at timestamptz not null default now(),
  processed_at timestamptz,
  processed_by uuid references public.profiles(id)
);

create index if not exists idx_withdrawals_user on public.withdrawals(user_id, requested_at desc);
create index if not exists idx_withdrawals_status on public.withdrawals(status, requested_at desc);

-- 9. REFERRALS
create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_user_id uuid not null references public.profiles(id) on delete cascade,
  referred_user_id uuid unique not null references public.profiles(id) on delete cascade,
  referral_code text not null,
  bonus_amount_kes numeric(14,2) not null default 0,
  budget_source text not null default 'Approved Marketing Budget (Never Member Deposits)',
  status text not null default 'REGISTERED',
  created_at timestamptz not null default now()
);

create index if not exists idx_referrals_referrer on public.referrals(referrer_user_id, created_at desc);

-- 10. NOTIFICATIONS
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  category text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications(user_id, created_at desc);

-- 11. SUPPORT TICKETS
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null,
  category text not null,
  message text not null,
  status text not null default 'OPEN' check (status in ('OPEN', 'IN_REVIEW', 'RESOLVED')),
  admin_reply text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_support_user on public.support_tickets(user_id, created_at desc);

-- 12. ANNOUNCEMENTS
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  severity text not null default 'NOTICE',
  is_active boolean not null default true,
  created_by_name text not null,
  created_at timestamptz not null default now()
);

-- 13. AUDIT LOGS (Admin read-only; written by server functions)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  actor_role text not null,
  actor_name text not null default '',
  actor_email text not null default '',
  action text not null,
  target_entity text not null,
  details text not null,
  metadata jsonb not null default '{}'::jsonb,
  checksum text not null,
  created_at timestamptz not null default now()
);

alter table public.audit_logs add column if not exists actor_name text not null default '';
alter table public.audit_logs add column if not exists actor_email text not null default '';
alter table public.audit_logs add column if not exists metadata jsonb not null default '{}'::jsonb;

create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);

create or replace function public.prevent_immutable_record_mutation()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $fn$
begin
  raise exception 'Table % is immutable; updates and deletes are prohibited.', tg_table_name;
end;
$fn$;

drop trigger if exists trg_immutable_transactions on public.transactions;
create trigger trg_immutable_transactions
  before update or delete on public.transactions
  for each row
  execute function public.prevent_immutable_record_mutation();

drop trigger if exists trg_immutable_audit_logs on public.audit_logs;
create trigger trg_immutable_audit_logs
  before update or delete on public.audit_logs
  for each row
  execute function public.prevent_immutable_record_mutation();

-- =====================================================================
-- HELPER ROLE & INTEGRITY FUNCTIONS
-- =====================================================================

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public, extensions
as $sql$
  select lower(trim(role)) from public.profiles where id = auth.uid();
$sql$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $sql$
  select coalesce(public.current_user_role() in ('super_admin', 'finance_admin', 'operations_admin'), false);
$sql$;

create or replace function public.is_finance_admin()
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $sql$
  select coalesce(public.current_user_role() in ('super_admin', 'finance_admin'), false);
$sql$;

create or replace function public.is_operations_admin()
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $sql$
  select coalesce(public.current_user_role() in ('super_admin', 'operations_admin'), false);
$sql$;

-- Prevent regular members from escalating their own role, verification_status, or suspension flags
create or replace function public.guard_profile_sensitive_columns()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $fn$
begin
  if auth.role() = 'service_role' or current_setting('app.bypass_profile_guard', true) = 'on' then
    new.updated_at = now();
    return new;
  end if;

  if not public.is_admin() then
    new.role := old.role;
    new.member_id := old.member_id;
    new.email := old.email;
    new.referral_code := old.referral_code;
    new.referred_by_code := old.referred_by_code;
    new.is_suspended := old.is_suspended;
    new.suspension_reason := old.suspension_reason;
    new.kyc_rejection_reason := old.kyc_rejection_reason;
    new.kyc_reviewed_at := old.kyc_reviewed_at;
    new.kyc_reviewed_by := old.kyc_reviewed_by;
    new.kyc_reviewed_by_name := old.kyc_reviewed_by_name;
    new.verification_status := old.verification_status;

    -- Members resubmitting after REJECTED reset cleanly to UNVERIFIED without any PENDING_REVIEW gate
    if old.verification_status = 'REJECTED'
       and new.kyc_document_ref is distinct from old.kyc_document_ref
       and length(trim(coalesce(new.kyc_document_ref, ''))) >= 4 then
      new.verification_status := 'UNVERIFIED';
      new.kyc_rejection_reason := '';
    end if;
  end if;

  new.updated_at = now();
  return new;
end;
$fn$;

drop trigger if exists trg_guard_profile_sensitive on public.profiles;
create trigger trg_guard_profile_sensitive
  before update on public.profiles
  for each row
  execute function public.guard_profile_sensitive_columns();

-- Auto-provision profile + zero-balance wallet on new Supabase Auth user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_full_name text;
  v_phone text;
  v_ref_input text;
  v_referrer_id uuid;
  v_member_id text;
  v_my_ref text;
  v_prefix text;
begin
  v_full_name := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1));
  v_phone := nullif(trim(coalesce(new.raw_user_meta_data->>'phone_number', '')), '');
  v_ref_input := upper(nullif(trim(coalesce(new.raw_user_meta_data->>'referral_code', '')), ''));

  v_member_id := 'MX-KE-' || to_char(now(), 'YY') || '-' || upper(substr(replace(new.id::text, '-', ''), 1, 6));
  v_prefix := coalesce(nullif(regexp_replace(upper(v_full_name), '[^A-Z]', '', 'g'), ''), 'USER');
  v_my_ref := 'MX-' || substr(v_prefix, 1, 4) || upper(substr(replace(new.id::text, '-', ''), 1, 4));

  if v_ref_input is not null then
    select id into v_referrer_id
    from public.profiles
    where upper(referral_code) = v_ref_input
      and not is_suspended
    limit 1;
  end if;

  insert into public.profiles (
    id, member_id, full_name, phone_number, email, role,
    verification_status, mpesa_number, referral_code, referred_by_code
  )
  values (
    new.id,
    v_member_id,
    v_full_name,
    v_phone,
    lower(new.email),
    'member',
    'UNVERIFIED',
    coalesce(v_phone, ''),
    v_my_ref,
    case when v_referrer_id is not null then v_ref_input else null end
  );

  -- Always start real user wallets at KSh 0.00 (no fake balances)
  insert into public.wallets (user_id)
  values (new.id);

  if v_referrer_id is not null then
    insert into public.referrals (referrer_user_id, referred_user_id, referral_code, bonus_amount_kes, status)
    values (v_referrer_id, new.id, v_ref_input, 0, 'REGISTERED');
  end if;

  insert into public.notifications (user_id, title, message, category)
  values (
    new.id,
    'Welcome to MACHINAX',
    'Account ' || v_member_id || ' is active with a KSh 0.00 wallet balance. Deposit via M-Pesa Send Money to 0748185616 and submit your M-Pesa confirmation code for admin approval.',
    'ONBOARDING'
  );

  insert into public.audit_logs (actor_id, actor_role, action, target_entity, details, checksum)
  values (
    new.id,
    'member',
    'USER_REGISTERED',
    new.id::text,
    'Registered account ' || v_member_id,
    encode(digest(new.id::text || '|USER_REGISTERED|' || v_member_id, 'sha256'), 'hex')
  );

  return new;
end;
$fn$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- =====================================================================
-- ATOMIC SERVER-SIDE BUSINESS & ADMIN RPCS
-- =====================================================================

create or replace function public.purchase_machine(p_machine_id text)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_wallet public.wallets%rowtype;
  v_machine public.machines%rowtype;
  v_contract_id uuid;
  v_contract_ref text;
  v_new_balance numeric(14,2);
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if not found then
    raise exception 'Profile not found.';
  end if;
  if v_profile.is_suspended then
    raise exception 'Account is suspended.';
  end if;

  select * into v_machine from public.machines where id = p_machine_id for update;
  if not found then
    raise exception 'Machine package not found.';
  end if;
  if not v_machine.is_active then
    raise exception 'Machine package is currently paused.';
  end if;
  if v_machine.available_units <= 0 then
    raise exception 'No available units left for this package.';
  end if;

  select * into v_wallet from public.wallets where user_id = v_uid for update;
  if v_wallet.available_balance_kes < v_machine.purchase_price_kes then
    raise exception 'Insufficient verified wallet balance. Available: KSh %, required: KSh %.',
      v_wallet.available_balance_kes, v_machine.purchase_price_kes;
  end if;

  v_new_balance := v_wallet.available_balance_kes - v_machine.purchase_price_kes;

  update public.wallets
  set available_balance_kes = v_new_balance,
      total_invested_kes = total_invested_kes + v_machine.purchase_price_kes,
      updated_at = now()
  where user_id = v_uid;

  update public.machines
  set available_units = available_units - 1,
      total_sold_units = total_sold_units + 1
  where id = v_machine.id;

  v_contract_ref := 'CNT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.user_machines (
    user_id, machine_id, machine_name, category, visual_type,
    purchase_price_kes, duration_days, estimated_total_payout_kes,
    projected_daily_distribution_kes, contract_reference
  ) values (
    v_uid, v_machine.id, v_machine.name, v_machine.category, v_machine.visual_type,
    v_machine.purchase_price_kes, v_machine.duration_days, v_machine.estimated_total_payout_kes,
    v_machine.projected_daily_distribution_kes, v_contract_ref
  ) returning id into v_contract_id;

  insert into public.transactions (
    user_id, type, amount_kes, balance_after_kes, status, reference_code, description, immutable_hash
  ) values (
    v_uid, 'MACHINE_PURCHASE', v_machine.purchase_price_kes, v_new_balance, 'COMPLETED', v_contract_ref,
    'Purchased ' || v_machine.name || ' (' || v_machine.duration_days || '-day revenue-share contract)',
    encode(digest(v_uid::text || '|' || v_contract_ref || '|' || v_machine.purchase_price_kes::text, 'sha256'), 'hex')
  );

  insert into public.notifications (user_id, title, message, category)
  values (
    v_uid,
    'Machine Contract Activated',
    v_machine.name || ' (' || v_contract_ref || ') activated for ' || v_machine.duration_days || ' days.',
    'MACHINE'
  );

  insert into public.audit_logs (actor_id, actor_role, action, target_entity, details, checksum)
  values (
    v_uid, v_profile.role, 'MACHINE_PURCHASED', v_contract_id::text,
    'Purchased ' || v_machine.code || ' (' || v_contract_ref || ')',
    encode(digest(v_contract_id::text || '|MACHINE_PURCHASED', 'sha256'), 'hex')
  );

  return v_contract_id;
end;
$fn$;

create or replace function public.request_withdrawal(
  p_amount numeric,
  p_phone text,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_uid uuid := auth.uid();
  v_cfg public.platform_config%rowtype;
  v_profile public.profiles%rowtype;
  v_wallet public.wallets%rowtype;
  v_used_today numeric(14,2);
  v_wd_id uuid;
  v_new_balance numeric(14,2);
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_cfg from public.platform_config where id = 1;

  select * into v_profile from public.profiles where id = v_uid;
  if v_profile.is_suspended then
    raise exception 'Account is suspended.';
  end if;
  if v_profile.verification_status <> 'VERIFIED' then
    raise exception 'Complete KYC verification before requesting a withdrawal.';
  end if;
  if trim(p_phone) <> v_profile.mpesa_number then
    raise exception 'Withdrawals can only be sent to your registered M-Pesa number.';
  end if;
  if p_amount < v_cfg.min_withdrawal_kes then
    raise exception 'Minimum withdrawal is KSh %.', v_cfg.min_withdrawal_kes;
  end if;

  if exists (select 1 from public.withdrawals where idempotency_key = p_idempotency_key) then
    raise exception 'Duplicate withdrawal request blocked.';
  end if;
  if exists (select 1 from public.withdrawals where user_id = v_uid and status in ('PENDING_APPROVAL', 'APPROVED')) then
    raise exception 'You already have an active withdrawal request pending processing.';
  end if;

  select coalesce(sum(amount_kes), 0) into v_used_today
  from public.withdrawals
  where requested_at >= date_trunc('day', now()) and status <> 'REJECTED';

  if v_used_today + p_amount > v_cfg.max_platform_daily_withdrawal_kes then
    raise exception 'Platform daily withdrawal cap reached for today.';
  end if;

  select * into v_wallet from public.wallets where user_id = v_uid for update;
  if v_wallet.available_balance_kes < p_amount then
    raise exception 'Insufficient available balance.';
  end if;

  v_new_balance := v_wallet.available_balance_kes - p_amount;
  update public.wallets
  set available_balance_kes = v_new_balance,
      pending_balance_kes = pending_balance_kes + p_amount,
      updated_at = now()
  where user_id = v_uid;

  insert into public.withdrawals (
    user_id, mpesa_phone, amount_kes, status, idempotency_key, scheduled_window
  ) values (
    v_uid, trim(p_phone), p_amount, 'PENDING_APPROVAL', p_idempotency_key,
    v_cfg.withdrawal_day_one || ' & ' || v_cfg.withdrawal_day_two || ' Payout Window'
  ) returning id into v_wd_id;

  insert into public.transactions (
    user_id, type, amount_kes, balance_after_kes, status, reference_code, description, immutable_hash
  ) values (
    v_uid, 'WITHDRAWAL_REQUEST', p_amount, v_new_balance, 'PENDING', v_wd_id::text,
    'Withdrawal queued for ' || v_cfg.withdrawal_day_one || '/' || v_cfg.withdrawal_day_two || ' review',
    encode(digest(v_wd_id::text || '|WITHDRAWAL_REQUEST|' || p_amount::text, 'sha256'), 'hex')
  );

  return v_wd_id;
end;
$fn$;

create or replace function public.admin_approve_withdrawal(p_wd_id uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_uid uuid := auth.uid();
  v_wd public.withdrawals%rowtype;
begin
  if not public.is_finance_admin() then
    raise exception 'Finance or Super Admin role required.';
  end if;
  select * into v_wd from public.withdrawals where id = p_wd_id for update;
  if not found or v_wd.status <> 'PENDING_APPROVAL' then
    raise exception 'Only pending withdrawal requests can be approved.';
  end if;

  update public.withdrawals
  set status = 'APPROVED',
      admin_note = 'Approved for manual M-Pesa disbursement',
      processed_at = now(),
      processed_by = v_uid
  where id = p_wd_id;

  insert into public.audit_logs (actor_id, actor_role, action, target_entity, details, checksum)
  values (v_uid, public.current_user_role(), 'WITHDRAWAL_APPROVED', p_wd_id::text, 'Approved withdrawal ' || p_wd_id::text, encode(digest(p_wd_id::text || '|APPROVED', 'sha256'), 'hex'));
end;
$fn$;

create or replace function public.admin_reject_withdrawal(p_wd_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_uid uuid := auth.uid();
  v_wd public.withdrawals%rowtype;
  v_new_bal numeric(14,2);
begin
  if not public.is_finance_admin() then
    raise exception 'Finance or Super Admin role required.';
  end if;
  if length(trim(coalesce(p_reason, ''))) < 4 then
    raise exception 'Provide a rejection reason (min 4 chars).';
  end if;

  select * into v_wd from public.withdrawals where id = p_wd_id for update;
  if not found or v_wd.status in ('PAID', 'REJECTED') then
    raise exception 'Cannot reject finalized withdrawal.';
  end if;

  update public.wallets
  set available_balance_kes = available_balance_kes + v_wd.amount_kes,
      pending_balance_kes = greatest(0, pending_balance_kes - v_wd.amount_kes),
      updated_at = now()
  where user_id = v_wd.user_id
  returning available_balance_kes into v_new_bal;

  update public.withdrawals
  set status = 'REJECTED',
      rejection_reason = trim(p_reason),
      processed_at = now(),
      processed_by = v_uid
  where id = p_wd_id;

  insert into public.transactions (
    user_id, type, amount_kes, balance_after_kes, status, reference_code, description, immutable_hash
  ) values (
    v_wd.user_id, 'WITHDRAWAL_REFUND', v_wd.amount_kes, v_new_bal, 'COMPLETED', p_wd_id::text,
    'Withdrawal rejected (' || trim(p_reason) || ') — funds returned',
    encode(digest(p_wd_id::text || '|REFUND', 'sha256'), 'hex')
  );

  insert into public.audit_logs (actor_id, actor_role, action, target_entity, details, checksum)
  values (v_uid, public.current_user_role(), 'WITHDRAWAL_REJECTED', p_wd_id::text, trim(p_reason), encode(digest(p_wd_id::text || '|REJECTED', 'sha256'), 'hex'));
end;
$fn$;

create or replace function public.admin_mark_withdrawal_paid(p_wd_id uuid, p_receipt text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_uid uuid := auth.uid();
  v_cfg public.platform_config%rowtype;
  v_wd public.withdrawals%rowtype;
  v_bal numeric(14,2);
begin
  if not public.is_finance_admin() then
    raise exception 'Finance or Super Admin role required.';
  end if;
  if length(trim(coalesce(p_receipt, ''))) < 5 then
    raise exception 'Valid M-Pesa receipt code required.';
  end if;

  select * into v_wd from public.withdrawals where id = p_wd_id for update;
  if not found or v_wd.status <> 'APPROVED' then
    raise exception 'Only APPROVED withdrawals can be marked PAID.';
  end if;

  update public.wallets
  set pending_balance_kes = greatest(0, pending_balance_kes - v_wd.amount_kes),
      total_withdrawals_kes = total_withdrawals_kes + v_wd.amount_kes,
      updated_at = now()
  where user_id = v_wd.user_id
  returning available_balance_kes into v_bal;

  update public.withdrawals
  set status = 'PAID',
      mpesa_b2c_receipt = upper(trim(p_receipt)),
      processed_at = now(),
      processed_by = v_uid
  where id = p_wd_id;

  insert into public.transactions (
    user_id, type, amount_kes, balance_after_kes, status, reference_code, description, immutable_hash
  ) values (
    v_wd.user_id, 'WITHDRAWAL_PAID', v_wd.amount_kes, v_bal, 'COMPLETED', upper(trim(p_receipt)),
    'Verified manual M-Pesa payout completed',
    encode(digest(p_wd_id::text || '|PAID|' || upper(trim(p_receipt)), 'sha256'), 'hex')
  );

  insert into public.audit_logs (actor_id, actor_role, action, target_entity, details, checksum)
  values (v_uid, public.current_user_role(), 'WITHDRAWAL_PAID', p_wd_id::text, 'M-Pesa ' || upper(trim(p_receipt)), encode(digest(p_wd_id::text || '|PAID', 'sha256'), 'hex'));
end;
$fn$;

drop function if exists public.submit_manual_deposit(numeric, text, text);
create or replace function public.submit_manual_deposit(
  p_amount numeric,
  p_phone text,
  p_mpesa_code text,
  p_sms_message text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_raw_input text := trim(coalesce(p_mpesa_code, ''));
  v_extracted text;
  v_code text;
  v_sms text;
  v_phone text;
  v_amount numeric(14,2);
  v_dep_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if not found then
    raise exception 'Member profile not found.';
  end if;
  if v_profile.is_suspended then
    raise exception 'Account is suspended.';
  end if;

  v_amount := round(coalesce(p_amount, 0), 2);
  if v_amount < 10 then
    raise exception 'Minimum deposit amount is KSh 10.';
  end if;

  v_phone := trim(coalesce(p_phone, ''));
  if length(v_phone) < 9 then
    raise exception 'Enter the M-Pesa phone number used to send the money.';
  end if;

  v_extracted := substring(v_raw_input from '(?i)\b([A-Z0-9]{8,14})\s+Confirmed\b');
  if v_extracted is null or v_extracted = '' then
    v_extracted := v_raw_input;
  end if;

  v_code := upper(regexp_replace(trim(coalesce(v_extracted, '')), '\s+', '', 'g'));
  if length(v_code) < 6 or length(v_code) > 20 or not (v_code ~ '^[A-Z0-9]+$') then
    raise exception 'Enter a valid M-Pesa confirmation code or paste the M-Pesa SMS message.';
  end if;

  v_sms := left(trim(coalesce(nullif(trim(coalesce(p_sms_message, '')), ''), case when v_raw_input ~ '\s' then v_raw_input else '' end)), 500);

  if exists (
    select 1 from public.deposits
    where upper(regexp_replace(trim(coalesce(mpesa_receipt_number, '')), '\s+', '', 'g')) = v_code
  ) then
    raise exception 'Duplicate M-Pesa transaction code % has already been submitted.', v_code;
  end if;

  insert into public.deposits (
    user_id, mpesa_phone, amount_kes, checkout_request_id, mpesa_receipt_number, mpesa_sms_message, status
  ) values (
    v_uid, v_phone, v_amount, 'MPESA-' || v_code, v_code, v_sms, 'PENDING_CONFIRMATION'
  ) returning id into v_dep_id;

  insert into public.notifications (user_id, title, message, category)
  values (
    v_uid,
    'Deposit Submitted for Confirmation',
    'Your M-Pesa code ' || v_code || ' for KSh ' || v_amount || ' sent to 0748185616 has been received and is waiting for admin approval.',
    'DEPOSIT'
  );

  insert into public.audit_logs (
    actor_id, actor_role, actor_name, actor_email, action, target_entity, details, metadata, checksum
  ) values (
    v_uid,
    coalesce(v_profile.role, 'member'),
    v_profile.full_name,
    v_profile.email,
    'DEPOSIT_SUBMITTED',
    v_dep_id::text,
    'Member ' || v_profile.full_name || ' (' || v_profile.member_id || ') submitted M-Pesa code ' || v_code || ' for KSh ' || v_amount,
    jsonb_build_object(
      'deposit_id', v_dep_id,
      'user_id', v_uid,
      'member_id', v_profile.member_id,
      'mpesa_code', v_code,
      'mpesa_sms_message', v_sms,
      'sender_phone', v_phone,
      'amount_kes', v_amount
    ),
    encode(digest(v_dep_id::text || '|SUBMITTED|' || v_code, 'sha256'), 'hex')
  );

  return v_dep_id;
end;
$fn$;

drop function if exists public.admin_approve_deposit(uuid, numeric, text);
create or replace function public.admin_approve_deposit(
  p_deposit_id uuid,
  p_credit_amount numeric default null,
  p_note text default '',
  p_verified boolean default false
)
returns numeric
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_uid uuid := auth.uid();
  v_admin public.profiles%rowtype;
  v_member public.profiles%rowtype;
  v_dep public.deposits%rowtype;
  v_code text;
  v_credit numeric(14,2);
  v_new_bal numeric(14,2);
  v_note text := trim(coalesce(p_note, ''));
  v_now timestamptz := now();
begin
  if not public.is_finance_admin() then
    raise exception 'Finance or Super Admin role required.';
  end if;
  if not coalesce(p_verified, false) then
    raise exception 'Transaction verification confirmation is required before approving a deposit.';
  end if;

  select * into v_admin from public.profiles where id = v_uid;
  if not found or v_admin.is_suspended then
    raise exception 'Approving admin account is inactive or suspended.';
  end if;

  select * into v_dep from public.deposits where id = p_deposit_id for update;
  if not found then
    raise exception 'Deposit record not found.';
  end if;
  if v_dep.status in ('VERIFIED_CREDITED', 'APPROVED') then
    raise exception 'This deposit has already been approved and credited.';
  end if;
  if v_dep.status in ('REJECTED', 'FAILED') then
    raise exception 'Finalized (% ) deposits cannot be approved.', v_dep.status;
  end if;

  v_code := upper(regexp_replace(trim(coalesce(v_dep.mpesa_receipt_number, '')), '\s+', '', 'g'));
  if v_code <> '' and exists (
    select 1 from public.deposits
    where id <> p_deposit_id
      and upper(regexp_replace(trim(coalesce(mpesa_receipt_number, '')), '\s+', '', 'g')) = v_code
      and status in ('VERIFIED_CREDITED', 'APPROVED')
  ) then
    raise exception 'Duplicate M-Pesa transaction code % has already been approved.', v_code;
  end if;

  if exists (select 1 from public.transactions where deposit_id = p_deposit_id) then
    raise exception 'This deposit has already been credited once to the member wallet.';
  end if;

  v_credit := round(coalesce(p_credit_amount, v_dep.amount_kes), 2);
  if v_credit <= 0 then
    raise exception 'Credit amount must be greater than zero.';
  end if;

  select * into v_member from public.profiles where id = v_dep.user_id;

  update public.wallets
  set available_balance_kes = available_balance_kes + v_credit,
      verified_deposits_kes = verified_deposits_kes + v_credit,
      updated_at = v_now
  where user_id = v_dep.user_id
  returning available_balance_kes into v_new_bal;

  if not found then
    raise exception 'Member wallet not found.';
  end if;

  update public.deposits
  set status = 'VERIFIED_CREDITED',
      amount_kes = v_credit,
      admin_note = v_note,
      verified_at = v_now,
      verified_by = v_uid,
      verified_by_name = coalesce(v_admin.full_name, v_admin.email)
  where id = p_deposit_id
    and status not in ('VERIFIED_CREDITED', 'APPROVED', 'REJECTED', 'FAILED');

  if not found then
    raise exception 'Deposit status changed concurrently; approval aborted.';
  end if;

  insert into public.transactions (
    user_id, deposit_id, type, amount_kes, balance_after_kes, status, reference_code, description, immutable_hash
  ) values (
    v_dep.user_id,
    p_deposit_id,
    'DEPOSIT',
    v_credit,
    v_new_bal,
    'VERIFIED',
    coalesce(nullif(v_code, ''), v_dep.id::text),
    'Admin verified M-Pesa deposit (' || coalesce(nullif(v_code, ''), 'MANUAL') || ') approved by ' || coalesce(v_admin.full_name, v_admin.email) || case when v_note <> '' then ' • ' || v_note else '' end,
    encode(digest(p_deposit_id::text || '|VERIFIED|' || v_credit::text || '|' || coalesce(v_code, ''), 'sha256'), 'hex')
  );

  insert into public.notifications (user_id, title, message, category)
  values (
    v_dep.user_id,
    'Deposit Approved & Balance Updated',
    'Your M-Pesa deposit (' || coalesce(nullif(v_code, ''), 'MANUAL') || ') of KSh ' || v_credit || ' was approved by admin. Available balance: KSh ' || v_new_bal || '.',
    'DEPOSIT'
  );

  insert into public.audit_logs (
    actor_id, actor_role, actor_name, actor_email, action, target_entity, details, metadata, checksum
  ) values (
    v_uid,
    v_admin.role,
    v_admin.full_name,
    v_admin.email,
    'DEPOSIT_APPROVED',
    p_deposit_id::text,
    'Approved deposit ' || coalesce(nullif(v_code, ''), p_deposit_id::text) || ' (KSh ' || v_credit || ') for ' || coalesce(v_member.full_name, v_dep.user_id::text) || ' by ' || v_admin.full_name || ' (' || v_admin.email || ') at ' || to_char(v_now at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS UTC') || case when v_note <> '' then ' • Note: ' || v_note else '' end,
    jsonb_build_object(
      'deposit_id', p_deposit_id,
      'user_id', v_dep.user_id,
      'member_id', coalesce(v_member.member_id, ''),
      'mpesa_code', coalesce(v_code, ''),
      'amount_kes', v_credit,
      'approved_by_id', v_uid,
      'approved_by_name', v_admin.full_name,
      'approved_by_email', v_admin.email,
      'approved_at', v_now,
      'note', v_note,
      'verified', true
    ),
    encode(digest(p_deposit_id::text || '|APPROVED|' || v_credit::text || '|' || v_uid::text, 'sha256'), 'hex')
  );

  return v_new_bal;
end;
$fn$;

create or replace function public.admin_reject_deposit(
  p_deposit_id uuid,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_uid uuid := auth.uid();
  v_admin public.profiles%rowtype;
  v_member public.profiles%rowtype;
  v_dep public.deposits%rowtype;
  v_reason text := trim(coalesce(p_reason, ''));
  v_now timestamptz := now();
begin
  if not public.is_finance_admin() then
    raise exception 'Finance or Super Admin role required.';
  end if;
  if length(v_reason) < 4 then
    raise exception 'Provide a rejection reason (min 4 chars).';
  end if;

  select * into v_admin from public.profiles where id = v_uid;
  select * into v_dep from public.deposits where id = p_deposit_id for update;
  if not found then
    raise exception 'Deposit record not found.';
  end if;
  if v_dep.status in ('VERIFIED_CREDITED', 'APPROVED', 'REJECTED', 'FAILED') then
    raise exception 'Cannot reject an already finalized deposit.';
  end if;

  select * into v_member from public.profiles where id = v_dep.user_id;

  update public.deposits
  set status = 'REJECTED',
      failure_reason = v_reason,
      verified_at = v_now,
      verified_by = v_uid,
      verified_by_name = coalesce(v_admin.full_name, v_admin.email)
  where id = p_deposit_id;

  insert into public.notifications (user_id, title, message, category)
  values (
    v_dep.user_id,
    'M-Pesa Deposit Rejected',
    'Your M-Pesa deposit submission (' || coalesce(nullif(v_dep.mpesa_receipt_number, ''), v_dep.id::text) || ') was rejected: ' || v_reason,
    'DEPOSIT'
  );

  insert into public.audit_logs (
    actor_id, actor_role, actor_name, actor_email, action, target_entity, details, metadata, checksum
  ) values (
    v_uid,
    coalesce(v_admin.role, public.current_user_role()),
    coalesce(v_admin.full_name, ''),
    coalesce(v_admin.email, ''),
    'DEPOSIT_REJECTED',
    p_deposit_id::text,
    'Rejected deposit ' || coalesce(nullif(v_dep.mpesa_receipt_number, ''), p_deposit_id::text) || ' (KSh ' || v_dep.amount_kes || ') for ' || coalesce(v_member.full_name, v_dep.user_id::text) || ' by ' || coalesce(v_admin.full_name, v_admin.email) || ' at ' || to_char(v_now at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS UTC') || ' • Reason: ' || v_reason,
    jsonb_build_object(
      'deposit_id', p_deposit_id,
      'user_id', v_dep.user_id,
      'member_id', coalesce(v_member.member_id, ''),
      'mpesa_code', coalesce(v_dep.mpesa_receipt_number, ''),
      'amount_kes', v_dep.amount_kes,
      'rejected_by_id', v_uid,
      'rejected_by_name', coalesce(v_admin.full_name, ''),
      'rejected_by_email', coalesce(v_admin.email, ''),
      'rejected_at', v_now,
      'rejection_reason', v_reason
    ),
    encode(digest(p_deposit_id::text || '|REJECTED|' || v_reason || '|' || v_uid::text, 'sha256'), 'hex')
  );
end;
$fn$;

create or replace function public.admin_mark_deposit_failed(
  p_deposit_id uuid,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_uid uuid := auth.uid();
  v_admin public.profiles%rowtype;
  v_member public.profiles%rowtype;
  v_dep public.deposits%rowtype;
  v_reason text := trim(coalesce(p_reason, ''));
  v_now timestamptz := now();
begin
  if not public.is_finance_admin() then
    raise exception 'Finance or Super Admin role required.';
  end if;
  if length(v_reason) < 4 then
    raise exception 'Provide a failure reason (min 4 chars).';
  end if;

  select * into v_admin from public.profiles where id = v_uid;
  select * into v_dep from public.deposits where id = p_deposit_id for update;
  if not found then
    raise exception 'Deposit record not found.';
  end if;
  if v_dep.status in ('VERIFIED_CREDITED', 'APPROVED', 'REJECTED', 'FAILED') then
    raise exception 'Cannot mark an already finalized deposit as failed.';
  end if;

  select * into v_member from public.profiles where id = v_dep.user_id;

  update public.deposits
  set status = 'FAILED',
      failure_reason = v_reason,
      verified_at = v_now,
      verified_by = v_uid,
      verified_by_name = coalesce(v_admin.full_name, v_admin.email)
  where id = p_deposit_id;

  insert into public.notifications (user_id, title, message, category)
  values (
    v_dep.user_id,
    'M-Pesa Deposit Failed',
    'Your M-Pesa deposit submission (' || coalesce(nullif(v_dep.mpesa_receipt_number, ''), v_dep.id::text) || ') could not be confirmed and was marked Failed: ' || v_reason,
    'DEPOSIT'
  );

  insert into public.audit_logs (
    actor_id, actor_role, actor_name, actor_email, action, target_entity, details, metadata, checksum
  ) values (
    v_uid,
    coalesce(v_admin.role, public.current_user_role()),
    coalesce(v_admin.full_name, ''),
    coalesce(v_admin.email, ''),
    'DEPOSIT_FAILED',
    p_deposit_id::text,
    'Marked deposit ' || coalesce(nullif(v_dep.mpesa_receipt_number, ''), p_deposit_id::text) || ' (KSh ' || v_dep.amount_kes || ') FAILED for ' || coalesce(v_member.full_name, v_dep.user_id::text) || ' by ' || coalesce(v_admin.full_name, v_admin.email) || ' • Reason: ' || v_reason,
    jsonb_build_object(
      'deposit_id', p_deposit_id,
      'user_id', v_dep.user_id,
      'mpesa_code', coalesce(v_dep.mpesa_receipt_number, ''),
      'amount_kes', v_dep.amount_kes,
      'marked_by_id', v_uid,
      'marked_by_name', coalesce(v_admin.full_name, ''),
      'marked_by_email', coalesce(v_admin.email, ''),
      'marked_at', v_now,
      'failure_reason', v_reason
    ),
    encode(digest(p_deposit_id::text || '|FAILED|' || v_reason || '|' || v_uid::text, 'sha256'), 'hex')
  );
end;
$fn$;

create or replace function public.admin_update_user_balance(
  p_target_user_id uuid,
  p_new_available_balance numeric,
  p_reason text
)
returns numeric
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_uid uuid := auth.uid();
  v_admin public.profiles%rowtype;
  v_wallet public.wallets%rowtype;
  v_new_bal numeric(14,2);
  v_delta numeric(14,2);
  v_reason text := trim(coalesce(p_reason, ''));
begin
  if not public.is_finance_admin() then
    raise exception 'Finance or Super Admin role required.';
  end if;
  if p_new_available_balance is null or p_new_available_balance < 0 then
    raise exception 'New available balance must be KSh 0 or greater.';
  end if;
  if length(v_reason) < 4 then
    raise exception 'Enter a clear reason or M-Pesa reference (min 4 chars).';
  end if;

  select * into v_admin from public.profiles where id = v_uid;
  select * into v_wallet from public.wallets where user_id = p_target_user_id for update;
  if not found then
    raise exception 'Target member wallet not found.';
  end if;

  v_new_bal := round(p_new_available_balance, 2);
  v_delta := v_new_bal - v_wallet.available_balance_kes;

  update public.wallets
  set available_balance_kes = v_new_bal,
      verified_deposits_kes = case when v_delta > 0 then verified_deposits_kes + v_delta else verified_deposits_kes end,
      updated_at = now()
  where user_id = p_target_user_id;

  if v_delta <> 0 then
    insert into public.transactions (
      user_id, type, amount_kes, balance_after_kes, status, reference_code, description, immutable_hash
    ) values (
      p_target_user_id,
      case when v_delta > 0 then 'ADMIN_BALANCE_CREDIT' else 'ADMIN_BALANCE_DEBIT' end,
      abs(v_delta),
      v_new_bal,
      'VERIFIED',
      'BAL-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
      'Manual admin balance update by ' || coalesce(v_admin.full_name, v_admin.email) || ': ' || v_reason,
      encode(digest(p_target_user_id::text || '|' || v_new_bal::text || '|' || now()::text, 'sha256'), 'hex')
    );
  end if;

  insert into public.notifications (user_id, title, message, category)
  values (
    p_target_user_id,
    'Account Balance Updated',
    'Admin updated your available wallet balance from KSh ' || v_wallet.available_balance_kes || ' to KSh ' || v_new_bal || '. Note: ' || v_reason,
    'WALLET'
  );

  insert into public.audit_logs (
    actor_id, actor_role, actor_name, actor_email, action, target_entity, details, metadata, checksum
  ) values (
    v_uid,
    coalesce(v_admin.role, public.current_user_role()),
    coalesce(v_admin.full_name, ''),
    coalesce(v_admin.email, ''),
    'ADMIN_BALANCE_UPDATED',
    p_target_user_id::text,
    'Balance changed from KSh ' || v_wallet.available_balance_kes || ' to KSh ' || v_new_bal || ' by ' || coalesce(v_admin.full_name, v_admin.email) || ' (' || v_reason || ')',
    jsonb_build_object(
      'target_user_id', p_target_user_id,
      'previous_balance_kes', v_wallet.available_balance_kes,
      'new_balance_kes', v_new_bal,
      'reason', v_reason
    ),
    encode(digest(p_target_user_id::text || '|BAL|' || v_new_bal::text, 'sha256'), 'hex')
  );

  return v_new_bal;
end;
$fn$;

create or replace function public.admin_run_distribution_cycle()
returns text
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_uid uuid := auth.uid();
  v_cfg public.platform_config%rowtype;
  v_net_available numeric(14,2);
  v_total_cycle numeric(14,2) := 0;
  v_count int := 0;
  v_sum numeric(14,2) := 0;
  v_share numeric(14,2);
  v_new_bal numeric(14,2);
  rec record;
begin
  if not public.is_finance_admin() then
    raise exception 'Finance or Super Admin role required.';
  end if;
  select * into v_cfg from public.platform_config where id = 1 for update;
  v_net_available := v_cfg.verified_business_revenue_kes - v_cfg.operating_expenses_kes;

  select coalesce(sum(least(projected_daily_distribution_kes, greatest(0, estimated_total_payout_kes - actual_distributed_kes))), 0)
  into v_total_cycle
  from public.user_machines
  where not is_completed;

  if v_total_cycle <= 0 then
    raise exception 'No active machine contracts require distribution.';
  end if;
  if v_net_available < v_total_cycle then
    raise exception 'Insufficient verified net revenue (KSh %) to cover cycle (KSh %).', v_net_available, v_total_cycle;
  end if;

  for rec in
    select um.*, p.is_suspended
    from public.user_machines um
    join public.profiles p on p.id = um.user_id
    where not um.is_completed and not p.is_suspended
    for update of um
  loop
    v_share := least(rec.projected_daily_distribution_kes, greatest(0, rec.estimated_total_payout_kes - rec.actual_distributed_kes));
    update public.user_machines
    set days_paid = days_paid + 1,
        actual_distributed_kes = actual_distributed_kes + v_share,
        is_completed = (days_paid + 1 >= duration_days),
        completed_at = case when (days_paid + 1 >= duration_days) then now() else null end
    where id = rec.id;

    update public.wallets
    set available_balance_kes = available_balance_kes + v_share,
        total_distributions_kes = total_distributions_kes + v_share,
        updated_at = now()
    where user_id = rec.user_id
    returning available_balance_kes into v_new_bal;

    insert into public.transactions (
      user_id, type, amount_kes, balance_after_kes, status, reference_code, description, immutable_hash
    ) values (
      rec.user_id, 'REVENUE_DISTRIBUTION', v_share, v_new_bal, 'VERIFIED',
      'DIST-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
      'Verified distribution (' || rec.machine_name || ' • Day ' || (rec.days_paid + 1) || '/' || rec.duration_days || ')',
      encode(digest(rec.id::text || '|' || (rec.days_paid + 1)::text || '|' || v_share::text, 'sha256'), 'hex')
    );

    v_count := v_count + 1;
    v_sum := v_sum + v_share;
  end loop;

  insert into public.audit_logs (actor_id, actor_role, action, target_entity, details, checksum)
  values (v_uid, public.current_user_role(), 'REVENUE_CYCLE_DISTRIBUTED', 'user_machines', 'Distributed KSh ' || v_sum || ' across ' || v_count || ' contracts', encode(digest(v_sum::text || '|' || now()::text, 'sha256'), 'hex'));

  return 'Distributed KSh ' || v_sum || ' across ' || v_count || ' active contracts.';
end;
$fn$;

create or replace function public.admin_set_user_role(p_target_user_id uuid, p_new_role text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_uid uuid := auth.uid();
begin
  if public.current_user_role() <> 'super_admin' then
    raise exception 'Only Super Admin can assign admin roles.';
  end if;
  if p_new_role not in ('member', 'super_admin', 'finance_admin', 'operations_admin') then
    raise exception 'Invalid role specified.';
  end if;

  perform set_config('app.bypass_profile_guard', 'on', true);
  update public.profiles set role = p_new_role where id = p_target_user_id;
  if not found then
    raise exception 'Target user not found.';
  end if;

  insert into public.audit_logs (actor_id, actor_role, action, target_entity, details, checksum)
  values (v_uid, 'super_admin', 'USER_ROLE_ASSIGNED', p_target_user_id::text, 'Assigned role ' || p_new_role, encode(digest(p_target_user_id::text || '|' || p_new_role, 'sha256'), 'hex'));
end;
$fn$;

create or replace function public.admin_review_kyc(
  p_target_user_id uuid,
  p_decision text,
  p_reason text default ''
)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_uid uuid := auth.uid();
  v_admin public.profiles%rowtype;
  v_member public.profiles%rowtype;
  v_decision text := upper(trim(coalesce(p_decision, '')));
  v_reason text := trim(coalesce(p_reason, ''));
  v_effective_ref text;
  v_now timestamptz := now();
begin
  if not public.is_admin() then
    raise exception 'Authorized Admin role required to approve or review members.';
  end if;

  select * into v_admin from public.profiles where id = v_uid;
  if not found or v_admin.is_suspended then
    raise exception 'Reviewing admin account is inactive or suspended.';
  end if;

  if v_decision not in ('VERIFIED', 'REJECTED') then
    raise exception 'Invalid verification decision. Use VERIFIED or REJECTED.';
  end if;

  select * into v_member from public.profiles where id = p_target_user_id for update;
  if not found then
    raise exception 'Member profile not found.';
  end if;

  if v_decision = 'VERIFIED' then
    v_effective_ref := coalesce(nullif(trim(coalesce(v_member.kyc_document_ref, '')), ''), 'ADMIN-VERIFIED');

    perform set_config('app.bypass_profile_guard', 'on', true);
    update public.profiles
    set verification_status = 'VERIFIED',
        kyc_document_ref = v_effective_ref,
        kyc_rejection_reason = '',
        kyc_reviewed_at = v_now,
        kyc_reviewed_by = v_uid,
        kyc_reviewed_by_name = coalesce(nullif(v_admin.full_name, ''), v_admin.email),
        updated_at = v_now
    where id = p_target_user_id;

    insert into public.notifications (user_id, title, message, category)
    values (
      p_target_user_id,
      'Membership Approved & Verified',
      'Your MACHINAX account (' || v_member.member_id || ') has been approved by an administrator. Full member and withdrawal features are active.',
      'KYC'
    );

    insert into public.audit_logs (
      actor_id, actor_role, actor_name, actor_email, action, target_entity, details, metadata, checksum
    ) values (
      v_uid,
      v_admin.role,
      coalesce(v_admin.full_name, ''),
      coalesce(v_admin.email, ''),
      'KYC_APPROVED',
      p_target_user_id::text,
      'Approved member ' || v_member.full_name || ' (' || v_member.member_id || ') with ref ' || v_effective_ref || ' by ' || coalesce(nullif(v_admin.full_name, ''), v_admin.email),
      jsonb_build_object(
        'target_user_id', p_target_user_id,
        'member_id', v_member.member_id,
        'kyc_document_ref', v_effective_ref,
        'decision', 'VERIFIED',
        'reviewed_by_id', v_uid,
        'reviewed_by_name', coalesce(v_admin.full_name, ''),
        'reviewed_at', v_now
      ),
      encode(digest(p_target_user_id::text || '|KYC_APPROVED|' || v_effective_ref || '|' || v_uid::text, 'sha256'), 'hex')
    );

    return 'VERIFIED';
  end if;

  if length(v_reason) < 4 then
    raise exception 'Provide a KYC rejection reason (min 4 characters).';
  end if;

  perform set_config('app.bypass_profile_guard', 'on', true);
  update public.profiles
  set verification_status = 'REJECTED',
      kyc_rejection_reason = v_reason,
      kyc_reviewed_at = v_now,
      kyc_reviewed_by = v_uid,
      kyc_reviewed_by_name = coalesce(v_admin.full_name, v_admin.email),
      updated_at = v_now
  where id = p_target_user_id;

  insert into public.notifications (user_id, title, message, category)
  values (
    p_target_user_id,
    'KYC Verification Rejected',
    'Your KYC submission (' || coalesce(nullif(v_member.kyc_document_ref, ''), 'No Ref') || ') was rejected: ' || v_reason || '. Please submit a clear National ID or Passport reference.',
    'KYC'
  );

  insert into public.audit_logs (
    actor_id, actor_role, actor_name, actor_email, action, target_entity, details, metadata, checksum
  ) values (
    v_uid,
    v_admin.role,
    coalesce(v_admin.full_name, ''),
    coalesce(v_admin.email, ''),
    'KYC_REJECTED',
    p_target_user_id::text,
    'Rejected KYC for ' || v_member.full_name || ' (' || v_member.member_id || ') by ' || coalesce(v_admin.full_name, v_admin.email) || ' • Reason: ' || v_reason,
    jsonb_build_object(
      'target_user_id', p_target_user_id,
      'member_id', v_member.member_id,
      'kyc_document_ref', v_member.kyc_document_ref,
      'decision', 'REJECTED',
      'rejection_reason', v_reason,
      'reviewed_by_id', v_uid,
      'reviewed_by_name', coalesce(v_admin.full_name, ''),
      'reviewed_at', v_now
    ),
    encode(digest(p_target_user_id::text || '|KYC_REJECTED|' || v_reason || '|' || v_uid::text, 'sha256'), 'hex')
  );

  return 'REJECTED';
end;
$fn$;

create or replace function public.admin_update_member_profile(
  p_target_user_id uuid,
  p_full_name text,
  p_phone_number text,
  p_mpesa_number text,
  p_verification_status text,
  p_kyc_document_ref text default '',
  p_is_suspended boolean default false,
  p_suspension_reason text default '',
  p_role text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_uid uuid := auth.uid();
  v_admin public.profiles%rowtype;
  v_member public.profiles%rowtype;
  v_name text := trim(coalesce(p_full_name, ''));
  v_phone text := nullif(trim(coalesce(p_phone_number, '')), '');
  v_mpesa text := trim(coalesce(p_mpesa_number, ''));
  v_verif text := upper(trim(coalesce(p_verification_status, 'UNVERIFIED')));
  v_kyc_ref text := trim(coalesce(p_kyc_document_ref, ''));
  v_susp boolean := coalesce(p_is_suspended, false);
  v_susp_reason text := case when coalesce(p_is_suspended, false) then trim(coalesce(p_suspension_reason, 'Admin compliance action')) else '' end;
  v_next_role text;
  v_now timestamptz := now();
begin
  if not public.is_admin() then
    raise exception 'Authorized Admin role required to update member details.';
  end if;

  select * into v_admin from public.profiles where id = v_uid;
  if not found or v_admin.is_suspended then
    raise exception 'Admin account is inactive or suspended.';
  end if;

  if length(v_name) < 3 then
    raise exception 'Full name must be at least 3 characters.';
  end if;
  if v_verif not in ('UNVERIFIED', 'VERIFIED', 'REJECTED') then
    raise exception 'Verification status must be UNVERIFIED, VERIFIED, or REJECTED.';
  end if;

  select * into v_member from public.profiles where id = p_target_user_id for update;
  if not found then
    raise exception 'Target member profile not found.';
  end if;

  v_next_role := coalesce(nullif(lower(trim(coalesce(p_role, ''))), ''), v_member.role);
  if v_next_role is distinct from v_member.role then
    if public.current_user_role() <> 'super_admin' then
      raise exception 'Only Super Admin can change account roles.';
    end if;
    if v_next_role not in ('member', 'super_admin', 'finance_admin', 'operations_admin') then
      raise exception 'Invalid account role specified.';
    end if;
  end if;

  perform set_config('app.bypass_profile_guard', 'on', true);
  update public.profiles
  set full_name = v_name,
      phone_number = v_phone,
      mpesa_number = v_mpesa,
      verification_status = v_verif,
      kyc_document_ref = v_kyc_ref,
      kyc_rejection_reason = case when v_verif = 'REJECTED' then kyc_rejection_reason else '' end,
      kyc_reviewed_at = case when v_verif is distinct from v_member.verification_status then v_now else kyc_reviewed_at end,
      kyc_reviewed_by = case when v_verif is distinct from v_member.verification_status then v_uid else kyc_reviewed_by end,
      kyc_reviewed_by_name = case when v_verif is distinct from v_member.verification_status then coalesce(v_admin.full_name, v_admin.email) else kyc_reviewed_by_name end,
      is_suspended = v_susp,
      suspension_reason = v_susp_reason,
      role = v_next_role,
      updated_at = v_now
  where id = p_target_user_id;

  insert into public.notifications (user_id, title, message, category)
  values (
    p_target_user_id,
    'Profile Updated by Admin',
    'An administrator updated your account details. Verification: ' || v_verif || case when v_susp then ' (Account suspended)' else ' (Active)' end || '.',
    'ACCOUNT'
  );

  insert into public.audit_logs (
    actor_id, actor_role, actor_name, actor_email, action, target_entity, details, metadata, checksum
  ) values (
    v_uid,
    v_admin.role,
    coalesce(v_admin.full_name, ''),
    coalesce(v_admin.email, ''),
    'MEMBER_PROFILE_UPDATED',
    p_target_user_id::text,
    'Updated member ' || v_name || ' (' || v_member.member_id || ') by ' || coalesce(v_admin.full_name, v_admin.email),
    jsonb_build_object(
      'target_user_id', p_target_user_id,
      'member_id', v_member.member_id,
      'full_name', v_name,
      'phone_number', coalesce(v_phone, ''),
      'mpesa_number', v_mpesa,
      'verification_status', v_verif,
      'is_suspended', v_susp,
      'role', v_next_role
    ),
    encode(digest(p_target_user_id::text || '|PROFILE_UPDATED|' || v_name || '|' || v_now::text, 'sha256'), 'hex')
  );

  return p_target_user_id;
end;
$fn$;

create or replace function public.admin_list_members()
returns table (
  id uuid,
  member_id text,
  full_name text,
  phone_number text,
  email text,
  role text,
  verification_status text,
  kyc_document_ref text,
  kyc_rejection_reason text,
  kyc_reviewed_at timestamptz,
  kyc_reviewed_by uuid,
  kyc_reviewed_by_name text,
  mpesa_number text,
  referral_code text,
  referred_by_code text,
  is_suspended boolean,
  suspension_reason text,
  created_at timestamptz,
  updated_at timestamptz,
  available_balance_kes numeric,
  pending_balance_kes numeric,
  verified_deposits_kes numeric,
  total_distributions_kes numeric,
  total_withdrawals_kes numeric,
  total_invested_kes numeric,
  referral_bonus_earned_kes numeric
)
language plpgsql
stable
security definer
set search_path = public, extensions
as $fn$
begin
  if not public.is_admin() then
    raise exception 'Authorized Admin role required to list member details.';
  end if;

  return query
  select
    p.id,
    p.member_id,
    p.full_name,
    p.phone_number,
    p.email,
    p.role,
    p.verification_status,
    p.kyc_document_ref,
    p.kyc_rejection_reason,
    p.kyc_reviewed_at,
    p.kyc_reviewed_by,
    p.kyc_reviewed_by_name,
    p.mpesa_number,
    p.referral_code,
    p.referred_by_code,
    p.is_suspended,
    p.suspension_reason,
    p.created_at,
    p.updated_at,
    coalesce(w.available_balance_kes, 0::numeric),
    coalesce(w.pending_balance_kes, 0::numeric),
    coalesce(w.verified_deposits_kes, 0::numeric),
    coalesce(w.total_distributions_kes, 0::numeric),
    coalesce(w.total_withdrawals_kes, 0::numeric),
    coalesce(w.total_invested_kes, 0::numeric),
    coalesce(w.referral_bonus_earned_kes, 0::numeric)
  from public.profiles p
  left join public.wallets w on w.user_id = p.id
  order by p.created_at desc;
end;
$fn$;

-- =====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================================

alter table public.profiles enable row level security;
alter table public.wallets enable row level security;
alter table public.platform_config enable row level security;
alter table public.machines enable row level security;
alter table public.user_machines enable row level security;
alter table public.transactions enable row level security;
alter table public.deposits enable row level security;
alter table public.withdrawals enable row level security;
alter table public.referrals enable row level security;
alter table public.notifications enable row level security;
alter table public.support_tickets enable row level security;
alter table public.announcements enable row level security;
alter table public.audit_logs enable row level security;

-- Profiles
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin" on public.profiles
  for update using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- Wallets (READ ONLY for owners & admins; never directly editable from browser)
drop policy if exists "wallets_select_own_or_admin" on public.wallets;
create policy "wallets_select_own_or_admin" on public.wallets
  for select using (auth.uid() = user_id or public.is_admin());

-- Platform Config
drop policy if exists "platform_config_select_all" on public.platform_config;
create policy "platform_config_select_all" on public.platform_config
  for select using (true);

drop policy if exists "platform_config_admin_update" on public.platform_config;
create policy "platform_config_admin_update" on public.platform_config
  for update using (public.is_admin())
  with check (public.is_admin());

-- Machines catalog
drop policy if exists "machines_select_all" on public.machines;
create policy "machines_select_all" on public.machines
  for select using (true);

drop policy if exists "machines_admin_write" on public.machines;
create policy "machines_admin_write" on public.machines
  for all using (public.is_admin())
  with check (public.is_admin());

-- User Machines
drop policy if exists "user_machines_select_own_or_admin" on public.user_machines;
create policy "user_machines_select_own_or_admin" on public.user_machines
  for select using (auth.uid() = user_id or public.is_admin());

-- Transactions
drop policy if exists "transactions_select_own_or_admin" on public.transactions;
create policy "transactions_select_own_or_admin" on public.transactions
  for select using (auth.uid() = user_id or public.is_admin());

-- Deposits
drop policy if exists "deposits_select_own_or_admin" on public.deposits;
create policy "deposits_select_own_or_admin" on public.deposits
  for select using (auth.uid() = user_id or public.is_admin());

-- Withdrawals
drop policy if exists "withdrawals_select_own_or_admin" on public.withdrawals;
create policy "withdrawals_select_own_or_admin" on public.withdrawals
  for select using (auth.uid() = user_id or public.is_admin());

-- Referrals
drop policy if exists "referrals_select_own_or_admin" on public.referrals;
create policy "referrals_select_own_or_admin" on public.referrals
  for select using (auth.uid() = referrer_user_id or auth.uid() = referred_user_id or public.is_admin());

-- Notifications
drop policy if exists "notifications_select_own_or_admin" on public.notifications;
create policy "notifications_select_own_or_admin" on public.notifications
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own" on public.notifications
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Support Tickets
drop policy if exists "support_select_own_or_admin" on public.support_tickets;
create policy "support_select_own_or_admin" on public.support_tickets
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "support_insert_own" on public.support_tickets;
create policy "support_insert_own" on public.support_tickets
  for insert with check (auth.uid() = user_id);

drop policy if exists "support_admin_update" on public.support_tickets;
create policy "support_admin_update" on public.support_tickets
  for update using (public.is_admin())
  with check (public.is_admin());

-- Announcements
drop policy if exists "announcements_select_authenticated" on public.announcements;
create policy "announcements_select_authenticated" on public.announcements
  for select using (auth.role() = 'authenticated' or public.is_admin());

drop policy if exists "announcements_admin_write" on public.announcements;
create policy "announcements_admin_write" on public.announcements
  for all using (public.is_admin())
  with check (public.is_admin());

-- Audit Logs (Strict Admin read-only)
drop policy if exists "audit_logs_admin_select" on public.audit_logs;
create policy "audit_logs_admin_select" on public.audit_logs
  for select using (public.is_admin());

-- =====================================================================
-- SEED MACHINE CATALOG (No Demo Users, No Fake Balances)
-- =====================================================================

insert into public.machines (
  id, code, name, category, purchase_price_kes, duration_days,
  estimated_total_payout_kes, projected_daily_distribution_kes,
  description, revenue_source_summary, contract_terms,
  available_units, total_sold_units, visual_type, tier_image_key, is_active
) values
  ('MCH_01', 'MX-ST-200', 'Solar Micro-Charger Node', 'STARTER', 200, 12, 300, 25,
   'Compact 40W solar phone & lantern charging telemetry node deployed at peri-urban Kenyan boda-boda stages.',
   'Pay-per-charge kiosk micro-fees collected via till & telemetry logs.',
   '12-day revenue-sharing agreement. Illustrative payout includes KSh 200 capital allocation plus KSh 100 projected surplus subject to verified stage revenue.',
   120, 0, 'SOLAR_MICRO_CHARGER', 'starter', true),
  ('MCH_02', 'MX-ST-500', 'Kiosk POS Telemetry Unit', 'STARTER', 500, 12, 720, 60,
   'Smart merchant inventory and M-Pesa receipt terminal leased to neighborhood dukas in Nairobi and Kisumu.',
   'Daily merchant SaaS & transaction telemetry service fees.',
   '12-day cycle. Capital KSh 500 + illustrative surplus KSh 220 contingent on verified merchant SaaS collections.',
   85, 0, 'POS_TELEMETRY_UNIT', 'starter', true),
  ('MCH_03', 'MX-SD-1500', 'Edge Wi-Fi Hotspot Pod', 'STANDARD', 1500, 14, 2100, 150,
   'High-efficiency fiber-backed community Wi-Fi router delivering affordable KSh 10 daily bundles across estates.',
   'Prepaid hotspot voucher sales settled daily into operations treasury.',
   '14-day revenue-share term. Illustrative KSh 1,500 capital + KSh 600 projected surplus backed by voucher revenue.',
   60, 0, 'EDGE_WIFI_POD', 'starter', true),
  ('MCH_04', 'MX-SD-3500', 'Smart Water Dispensing Meter', 'STANDARD', 3500, 16, 4960, 310,
   'Automated UV-purified water ATM meter providing M-Pesa pay-as-you-fetch clean water in high-density wards.',
   'Per-liter clean water dispensing revenue verified via flow sensors.',
   '16-day operational share. KSh 3,500 capital + KSh 1,460 illustrative surplus based on metered water sales.',
   42, 0, 'SMART_WATER_METER', 'starter', true),
  ('MCH_05', 'MX-AD-7500', 'Agri-Cold Milk Chiller Node', 'ADVANCED', 7500, 18, 10800, 600,
   'Solar-assisted dairy cooling unit preserving morning milk harvests for cooperative farmers in Kiambu and Eldoret.',
   'Per-liter cooperative chilling service fee & spoilage reduction contract.',
   '18-day revenue-share schedule. KSh 7,500 capital + KSh 3,300 illustrative surplus tied to dairy throughput.',
   28, 0, 'AGRI_MILK_CHILLER', 'industrial', true),
  ('MCH_06', 'MX-AD-15000', 'Boda EV Battery Swap Bay', 'ADVANCED', 15000, 20, 22000, 1100,
   'Dual-slot lithium battery fast-swap cabinet serving electric boda-boda riders on high-traffic Nairobi corridors.',
   'Rider battery swap fees reconciled against grid & solar energy costs.',
   '20-day contract. KSh 15,000 capital + KSh 7,000 illustrative surplus dependent on verified daily swaps.',
   18, 0, 'EV_BATTERY_SWAP', 'industrial', true),
  ('MCH_07', 'MX-PR-25000', 'Automated Grain Milling Hub', 'PREMIUM', 25000, 22, 36300, 1650,
   'IoT-monitored commercial posho & flour milling assembly serving regional agro-processors in Nakuru.',
   'Kilogram milling toll fees audited by IoT load-cell counters.',
   '22-day cycle. KSh 25,000 capital + KSh 11,300 illustrative surplus subject to mill throughput.',
   14, 0, 'GRAIN_MILLING_HUB', 'industrial', true),
  ('MCH_08', 'MX-PR-40000', 'Solar Cold-Chain Storage Pod', 'PREMIUM', 40000, 24, 58800, 2450,
   'Off-grid walk-in produce refrigeration unit serving horticultural exporters in Naivasha and Meru.',
   'Crate storage lease revenue from verified agribusiness off-takers.',
   '24-day contract. KSh 40,000 capital + KSh 18,800 illustrative surplus backed by cold-room leases.',
   10, 0, 'SOLAR_COLD_STORAGE', 'industrial', true),
  ('MCH_09', 'MX-VP-60000', '5G Micro-Relay Telecom Rack', 'VIP', 60000, 26, 88400, 3400,
   'Rooftop carrier-neutral micro-cell backhaul node leasing bandwidth capacity in dense commercial districts.',
   'Monthly & daily wholesale carrier backhaul SLA payments.',
   '26-day VIP share. KSh 60,000 capital + KSh 28,400 illustrative surplus tied to uptime SLAs.',
   6, 0, 'TELECOM_MICRO_RELAY', 'enterprise', true),
  ('MCH_10', 'MX-VP-75000', 'Commercial CNC Fabrication Unit', 'VIP', 75000, 28, 112000, 4000,
   'Precision multi-axis industrial router producing furniture & metal components for Nairobi Industrial Area SMEs.',
   'B2B fabrication job-hour billing & enterprise production contracts.',
   '28-day agreement. KSh 75,000 capital + KSh 37,000 illustrative surplus contingent on job utilization.',
   5, 0, 'CNC_FABRICATION_UNIT', 'enterprise', true),
  ('MCH_11', 'MX-EN-90000', 'Bio-Gas Micro-Grid Plant', 'ENTERPRISE', 90000, 30, 135000, 4500,
   'Clean anaerobic agricultural waste-to-power generator supplying captive electricity to rural tea & flower farms.',
   'Power Purchase Agreement (PPA) kWh billing & bio-fertilizer sales.',
   '30-day enterprise cycle. KSh 90,000 capital + KSh 45,000 illustrative surplus backed by farm PPAs.',
   3, 0, 'BIOGAS_MICRO_GRID', 'enterprise', true),
  ('MCH_12', 'MX-EN-100000', 'Industrial Edge Data Vault', 'ENTERPRISE', 100000, 30, 150000, 5000,
   'Liquid-cooled modular compute & encrypted backup cluster hosted in Tier-III Kenyan data center racks.',
   'Enterprise colocation, GPU inference & sovereign backup contracts.',
   '30-day flagship share. KSh 100,000 capital + KSh 50,000 illustrative surplus subject to verified rack revenue.',
   2, 0, 'INDUSTRIAL_DATA_VAULT', 'enterprise', true)
on conflict (id) do nothing;

-- =====================================================================
-- RPC EXECUTION PERMISSIONS & POSTGREST SCHEMA RELOAD
-- =====================================================================

revoke all on function public.submit_manual_deposit(numeric, text, text, text) from public, anon;
grant execute on function public.submit_manual_deposit(numeric, text, text, text) to authenticated, service_role;

revoke all on function public.admin_approve_deposit(uuid, numeric, text, boolean) from public, anon;
grant execute on function public.admin_approve_deposit(uuid, numeric, text, boolean) to authenticated, service_role;

revoke all on function public.admin_reject_deposit(uuid, text) from public, anon;
grant execute on function public.admin_reject_deposit(uuid, text) to authenticated, service_role;

revoke all on function public.admin_mark_deposit_failed(uuid, text) from public, anon;
grant execute on function public.admin_mark_deposit_failed(uuid, text) to authenticated, service_role;

revoke all on function public.admin_update_user_balance(uuid, numeric, text) from public, anon;
grant execute on function public.admin_update_user_balance(uuid, numeric, text) to authenticated, service_role;

revoke all on function public.admin_review_kyc(uuid, text, text) from public, anon;
grant execute on function public.admin_review_kyc(uuid, text, text) to authenticated, service_role;

revoke all on function public.admin_update_member_profile(uuid, text, text, text, text, text, boolean, text, text) from public, anon;
grant execute on function public.admin_update_member_profile(uuid, text, text, text, text, text, boolean, text, text) to authenticated, service_role;

revoke all on function public.admin_list_members() from public, anon;
grant execute on function public.admin_list_members() to authenticated, service_role;

do $fn$
declare
  tbl text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach tbl in array array[
      'profiles',
      'wallets',
      'deposits',
      'withdrawals',
      'transactions',
      'user_machines',
      'notifications',
      'support_tickets',
      'announcements',
      'machines',
      'platform_config',
      'audit_logs'
    ]
    loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = tbl
      ) then
        execute format('alter publication supabase_realtime add table public.%I', tbl);
      end if;
    end loop;
  end if;
end $fn$;

notify pgrst, 'reload schema';

-- =====================================================================
-- ASSIGNING YOUR FIRST SUPER ADMIN (RUN AFTER REGISTERING YOUR OWN ACCOUNT)
-- Replace the email below with your real registered MACHINAX email:
--   update public.profiles set role = 'super_admin' where email = 'you@example.com';
-- =====================================================================
