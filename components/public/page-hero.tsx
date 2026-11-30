import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';

type Crumb = { href?: string; label: string };

export function PageHero({
  eyebrow,
  title,
  subtitle,
  breadcrumb = [],
  image,
  imageAlt = '',
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  breadcrumb?: Crumb[];
  image?: string;
  imageAlt?: string;
  children?: ReactNode;
}) {
  return (
    <section className="hero-wedge relative overflow-hidden bg-forest-deep">
      {image ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt={imageAlt} className="absolute inset-0 h-full w-full object-cover object-center" />
          <div aria-hidden="true" className="absolute inset-0 bg-forest-deep/85 sm:bg-forest-deep/70" />
          <div
            aria-hidden="true"
            className="absolute inset-0 hidden bg-gradient-to-r from-forest-deep via-forest-deep/85 to-forest-deep/20 sm:block"
          />
        </>
      ) : null}

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 md:py-16">
        {breadcrumb.length > 0 ? (
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1.5 text-[11px] text-white/55">
              {breadcrumb.map((crumb, index) => (
                <li key={`${crumb.label}-${index}`} className="flex items-center gap-1.5">
                  {index > 0 ? <ChevronRight className="h-3 w-3 text-white/30" aria-hidden="true" /> : null}
                  {crumb.href ? (
                    <Link href={crumb.href} className="transition-colors hover:text-gold">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="text-white/80">{crumb.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        ) : null}

        <div className="mt-4 max-w-2xl">
          {eyebrow ? (
            <p className="mb-3 border-l-2 border-gold pl-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-soft">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="font-heading text-[30px] font-semibold leading-[1.1] tracking-tight text-white text-balance sm:text-[38px] lg:text-[44px]">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/70 sm:text-[15px]">{subtitle}</p>
          ) : null}
          {children ? <div className="mt-6 flex flex-wrap items-center gap-3">{children}</div> : null}
        </div>
      </div>
    </section>
  );
}
