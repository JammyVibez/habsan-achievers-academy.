import { redirect } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getCurrentUser } from '@/lib/current-user';
import { PasswordForm } from '@/components/portal/password-form';

export const dynamic = 'force-dynamic';

export default async function StudentSettingsPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'student') redirect('/login');

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-deep">Student portal</p>
        <h1 className="mt-1.5 font-heading text-[26px] font-semibold leading-tight tracking-tight text-forest sm:text-[30px]">
          Account settings
        </h1>
        <p className="mt-1.5 text-[13px] text-muted-foreground">Manage the sign-in details for your account.</p>
      </div>

      <Card className="max-w-xl">
        <CardHeader className="border-b border-border">
          <CardTitle className="font-heading text-[16px] text-forest">Change password</CardTitle>
          <CardDescription>Use at least eight characters and keep it private.</CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <PasswordForm />
        </CardContent>
      </Card>
    </div>
  );
}
