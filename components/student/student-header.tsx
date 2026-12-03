"use client"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LogOut, Settings, User, BookOpen } from "lucide-react"
import Link from "next/link"
import { dashboardLogout } from "@/lib/dashboard-logout"
import { cn } from "@/lib/utils"

export function StudentHeader({ className, name, email }: { className?: string; name: string; email: string }) {
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("")

  return (
    <header className={cn("flex h-14 items-center justify-between border-b border-border bg-white/95 px-4 sm:px-6", className)}>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-deep">Habsan Achievers Academy</p>
        <p className="truncate font-heading text-[13px] font-semibold text-forest">Student workspace</p>
      </div>
      <div className="flex items-center gap-2">
        <span className="mr-1 hidden items-center gap-1.5 rounded-full bg-cream px-3 py-1.5 text-[11px] font-medium text-forest sm:inline-flex">
          <BookOpen className="h-3.5 w-3.5 text-gold-deep" /> Keep learning
        </span>
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 rounded-md p-1.5 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Avatar className="h-8 w-8 ring-1 ring-forest/10"><AvatarFallback className="bg-forest text-[11px] font-semibold text-white">{initials || "ST"}</AvatarFallback></Avatar>
            <span className="hidden sm:block">
              <span className="block max-w-44 truncate text-[12px] font-semibold leading-tight text-forest">{name}</span>
              <span className="block max-w-44 truncate text-[10.5px] leading-tight text-muted-foreground">{email}</span>
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild><Link href="/student/profile"><User className="mr-2 h-4 w-4" />Profile</Link></DropdownMenuItem>
            <DropdownMenuItem asChild><Link href="/student/settings"><Settings className="mr-2 h-4 w-4" />Settings</Link></DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={(event) => { event.preventDefault(); void dashboardLogout() }}>
              <LogOut className="mr-2 h-4 w-4" />Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
