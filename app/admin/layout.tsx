import type React from "react"
import { AdminSidebar } from "@/components/admin/admin-sidebar"
import { AdminHeader } from "@/components/admin/admin-header"
import { AdminBottomNav } from "@/components/admin/admin-bottom-nav"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/current-user"
import { Menu } from "lucide-react"
import { SchoolLogo } from "@/components/brand/school-logo"

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'admin') {
    redirect('/login')
  }

  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ') || 'Administrator'

  return (
    <div className="flex min-h-screen bg-muted/40">
      <AdminSidebar className="hidden md:flex" />
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile app bar */}
        <div className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-white/10 bg-forest px-3 md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Open menu"
                className="h-9 w-9 text-white hover:bg-white/10 hover:text-white"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[17rem] border-r-0 bg-forest-deep p-0">
              <SheetHeader className="sr-only">
                <SheetTitle>Admin navigation</SheetTitle>
              </SheetHeader>
              <AdminSidebar className="w-full border-r-0" />
            </SheetContent>
          </Sheet>

          <div className="flex min-w-0 items-center gap-2">
            <span className="rounded-sm bg-white/95 p-0.5">
              <SchoolLogo size={24} />
            </span>
            <p className="truncate font-heading text-[12.5px] font-semibold tracking-wide text-white">
              Admin console
            </p>
          </div>

          <div className="w-9" />
        </div>

        <AdminHeader className="hidden md:flex" name={fullName} email={user.email} />
        <main className="flex-1 px-3 py-4 pb-24 sm:px-4 md:p-6 md:pb-6">{children}</main>
      </div>
      <AdminBottomNav />
    </div>
  )
}
