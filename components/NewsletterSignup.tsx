'use client';

import { useId, useState, type FormEvent } from 'react';
import { hasBackend, restInsert } from '@/lib/rest';
import { site } from '@/lib/site';

const CONSENT = 'Send me Cedar Initiative email updates. I can unsubscribe at any time.';

/**
 * Email sign-up for occasional updates (new programs, calls for volunteers, reports).
 * Saves to Supabase `subscribers`; staff export the list from the dashboard Inbox.
 * Without a backend (preview builds) it falls back to an email to the team.
 */
export default function NewsletterSignup({ tone = 'dark', source = 'footer' }: { tone?: 'dark' | 'light'; source?: string }) {
  const id = useId();
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'already' | 'error'>('idle');
  const [msg, setMsg] = useState('');
  const dark = tone === 'dark';

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    if (fd.get('website')) return; // honeypot
    const email = String(fd.get('email') ?? '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) {
      setState('error');
      setMsg('Please enter a valid email address, like name@example.com.');
      return;
    }
    setState('sending');
    try {
      if (!hasBackend) {
        location.href = `mailto:${site.email}?subject=${encodeURIComponent('Add me to Cedar updates')}&body=${encodeURIComponent(email)}`;
        setState('idle');
        return;
      }
      const res = await restInsert('subscribers', {
        email,
        lang: fd.get('lang') === 'bn' ? 'bn' : 'en',
        source: source.slice(0, 120),
        consent_text: CONSENT,
      });
      if (!res.ok) {
        if (res.code === '23505') return setState('already');
        throw new Error(res.message);
      }
      setState('done');
      form.reset();
    } catch {
      setState('error');
      setMsg(`That didn’t go through. Try again, or email ${site.email}.`);
    }
  }

  if (state === 'done' || state === 'already')
    return (
      <p role="status" className={`rounded-2xl px-5 py-4 text-sm ${dark ? 'bg-white/10 text-white' : 'bg-cedar-50 text-cedar-900'}`}>
        {state === 'done' ? 'You’re on the list. We’ll only email when there’s something worth reading.' : 'That address is already on the list. Thank you.'}
      </p>
    );

  const field = dark
    ? 'border-white/20 bg-white/10 text-white placeholder:text-white/50 focus:border-white'
    : 'border-ink/15 bg-white text-ink placeholder:text-ink-muted focus:border-cedar-600';
  return (
    <form onSubmit={onSubmit} noValidate className="w-full max-w-md" aria-describedby={`${id}-note`}>
      <div className="flex flex-col gap-2 xs:flex-row">
        <label htmlFor={`${id}-email`} className="sr-only">Email address</label>
        <input
          id={`${id}-email`} name="email" type="email" inputMode="email" autoComplete="email" spellCheck={false} required
          placeholder="you@example.com"
          aria-invalid={state === 'error' || undefined}
          className={`min-h-[48px] flex-1 rounded-full border px-5 text-base outline-none transition-[border-color] ${field}`}
        />
        <label htmlFor={`${id}-lang`} className="sr-only">Language</label>
        <select id={`${id}-lang`} name="lang" defaultValue="en" className={`min-h-[48px] rounded-full border px-4 text-sm ${field} ${dark ? '[&>option]:text-ink' : ''}`}
          // Without the Bangla web font: one word in a menu doesn't need a 45 KB download.
          style={{ fontFamily: 'var(--font-sans), system-ui, sans-serif' }}>
          <option value="en">English</option>
          <option value="bn" lang="bn">বাংলা</option>
        </select>
        <button type="submit" disabled={state === 'sending'} className={`${dark ? 'btn-light' : 'btn-primary'} shrink-0 whitespace-nowrap`}>
          {state === 'sending' ? 'Signing up…' : 'Sign up'}
        </button>
      </div>
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden"><label>Leave this empty <input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <p id={`${id}-note`} className={`mt-2 text-xs ${dark ? 'text-white/60' : 'text-ink-muted'}`}>
        Occasional updates: new programs, calls for volunteers and reports. Unsubscribe from any email.
      </p>
      {state === 'error' && <p role="alert" className={`mt-2 text-sm font-medium ${dark ? 'text-ember' : 'text-red-700'}`}>{msg}</p>}
    </form>
  );
}
