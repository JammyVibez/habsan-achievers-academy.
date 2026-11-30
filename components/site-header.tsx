"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X, ChevronDown, Phone, Mail } from "lucide-react"
import { useEffect, useState } from "react"
import { SchoolLogo } from "@/components/brand/school-logo"
import { MobileBottomNav } from "@/components/public/mobile-bottom-nav"
import { cn } from "@/lib/utils"

const primaryLinks = [
  { href: "/about", label: "About" },
  { href: "/our-story", label: "Academics" },
  { href: "/admissions", label: "Admissions" },
  { href: "/gallery", label: "Gallery" },
  { href: "/noticeboard", label: "News" },
  { href: "/contact", label: "Contact" },
]

const exploreLinks = [
  { href: "/results", label: "Check Results" },
  { href: "/e-learning", label: "E-Learning" },
  { href: "/marketplace", label: "Marketplace" },
  { href: "/pin-shop", label: "PIN Shop" },
]

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function SiteHeader() {
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [pathname])

  return (
    <>
      {/* Institutional utility strip */}
      <div className="hidden bg-forest-deep text-white/75 lg:block">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-6 text-[11px] tracking-wide">
          <p className="uppercase tracking-[0.2em] text-gold-soft/90">Knowledge &middot; Discipline &middot; Excellence</p>
          <div className="flex items-center gap-6">
            <a href="tel:+2349023837175" className="inline-flex items-center gap-1.5 transition-colors hover:text-gold">
              <Phone className="h-3 w-3" aria-hidden="true" /> 0902 383 7175
            </a>
            <a href="mailto:info@habsan-achievers-academy.ng" className="inline-flex items-center gap-1.5 transition-colors hover:text-gold">
              <Mail className="h-3 w-3" aria-hidden="true" /> info@habsan-achievers-academy.ng
            </a>
            <Link href="/login" className="font-semibold text-white transition-colors hover:text-gold">
              Portal Login
            </Link>
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-50 border-b border-forest-deep/40 bg-forest text-white shadow-[0_1px_0_rgba(255,255,255,0.06)]">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-[86px]">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-3 text-white"
            aria-label="Habsan Achievers Academy home"
          >
            <span className="rounded-sm bg-white p-1 shadow-sm shadow-black/20 ring-1 ring-white/30">
              <SchoolLogo size={44} priority />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-heading text-[14px] font-semibold uppercase leading-tight tracking-[0.1em] sm:text-[15px] lg:text-base lg:tracking-[0.12em]">
                Habsan
                <span className="block sm:inline"> Achievers</span>
                <span className="block text-[13px] tracking-[0.18em] sm:text-base">Academy</span>
              </span>
              <span className="mt-1 hidden font-serif text-[11px] italic text-gold-soft xl:block">
                Shaping Minds. Building Futures.
              </span>
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-0.5 lg:flex">
            {primaryLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "relative px-2.5 py-2 text-[13px] font-medium tracking-wide transition-colors xl:px-3.5 xl:text-sm",
                  isActive(pathname, link.href) ? "text-gold" : "text-white/80 hover:text-white",
                )}
                aria-current={isActive(pathname, link.href) ? "page" : undefined}
              >
                {link.label}
                {isActive(pathname, link.href) ? (
                  <span aria-hidden="true" className="absolute inset-x-2.5 -bottom-0.5 h-px bg-gold xl:inset-x-3.5" />
                ) : null}
              </Link>
            ))}
            <details className="group relative">
              <summary className="flex cursor-pointer list-none items-center gap-1 px-3 py-2 text-[13px] font-medium tracking-wide text-white/80 transition-colors hover:text-white xl:px-4 xl:text-sm">
                Explore <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="absolute right-0 top-full z-50 mt-3 w-56 rounded-md border border-gold/25 bg-forest-deep p-2 shadow-2xl shadow-black/30">
                {exploreLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="block rounded-sm px-3 py-2.5 text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-gold"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </details>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/admissions"
              className="hidden h-11 items-center justify-center rounded-md bg-gold px-4 text-[13px] font-semibold tracking-wide text-forest-deep transition-colors hover:bg-gold-soft lg:inline-flex xl:px-5"
            >
              <span className="xl:hidden">Apply</span>
              <span className="hidden xl:inline">Admissions Inquiry</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="flex h-11 w-11 items-center justify-center rounded-md bg-gold text-forest-deep transition-colors hover:bg-gold-soft lg:hidden"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-navigation"
            aria-label="Mobile navigation"
            className="border-t border-white/10 bg-forest px-4 pb-6 pt-2 lg:hidden"
          >
            <ul className="mx-auto max-w-xl">
              {[...primaryLinks, ...exploreLinks].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center justify-between border-b border-white/10 py-3.5 text-[15px] font-medium transition-colors",
                      isActive(pathname, link.href) ? "text-gold" : "text-white/85 hover:text-white",
                    )}
                  >
                    {link.label}
                    <ChevronDown className="h-4 w-4 -rotate-90 text-white/35" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mx-auto mt-5 grid max-w-xl grid-cols-2 gap-3">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex h-11 items-center justify-center rounded-md border border-white/30 text-sm font-semibold text-white"
              >
                Portal Login
              </Link>
              <Link
                href="/admissions"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex h-11 items-center justify-center rounded-md bg-gold text-sm font-semibold text-forest-deep"
              >
                Apply Now
              </Link>
            </div>
          </nav>
        )}
      </header>

      <MobileBottomNav />
    </>
  )
}
