"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  Calendar,
  MessageSquare,
  ShoppingBag,
  IdCard,
  LogOut,
  ArrowUpLeft,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { dashboardLogout } from "@/lib/dashboard-logout"
import { SchoolLogo } from "@/components/brand/school-logo"

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/student" },
  { icon: BookOpen, label: "My Subjects", href: "/student/subjects" },
  { icon: ClipboardList, label: "My Results", href: "/student/results" },
  { icon: Calendar, label: "Attendance", href: "/student/attendance" },
  { icon: IdCard, label: "My ID Card", href: "/student/id-card" },
  { icon: ShoppingBag, label: "Marketplace", href: "/student/marketplace" },
  { icon: MessageSquare, label: "Messages", href: "/student/messages" },
]

export function StudentSidebar({
  className,
  onNavigate,
}: {
  className?: string
  onNavigate?: () => void
} = {}) {
  const pathname = usePathname()

  return (
    <aside className={cn("flex w-64 shrink-0 flex-col border-r border-white/10 bg-forest-deep text-white", className)}>
      <div className="border-b border-white/10 px-4 py-4">
        <Link href="/student" onClick={onNavigate} className="flex items-center gap-2.5">
          <span className="rounded-sm bg-white/95 p-1"><SchoolLogo size={30} /></span>
          <span className="min-w-0">
            <span className="block truncate font-heading text-[13px] font-semibold leading-tight">Habsan Achievers</span>
            <span className="mt-0.5 block text-[10px] uppercase tracking-[0.16em] text-gold-soft/80">Student portal</span>
          </span>
        </Link>
      </div>

      <nav aria-label="Student sections" className="flex-1 overflow-y-auto px-3 py-5">
        <p className="mb-2 px-2.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-white/35">Workspace</p>
        <ul className="space-y-0.5">
          {menuItems.map((item) => {
            const isActive = pathname === item.href || (item.href !== "/student" && pathname?.startsWith(item.href))
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "group relative flex items-center gap-2.5 rounded-sm px-2.5 py-2.5 text-[12.5px] font-medium transition-colors",
                    isActive ? "bg-white/12 text-white" : "text-white/62 hover:bg-white/6 hover:text-white",
                  )}
                >
                  {isActive && <span aria-hidden="true" className="absolute inset-y-1 left-0 w-0.5 rounded-full bg-gold" />}
                  <item.icon className={cn("h-4 w-4 shrink-0", isActive ? "text-gold" : "text-white/45 group-hover:text-white/80")} strokeWidth={1.8} />
                  {item.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="space-y-0.5 border-t border-white/10 p-3">
        <Link href="/" onClick={onNavigate} className="flex items-center gap-2.5 rounded-sm px-2.5 py-2.5 text-[12.5px] font-medium text-white/60 transition-colors hover:bg-white/6 hover:text-white">
          <ArrowUpLeft className="h-4 w-4 shrink-0 text-white/40" /> View website
        </Link>
        <button type="button" onClick={() => void dashboardLogout()} className="flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2.5 text-left text-[12.5px] font-medium text-white/60 transition-colors hover:bg-white/6 hover:text-gold-soft">
          <LogOut className="h-4 w-4 shrink-0 text-white/40" /> Log out
        </button>
      </div>
    </aside>
  )
}
