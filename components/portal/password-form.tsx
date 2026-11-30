'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function PasswordForm() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit() {
    setStatus('');
    if (password.length < 8) {
      setStatus('Use at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setStatus('The two passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error ?? 'Password could not be changed');
        return;
      }
      setPassword('');
      setConfirm('');
      setStatus('Password updated.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="new-password">New password</Label>
        <Input
          id="new-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="confirm-password">Confirm password</Label>
        <Input
          id="confirm-password"
          type="password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          autoComplete="new-password"
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          onClick={() => void submit()}
          disabled={saving || !password || !confirm}
          className="bg-forest text-white hover:bg-forest-soft"
        >
          {saving ? 'Saving…' : 'Update password'}
        </Button>
        {status && <p className="text-[12.5px] text-muted-foreground">{status}</p>}
      </div>
    </div>
  );
}
