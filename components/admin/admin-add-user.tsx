'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function AdminAddUser() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ email: string; temporaryPassword: string } | null>(null);

  async function submit() {
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Account could not be created');
        return;
      }
      setResult({ email: data.email, temporaryPassword: data.temporaryPassword });
      setForm({ firstName: '', lastName: '', email: '', phone: '' });
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Account could not be created');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)} className="bg-forest text-white hover:bg-forest-soft">
        <UserPlus className="mr-2 h-4 w-4" />
        Add administrator
      </Button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) {
            setError('');
            setResult(null);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-forest">Add administrator</DialogTitle>
            <DialogDescription>
              Creates an administrator account that must change its password on first sign-in. Staff and student
              accounts are created with their records.
            </DialogDescription>
          </DialogHeader>

          {result ? (
            <div className="space-y-2 rounded-md border border-gold/40 bg-cream px-4 py-3 text-[13px] text-forest">
              <p className="font-medium">Account created for {result.email}</p>
              <p>
                Temporary password: <span className="font-mono font-semibold">{result.temporaryPassword}</span>
              </p>
              <p className="text-[12px] text-forest/75">Copy this now — it is not shown again.</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="admin-first">First name</Label>
                  <Input id="admin-first" value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="admin-last">Last name</Label>
                  <Input id="admin-last" value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-email">Email</Label>
                <Input id="admin-email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-phone">Phone (optional)</Label>
                <Input id="admin-phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
              </div>
              {error && <p className="text-[12.5px] text-destructive">{error}</p>}
            </div>
          )}

          <DialogFooter>
            {result ? (
              <Button type="button" onClick={() => setOpen(false)}>Done</Button>
            ) : (
              <>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button
                  type="button"
                  onClick={() => void submit()}
                  disabled={saving || !form.firstName.trim() || !form.lastName.trim() || !form.email.trim()}
                  className="bg-forest text-white hover:bg-forest-soft"
                >
                  {saving ? 'Creating…' : 'Create account'}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
