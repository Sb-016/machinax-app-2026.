-- MACHINAX Non-Destructive Incremental Migration:
-- Restore Admin Full Member Directory Visibility & Direct New Member Approval
-- Safe to run on an existing production Supabase database.
-- Zero DROP TABLE, zero TRUNCATE, zero DELETE, and preserves all existing users, wallets, and transactions.

begin;

-- 1. Normalize role casing/whitespace and make current_user_role() case-insensitive
update public.profiles
set role = lower(trim(role))
where role <> lower(trim(role));

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public, extensions
as $sql$
  select lower(trim(role)) from public.profiles where id = auth.uid();
$sql$;

-- 2. Idempotently backfill missing profiles or wallets for any existing auth.users accounts
insert into public.profiles (
  id, member_id, full_name, phone_number, email, role,
  verification_status, mpesa_number, referral_code
)
select
  u.id,
  'MX-KE-' || to_char(coalesce(u.created_at, now()), 'YY') || '-' || upper(substr(replace(u.id::text, '-', ''), 1, 6)),
  coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'), ''), split_part(coalesce(u.email, 'member@machinax'), '@', 1), 'MACHINAX Member'),
  nullif(trim(coalesce(u.raw_user_meta_data->>'phone_number', u.phone, '')), ''),
  lower(coalesce(u.email, u.id::text || '@member.local')),
  'member',
  'UNVERIFIED',
  coalesce(nullif(trim(coalesce(u.raw_user_meta_data->>'phone_number', u.phone, '')), ''), ''),
  'MX-' || upper(substr(replace(u.id::text, '-', ''), 1, 8))
from auth.users u
where not exists (
  select 1 from public.profiles p where p.id = u.id
)
on conflict (id) do nothing;

insert into public.wallets (user_id)
select p.id
from public.profiles p
where not exists (
  select 1 from public.wallets w where w.user_id = p.id
)
on conflict (user_id) do nothing;

-- 3. Allow DB-verified Admins to approve new or unverified members directly (even without prior KYC ref upload)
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
    raise exception 'Provide a rejection reason (min 4 characters).';
  end if;

  perform set_config('app.bypass_profile_guard', 'on', true);
  update public.profiles
  set verification_status = 'REJECTED',
      kyc_rejection_reason = v_reason,
      kyc_reviewed_at = v_now,
      kyc_reviewed_by = v_uid,
      kyc_reviewed_by_name = coalesce(nullif(v_admin.full_name, ''), v_admin.email),
      updated_at = v_now
  where id = p_target_user_id;

  insert into public.notifications (user_id, title, message, category)
  values (
    p_target_user_id,
    'Verification Update',
    'Your verification review noted: ' || v_reason || '. Update your details or contact support.',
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
    'Rejected verification for ' || v_member.full_name || ' (' || v_member.member_id || ') by ' || coalesce(nullif(v_admin.full_name, ''), v_admin.email) || ' • Reason: ' || v_reason,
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

-- 4. Atomic admin RPC returning full member profile & wallet details for verified DB admins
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

revoke all on function public.admin_list_members() from public, anon;
grant execute on function public.admin_list_members() to authenticated, service_role;

notify pgrst, 'reload schema';

commit;
