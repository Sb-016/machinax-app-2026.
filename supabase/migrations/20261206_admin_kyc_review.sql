-- MACHINAX Non-Destructive Incremental Migration: Admin KYC Review & Audit Logging
-- Safe to run on an existing production Supabase database.
-- Zero DROP TABLE, zero TRUNCATE, zero DELETE, and preserves all existing users, wallets, and transactions.

begin;

-- 1. Add non-destructive KYC review tracking columns on public.profiles
alter table public.profiles
  add column if not exists kyc_rejection_reason text not null default '',
  add column if not exists kyc_reviewed_at timestamptz,
  add column if not exists kyc_reviewed_by uuid references public.profiles(id),
  add column if not exists kyc_reviewed_by_name text not null default '';

alter table public.profiles
  drop constraint if exists profiles_verification_status_check;

alter table public.profiles
  add constraint profiles_verification_status_check
  check (verification_status in ('UNVERIFIED', 'PENDING_REVIEW', 'VERIFIED', 'REJECTED'));

-- 2. Keep member self-service guard strict while allowing resubmission after REJECTED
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

    -- Members may only advance UNVERIFIED/REJECTED -> PENDING_REVIEW by supplying a KYC document reference
    if new.verification_status is distinct from old.verification_status then
      if old.verification_status in ('UNVERIFIED', 'REJECTED')
         and new.verification_status = 'PENDING_REVIEW'
         and length(trim(coalesce(new.kyc_document_ref, ''))) >= 4 then
        new.kyc_rejection_reason := '';
      else
        new.verification_status := old.verification_status;
      end if;
    end if;
  end if;

  new.updated_at = now();
  return new;
end;
$fn$;

-- 3. Atomic admin-only KYC review RPC (approve or reject genuine member requests with audit logs)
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
  v_now timestamptz := now();
begin
  if not public.is_admin() then
    raise exception 'Authorized Admin role required to review KYC.';
  end if;

  select * into v_admin from public.profiles where id = v_uid;
  if not found or v_admin.is_suspended then
    raise exception 'Reviewing admin account is inactive or suspended.';
  end if;

  if v_decision not in ('VERIFIED', 'REJECTED') then
    raise exception 'Invalid KYC decision. Use VERIFIED or REJECTED.';
  end if;

  select * into v_member from public.profiles where id = p_target_user_id for update;
  if not found then
    raise exception 'Member profile not found.';
  end if;

  if v_decision = 'VERIFIED' then
    if length(trim(coalesce(v_member.kyc_document_ref, ''))) < 4 then
      raise exception 'Member has not submitted a valid KYC document reference yet.';
    end if;

    perform set_config('app.bypass_profile_guard', 'on', true);
    update public.profiles
    set verification_status = 'VERIFIED',
        kyc_rejection_reason = '',
        kyc_reviewed_at = v_now,
        kyc_reviewed_by = v_uid,
        kyc_reviewed_by_name = coalesce(v_admin.full_name, v_admin.email),
        updated_at = v_now
    where id = p_target_user_id;

    insert into public.notifications (user_id, title, message, category)
    values (
      p_target_user_id,
      'KYC Verification Approved',
      'Your identity document (' || v_member.kyc_document_ref || ') has been verified by compliance. Withdrawals are now enabled.',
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
      'Approved KYC (' || v_member.kyc_document_ref || ') for ' || v_member.full_name || ' (' || v_member.member_id || ') by ' || coalesce(v_admin.full_name, v_admin.email),
      jsonb_build_object(
        'target_user_id', p_target_user_id,
        'member_id', v_member.member_id,
        'kyc_document_ref', v_member.kyc_document_ref,
        'decision', 'VERIFIED',
        'reviewed_by_id', v_uid,
        'reviewed_by_name', coalesce(v_admin.full_name, ''),
        'reviewed_at', v_now
      ),
      encode(digest(p_target_user_id::text || '|KYC_APPROVED|' || v_member.kyc_document_ref || '|' || v_uid::text, 'sha256'), 'hex')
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

revoke all on function public.admin_review_kyc(uuid, text, text) from public, anon;
grant execute on function public.admin_review_kyc(uuid, text, text) to authenticated, service_role;

notify pgrst, 'reload schema';

commit;
