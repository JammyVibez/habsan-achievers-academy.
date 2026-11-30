import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Trophy } from 'lucide-react';

export function WhyChooseSection() {
  return (
    <section className="bg-cream pb-16 md:pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="overflow-hidden rounded-lg border border-gold/45 bg-forest">
          <div className="grid items-center gap-0 sm:grid-cols-[1fr_auto]">
            <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border border-gold/40 bg-forest-deep text-gold">
                <Trophy className="h-7 w-7" strokeWidth={1.6} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-heading text-xl font-semibold text-white sm:text-2xl">Why Parents Choose Habsan?</h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-white/70">
                  A blend of academic excellence, strong values and a supportive learning environment where every child
                  is known by name.
                </p>
              </div>
              <Link
                href="/about"
                className="btn-gold h-11 shrink-0 px-5 sm:ml-auto"
              >
                Discover More
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="relative hidden h-full min-h-[168px] w-56 sm:block lg:w-80">
              <Image
                src="/nigerian-school-children-learning-happily.jpg"
                alt="Students of Habsan Achievers Academy learning together"
                fill
                className="object-cover"
                sizes="320px"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-forest via-forest/40 to-transparent" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
