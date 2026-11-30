"use client"

import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Bell, LogOut, Settings, User } from "lucide-react"
import Link from "next/link"
import { dashboardLogout } from "@/lib/dashboard-logout"
import { cn } from "@/lib/utils"

export function AdminHeader({
  className,
  name = "Administrator",
  email,
}: {
  className?: string
  name?: string
  email?: string
}) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")

  return (
    <header
      className={cn(
        "flex h-14 items-center justify-between border-b border-border bg-card px-4 sm:px-6",
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-deep">
          Habsan Achievers Academy
        </p>
        <p className="truncate font-heading text-[13px] font-semibold text-forest">
          School management console
        </p>
      </div>

      <div className="flex items-center gap-1.5">
        <Button asChild variant="ghost" size="icon" className="h-9 w-9" aria-label="Open noticeboard">
          <Link href="/admin/noticeboard">
            <Bell className="h-[18px] w-[18px] text-forest/70" strokeWidth={1.8} />
          </Link>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-9 gap-2 px-1.5 sm:px-2">
              <Avatar className="h-7 w-7 ring-1 ring-forest/10">
                <AvatarImage src="/placeholder.svg" alt="" />
                <AvatarFallback className="bg-forest text-[11px] font-semibold text-white">
                  {initials || "AA"}
                </AvatarFallback>
              </Avatar>
              <span className="hidden text-left sm:block">
                <span className="block text-[12px] font-medium leading-tight text-forest">{name}</span>
                <span className="block text-[10.5px] leading-tight text-muted-foreground">
                  {email ?? "Administrator"}
                </span>
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>My account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/admin/id-card">
                <User className="mr-2 h-4 w-4" />
                ID card
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/admin/settings">
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onSelect={(e) => {
                e.preventDefault()
                void dashboardLogout()
              }}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
