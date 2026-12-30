'use client';

/**
 * Tiny read/insert helpers for Supabase's REST API, used by public pages instead of the Supabase library
 * (~250 KB of JavaScript). They send the public (publishable) key only, so they can do exactly what a
 * signed-out visitor may do under the database's row-level security: read published content and insert
 * form messages and email sign-ups. Signed-in work (dashboard, account) still uses lib/supabase-client.ts.
 */
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const hasBackend = Boolean(URL && KEY);
const headers = (): Record<string, string> => ({ apikey: KEY!, Authorization: `Bearer ${KEY}` });

const TTL = 2 * 60 * 1000; // a page visited again within 2 minutes reuses the answer instead of asking again
const inflight = new Map<string, Promise<unknown>>();

/** GET /rest/v1/<path>, e.g. `site_settings?select=value&key=eq.announcement`. Null on any failure. */
export function restGet<T>(path: string): Promise<T | null> {
  if (!hasBackend) return Promise.resolve(null);
  const cacheKey = `cedar:rest:${path}`;
  try {
    const hit = JSON.parse(sessionStorage.getItem(cacheKey) || 'null');
    if (hit && Date.now() - hit.t < TTL) return Promise.resolve(hit.d as T);
  } catch {}
  if (!inflight.has(path)) {
    inflight.set(path, fetch(`${URL}/rest/v1/${path}`, { headers: headers() })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d !== null) try { sessionStorage.setItem(cacheKey, JSON.stringify({ t: Date.now(), d })); } catch {}
        return d;
      })
      .catch(() => null)
      .finally(() => inflight.delete(path)));
  }
  return inflight.get(path) as Promise<T | null>;
}

export type InsertResult = { ok: true } | { ok: false; code?: string; message: string };

/** POST one row. `code` is the Postgres error code (23505 = already exists), as the Supabase library reports it. */
export async function restInsert(table: string, row: Record<string, unknown>): Promise<InsertResult> {
  const r = await fetch(`${URL}/rest/v1/${table}`, {
    method: 'POST',
    headers: { ...headers(), 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(row),
  });
  if (r.ok) return { ok: true };
  const e = await r.json().catch(() => ({}));
  return { ok: false, code: e.code, message: e.message || `The server answered ${r.status}.` };
}

/** Runs fn once the browser is idle after load, so live refreshes never compete with the first paint. */
export function whenIdle(fn: () => void): () => void {
  let id: number | undefined;
  let cancelled = false;
  const run = () => {
    if (cancelled) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) id = w.requestIdleCallback(fn, { timeout: 3000 });
    else id = window.setTimeout(fn, 1200);
  };
  if (document.readyState === 'complete') run();
  else window.addEventListener('load', run, { once: true });
  return () => { cancelled = true; window.removeEventListener('load', run); if (id) { const w = window as Window & { cancelIdleCallback?: (n: number) => void }; w.cancelIdleCallback ? w.cancelIdleCallback(id) : clearTimeout(id); } };
}

/** POST /rest/v1/rpc/<fn>. Returns the function's result, or throws if the request fails. */
export async function restRpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  if (!hasBackend) throw new Error('offline');
  const r = await fetch(`${URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { ...headers(), 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  if (!r.ok) throw new Error(`The server answered ${r.status}.`);
  return r.json() as Promise<T>;
}
