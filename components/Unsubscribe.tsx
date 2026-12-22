'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabaseLazy } from '@/lib/supabase-lazy';
import { site } from '@/lib/site';

/** One-click unsubscribe from the link in every Cedar email (`/unsubscribe/?t=<token>`). No account needed. */
export default function Unsubscribe() {
  const [state, setState] = useState<'working' | 'done' | 'invalid' | 'error'>('working');
  useEffect(() => {
    const t = new URLSearchParams(location.search).get('t') ?? '';
    if (!/^[0-9a-f-]{36}$/i.test(t)) return setState('invalid');
    supabaseLazy()
      .then((sb) => (sb ? sb.rpc('unsubscribe', { token: t }) : Promise.reject(new Error('offline'))))
      .then(({ data, error }) => setState(error ? 'error' : data ? 'done' : 'invalid'), () => setState('error'));
  }, []);
  const p = 't-lead';
  if (state === 'working') return <p className={p} role="status">Removing you from the list…</p>;
  if (state === 'done') return <p className={p} role="status">You’re unsubscribed. You won’t get any more email updates from Cedar Initiative. Changed your mind? Sign up again at the bottom of any page.</p>;
  if (state === 'invalid') return <p className={p}>This unsubscribe link isn’t valid. Use the link in your most recent email, or email <a className="link-underline text-cedar-700" href={`mailto:${site.email}?subject=Unsubscribe`}>{site.email}</a> and we’ll remove you.</p>;
  return <p className={p} role="alert">That didn’t work. Email <a className="link-underline text-cedar-700" href={`mailto:${site.email}?subject=Unsubscribe`}>{site.email}</a> and we’ll remove you by hand. <Link href="/" className="link-underline">Back to the site</Link></p>;
}
