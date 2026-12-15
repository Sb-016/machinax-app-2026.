-- MACHINAX Non-Destructive Incremental Migration:
-- Admin Full Monitoring & Edit Access, Remove PENDING_REVIEW State, M-Pesa SMS Storage & Supabase Realtime
-- Safe to run on an existing production Supabase database.
-- Zero DROP TABLE, zero TRUNCATE, zero DELETE, and preserves all existing users, wallets, and transactions.

begin;

-- 1. Store full M-Pesa confirmation SMS message (optional alongside extracted code)
alter table public.deposits
  add column if not exists mpesa_sms_message text not null default '';

-- 2. Migrate any legacy PENDING_REVIEW profiles cleanly to UNVERIFIED and remove PENDING_REVIEW constraint option
update public.profiles
set verification_status = 'UNVERIFIED'
where verification_status = 'PENDING_REVIEW';

alter table public.profiles
  drop constraint if exists profiles_verification_status_check;

alter table public.profiles
  add constraint profiles_verification_status_check
  check (verification_status in ('UNVERIFIED', 'VERIFIED', 'REJECTED'));

-- 3. Update profile sensitive-column guard without PENDING_REVIEW state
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

    -- If a rejected member supplies a fresh KYC reference, reset rejection reason & status cleanly to UNVERIFIED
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

-- 4. Upgrade submit_manual_deposit to also store M-Pesa confirmation SMS message and parse code if raw SMS passed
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

revoke all on function public.submit_manual_deposit(numeric, text, text, text) from public, anon;
grant execute on function public.submit_manual_deposit(numeric, text, text, text) to authenticated, service_role;

-- 5. Admin RPC to monitor & update all member profile details securely with full audit trail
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

revoke all on function public.admin_update_member_profile(uuid, text, text, text, text, text, boolean, text, text) from public, anon;
grant execute on function public.admin_update_member_profile(uuid, text, text, text, text, text, boolean, text, text) to authenticated, service_role;

-- 6. Grant full admin write access on machines & platform_config to any verified DB Admin
drop policy if exists "platform_config_admin_update" on public.platform_config;
create policy "platform_config_admin_update" on public.platform_config
  for update using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "machines_admin_write" on public.machines;
create policy "machines_admin_write" on public.machines
  for all using (public.is_admin())
  with check (public.is_admin());

-- 7. Enable idempotent Supabase Realtime updates for immediate deposit/balance sync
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

commit;
