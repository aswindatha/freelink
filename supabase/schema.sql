-- ============================================================================
-- FreeLink — Supabase schema
-- Run this whole file in the Supabase SQL Editor (Dashboard → SQL → New query).
-- Safe to re-run: every object is created with IF NOT EXISTS / OR REPLACE and
-- every migration statement is guarded with IF NOT EXISTS.
--
-- Model: links belong to an organization. Each user transparently gets a
-- personal organization at signup, so single-user behaviour is unchanged while
-- teams, custom domains, and billing all hang off the same org_id.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Tenancy tables
-- ----------------------------------------------------------------------------

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid references auth.users (id) on delete set null,
  plan text not null default 'free'
    check (plan in ('free', 'pro', 'team')),
  is_personal boolean not null default false,
  created_at timestamptz not null default timezone('utc'::text, now())
);

comment on table public.organizations is
  'Workspaces that own links, domains, and billing. Every user gets a personal one.';

create table if not exists public.organization_members (
  org_id uuid references public.organizations (id) on delete cascade not null,
  user_id uuid references auth.users (id) on delete cascade not null,
  role text not null default 'member'
    check (role in ('owner', 'admin', 'member')),
  joined_at timestamptz not null default timezone('utc'::text, now()),
  primary key (org_id, user_id)
);

create index if not exists organization_members_user_idx
  on public.organization_members (user_id);

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations (id) on delete cascade not null,
  email text not null,
  role text not null default 'member'
    check (role in ('owner', 'admin', 'member')),
  token text unique not null default encode(gen_random_bytes(24), 'hex'),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'revoked', 'expired')),
  created_by uuid references auth.users (id) on delete set null,
  expires_at timestamptz not null default timezone('utc'::text, now() + interval '7 days'),
  created_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists invitations_org_idx
  on public.invitations (org_id, status);

create table if not exists public.domains (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations (id) on delete cascade not null,
  hostname text unique not null,
  status text not null default 'pending'
    check (status in ('pending', 'verified', 'active', 'failed')),
  verification_token text,
  is_primary boolean not null default false,
  created_at timestamptz not null default timezone('utc'::text, now()),
  constraint domains_hostname_format
    check (hostname ~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$')
);

comment on table public.domains is
  'Custom domains owned by an organization. Links with a null domain_id are served on the shared app domain.';

-- ----------------------------------------------------------------------------
-- Billing tables (written by the service role via Stripe webhooks)
-- ----------------------------------------------------------------------------

create table if not exists public.stripe_customers (
  org_id uuid primary key references public.organizations (id) on delete cascade,
  customer_id text unique not null,
  email text,
  created_at timestamptz not null default timezone('utc'::text, now())
);

create table if not exists public.stripe_subscriptions (
  org_id uuid primary key references public.organizations (id) on delete cascade,
  subscription_id text,
  price_id text,
  status text,
  current_period_end timestamptz,
  plan text not null default 'free',
  updated_at timestamptz not null default timezone('utc'::text, now())
);

-- Idempotency ledger so webhook retries never double-apply a change.
create table if not exists public.stripe_events (
  id text primary key,
  type text,
  received_at timestamptz not null default timezone('utc'::text, now())
);

-- ----------------------------------------------------------------------------
-- Links + clicks
-- ----------------------------------------------------------------------------

create table if not exists public.links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade not null,
  org_id uuid references public.organizations (id) on delete cascade,
  domain_id uuid references public.domains (id) on delete cascade,
  code text not null,
  destination_url text not null,
  is_active boolean not null default true,
  expires_at timestamptz,
  password_hash text,
  created_at timestamptz not null default timezone('utc'::text, now()),
  constraint links_code_format check (code ~ '^[A-Za-z0-9_-]{3,32}$'),
  constraint links_destination_length check (char_length(destination_url) between 1 and 2048)
);

comment on column public.links.code is
  'Short slug, unique per (domain, code). Null domain_id means the shared app domain.';

create table if not exists public.clicks (
  id uuid primary key default gen_random_uuid(),
  link_id uuid references public.links (id) on delete cascade not null,
  country text,
  device_type text,
  referrer text,
  created_at timestamptz not null default timezone('utc'::text, now()),
  constraint clicks_device_type_check
    check (device_type is null or device_type in ('mobile', 'desktop', 'tablet', 'unknown'))
);

comment on table public.clicks is
  'Aggregated click events. No IP addresses, user agents, or cookies are stored.';

-- ----------------------------------------------------------------------------
-- Migration for pre-tenancy deployments (no-ops on a fresh install)
-- ----------------------------------------------------------------------------

alter table public.links add column if not exists org_id uuid
  references public.organizations (id) on delete cascade;
alter table public.links add column if not exists domain_id uuid
  references public.domains (id) on delete cascade;
alter table public.links add column if not exists expires_at timestamptz;
alter table public.links add column if not exists password_hash text;

-- Retire the old globally-unique code constraint in favour of (domain, code).
alter table public.links drop constraint if exists links_code_key;
create unique index if not exists links_domain_code_uidx
  on public.links ((coalesce(domain_id, '00000000-0000-0000-0000-000000000000'::uuid)), code);

-- Backfill: give every existing user with links a personal org and adopt them.
insert into public.organizations (name, owner_id, plan, is_personal)
select coalesce(u.email, 'Personal'), u.id, 'free', true
from auth.users u
where not exists (
  select 1 from public.organizations o
  where o.owner_id = u.id and o.is_personal
)
and exists (select 1 from public.links l where l.user_id = u.id);

insert into public.organization_members (org_id, user_id, role)
select o.id, o.owner_id, 'owner'
from public.organizations o
where o.is_personal
on conflict (org_id, user_id) do nothing;

update public.links l
set org_id = o.id
from public.organizations o
where o.owner_id = l.user_id and o.is_personal and l.org_id is null;

-- ----------------------------------------------------------------------------
-- Indexes
-- ----------------------------------------------------------------------------

create index if not exists links_org_created_idx
  on public.links (org_id, created_at desc);

create index if not exists links_domain_code_idx
  on public.links (domain_id, code);

create index if not exists clicks_link_created_idx
  on public.clicks (link_id, created_at desc);

-- ----------------------------------------------------------------------------
-- RLS helper functions (security definer to avoid policy recursion)
-- ----------------------------------------------------------------------------

create or replace function public.is_org_member(p_org uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.organization_members m
    where m.org_id = p_org and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.org_role(p_org uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select m.role from public.organization_members m
  where m.org_id = p_org and m.user_id = (select auth.uid());
$$;

revoke all on function public.is_org_member(uuid) from public, anon;
revoke all on function public.org_role(uuid) from public, anon;
grant execute on function public.is_org_member(uuid) to authenticated;
grant execute on function public.org_role(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------

alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.invitations enable row level security;
alter table public.domains enable row level security;
alter table public.stripe_customers enable row level security;
alter table public.stripe_subscriptions enable row level security;
alter table public.stripe_events enable row level security;
alter table public.links enable row level security;
alter table public.clicks enable row level security;

grant select, insert, update, delete on public.organizations to authenticated;
grant select, insert, update, delete on public.organization_members to authenticated;
grant select, insert, update, delete on public.invitations to authenticated;
grant select, insert, update, delete on public.domains to authenticated;
grant select on public.stripe_customers to authenticated;
grant select on public.stripe_subscriptions to authenticated;
grant select, insert, update, delete on public.links to authenticated;
grant select on public.clicks to authenticated;

-- Organizations: members read, owners manage. Creation is via definer RPCs below.
drop policy if exists "Members can view their orgs" on public.organizations;
create policy "Members can view their orgs"
  on public.organizations for select
  to authenticated
  using (public.is_org_member(id));

drop policy if exists "Owners can update their orgs" on public.organizations;
create policy "Owners can update their orgs"
  on public.organizations for update
  to authenticated
  using (public.org_role(id) = 'owner')
  with check (public.org_role(id) = 'owner');

drop policy if exists "Owners can delete their orgs" on public.organizations;
create policy "Owners can delete their orgs"
  on public.organizations for delete
  to authenticated
  using (public.org_role(id) = 'owner' and not is_personal);

-- Members: any member can see the roster; admins/owners manage it.
drop policy if exists "Members can view the roster" on public.organization_members;
create policy "Members can view the roster"
  on public.organization_members for select
  to authenticated
  using (public.is_org_member(org_id));

drop policy if exists "Admins can add members" on public.organization_members;
create policy "Admins can add members"
  on public.organization_members for insert
  to authenticated
  with check (public.org_role(org_id) in ('owner', 'admin'));

drop policy if exists "Admins can change roles" on public.organization_members;
create policy "Admins can change roles"
  on public.organization_members for update
  to authenticated
  using (public.org_role(org_id) in ('owner', 'admin'))
  with check (public.org_role(org_id) in ('owner', 'admin'));

drop policy if exists "Admins or the member can remove a membership" on public.organization_members;
create policy "Admins or the member can remove a membership"
  on public.organization_members for delete
  to authenticated
  using (public.org_role(org_id) in ('owner', 'admin') or user_id = (select auth.uid()));

-- Invitations: admins/owners manage; acceptance is a definer RPC.
drop policy if exists "Admins can view invitations" on public.invitations;
create policy "Admins can view invitations"
  on public.invitations for select
  to authenticated
  using (public.org_role(org_id) in ('owner', 'admin'));

drop policy if exists "Admins can create invitations" on public.invitations;
create policy "Admins can create invitations"
  on public.invitations for insert
  to authenticated
  with check (public.org_role(org_id) in ('owner', 'admin'));

drop policy if exists "Admins can revoke invitations" on public.invitations;
create policy "Admins can revoke invitations"
  on public.invitations for update
  to authenticated
  using (public.org_role(org_id) in ('owner', 'admin'))
  with check (public.org_role(org_id) in ('owner', 'admin'));

drop policy if exists "Admins can delete invitations" on public.invitations;
create policy "Admins can delete invitations"
  on public.invitations for delete
  to authenticated
  using (public.org_role(org_id) in ('owner', 'admin'));

-- Domains: members read, admins/owners manage.
drop policy if exists "Members can view domains" on public.domains;
create policy "Members can view domains"
  on public.domains for select
  to authenticated
  using (public.is_org_member(org_id));

drop policy if exists "Admins can manage domains" on public.domains;
create policy "Admins can manage domains"
  on public.domains for all
  to authenticated
  using (public.org_role(org_id) in ('owner', 'admin'))
  with check (public.org_role(org_id) in ('owner', 'admin'));

-- Billing snapshot is read-only for admins; writes are service-role only.
drop policy if exists "Admins can view billing" on public.stripe_customers;
create policy "Admins can view billing"
  on public.stripe_customers for select
  to authenticated
  using (public.org_role(org_id) in ('owner', 'admin'));

drop policy if exists "Admins can view subscriptions" on public.stripe_subscriptions;
create policy "Admins can view subscriptions"
  on public.stripe_subscriptions for select
  to authenticated
  using (public.org_role(org_id) in ('owner', 'admin'));

-- Links: every member of the owning org can read/edit; only admins delete.
drop policy if exists "Members can view org links" on public.links;
create policy "Members can view org links"
  on public.links for select
  to authenticated
  using (public.is_org_member(org_id));

drop policy if exists "Members can create org links" on public.links;
create policy "Members can create org links"
  on public.links for insert
  to authenticated
  with check (public.is_org_member(org_id) and user_id = (select auth.uid()));

drop policy if exists "Members can update org links" on public.links;
create policy "Members can update org links"
  on public.links for update
  to authenticated
  using (public.is_org_member(org_id))
  with check (public.is_org_member(org_id));

drop policy if exists "Admins can delete org links" on public.links;
create policy "Admins can delete org links"
  on public.links for delete
  to authenticated
  using (public.org_role(org_id) in ('owner', 'admin'));

-- Clicks are written only by the service-role redirect route. Members may read
-- analytics for links in orgs they belong to.
drop policy if exists "Members can view clicks for org links" on public.clicks;
create policy "Members can view clicks for org links"
  on public.clicks for select
  to authenticated
  using (
    exists (
      select 1 from public.links l
      where l.id = public.clicks.link_id
        and public.is_org_member(l.org_id)
    )
  );

-- ----------------------------------------------------------------------------
-- Org lifecycle RPCs (security definer: they create the org + owner membership
-- atomically without needing an insert policy on organizations)
-- ----------------------------------------------------------------------------

create or replace function public.create_organization(p_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;
  insert into public.organizations (name, owner_id)
  values (coalesce(nullif(trim(p_name), ''), 'New workspace'), v_uid)
  returning id into v_org;
  insert into public.organization_members (org_id, user_id, role)
  values (v_org, v_uid, 'owner');
  return v_org;
end;
$$;

-- Returns the caller's personal org, creating it on first use. Called by the
-- dashboard layout and the redirect/quota helpers so single users never see a
-- setup step.
create or replace function public.ensure_personal_org()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select o.id into v_org
  from public.organizations o
  join public.organization_members m on m.org_id = o.id
  where m.user_id = v_uid and o.is_personal and m.role = 'owner'
  limit 1;

  if v_org is not null then
    return v_org;
  end if;

  insert into public.organizations (name, owner_id, is_personal)
  values (coalesce((select email from auth.users where id = v_uid), 'Personal'), v_uid, true)
  returning id into v_org;

  insert into public.organization_members (org_id, user_id, role)
  values (v_org, v_uid, 'owner')
  on conflict (org_id, user_id) do nothing;

  -- Adopt any orphaned pre-tenancy links for this user.
  update public.links set org_id = v_org
  where user_id = v_uid and org_id is null;

  return v_org;
end;
$$;

revoke all on function public.create_organization(text) from public, anon;
revoke all on function public.ensure_personal_org() from public, anon;
grant execute on function public.create_organization(text) to authenticated;
grant execute on function public.ensure_personal_org() to authenticated;

-- Accept an invitation by token. The invitee is not yet a member, so RLS on
-- organization_members would block a plain insert; this definer function
-- validates the email match and grants the membership atomically.
create or replace function public.accept_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inv public.invitations%rowtype;
  v_uid uuid := auth.uid();
  v_email text;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select email into v_email from auth.users where id = v_uid;

  select * into v_inv
  from public.invitations
  where token = p_token and status = 'pending'
  for update;

  if not found then
    raise exception 'Invitation not found or no longer valid';
  end if;

  if v_inv.expires_at < now() then
    update public.invitations set status = 'expired' where id = v_inv.id;
    raise exception 'This invitation has expired';
  end if;

  if lower(v_inv.email) <> lower(coalesce(v_email, '')) then
    raise exception 'This invitation was sent to a different email address';
  end if;

  insert into public.organization_members (org_id, user_id, role)
  values (v_inv.org_id, v_uid, v_inv.role)
  on conflict (org_id, user_id) do update set role = excluded.role;

  update public.invitations set status = 'accepted' where id = v_inv.id;

  return v_inv.org_id;
end;
$$;

-- Member roster with emails. auth.users is not joinable by the API roles, so
-- this definer function is the only way the team page can show who is invited.
create or replace function public.org_members(p_org uuid)
returns table (user_id uuid, role text, joined_at timestamptz, email text)
language sql
stable
security definer
set search_path = public
as $$
  select m.user_id, m.role, m.joined_at, u.email
  from public.organization_members m
  join auth.users u on u.id = m.user_id
  where m.org_id = p_org and public.is_org_member(p_org)
  order by (m.role = 'owner') desc, m.joined_at asc;
$$;

revoke all on function public.accept_invitation(text) from public, anon;
revoke all on function public.org_members(uuid) from public, anon;
grant execute on function public.accept_invitation(text) to authenticated;
grant execute on function public.org_members(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- Dashboard RPC: click counts for every link in an org the caller belongs to
-- ----------------------------------------------------------------------------

create or replace function public.link_click_counts(p_org uuid)
returns table (link_id uuid, clicks bigint)
language sql
stable
security invoker
set search_path = public
as $$
  select l.id as link_id, count(c.id) as clicks
  from public.links l
  left join public.clicks c on c.link_id = l.id
  where l.org_id = p_org and public.is_org_member(p_org)
  group by l.id;
$$;

revoke all on function public.link_click_counts(uuid) from public, anon;
grant execute on function public.link_click_counts(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- Analytics RPC: daily series (last 7 days), top 5 countries, device breakdown,
-- top referrers. Security invoker means the caller's RLS applies — a non-member
-- of the link's org receives an empty result.
-- ----------------------------------------------------------------------------

create or replace function public.link_analytics(p_link_id uuid)
returns json
language sql
stable
security invoker
set search_path = public
as $$
  with owned as (
    select id from public.links where id = p_link_id
  ),
  rel as (
    select c.created_at, c.country, c.device_type, c.referrer
    from public.clicks c
    join owned o on o.id = c.link_id
  )
  select json_build_object(
    'total', (select count(*)::int from rel),
    'daily', coalesce((
      select json_agg(row_to_json(d) order by d.day)
      from (
        select
          ((created_at at time zone 'UTC')::date) as day,
          count(*)::int as clicks
        from rel
        where created_at >= date_trunc('day', now() at time zone 'UTC') - interval '6 days'
        group by 1
      ) d
    ), '[]'::json),
    'countries', coalesce((
      select json_agg(row_to_json(x))
      from (
        select
          upper(coalesce(nullif(country, ''), 'XX')) as country,
          count(*)::int as clicks
        from rel
        group by 1
        order by clicks desc, 1 asc
        limit 5
      ) x
    ), '[]'::json),
    'devices', coalesce((
      select json_agg(row_to_json(y))
      from (
        select
          coalesce(nullif(device_type, ''), 'unknown') as device_type,
          count(*)::int as clicks
        from rel
        group by 1
        order by clicks desc, 1 asc
      ) y
    ), '[]'::json),
    'referrers', coalesce((
      select json_agg(row_to_json(rr))
      from (
        select domain, clicks
        from (
          select
            split_part(regexp_replace(referrer, '^https?://', ''), '/', 1) as domain,
            count(*)::int as clicks
          from rel
          where referrer is not null and referrer <> ''
          group by 1
        ) inner_rr
        where domain <> ''
        order by clicks desc, domain asc
        limit 5
      ) rr
    ), '[]'::json)
  );
$$;

revoke all on function public.link_analytics(uuid) from public, anon;
grant execute on function public.link_analytics(uuid) to authenticated;

-- ============================================================================
-- Done. Next:
--   1. Authentication → Providers → Email: enable it (magic link optional).
--   2. Authentication → URL Configuration: add your site URL, the
--      https://<your-domain>/auth/callback redirect, and
--      https://<your-domain>/reset-password as a recovery redirect.
--   3. Copy the project URL, anon key, and service role key into .env.local.
--   4. For billing, add the STRIPE_* env vars and point a webhook at
--      /api/stripe/webhook. For custom domains add the VERCEL_* env vars.
-- ============================================================================
