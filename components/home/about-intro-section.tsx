import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';

export function AboutIntroSection() {
  return (
    <section className="bg-cream py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="eyebrow eyebrow-rule">About Our School</p>
            <h2 className="mt-4 font-heading text-3xl font-semibold leading-[1.15] tracking-tight text-forest sm:text-4xl lg:text-[42px]">
              Welcome to Habsan
              <br className="hidden sm:block" /> Achievers Academy
            </h2>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-forest/75 sm:text-base">
              We are a leading institution committed to providing world-class education, fostering strong moral values
              and unlocking the potential in every child. From our first classroom in Gajiri to a full Nursery through
              Senior Secondary programme, our purpose has never changed.
            </p>

            <ul className="mt-6 space-y-2.5 text-sm text-forest/80">
              {['Qualified, caring teachers in every classroom', 'Small class sizes with close pastoral care', 'A curriculum built for WAEC, NECO and JAMB success'].map(
                (item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 shrink-0 rotate-45 bg-gold" />
                    {item}
                  </li>
                ),
              )}
            </ul>

            <Link
              href="/about"
              className="mt-8 inline-flex h-12 items-center gap-2 rounded-md bg-forest px-6 text-sm font-semibold text-white transition-colors hover:bg-forest-soft"
            >
              Learn More
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="relative">
            <div aria-hidden="true" className="absolute -bottom-4 -left-4 h-32 w-32 border-b-2 border-l-2 border-gold/50 sm:h-40 sm:w-40" />
            <div className="relative overflow-hidden rounded-lg">
              <Image
                src="/nigerian-school-children-learning-happily.jpg"
                alt="Habsan Achievers Academy pupils learning in class"
                width={1024}
                height={1024}
                className="h-[280px] w-full object-cover sm:h-[360px] lg:h-[420px]"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              <div aria-hidden="true" className="absolute inset-0 ring-1 ring-inset ring-forest/10" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
