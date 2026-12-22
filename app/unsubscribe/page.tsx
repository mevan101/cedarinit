import type { Metadata } from 'next';
import Unsubscribe from '@/components/Unsubscribe';

export const metadata: Metadata = { title: 'Unsubscribe', robots: { index: false, follow: false }, alternates: { canonical: '/unsubscribe/' } };

export default function Page() {
  return (
    <section className="hero-pad pb-[var(--section-y)] pt-32 sm:pt-40">
      <div className="shell max-w-2xl">
        <h1 className="t-h1 text-ink">Email updates</h1>
        <div className="mt-8"><Unsubscribe /></div>
      </div>
    </section>
  );
}
