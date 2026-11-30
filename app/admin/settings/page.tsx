import Link from 'next/link';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AcademicSettingsPanel } from '@/components/admin/academic-settings-panel';
import { GeneralSettingsPanel } from '@/components/admin/general-settings-panel';
import { SystemSettingsPanel } from '@/components/admin/system-settings-panel';
import { Bell, Building2, CalendarRange, ChevronRight, KeyRound, School, ShieldCheck, UsersRound } from 'lucide-react';

const managementLinks = [
  {
    href: '/admin/classes',
    label: 'Class management',
    detail: 'Class lists, teachers and registers',
    icon: School,
  },
  {
    href: '/admin/students',
    label: 'Student records',
    detail: 'Enrolment, guardians and status',
    icon: UsersRound,
  },
  {
    href: '/admin/users',
    label: 'Staff and roles',
    detail: 'Accounts, roles and password resets',
    icon: ShieldCheck,
  },
  {
    href: '/admin/pins',
    label: 'PIN codes',
    detail: 'Admission and result PIN inventory',
    icon: KeyRound,
  },
];

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-deep">Configuration</p>
        <h1 className="mt-1.5 font-heading text-[26px] font-semibold leading-tight tracking-tight text-forest sm:text-[30px]">
          Settings
        </h1>
        <p className="mt-1.5 max-w-2xl text-[13px] text-muted-foreground">
          Manage the school profile, academic calendar, notifications and account security. Changes are saved to the
          school record and take effect across the website and portal.
        </p>
      </div>

      <Tabs defaultValue="profile" orientation="vertical" className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <TabsList className="flex h-auto w-full flex-col items-stretch justify-start gap-0.5 rounded-lg border border-border bg-card p-1.5 lg:w-64">
          {[
            { value: 'profile', label: 'School profile', icon: Building2 },
            { value: 'academic', label: 'Academic sessions', icon: CalendarRange },
            { value: 'notifications', label: 'Notifications', icon: Bell },
            { value: 'security', label: 'Security', icon: ShieldCheck },
          ].map((section) => (
            <TabsTrigger
              key={section.value}
              value={section.value}
              className="h-10 justify-start gap-2.5 rounded-md px-3 text-[12.5px] font-medium text-forest/70 data-[state=active]:bg-forest data-[state=active]:text-white"
            >
              <section.icon className="h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
              {section.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <div className="min-w-0 flex-1 space-y-5">
          <TabsContent value="profile" className="mt-0">
            <GeneralSettingsPanel />
          </TabsContent>

          <TabsContent value="academic" className="mt-0">
            <AcademicSettingsPanel />
          </TabsContent>

          <TabsContent value="notifications" className="mt-0">
            <SystemSettingsPanel variant="notifications" />
          </TabsContent>

          <TabsContent value="security" className="mt-0">
            <SystemSettingsPanel variant="security" />
          </TabsContent>

          <section className="rounded-lg border border-border bg-card">
            <header className="border-b border-border px-4 py-3.5 sm:px-5">
              <h2 className="font-heading text-[15px] font-semibold text-forest">Related management</h2>
              <p className="text-[11.5px] text-muted-foreground">
                These areas hold their own records rather than settings values.
              </p>
            </header>
            <ul className="divide-y divide-border">
              {managementLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 sm:px-5"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-forest">
                      <link.icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-medium text-forest">{link.label}</span>
                      <span className="block truncate text-[11.5px] text-muted-foreground">{link.detail}</span>
                    </span>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </Tabs>
    </div>
  );
}
