import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { listPublishedNotices } from '@/lib/notices';

function DateBadge({ date }: { date: Date }) {
  return (
    <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-md border border-gold/40 bg-cream">
      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-gold-deep">
        {date.toLocaleDateString('en-GB', { month: 'short' })}
      </span>
      <span className="font-heading text-xl font-semibold leading-none text-forest">
        {date.toLocaleDateString('en-GB', { day: '2-digit' })}
      </span>
    </div>
  );
}

export async function LatestNewsSection() {
  const notices = await listPublishedNotices(3);

  return (
    <section className="bg-white py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow eyebrow-rule">Latest updates</p>
            <h2 className="mt-4 font-heading text-3xl font-semibold tracking-tight text-forest sm:text-4xl">
              News &amp; events
            </h2>
          </div>
          <Link
            href="/noticeboard"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest transition-colors hover:text-gold-deep"
          >
            View all <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {notices.length === 0 ? (
          <div className="border border-forest/10 bg-cream/60 px-6 py-12 text-center">
            <p className="text-sm text-forest/60">No announcements yet. Visit the noticeboard for updates.</p>
          </div>
        ) : (
          <ul className="divide-y divide-forest/10 border-y border-forest/10">
            {notices.map((notice) => {
              const published = new Date(notice.publishedAt ?? notice.createdAt);
              return (
                <li key={notice.id}>
                  <Link href="/noticeboard" className="group flex items-start gap-5 py-5 transition-colors hover:bg-cream/60">
                    <DateBadge date={published} />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-heading text-lg font-semibold leading-snug text-forest group-hover:text-gold-deep">
                        {notice.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-forest/60">{notice.content}</p>
                    </div>
                    <ArrowRight
                      className="mt-5 hidden h-4 w-4 shrink-0 text-forest/30 transition-colors group-hover:text-gold-deep sm:block"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
