'use client';

import { ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SITE_CONTENT_KEYS } from '@/lib/site-content-keys';
import { getDefaultPublicSiteContent } from '@/lib/site-content-defaults';

type PrincipalPayload = ReturnType<typeof getDefaultPublicSiteContent>[typeof SITE_CONTENT_KEYS.principal];

export function PrincipalMessageSection() {
  const [data, setData] = useState<PrincipalPayload>(getDefaultPublicSiteContent()[SITE_CONTENT_KEYS.principal]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/public/site-content', { cache: 'no-store' });
        if (!res.ok) return;
        const json = (await res.json()) as Record<string, unknown>;
        const block = json[SITE_CONTENT_KEYS.principal] as PrincipalPayload | undefined;
        if (!cancelled && block && typeof block === 'object') {
          setData({ ...getDefaultPublicSiteContent()[SITE_CONTENT_KEYS.principal], ...block });
        }
      } catch {
        /* defaults */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="bg-white py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <div className="relative mx-auto w-full max-w-sm lg:max-w-none">
            <div aria-hidden="true" className="absolute -left-3 -top-3 h-full w-full rounded-md border border-gold/50" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={data.image || '/placeholder.svg'}
              alt="Principal of Habsan Achievers Academy"
              className="relative aspect-[4/5] w-full rounded-md object-cover"
            />
          </div>

          <div>
            <p className="eyebrow eyebrow-rule">From our leadership</p>
            <h2 className="mt-4 font-heading text-3xl font-semibold leading-tight tracking-tight text-forest sm:text-4xl">
              {data.heading}
            </h2>

            <div className="mt-6 space-y-4 border-l-2 border-gold/40 pl-5">
              {data.paragraphs.map((paragraph, index) => (
                <p key={index} className="text-[15px] leading-relaxed text-forest/70">
                  {paragraph}
                </p>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-between gap-4 border-t border-forest/10 pt-5">
              <div>
                <p className="font-heading text-lg font-semibold text-forest">{data.signatureName}</p>
                <p className="text-sm text-forest/55">{data.signatureTitle}</p>
              </div>
              <ArrowUpRight className="h-5 w-5 shrink-0 text-gold-deep" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
