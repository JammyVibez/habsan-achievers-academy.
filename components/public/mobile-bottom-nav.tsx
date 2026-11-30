'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Info, GraduationCap, Images, Phone } from 'lucide-react';
import { cn } from '@/lib/utils';

const items = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/about', label: 'About', icon: Info },
  { href: '/our-story', label: 'Academics', icon: GraduationCap },
  { href: '/gallery', label: 'Gallery', icon: Images },
  { href: '/contact', label: 'Contact', icon: Phone },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      data-public-bottom-nav=""
      aria-label="Quick navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-forest/15 bg-white/97 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch">
        {items.map((item) => {
          const active =
            item.href === '/' ? pathname === '/' : pathname === item.href || pathname?.startsWith(`${item.href}/`);
          return (
            <li key={item.href} className="relative flex-1">
              {active ? (
                <span aria-hidden="true" className="absolute inset-x-3 top-0 h-[2px] rounded-full bg-gold" />
              ) : null}
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center gap-1 px-1 pb-2 pt-2.5 text-[10px] font-medium transition-colors',
                  active ? 'text-forest' : 'text-forest/50',
                )}
              >
                <item.icon
                  className={cn('h-[19px] w-[19px]', active ? 'text-gold-deep' : 'text-forest/45')}
                  strokeWidth={active ? 2.1 : 1.7}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
