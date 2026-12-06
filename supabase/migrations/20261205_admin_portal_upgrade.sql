-- MACHINAX Non-Destructive Incremental Migration: Admin Monitoring & Transaction Portal
-- Safe to run on an existing production Supabase database.
-- Contains ONLY new columns, indexes, immutability triggers, and updated deposit/audit RPCs.
-- Zero DROP TABLE, zero TRUNCATE, zero DELETE, and preserves all existing users, wallets, and transactions.

begin;

create extension if not exists pgcrypto;

-- 1. Non-destructive column & default additions (metadata-only / nullable)
alter table public.transactions
  add column if not exists deposit_id uuid;

alter table public.deposits
  alter column status set default 'PENDING_CONFIRMATION';

alter table public.deposits
  add column if not exists admin_note text not null default '',
  add column if not exists verified_by_name text not null default '';

alter table public.audit_logs
  add column if not exists actor_name text not null default '',
  add column if not exists actor_email text not null default '',
  add column if not exists metadata jsonb not null default '{}'::jsonb;

-- 2. Idempotent search & single-credit uniqueness indexes
create index if not exists idx_transactions_created_at
  on public.transactions(created_at desc);

create index if not exists idx_transactions_reference_code
  on public.transactions(reference_code);

create unique index if not exists idx_transactions_deposit_id_unique
  on public.transactions(deposit_id)
  where deposit_id is not null;

create index if not exists idx_deposits_status_created
  on public.deposits(status, created_at desc);

create unique index if not exists idx_deposits_verified_code_unique
  on public.deposits (upper(regexp_replace(trim(mpesa_receipt_number), '\s+', '', 'g')))
  where status in ('VERIFIED_CREDITED', 'APPROVED')
    and mpesa_receipt_number is not null
    and length(trim(mpesa_receipt_number)) > 0;

-- 3. Immutability enforcement for ledger & audit records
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

-- 4. Idempotent role helper functions (ensures migration is self-contained)
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public, extensions
as $sql$
  select role from public.profiles where id = auth.uid();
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

-- 5. Updated deposit & audit RPCs
create or replace function public.submit_manual_deposit(
  p_amount numeric,
  p_phone text,
  p_mpesa_code text
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_code text;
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

  v_code := upper(regexp_replace(trim(coalesce(p_mpesa_code, '')), '\s+', '', 'g'));
  if length(v_code) < 6 or length(v_code) > 20 or not (v_code ~ '^[A-Z0-9]+$') then
    raise exception 'Enter a valid M-Pesa confirmation code (6-20 letters and numbers).';
  end if;

  if exists (
    select 1 from public.deposits
    where upper(regexp_replace(trim(coalesce(mpesa_receipt_number, '')), '\s+', '', 'g')) = v_code
  ) then
    raise exception 'Duplicate M-Pesa transaction code % has already been submitted.', v_code;
  end if;

  insert into public.deposits (
    user_id, mpesa_phone, amount_kes, checkout_request_id, mpesa_receipt_number, status
  ) values (
    v_uid, v_phone, v_amount, 'MPESA-' || v_code, v_code, 'PENDING_CONFIRMATION'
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

-- 5. Ensure PostgREST / Supabase API roles can execute the RPCs and refresh schema cache
revoke all on function public.submit_manual_deposit(numeric, text, text) from public, anon;
grant execute on function public.submit_manual_deposit(numeric, text, text) to authenticated, service_role;

revoke all on function public.admin_approve_deposit(uuid, numeric, text, boolean) from public, anon;
grant execute on function public.admin_approve_deposit(uuid, numeric, text, boolean) to authenticated, service_role;

revoke all on function public.admin_reject_deposit(uuid, text) from public, anon;
grant execute on function public.admin_reject_deposit(uuid, text) to authenticated, service_role;

revoke all on function public.admin_mark_deposit_failed(uuid, text) from public, anon;
grant execute on function public.admin_mark_deposit_failed(uuid, text) to authenticated, service_role;

revoke all on function public.admin_update_user_balance(uuid, numeric, text) from public, anon;
grant execute on function public.admin_update_user_balance(uuid, numeric, text) to authenticated, service_role;

notify pgrst, 'reload schema';

commit;
