-- Applied separately on the live project: the timestamp trigger function gets a fixed search_path
-- (Supabase security advisor). The same line is also in site_editor_internal for fresh installs.
alter function private.touch() set search_path = public;
