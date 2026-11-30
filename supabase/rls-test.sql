-- ============================================================================
-- FreeLink — RLS verification script (multi-tenant)
--
-- Run AFTER supabase/schema.sql, in the Supabase SQL Editor, as the postgres
-- role. This script proves organization isolation:
--   * a member of org A cannot read org B links, clicks, or domains,
--   * a member only sees links/clicks/domains for orgs they belong to,
--   * an admin of org A cannot write into org B,
--   * clicks cannot be forged by an authenticated user,
--   * anonymous users see nothing,
--   * a member can see their own org's links and clicks,
--   * the analytics RPC leaks nothing for a foreign link.
--
-- Prerequisites: two confirmed users in Authentication -> Users.
-- Replace the two UUIDs below with real auth.users.id values.
-- Everything runs in a transaction and is rolled back, so no data is kept.
-- ============================================================================

begin;

do $$
declare
  user_a uuid := '00000000-0000-0000-0000-000000000000'; -- <-- replace
  user_b uuid := '11111111-1111-1111-1111-111111111111'; -- <-- replace
  org_a  uuid := gen_random_uuid();
  org_b  uuid := gen_random_uuid();
  link_a uuid := gen_random_uuid();
  link_b uuid := gen_random_uuid();
  domain_a uuid := gen_random_uuid();
  domain_b uuid := gen_random_uuid();
  visible_links int;
  visible_clicks int;
  visible_domains int;
begin
  if not exists (select 1 from auth.users where id = user_a)
     or not exists (select 1 from auth.users where id = user_b) then
    raise exception 'Replace the UUID placeholders with two real auth.users ids';
  end if;

  -- -------------------------------------------------------------------------
  -- Seed data as the SQL editor's privileged role (bypasses RLS).
  -- Each user owns a personal org; a link, a click, and a domain hang off it.
  -- -------------------------------------------------------------------------
  insert into public.organizations (id, name, owner_id, plan, is_personal)
  values
    (org_a, 'Org A', user_a, 'pro', true),
    (org_b, 'Org B', user_b, 'pro', true);

  insert into public.organization_members (org_id, user_id, role)
  values
    (org_a, user_a, 'owner'),
    (org_b, user_b, 'owner');

  insert into public.domains (id, org_id, hostname, status, is_primary)
  values
    (domain_a, org_a, 'rls-a-' || substr(org_a::text, 1, 8) || '.example.com', 'active', true),
    (domain_b, org_b, 'rls-b-' || substr(org_b::text, 1, 8) || '.example.com', 'active', true);

  insert into public.links (id, user_id, org_id, domain_id, code, destination_url)
  values
    (link_a, user_a, org_a, domain_a, 'rls-a-' || substr(link_a::text, 1, 6), 'https://example.com/a'),
    (link_b, user_b, org_b, domain_b, 'rls-b-' || substr(link_b::text, 1, 6), 'https://example.com/b');

  insert into public.clicks (link_id, country, device_type, referrer)
  values
    (link_a, 'US', 'desktop', 'https://news.example'),
    (link_b, 'DE', 'mobile', 'https://search.example');

  -- -------------------------------------------------------------------------
  -- Act as user A (authenticated role + JWT claims used by auth.uid()).
  -- -------------------------------------------------------------------------
  perform set_config('role', 'authenticated', true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', user_a, 'role', 'authenticated', 'aud', 'authenticated')::text,
    true
  );

  -- Org membership scoping: A sees only their own org's link.
  select count(*) into visible_links from public.links;
  if visible_links <> 1 then
    raise exception 'RLS FAIL: user A can see % links (expected 1)', visible_links;
  end if;

  select count(*) into visible_links from public.links where org_id = org_b;
  if visible_links <> 0 then
    raise exception 'RLS FAIL: user A can see org B links';
  end if;

  select count(*) into visible_clicks from public.clicks;
  if visible_clicks <> 1 then
    raise exception 'RLS FAIL: user A can see % clicks (expected 1)', visible_clicks;
  end if;

  select count(*) into visible_clicks from public.clicks where link_id = link_b;
  if visible_clicks <> 0 then
    raise exception 'RLS FAIL: user A can see org B clicks';
  end if;

  select count(*) into visible_domains from public.domains;
  if visible_domains <> 1 then
    raise exception 'RLS FAIL: user A can see % domains (expected 1)', visible_domains;
  end if;

  select count(*) into visible_domains from public.domains where org_id = org_b;
  if visible_domains <> 0 then
    raise exception 'RLS FAIL: user A can see org B domains';
  end if;

  -- Roster must not leak the other org's members.
  select count(*) into visible_links from public.organization_members
  where org_id = org_b;
  if visible_links <> 0 then
    raise exception 'RLS FAIL: user A can see org B members';
  end if;

  -- A user must not be able to forge clicks (no insert policy on clicks).
  begin
    insert into public.clicks (link_id, country, device_type)
    values (link_a, 'US', 'desktop');
    raise exception 'RLS FAIL: authenticated user inserted a click';
  exception
    when insufficient_privilege then null; -- expected
  end;

  -- An org A admin must not be able to write into an org B link.
  begin
    update public.links set destination_url = 'https://evil.example'
    where id = link_b;
    if found then
      raise exception 'RLS FAIL: user A updated org B link';
    end if;
  exception
    when insufficient_privilege then null; -- expected
  end;

  -- Cross-org link creation must be rejected by the insert policy's is_org_member check.
  begin
    insert into public.links (user_id, org_id, code, destination_url)
    values (user_a, org_b, 'x-' || substr(gen_random_uuid()::text, 1, 6), 'https://evil.example');
    raise exception 'RLS FAIL: user A created a link in org B';
  exception
    when insufficient_privilege or check_violation or integrity_constraint_violation then null; -- expected
  end;

  -- Analytics RPC for a foreign link must return an empty document.
  if (public.link_analytics(link_b) ->> 'total')::int <> 0 then
    raise exception 'RLS FAIL: analytics RPC leaked foreign clicks';
  end if;

  -- link_click_counts for a foreign org must return no rows.
  select count(*) into visible_links from public.link_click_counts(org_b);
  if visible_links <> 0 then
    raise exception 'RLS FAIL: link_click_counts leaked a foreign org';
  end if;

  -- -------------------------------------------------------------------------
  -- Anonymous role.
  -- -------------------------------------------------------------------------
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);

  select count(*) into visible_links from public.links;
  if visible_links <> 0 then
    raise exception 'RLS FAIL: anon sees links';
  end if;

  select count(*) into visible_clicks from public.clicks;
  if visible_clicks <> 0 then
    raise exception 'RLS FAIL: anon sees clicks';
  end if;

  select count(*) into visible_domains from public.domains;
  if visible_domains <> 0 then
    raise exception 'RLS FAIL: anon sees domains';
  end if;

  raise notice 'RLS PASS: all org-isolation and write-isolation checks succeeded';
end $$;

rollback;
