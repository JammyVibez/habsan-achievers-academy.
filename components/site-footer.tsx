import Link from 'next/link';
import { Facebook, Twitter, Instagram, Mail, Phone, MapPin, ArrowUpRight } from 'lucide-react';
import { fetchMergedPublicSiteContent } from '@/lib/site-content-merge';
import { SITE_CONTENT_KEYS } from '@/lib/site-content-keys';
import { getDefaultPublicSiteContent } from '@/lib/site-content-defaults';
import { SchoolLogo } from '@/components/brand/school-logo';

const footerColumns = [
  {
    title: 'Our School',
    links: [
      { href: '/about', label: 'About Us' },
      { href: '/our-story', label: 'Academics' },
      { href: '/gallery', label: 'School Life' },
      { href: '/noticeboard', label: 'News & Events' },
    ],
  },
  {
    title: 'Families',
    links: [
      { href: '/admissions', label: 'Admissions' },
      { href: '/results', label: 'Check Results' },
      { href: '/e-learning', label: 'E-Learning' },
      { href: '/marketplace', label: 'Marketplace' },
    ],
  },
  {
    title: 'Access',
    links: [
      { href: '/login', label: 'Portal Login' },
      { href: '/contact', label: 'Contact Us' },
      { href: '/pin-shop', label: 'PIN Shop' },
      { href: '/offline', label: 'Offline Mode' },
    ],
  },
];

export async function SiteFooter() {
  let contact = getDefaultPublicSiteContent()[SITE_CONTENT_KEYS.contact];
  try {
    const site = await fetchMergedPublicSiteContent();
    contact = site[SITE_CONTENT_KEYS.contact];
  } catch {
    /* defaults */
  }

  return (
    <footer className="bg-forest text-white">
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-14 sm:px-6 md:pt-16 lg:pb-8">
        <div className="grid grid-cols-1 gap-10 border-b border-white/10 pb-12 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <SchoolLogo size={56} />
            <p className="mt-5 max-w-sm font-heading text-xl leading-snug text-white">
              Shaping minds. Building futures.
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/65">
              A leading Nigerian private school offering quality education from Pre-Nursery through Senior Secondary,
              grounded in knowledge, discipline and excellence.
            </p>
            <div className="mt-6 flex gap-2.5">
              {[Facebook, Twitter, Instagram].map((Icon, index) => (
                <span
                  key={index}
                  className="flex h-9 w-9 items-center justify-center rounded-md border border-white/15 text-white/70"
                  aria-hidden="true"
                >
                  <Icon className="h-4 w-4" />
                </span>
              ))}
            </div>
          </div>

          {footerColumns.map((column) => (
            <div key={column.title}>
              <h3 className="font-heading text-sm font-semibold uppercase tracking-[0.16em] text-gold">{column.title}</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-white/65 transition-colors hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-8 pt-10 md:grid-cols-3">
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">Campus</p>
              <p className="mt-1 whitespace-pre-line text-sm text-white/70">{contact.address}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">Admissions office</p>
              <p className="mt-1 text-sm text-white/70">{contact.phone}</p>
              <p className="text-xs text-white/45">{contact.office_hours}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">Email</p>
              <p className="mt-1 break-all text-sm text-white/70">{contact.email}</p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-white/45 sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} Habsan Achievers Academy, Gajiri. All rights reserved.</p>
          <Link href="/admissions" className="inline-flex items-center gap-1.5 font-semibold text-gold transition-colors hover:text-gold-soft">
            Begin an application <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Space for the fixed mobile navigation bar */}
      <div className="h-14 lg:hidden" aria-hidden="true" />
    </footer>
  );
}
