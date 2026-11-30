'use client';

import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SITE_CONTENT_KEYS } from '@/lib/site-content-keys';
import { getDefaultPublicSiteContent, type HeroSlide } from '@/lib/site-content-defaults';

const FALLBACK_SLIDES = getDefaultPublicSiteContent()[SITE_CONTENT_KEYS.hero].slides;

/** Splits "Shaping Minds. Building Futures." into a white lead and a gold closing line. */
function splitHeadline(title: string): { lead: string; accent: string } {
  const match = title.match(/^(.*?[.!?])\s+(.+)$/);
  if (!match) return { lead: '', accent: title };
  return { lead: match[1], accent: match[2] };
}

export function HeroSection() {
  const [slides, setSlides] = useState<HeroSlide[]>(FALLBACK_SLIDES);
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/public/site-content', { cache: 'no-store' });
        if (!res.ok) return;
        const json = (await res.json()) as Record<string, unknown>;
        const block = json[SITE_CONTENT_KEYS.hero] as { slides?: HeroSlide[] } | undefined;
        const next = block?.slides;
        if (!cancelled && Array.isArray(next) && next.length > 0) {
          setSlides(next);
          setCurrentSlide(0);
        }
      } catch {
        /* keep defaults */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const len = slides.length;
  const safeIndex = len > 0 ? currentSlide % len : 0;

  useEffect(() => {
    if (len < 2) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % len);
    }, 7000);
    return () => clearInterval(timer);
  }, [len]);

  const nextSlide = () => len && setCurrentSlide((prev) => (prev + 1) % len);
  const prevSlide = () => len && setCurrentSlide((prev) => (prev - 1 + len) % len);

  if (len === 0) return null;

  const active = slides[safeIndex];
  const { lead, accent } = splitHeadline(active.title);

  return (
    <section aria-label="Welcome to Habsan Achievers Academy" className="hero-wedge relative overflow-hidden bg-forest-deep">
      {slides.map((slide, index) => (
        <div
          key={`${slide.title}-${index}`}
          aria-hidden={index !== safeIndex}
          className={`absolute inset-0 transition-opacity duration-1000 ${index === safeIndex ? 'opacity-100' : 'opacity-0'}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={slide.image || '/placeholder.svg'}
            alt=""
            className="h-full w-full object-cover object-[62%_center]"
          />
          <div className="absolute inset-0 bg-forest-deep/80 md:hidden" />
          <div className="absolute inset-0 hidden bg-gradient-to-r from-forest-deep via-forest-deep/85 to-forest-deep/10 md:block" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-forest-deep/90 to-transparent" />
        </div>
      ))}

      <div className="relative z-10 mx-auto flex min-h-[540px] max-w-7xl flex-col justify-center px-4 py-14 sm:px-6 md:min-h-[620px] md:py-20 lg:min-h-[640px]">
        <div className="max-w-xl text-white">
          <p className="mb-5 inline-flex items-center gap-2 border-l-2 border-gold pl-3 text-[10px] font-semibold uppercase tracking-[0.26em] text-gold-soft sm:text-[11px]">
            Knowledge &middot; Discipline &middot; Excellence
          </p>

          <h1 className="font-heading text-[34px] font-semibold leading-[1.08] tracking-tight text-balance sm:text-5xl lg:text-[56px]">
            {lead ? <span className="block text-white">{lead}</span> : null}
            <span className="block text-gold">{accent}</span>
          </h1>

          <p className="mt-5 max-w-lg text-pretty text-[15px] leading-relaxed text-white/80 sm:text-base">
            {active.subtitle}
          </p>

          <div className="mt-8 flex items-center gap-2.5 sm:gap-3">
            <Link href="/about" className="btn-gold h-12 flex-1 px-4 text-[12.5px] sm:flex-none sm:px-6 sm:text-sm">
              Explore Our School
              <ArrowRight className="hidden h-4 w-4 sm:block" aria-hidden="true" />
            </Link>
            <Link
              href="/admissions"
              className="btn-outline-light h-12 flex-1 px-4 text-[12.5px] sm:flex-none sm:px-6 sm:text-sm"
            >
              Admissions Inquiry
            </Link>
          </div>

          {len > 1 ? (
            <div className="mt-9 flex items-center justify-center gap-3 sm:justify-start sm:gap-4">
              <div className="flex items-center gap-2" aria-label={`Slide ${safeIndex + 1} of ${len}`}>
                {slides.map((slide, index) => (
                  <button
                    key={`${slide.title}-dot-${index}`}
                    type="button"
                    onClick={() => setCurrentSlide(index)}
                    className={`h-2 rounded-full transition-all ${
                      index === safeIndex ? 'w-6 bg-gold' : 'w-2 bg-white/40 hover:bg-white/70'
                    }`}
                    aria-label={`Go to slide ${index + 1}`}
                    aria-current={index === safeIndex ? 'true' : undefined}
                  />
                ))}
              </div>
              <div className="ml-1 hidden items-center gap-1.5 sm:flex">
                <button
                  type="button"
                  onClick={prevSlide}
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-white/20 text-white/80 transition-colors hover:border-gold hover:text-gold"
                  aria-label="Previous slide"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-white/20 text-white/80 transition-colors hover:border-gold hover:text-gold"
                  aria-label="Next slide"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
