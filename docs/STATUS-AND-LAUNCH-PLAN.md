# Cedar Initiative website: status and launch plan

Last checked: 22 December 2026, on branch `claude/laughing-clarke-y3dcy8` (commit `0cf7de1` and later).
Everything under "Done" was checked as described. Anything not checked says so.

## 1. Where things stand in one paragraph

The site, the team dashboard and the database are built and tested, but **the site is not online yet**.
The only thing blocking that is connecting the GitHub repository to Cloudflare, which needs the account
owner's login. A few Supabase settings also need the owner (they cannot be changed with the key this
project has). Nothing on the site makes claims that are not in the content files or the dashboard.

## 2. Done, and how it was checked

| Area | What exists | How it was checked |
| --- | --- | --- |
| Public site | 39 pages, static Next.js export, Devin's redesign (PR #7) merged by the team | Built locally; every page loaded at 1280px and 360px: no sideways scroll, no broken images, no JavaScript errors, one main heading per page; axe-core accessibility scan with zero violations (decorative hidden text excluded) |
| Opening animation | Logo assembles while the hero photos spiral out from it and land in place (about 1.5 s, once per browser tab; any tap, key or scroll skips it) | Frame captures on desktop and phone |
| Team dashboard (`/staff/`) | Roles (volunteer, editor, manager, issuer, admin); website editor (stories, pages, campaigns, team, sponsors, settings); inbox; email list; team notes; activity log; volunteers, hours, certificates and letters | Signed in as a temporary admin against the live database; created a campaign and saw it on Home and Give; saw a sign-up in the email list. The temporary account and all test data were then deleted |
| Email sign-up | Footer form on every page, English or Bangla preference, one-click unsubscribe page | Live: signed up, signed up again (told "already on the list"), invalid unsubscribe link refused, real unsubscribe link worked |
| Campaigns | Goal, progress bar, last-updated date; hidden until the team adds one | Live: shown on Home and Give with the right percentage |
| Database rules | Row-level security on every table; 50 automated expectations | `bash supabase/tests/run.sh` on local Postgres: all behave as expected |
| Database health | Advisor warnings fixed: per-row auth checks (10 rules), missing indexes, function search paths | Supabase advisor re-run after the fixes |
| Database stays awake | GitHub Action pings Supabase every 3 days | Added; **not yet run on GitHub** (runs on its schedule, or can be run by hand from the Actions tab) |
| Phone performance | Bengali fonts load only where Bangla text appears; 1200px image size for 36 wide photos | Emulated Pixel 7: home page images 1,030 KB to 639 KB; whole page 2,103 KB to 1,666 KB (uncompressed local server; Cloudflare compresses scripts and pages further) |
| Speed pass (Dec 30) | Public pages read and write to Supabase with plain `fetch` (`lib/rest.ts`) instead of the Supabase library, after the page has loaded; opening animation plays once per browser tab; phones get the 720px photos; English pages no longer download the Bangla font | Lighthouse 12, mobile, local server. Home: performance 76 to 85, LCP 6.8 s to 4.3 s, 958 KB to 485 KB. Give 97 to 98 (355 to 249 KB), Team 96 to 97, Ushnota 93 to 96, ML Bangladesh 91 to 96. Throttled phone test: Home main content 4.0 s on first visit (2.8 s after the intro was shortened from 2.55 s to 1.45 s), 1.0 s on return. Sign-up, duplicate, contact message and unsubscribe checked against the live database, test rows deleted. Home's first-visit LCP is still the opening animation by design |
| Security headers | Content Security Policy and other headers in `public/_headers` | Tested earlier with a local server applying the same policy; **not yet tested on Cloudflare** |
| Brand | Original logo exported from `docs/brand/CI_LOGO.pdf` | Compared visually with the PDF |
| SEO | Titles, descriptions, canonical URLs, share cards (JPG 1200x630), sitemap, structured data | Automated check of every built page |
| AI agents | `AGENTS.md`, `.agents/skills/` (design and verify), Devin knowledge notes and playbook | Devin's QA session was told to follow them; its PR #5 was reviewed and merged |

## 3. Not done, waiting on the owner

1. **Put the site online.** Cloudflare: Workers & Pages, Create, Import a repository, `mevan101/cedarinit`,
   branch `claude/laughing-clarke-y3dcy8` (or merge it into `main` first). Build command `npm run build`,
   deploy command `npx wrangler deploy`. The saved Cloudflare token cannot reach the account, so this
   cannot be done from an agent session.
2. **Supabase sign-in settings** (Authentication, URL Configuration and Policies). Checked on 22 December:
   - Site URL is `http://localhost:3000`, so confirmation and reset emails would link to a dead address.
     Set it to `https://cedar-initiative.org`.
   - Redirect URLs are empty. Add `https://cedar-initiative.org/**`, `https://www.cedar-initiative.org/**`
     and the `workers.dev` address once Cloudflare gives one.
   - Minimum password length is 6; the site asks for 8. Set it to 8.
   - Email sending is limited to 2 messages an hour (built-in sender). Add an SMTP sender (Resend has a free tier).
   - Leaked-password protection is off. It may need a paid Supabase plan (not checked); turn it on if the dashboard allows.
3. **Publish button**: create a Cloudflare deploy hook and save it in Supabase secrets as `CLOUDFLARE_DEPLOY_HOOK`.
4. **First admin**: sign up on the live site, then run
   `update profiles set role = 'admin' where email = 'you@example.org';` in the Supabase SQL editor.
5. **Content decisions**: "Sopnojoy" or "Shopnojoy"; which Ushnota Abhijan donor figures are right
   (both are listed in the dashboard's Team notes).

## 4. Worth building next, in order

Each item says why, with the source. Vendor statistics are marked as vendor claims.

1. **A real first campaign** (for example the 2026 winter drive) with an honest goal and regular updates.
   Concrete, finishable asks raise more than open appeals (DonorsChoose's model, described by Orvador);
   a fundraising vendor (Tiltify) claims 41% more for campaigns with visible tracking. The feature exists;
   it needs a real goal from the team.
2. **Send the first email update** from the email list (export, then Resend or Brevo). 33% of online donors
   say email is what most inspires them to give, ahead of social media (29%) and websites (17%)
   (Nonprofit Tech for Good, 2026). Every email must include the person's own unsubscribe link (in the export).
3. **Legal route for donations, then bKash and Nagad.** Foreign donations need NGO Affairs Bureau
   registration under the Foreign Donations (Voluntary Activities) Regulation Act 2016 (the rules were
   reformed in late 2025); local registration is a separate step. Once there is a registered recipient
   or fiscal sponsor, fill in `giving` in `lib/site.ts` and the Give page shows the methods. bKash reports
   about 42 million active users and Nagad about 28 million (The Daily Star); UNICEF Bangladesh takes
   donations inside the bKash app. Get a lawyer's view before accepting money.
4. **Bangla versions of the key pages** (Home, Give, Volunteer, Contact first). About 82.8 million people in
   Bangladesh were online in October 2025, 47% of the population (DataReportal, as reported by Markimist),
   mostly on phones; the email list already records who prefers Bangla. Translations need a native
   speaker's review before publishing; machine translation alone is not good enough for a trust page.
5. **Privacy-friendly visitor statistics**: Cloudflare Web Analytics is free and cookieless. Not set up yet.
6. **Volunteer to donor path**: 73% of donors who volunteer also donate to the group they volunteer for
   (Nonprofit Tech for Good). After a certificate is issued, a short thank-you email with the next campaign.
7. **Keep the numbers current**: 75% of donors look for concrete achievements before giving (Root Cause,
   cited by Nonprofit Tech for Good). Publish the 2026 statement when the year closes.
8. **Engineering**: upgrade Next.js 14 (advisories do not affect a static export, but upgrading keeps it
   supported); add browser tests for forms and sign-in to CI. Both are good jobs for Devin on its own branch.

## 5. Honesty notes

- No statistic on the site is invented; every figure comes from the content files or a linked report.
- The 41% figure above is a vendor's marketing claim, not independent research.
- Facebook-group and social posts were found with audience numbers for Bangladesh, but they are weak
  sources and are not used here.
- Devin's redesign (PR #7) was scanned (accessibility, layout, errors, visuals), not reviewed line by line.

## Sources

- Nonprofit Tech for Good, "2026 Online Fundraising Statistics": https://www.nptechforgood.com/101-best-practices/online-fundraising-statistics-for-nonprofits/
- Orvador, "Nonprofit Marketing in 2026": https://orvador.com/blog/nonprofit-marketing-2026/
- Tiltify, "The Future of Fundraising: What Nonprofits Must Change in 2026" (vendor): https://tiltifycatalyst.com/blog/the-future-of-fundraising-what-nonprofits-must-change-in-2026
- The Daily Star, "Tk 6000cr moves daily. But not every wallet is winning": https://www.thedailystar.net/business/news/tk-6000cr-moves-daily-not-every-wallet-winning-4220811
- UNICEF Bangladesh and bKash donations: https://www.unicef.org/bangladesh/en/press-releases/unicef-and-bkash-sign-agreement-make-donating-easy-and-accessible-support-children
- Markimist summary of DataReportal Digital 2026: https://markimist.com/blog/rise-of-online-business-in-bangladesh
- ICNL, Foreign Donations (Voluntary Activities) Regulation Rules: https://www.icnl.org/research/library/bangladesh_dona/
- fundsforNGOs, "Bangladesh's New Foreign Donation Rules" (Dec 2025): https://news.fundsforngos.org/2025/12/30/bangladeshs-new-foreign-donation-rules-strengthen-ngos-and-development-work/
- Supabase, password security: https://supabase.com/docs/guides/auth/password-security
