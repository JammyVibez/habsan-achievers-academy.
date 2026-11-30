"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  FileText,
  Users,
  GraduationCap,
  BookOpen,
  ClipboardList,
  ShoppingBag,
  MessageSquare,
  Settings,
  Key,
  Bell,
  School,
  UserCheck,
  IdCard,
  LogOut,
  ArrowLeft,
  ExternalLink,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { dashboardLogout } from "@/lib/dashboard-logout"
import { SchoolLogo } from "@/components/brand/school-logo"

const groups = [
  {
    label: "Overview",
    items: [{ icon: LayoutDashboard, label: "Dashboard", href: "/admin" }],
  },
  {
    label: "People",
    items: [
      { icon: GraduationCap, label: "Students", href: "/admin/students" },
      { icon: Users, label: "Teachers", href: "/admin/teachers" },
      { icon: UserCheck, label: "Users", href: "/admin/users" },
    ],
  },
  {
    label: "Academics",
    items: [
      { icon: School, label: "Classes", href: "/admin/classes" },
      { icon: BookOpen, label: "Subjects", href: "/admin/subjects" },
      { icon: ClipboardList, label: "Results", href: "/admin/results" },
      { icon: BookOpen, label: "E-learning", href: "/admin/elearning" },
    ],
  },
  {
    label: "Admissions",
    items: [
      { icon: FileText, label: "Applications", href: "/admin/admissions-applications" },
      { icon: Key, label: "PIN codes", href: "/admin/pins" },
    ],
  },
  {
    label: "School",
    items: [
      { icon: Bell, label: "Noticeboard", href: "/admin/noticeboard" },
      { icon: FileText, label: "CMS content", href: "/admin/cms" },
      { icon: ShoppingBag, label: "Marketplace", href: "/admin/marketplace" },
      { icon: MessageSquare, label: "Messages", href: "/admin/messages" },
      { icon: IdCard, label: "ID card", href: "/admin/id-card" },
    ],
  },
  {
    label: "System",
    items: [{ icon: Settings, label: "Settings", href: "/admin/settings" }],
  },
]

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false
  if (href === "/admin") return pathname === "/admin"
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function AdminSidebar({
  className,
  onNavigate,
}: {
  className?: string
  onNavigate?: () => void
} = {}) {
  const pathname = usePathname()

  return (
    <aside
      className={cn(
        "flex w-64 shrink-0 flex-col border-r border-white/10 bg-forest-deep text-white",
        className,
      )}
    >
      <div className="flex items-center gap-2.5 border-b border-white/10 px-4 py-4">
        <Link href="/admin" onClick={onNavigate} className="flex min-w-0 items-center gap-2.5">
          <span className="rounded-sm bg-white/95 p-1">
            <SchoolLogo size={30} />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-heading text-[13px] font-semibold leading-tight tracking-wide text-white">
              Habsan Achievers
            </span>
            <span className="block text-[10px] uppercase tracking-[0.16em] text-gold-soft/80">
              Admin console
            </span>
          </span>
        </Link>
      </div>

      <nav aria-label="Admin sections" className="flex-1 overflow-y-auto px-3 py-4">
        {groups.map((group) => (
          <div key={group.label} className="mb-5 last:mb-0">
            <p className="mb-1.5 px-2.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-white/35">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href)
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex items-center gap-2.5 rounded-sm px-2.5 py-2 text-[12.5px] font-medium transition-colors",
                        active
                          ? "bg-white/12 text-white"
                          : "text-white/62 hover:bg-white/6 hover:text-white",
                      )}
                    >
                      {active ? (
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-1 left-0 w-[2px] rounded-full bg-gold"
                        />
                      ) : null}
                      <item.icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active ? "text-gold" : "text-white/45 group-hover:text-white/80",
                        )}
                        strokeWidth={1.8}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="space-y-0.5 border-t border-white/10 p-3">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-sm px-2.5 py-2 text-[12.5px] font-medium text-white/60 transition-colors hover:bg-white/6 hover:text-white"
        >
          <ExternalLink className="h-4 w-4 shrink-0 text-white/40" aria-hidden="true" />
          View website
        </Link>
        <button
          type="button"
          onClick={() => {
            void dashboardLogout()
          }}
          className="flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-[12.5px] font-medium text-white/60 transition-colors hover:bg-white/6 hover:text-gold-soft"
        >
          <LogOut className="h-4 w-4 shrink-0 text-white/40" aria-hidden="true" />
          Log out
        </button>
      </div>
    </aside>
  )
}
