'use client';

import { useEffect } from 'react';
import { restGet } from '@/lib/rest';

/** On the 404 page: if the address is a story published since the last build, open it in the live reader. */
export default function StoryRedirect() {
  useEffect(() => {
    const m = location.pathname.match(/^\/([a-z0-9][a-z0-9-]{1,90})\/?$/);
    if (!m) return;
    restGet<{ slug: string }[]>(`site_posts?select=slug&slug=eq.${m[1]}&limit=1`)
      .then((rows) => { if (rows?.[0]) location.replace(`/story/?s=${rows[0].slug}`); });
  }, []);
  return null;
}
