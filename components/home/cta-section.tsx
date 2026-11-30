import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export function CTASection() {
  return (
    <section className="bg-cream pb-16 md:pb-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="border border-gold/40 bg-forest px-6 py-12 md:px-14 md:py-16">
          <div className="max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold">Admissions open</p>
            <h2 className="mt-4 font-heading text-3xl font-semibold leading-tight text-white sm:text-4xl">
              Give your child the confidence to build a future full of possibility.
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
              Applying and checking results both require a valid PIN from the school or the PIN shop. Our admissions
              office is available to guide you through every step.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href="/admissions" className="btn-gold h-12 px-6">
                Start Application
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/contact" className="btn-outline-light h-12 px-6">
                Speak with Admissions
              </Link>
              <div className="flex gap-3 text-sm font-medium text-white/60 sm:ml-2">
                <Link href="/results" className="underline-offset-4 hover:text-gold hover:underline">
                  Check results
                </Link>
                <span aria-hidden="true" className="text-white/25">/</span>
                <Link href="/pin-shop" className="underline-offset-4 hover:text-gold hover:underline">
                  PIN shop
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
