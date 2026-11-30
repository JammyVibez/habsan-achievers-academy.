import Link from 'next/link';
import { ArrowRight, Blocks, BookMarked, FlaskConical, GraduationCap } from 'lucide-react';

const divisions = [
  {
    icon: Blocks,
    title: 'Nursery',
    subtitle: 'Play, learn, grow',
    href: '/admissions',
  },
  {
    icon: BookMarked,
    title: 'Primary',
    subtitle: 'Build strong foundations',
    href: '/admissions',
  },
  {
    icon: FlaskConical,
    title: 'Junior Secondary',
    subtitle: 'Explore, discover, excel',
    href: '/our-story',
  },
  {
    icon: GraduationCap,
    title: 'Senior Secondary',
    subtitle: 'Prepare, achieve, lead',
    href: '/our-story',
  },
];

export function DivisionsSection() {
  return (
    <section id="academic-divisions" className="bg-cream pb-16 pt-4 md:pb-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-9 text-center">
          <h2 className="eyebrow eyebrow-rule justify-center">Our Academic Divisions</h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
          {divisions.map((division) => (
            <Link
              key={division.title}
              href={division.href}
              className="group flex items-center gap-4 rounded-md border border-forest/10 bg-white px-5 py-4 transition-colors hover:border-gold/60 hover:bg-white"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-cream-deep text-forest">
                <division.icon className="h-6 w-6" strokeWidth={1.7} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-heading text-lg font-semibold text-forest">{division.title}</span>
                <span className="block truncate text-sm text-forest/60">{division.subtitle}</span>
              </span>
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest text-white transition-colors group-hover:bg-gold group-hover:text-forest-deep"
              >
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
