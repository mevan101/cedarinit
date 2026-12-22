-- Performance fixes from the Supabase advisor:
-- 1. Policies call auth.uid() through a sub-select so Postgres evaluates it once per query, not once per row.
-- 2. Indexes on the foreign keys that volunteers' own pages filter by.
-- Behaviour is unchanged; supabase/tests/*.sql still pass.

alter policy "read own or staff" on public.profiles using (id = (select auth.uid()) or private.has_role('manager'));
alter policy "update own" on public.profiles using (id = (select auth.uid())) with check (id = (select auth.uid()));

alter policy "apply as yourself" on public.applications with check (user_id = (select auth.uid()) and status = 'new' and staff_notes is null);
alter policy "read own or staff" on public.applications using (user_id = (select auth.uid()) or private.has_role('manager'));
alter policy "withdraw own" on public.applications using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and status = 'withdrawn');

alter policy "log own (pending)" on public.hours with check (user_id = (select auth.uid()) and status = 'pending');
alter policy "read own or staff" on public.hours using (user_id = (select auth.uid()) or private.has_role('manager'));
alter policy "delete own pending" on public.hours using (user_id = (select auth.uid()) and status = 'pending');

alter policy "read own or staff" on public.documents using (user_id = (select auth.uid()) or private.has_role('manager'));
alter policy "read own or staff" on public.messages using (user_id = (select auth.uid()) or private.has_role('manager'));

create index if not exists hours_user_id_idx on public.hours (user_id);
create index if not exists documents_user_id_idx on public.documents (user_id);
create index if not exists messages_user_id_idx on public.messages (user_id);
create index if not exists messages_application_id_idx on public.messages (application_id);
