-- Tests for 0005: newsletter subscribers and campaigns. Run after 02_site_editor_test.sql (reuses its users).
\set ON_ERROR_STOP 0
reset role;
grant all on all tables in schema public to anon, authenticated;

\echo '--- anonymous visitor'
set role anon; select set_config('request.jwt.uid','',false);
insert into subscribers (email, name, lang, source, consent_text) values ('reader@x.org', 'Reader', 'bn', 'footer', 'Send me Cedar news.');
\echo 'expect ERROR: same email twice, any case'
insert into subscribers (email, consent_text) values ('READER@x.org', 'Send me Cedar news.');
\echo 'expect ERROR: not an email'
insert into subscribers (email, consent_text) values ('not-an-email', 'x');
\echo 'expect ERROR: cannot sign someone up as already unsubscribed'
insert into subscribers (email, consent_text, unsubscribed_at) values ('b@x.org', 'x', now());
\echo 'expect 0: the public cannot read the list'
select count(*) from subscribers;
\echo 'expect false: a random token unsubscribes nobody'
select unsubscribe(gen_random_uuid());
\echo 'expect 0 visible campaigns'
select count(*) from site_campaigns;
reset role;

\echo '--- editor'
set role authenticated; select set_config('request.jwt.uid','44444444-4444-4444-4444-444444444444',false);
insert into site_campaigns (slug, title, unit, goal, raised, status) values ('winter-2026', 'Winter drive 2026', 'blankets', 500, 120, 'active');
insert into site_campaigns (slug, title, goal) values ('draft-one', 'Draft', 10);
\echo 'expect ERROR: goal must be positive'
insert into site_campaigns (slug, title, goal) values ('bad', 'Bad', 0);
\echo 'expect 0: editors cannot read subscribers'
select count(*) from subscribers;
reset role;

\echo '--- anonymous visitor sees only live campaigns'
set role anon; select set_config('request.jwt.uid','',false);
\echo 'expect 1'
select count(*) from site_campaigns;
reset role;

\echo '--- issuer (manager rights) reads subscribers, unsubscribes by token'
set role authenticated; select set_config('request.jwt.uid','33333333-3333-3333-3333-333333333333',false);
\echo 'expect 1'
select count(*) from subscribers;
reset role;
set role anon;
\echo 'expect true: the real token unsubscribes'
select unsubscribe((select unsub_token from subscribers limit 1));
reset role;
\echo 'expect unsubscribed_at set'
select email, unsubscribed_at is not null as unsubscribed from subscribers;
