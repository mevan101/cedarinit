'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import snapshot from '@/content/live/campaigns.json';
import { restGet, whenIdle } from '@/lib/rest';

export type Campaign = {
  slug: string; title: string; summary?: string | null; unit: string; goal: number; raised: number;
  starts_on?: string | null; ends_on?: string | null; link?: string | null; status: 'active' | 'closed'; sort: number; updated_at: string;
};

const fmt = (n: number, unit: string) => {
  const v = Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
  return unit === 'BDT' ? `৳${v}` : `${v} ${unit}`;
};
const day = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/**
 * Fundraising and collection goals with visible progress, edited in the dashboard (Website → Campaigns).
 * Shows the figures from the last build at once, then refreshes them from Supabase. Renders nothing
 * when there are no campaigns, so no page ever shows an empty or made-up goal.
 */
export default function Campaigns({ show = 'active', heading = 'Open campaigns' }: { show?: 'active' | 'all'; heading?: string }) {
  const [list, setList] = useState<Campaign[]>(snapshot as Campaign[]);
  useEffect(() => whenIdle(() => {
    restGet<Campaign[]>('site_campaigns?select=slug,title,summary,unit,goal,raised,starts_on,ends_on,link,status,sort,updated_at&status=neq.draft&order=sort.asc')
      .then((rows) => { if (rows) setList(rows); });
  }), []);
  const shown = list.filter((c) => show === 'all' || c.status === 'active');
  if (!shown.length) return null;

  return (
    <section aria-labelledby="campaigns-title" className="section">
      <div className="shell">
        <h2 id="campaigns-title" className="t-h2 text-ink">{heading}</h2>
        <ul className="mt-10 grid gap-5 md:grid-cols-2">
          {shown.map((c) => {
            const pct = Math.min(100, Math.round((Number(c.raised) / Number(c.goal)) * 100));
            return (
              <li key={c.slug} className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h3 className="t-h3 text-ink">{c.title}</h3>
                  {c.status === 'closed' && <span className="rounded-full bg-ink/10 px-3 py-1 text-xs font-semibold text-ink-soft">Closed</span>}
                </div>
                {c.summary && <p className="mt-3 text-ink-soft">{c.summary}</p>}
                <p className="mt-6 flex flex-wrap items-baseline justify-between gap-2 tabular-nums">
                  <span className="text-2xl font-semibold text-ink">{fmt(c.raised, c.unit)}</span>
                  <span className="text-sm text-ink-muted">of {fmt(c.goal, c.unit)} · {pct}%</span>
                </p>
                <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-label={`${c.title} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
                  <div className="h-full rounded-full bg-cedar-600" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-3 text-xs text-ink-muted">
                  {c.ends_on ? `Runs until ${day(c.ends_on)} · ` : ''}Updated {day(c.updated_at)} by the Cedar team
                </p>
                {c.link && (
                  <Link href={c.link} className="mt-5 inline-flex min-h-[44px] items-center text-sm font-semibold text-cedar-700 underline-offset-4 hover:underline">
                    How to help with this →
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
