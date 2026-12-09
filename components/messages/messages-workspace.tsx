'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Inbox, Mail, Megaphone, Send, Trash2, UserRound } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { readJson } from '@/lib/api-json';

type Person = { id: string; name: string; role: string };
type Contact = Person & { detail: string };
type Message = {
  id: string;
  subject: string | null;
  body: string;
  readAt: string | null;
  createdAt: string;
  person: Person;
};
type AdminMessage = Message & { sender: Person; recipient: Person };
type AdminStats = { total: number; unread: number; today: number; senders: number };

function RoleBadge({ role }: { role: string }) {
  const label = role === 'admin' ? 'Admin' : role === 'teacher' ? 'Teacher' : role === 'student' ? 'Student' : role;
  return (
    <Badge variant="outline" className="border-gold/40 bg-cream text-[10px] font-medium uppercase tracking-[0.14em] text-forest">
      {label}
    </Badge>
  );
}

function MessageRow({
  message,
  unread,
  onOpen,
}: {
  message: Message;
  unread: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-start gap-3 border-b border-border px-4 py-3.5 text-left transition-colors last:border-b-0 hover:bg-muted/50"
    >
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cream text-forest ring-1 ring-gold/25">
        <UserRound className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-semibold text-forest">{message.person.name}</span>
          <RoleBadge role={message.person.role} />
          {unread && <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-label="Unread" />}
          <span className="ml-auto text-[11px] text-muted-foreground">
            {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
          </span>
        </span>
        <span className="mt-0.5 block truncate text-[12.5px] font-medium text-foreground">
          {message.subject || 'No subject'}
        </span>
        <span className="mt-0.5 line-clamp-1 block text-[12px] text-muted-foreground">{message.body}</span>
      </span>
    </button>
  );
}

function ComposeForm({ onSent, admin }: { onSent: () => void; admin: boolean }) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [recipientId, setRecipientId] = useState('');
  const [recipientRole, setRecipientRole] = useState('one');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/messages', { credentials: 'include' })
      .then(async (res) => {
        const { data } = await readJson(res);
        if (!active) return;
        setContacts(Array.isArray(data.contacts) ? data.contacts : []);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  async function submit() {
    setStatus('');
    setSending(true);
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientId: recipientRole === 'one' ? recipientId : undefined,
          recipientRole: admin ? recipientRole : 'one',
          subject,
          body,
        }),
      });
      const { data, error: replyError } = await readJson(res);
      if (replyError) {
        setStatus(replyError);
        return;
      }
      setStatus(data.delivered ? `Sent to ${data.delivered} people` : 'Message sent');
      setSubject('');
      setBody('');
      setRecipientId('');
      onSent();
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {admin && (
          <div className="space-y-1.5">
            <Label htmlFor="msg-audience">Send to</Label>
            <Select value={recipientRole} onValueChange={setRecipientRole}>
              <SelectTrigger id="msg-audience">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="one">One person</SelectItem>
                <SelectItem value="all">All staff and students</SelectItem>
                <SelectItem value="teachers">All teachers</SelectItem>
                <SelectItem value="students">All students</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
        {recipientRole === 'one' && (
          <div className="space-y-1.5">
            <Label htmlFor="msg-recipient">Recipient</Label>
            <Select value={recipientId} onValueChange={setRecipientId}>
              <SelectTrigger id="msg-recipient">
                <SelectValue placeholder="Choose a person" />
              </SelectTrigger>
              <SelectContent>
                {contacts.map((contact) => (
                  <SelectItem key={contact.id} value={contact.id}>
                    {contact.name} — {contact.detail}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="msg-subject">Subject</Label>
          <Input
            id="msg-subject"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            placeholder="What is this about?"
            maxLength={160}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="msg-body">Message</Label>
        <Textarea
          id="msg-body"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Write your message"
          rows={5}
          maxLength={4000}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          onClick={() => void submit()}
          disabled={sending || !body.trim() || (recipientRole === 'one' && !recipientId)}
          className="bg-forest text-white hover:bg-forest-soft"
        >
          {admin && recipientRole !== 'one' ? (
            <Megaphone className="mr-2 h-4 w-4" />
          ) : (
            <Send className="mr-2 h-4 w-4" />
          )}
          {admin && recipientRole !== 'one' ? 'Send broadcast' : 'Send message'}
        </Button>
        {status && <p className="text-[12.5px] text-muted-foreground">{status}</p>}
      </div>
    </div>
  );
}

export function MessagesWorkspace({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  const [inbox, setInbox] = useState<Message[]>([]);
  const [sent, setSent] = useState<Message[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [needsAuth, setNeedsAuth] = useState(false);
  const [selected, setSelected] = useState<Message | null>(null);
  const [replyTo, setReplyTo] = useState<Person | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [replyStatus, setReplyStatus] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [tab, setTab] = useState('inbox');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch('/api/messages', { credentials: 'include' })
      .then(async (res) => {
        if (res.status === 401) {
          if (active) setNeedsAuth(true);
          return;
        }
        const { data, error: replyError } = await readJson(res);
        if (replyError) throw new Error(replyError);
        if (!active) return;
        setInbox(Array.isArray(data.inbox) ? data.inbox : []);
        setSent(Array.isArray(data.sent) ? data.sent : []);
        setUnread(typeof data.unread === 'number' ? data.unread : 0);
        setError('');
      })
      .catch((err: Error) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const openMessage = useCallback(async (message: Message) => {
    setSelected(message);
    if (!message.readAt) {
      await fetch(`/api/messages/${message.id}`, { method: 'PATCH', credentials: 'include' }).catch(() => undefined);
      setInbox((current) =>
        current.map((item) => (item.id === message.id ? { ...item, readAt: new Date().toISOString() } : item)),
      );
      setUnread((count) => Math.max(0, count - 1));
    }
  }, []);

  async function sendReply() {
    if (!replyTo || !replyBody.trim()) return;
    setReplyStatus('');
    const res = await fetch('/api/messages', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipientId: replyTo.id, subject: selected?.subject, body: replyBody }),
    });
    const { data, error: replyError } = await readJson(res);
    if (replyError) {
      setReplyStatus(replyError);
      return;
    }
    setReplyBody('');
    setReplyTo(null);
    setSelected(null);
    setReloadKey((key) => key + 1);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-5">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-deep">{eyebrow}</p>
          <h1 className="mt-1.5 font-heading text-[26px] font-semibold leading-tight tracking-tight text-forest sm:text-[30px]">
            {title}
          </h1>
          <p className="mt-1.5 max-w-2xl text-[13px] text-muted-foreground">{description}</p>
        </div>
        {unread > 0 && (
          <Badge className="bg-gold/15 text-forest hover:bg-gold/15">
            {unread} unread
          </Badge>
        )}
      </div>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-[13px] text-destructive">
          {error}
        </div>
      )}

      {needsAuth ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <Mail className="h-6 w-6 text-gold-deep" strokeWidth={1.6} aria-hidden="true" />
            <p className="font-heading text-[16px] text-forest">Sign in to read your messages</p>
            <p className="max-w-sm text-[12.5px] text-muted-foreground">
              Student, teacher and school office accounts all share this inbox.
            </p>
            <Button asChild className="bg-forest text-white hover:bg-forest-soft">
              <a href="/login">Sign in</a>
            </Button>
          </CardContent>
        </Card>
      ) : (
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border">
            <CardTitle className="font-heading text-[16px] text-forest">Messages</CardTitle>
            <CardDescription>Messages you have received and sent from this account.</CardDescription>
          </CardHeader>
          <Tabs value={tab} onValueChange={setTab}>
            <div className="border-b border-border px-4 pt-3">
              <TabsList className="bg-transparent p-0">
                <TabsTrigger value="inbox" className="gap-2 data-[state=active]:bg-cream data-[state=active]:text-forest">
                  <Inbox className="h-4 w-4" /> Inbox
                  {unread > 0 && <span className="text-[11px] text-gold-deep">({unread})</span>}
                </TabsTrigger>
                <TabsTrigger value="sent" className="gap-2 data-[state=active]:bg-cream data-[state=active]:text-forest">
                  <Send className="h-4 w-4" /> Sent
                </TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="inbox" className="mt-0">
              {loading ? (
                <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">Loading messages…</p>
              ) : inbox.length === 0 ? (
                <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">
                  No messages yet. Messages sent to you will appear here.
                </p>
              ) : (
                <div>
                  {inbox.map((message) => (
                    <MessageRow
                      key={message.id}
                      message={message}
                      unread={!message.readAt}
                      onOpen={() => void openMessage(message)}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
            <TabsContent value="sent" className="mt-0">
              {sent.length === 0 ? (
                <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">You have not sent any messages yet.</p>
              ) : (
                <div>
                  {sent.map((message) => (
                    <MessageRow
                      key={message.id}
                      message={message}
                      unread={false}
                      onOpen={() => setSelected(message)}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </Card>

        <Card>
          <CardHeader className="border-b border-border">
            <CardTitle className="font-heading text-[16px] text-forest">New message</CardTitle>
            <CardDescription>Messages are delivered to the recipient&apos;s inbox.</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <ComposeForm admin={false} onSent={() => setReloadKey((key) => key + 1)} />
          </CardContent>
        </Card>
      </div>
      )}

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-forest">{selected?.subject || 'No subject'}</DialogTitle>
            <DialogDescription>
              {selected?.person.name} · {formatDistanceToNow(new Date(selected?.createdAt ?? Date.now()), { addSuffix: true })}
            </DialogDescription>
          </DialogHeader>
          <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-foreground">{selected?.body}</p>
          {selected && inbox.some((item) => item.id === selected.id) && (
            <div className="mt-2 space-y-2 border-t border-border pt-4">
              <Label htmlFor="reply-body">Reply</Label>
              <Textarea
                id="reply-body"
                rows={3}
                value={replyBody}
                onChange={(event) => {
                  setReplyBody(event.target.value);
                  setReplyTo(selected.person);
                }}
                placeholder={`Reply to ${selected.person.name}`}
              />
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  onClick={() => void sendReply()}
                  disabled={!replyBody.trim()}
                  className="bg-forest text-white hover:bg-forest-soft"
                >
                  <Send className="mr-2 h-4 w-4" /> Send reply
                </Button>
                {replyStatus && <p className="text-[12.5px] text-destructive">{replyStatus}</p>}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function AdminMessageLog() {
  const [data, setData] = useState<{ stats: AdminStats; messages: AdminMessage[] } | null>(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [selected, setSelected] = useState<AdminMessage | null>(null);
  const [status, setStatus] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/messages', { credentials: 'include' })
      .then(async (res) => {
        const payload = await res.json();
        if (!res.ok) throw new Error(payload.error ?? 'Message log could not be loaded');
        if (active) {
          setData({ stats: payload.stats, messages: Array.isArray(payload.messages) ? payload.messages : [] });
          setError('');
        }
      })
      .catch((err: Error) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function remove(id: string) {
    setStatus('');
    const res = await fetch(`/api/admin/messages?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    const payload = await res.json();
    if (!res.ok) {
      setStatus(payload.error ?? 'Message could not be removed');
      return;
    }
    setSelected(null);
    setReloadKey((key) => key + 1);
  }

  const stats = data?.stats;
  const cards = useMemo(
    () => [
      { label: 'Messages logged', value: stats?.total ?? 0, hint: 'All conversations on record' },
      { label: 'Unread', value: stats?.unread ?? 0, hint: 'Awaiting a recipient' },
      { label: 'Sent today', value: stats?.today ?? 0, hint: 'Since midnight' },
      { label: 'Senders', value: stats?.senders ?? 0, hint: 'Accounts that have written' },
    ],
    [stats],
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-deep">Communication</p>
        <h1 className="mt-1.5 font-heading text-[26px] font-semibold leading-tight tracking-tight text-forest sm:text-[30px]">
          Message log
        </h1>
        <p className="mt-1.5 max-w-2xl text-[13px] text-muted-foreground">
          Every message sent through the portal, with removal for messages that should not remain on record.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-[13px] text-destructive">
          {error}
        </div>
      )}
      {status && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-[13px] text-destructive">
          {status}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-lg border border-border bg-card p-4">
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{card.label}</p>
            <p className="mt-1.5 font-heading text-2xl font-semibold text-forest">{card.value}</p>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">{card.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border">
            <CardTitle className="font-heading text-[16px] text-forest">Recent messages</CardTitle>
            <CardDescription>The 200 most recent messages across the school.</CardDescription>
          </CardHeader>
          <div className="max-h-[32rem] overflow-auto">
            {(data?.messages ?? []).map((message) => (
              <button
                key={message.id}
                type="button"
                onClick={() => setSelected(message)}
                className="flex w-full items-start gap-3 border-b border-border px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-muted/50"
              >
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
                    <span className="font-semibold text-forest">{message.sender.name}</span>
                    <span className="text-muted-foreground">to</span>
                    <span className="font-medium text-forest">{message.recipient.name}</span>
                    <span className="ml-auto text-[11px] text-muted-foreground">
                      {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-[12.5px] font-medium">{message.subject || 'No subject'}</span>
                  <span className="line-clamp-1 block text-[12px] text-muted-foreground">{message.body}</span>
                </span>
              </button>
            ))}
            {data && data.messages.length === 0 && (
              <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">No messages have been sent yet.</p>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader className="border-b border-border">
            <CardTitle className="font-heading text-[16px] text-forest">Send a message</CardTitle>
            <CardDescription>Write to one person, or broadcast to a group.</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <ComposeForm admin onSent={() => setReloadKey((key) => key + 1)} />
          </CardContent>
        </Card>
      </div>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-forest">{selected?.subject || 'No subject'}</DialogTitle>
            <DialogDescription>
              {selected?.sender.name} → {selected?.recipient.name} ·{' '}
              {selected ? formatDistanceToNow(new Date(selected.createdAt), { addSuffix: true }) : ''}
            </DialogDescription>
          </DialogHeader>
          <p className="whitespace-pre-wrap text-[13px] leading-relaxed">{selected?.body}</p>
          <div className="flex justify-end border-t border-border pt-4">
            <Button
              type="button"
              variant="destructive"
              onClick={() => selected && void remove(selected.id)}
            >
              <Trash2 className="mr-2 h-4 w-4" /> Remove from log
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
