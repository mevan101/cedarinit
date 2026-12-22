-- Newsletter sign-ups and fundraising campaigns with visible progress.
-- Research for launch: email is the channel that most often moves people to give, and specific,
-- finishable goals with visible progress raise more than open-ended appeals.

-- ------------------------------------------------------------ newsletter subscribers
create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' and char_length(email) <= 320),
  name text check (char_length(name) <= 120),
  lang text not null default 'en' check (lang in ('en', 'bn')),
  source text check (char_length(source) <= 120),
  consent_text text not null check (char_length(consent_text) <= 400),
  unsub_token uuid not null default gen_random_uuid(),
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index subscribers_email_unique on public.subscribers (lower(email));
alter table public.subscribers enable row level security;
-- Anyone can sign up (but can't pre-set an unsubscribe or read anything back).
create policy "anyone subscribes" on public.subscribers for insert to anon, authenticated
  with check (unsubscribed_at is null);
create policy "staff read" on public.subscribers for select using (private.has_role('manager'));
create policy "admins delete" on public.subscribers for delete using (private.has_role('admin'));

-- Same spam brake as the contact form: 300 sign-ups an hour across the site.
create or replace function private.subscriber_brake()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from subscribers where created_at > now() - interval '1 hour') >= 300 then
    raise exception 'Sign-ups are busy right now. Please try again later.';
  end if;
  new.created_at := now();
  new.unsub_token := gen_random_uuid();
  return new;
end;
$$;
revoke all on function private.subscriber_brake() from public, anon, authenticated;
create trigger subscribers_brake before insert on public.subscribers for each row execute function private.subscriber_brake();

-- One-click unsubscribe from the link in every email. Works without an account; the token is the key.
create or replace function public.unsubscribe(token uuid)
returns boolean language sql security definer set search_path = public as $$
  with u as (
    update subscribers set unsubscribed_at = coalesce(unsubscribed_at, now())
    where unsub_token = token returning 1
  ) select exists (select 1 from u);
$$;
revoke all on function public.unsubscribe(uuid) from public;
grant execute on function public.unsubscribe(uuid) to anon, authenticated;

-- ------------------------------------------------------------ campaigns (specific goals with progress)
create table public.site_campaigns (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,60}$'),
  title text not null check (char_length(title) between 2 and 120),
  summary text check (char_length(summary) <= 400),
  unit text not null default 'BDT' check (char_length(unit) between 1 and 40),
  goal numeric(14, 2) not null check (goal > 0),
  raised numeric(14, 2) not null default 0 check (raised >= 0),
  starts_on date,
  ends_on date,
  link text,
  status text not null default 'draft' check (status in ('draft', 'active', 'closed')),
  sort int not null default 100,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) default auth.uid()
);
alter table public.site_campaigns enable row level security;
create policy "public reads live" on public.site_campaigns for select using (status <> 'draft' or private.has_role('editor'));
create policy "editors write" on public.site_campaigns for insert with check (private.has_role('editor'));
create policy "editors update" on public.site_campaigns for update using (private.has_role('editor'));
create policy "editors delete" on public.site_campaigns for delete using (private.has_role('editor'));
create trigger site_campaigns_touch before update on public.site_campaigns for each row execute function private.touch();
create trigger audit_site_campaigns after insert or update or delete on public.site_campaigns for each row execute function private.audit();
