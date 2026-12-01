'use client';

import { useCallback, useEffect, useState } from 'react';
import { format } from 'date-fns';
import { CalendarClock, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';

type Subject = { id: string; name: string };
type Resource = {
  id: string;
  title: string;
  description: string;
  type: string;
  url: string;
  classLevel: string;
  subject: string;
  createdAt: string;
};
type Assignment = {
  id: string;
  title: string;
  instructions: string;
  classLevel: string;
  subject: string;
  dueDate: string;
};

const NO_SUBJECT = 'none';
const NO_CLASS = 'all';

export function AdminElearning() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState<'resource' | 'assignment' | null>(null);
  const [saving, setSaving] = useState(false);

  const [resourceForm, setResourceForm] = useState({ title: '', description: '', type: 'document', url: '', subjectId: NO_SUBJECT, classLevel: NO_CLASS });
  const [assignmentForm, setAssignmentForm] = useState({ title: '', instructions: '', subjectId: NO_SUBJECT, classLevel: NO_CLASS, dueDate: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/elearning', { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'E-learning content could not be loaded');
      setSubjects(Array.isArray(data.subjects) ? data.subjects : []);
      setResources(Array.isArray(data.resources) ? data.resources : []);
      setAssignments(Array.isArray(data.assignments) ? data.assignments : []);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'E-learning content could not be loaded');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveResource() {
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/admin/elearning', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'resource',
          ...resourceForm,
          subjectId: resourceForm.subjectId === NO_SUBJECT ? '' : resourceForm.subjectId,
          classLevel: resourceForm.classLevel === NO_CLASS ? '' : resourceForm.classLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Material could not be saved');
        return;
      }
      setDialog(null);
      setResourceForm({ title: '', description: '', type: 'document', url: '', subjectId: NO_SUBJECT, classLevel: NO_CLASS });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Material could not be saved');
    } finally {
      setSaving(false);
    }
  }

  async function saveAssignment() {
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/admin/elearning', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'assignment',
          ...assignmentForm,
          subjectId: assignmentForm.subjectId === NO_SUBJECT ? '' : assignmentForm.subjectId,
          classLevel: assignmentForm.classLevel === NO_CLASS ? '' : assignmentForm.classLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Assignment could not be saved');
        return;
      }
      setDialog(null);
      setAssignmentForm({ title: '', instructions: '', subjectId: NO_SUBJECT, classLevel: NO_CLASS, dueDate: '' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Assignment could not be saved');
    } finally {
      setSaving(false);
    }
  }

  async function remove(kind: 'resource' | 'assignment', id: string) {
    setError('');
    try {
      const res = await fetch(`/api/admin/elearning?kind=${kind}&id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Item could not be deleted');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Item could not be deleted');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-5">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-deep">Learning</p>
          <h1 className="mt-1.5 font-heading text-[26px] font-semibold leading-tight tracking-tight text-forest sm:text-[30px]">
            E-learning content
          </h1>
          <p className="mt-1.5 max-w-2xl text-[13px] text-muted-foreground">
            Publish study material and set assignments. Students see the items for their own class.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setDialog('assignment')}>
            <CalendarClock className="mr-2 h-4 w-4" /> New assignment
          </Button>
          <Button onClick={() => setDialog('resource')} className="bg-forest text-white hover:bg-forest-soft">
            <Plus className="mr-2 h-4 w-4" /> Add material
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-[13px] text-destructive">
          {error}
        </div>
      )}

      <Tabs defaultValue="resources">
        <TabsList>
          <TabsTrigger value="resources">Material ({resources.length})</TabsTrigger>
          <TabsTrigger value="assignments">Assignments ({assignments.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="resources" className="mt-4">
          <Card className="overflow-hidden">
            <CardHeader className="border-b border-border">
              <CardTitle className="font-heading text-[16px] text-forest">Published material</CardTitle>
              <CardDescription>{loading ? 'Loading…' : `${resources.length} items available to students`}</CardDescription>
            </CardHeader>
            {resources.length === 0 ? (
              <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">No material published yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {resources.map((resource) => (
                  <li key={resource.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-forest">{resource.title}</p>
                      <p className="truncate text-[11.5px] text-muted-foreground">
                        {[resource.subject || 'All subjects', resource.classLevel || 'All classes', resource.url].join(' · ')}
                      </p>
                    </div>
                    <Badge variant="outline" className="border-gold/40 bg-cream text-[10px] uppercase tracking-[0.12em] text-forest">
                      {resource.type}
                    </Badge>
                    <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => void remove('resource', resource.id)} aria-label={`Delete ${resource.title}`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="assignments" className="mt-4">
          <Card className="overflow-hidden">
            <CardHeader className="border-b border-border">
              <CardTitle className="font-heading text-[16px] text-forest">Assignments</CardTitle>
              <CardDescription>{loading ? 'Loading…' : `${assignments.length} assignments on record`}</CardDescription>
            </CardHeader>
            {assignments.length === 0 ? (
              <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">No assignments set yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {assignments.map((assignment) => (
                  <li key={assignment.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-forest">{assignment.title}</p>
                      <p className="truncate text-[11.5px] text-muted-foreground">
                        {[assignment.subject || 'All subjects', assignment.classLevel || 'All classes', `due ${format(new Date(assignment.dueDate), 'd MMM yyyy')}`].join(' · ')}
                      </p>
                    </div>
                    <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => void remove('assignment', assignment.id)} aria-label={`Delete ${assignment.title}`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={dialog === 'resource'} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-forest">Add study material</DialogTitle>
            <DialogDescription>Link to notes, a past-paper folder or a recorded lesson.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="resource-title">Title</Label>
              <Input id="resource-title" value={resourceForm.title} onChange={(event) => setResourceForm({ ...resourceForm, title: event.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="resource-url">Link</Label>
              <Input id="resource-url" value={resourceForm.url} onChange={(event) => setResourceForm({ ...resourceForm, url: event.target.value })} placeholder="https://…" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="resource-type">Type</Label>
                <Select value={resourceForm.type} onValueChange={(value) => setResourceForm({ ...resourceForm, type: value })}>
                  <SelectTrigger id="resource-type"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="document">Document</SelectItem>
                    <SelectItem value="video">Video</SelectItem>
                    <SelectItem value="link">Link</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="resource-subject">Subject</Label>
                <Select value={resourceForm.subjectId} onValueChange={(value) => setResourceForm({ ...resourceForm, subjectId: value })}>
                  <SelectTrigger id="resource-subject"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_SUBJECT}>All subjects</SelectItem>
                    {subjects.map((subject) => (
                      <SelectItem key={subject.id} value={subject.id}>{subject.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="resource-class">Class</Label>
              <Input id="resource-class" value={resourceForm.classLevel === NO_CLASS ? '' : resourceForm.classLevel} onChange={(event) => setResourceForm({ ...resourceForm, classLevel: event.target.value || NO_CLASS })} placeholder="Leave blank for all classes, or e.g. JSS 1A" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="resource-description">Description</Label>
              <Textarea id="resource-description" rows={2} value={resourceForm.description} onChange={(event) => setResourceForm({ ...resourceForm, description: event.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDialog(null)}>Cancel</Button>
            <Button type="button" onClick={() => void saveResource()} disabled={saving || !resourceForm.title.trim() || !resourceForm.url.trim()} className="bg-forest text-white hover:bg-forest-soft">
              {saving ? 'Saving…' : 'Publish material'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === 'assignment'} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-forest">New assignment</DialogTitle>
            <DialogDescription>Students in the chosen class see this with its due date.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="assignment-title">Title</Label>
              <Input id="assignment-title" value={assignmentForm.title} onChange={(event) => setAssignmentForm({ ...assignmentForm, title: event.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="assignment-instructions">Instructions</Label>
              <Textarea id="assignment-instructions" rows={4} value={assignmentForm.instructions} onChange={(event) => setAssignmentForm({ ...assignmentForm, instructions: event.target.value })} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="assignment-subject">Subject</Label>
                <Select value={assignmentForm.subjectId} onValueChange={(value) => setAssignmentForm({ ...assignmentForm, subjectId: value })}>
                  <SelectTrigger id="assignment-subject"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_SUBJECT}>All subjects</SelectItem>
                    {subjects.map((subject) => (
                      <SelectItem key={subject.id} value={subject.id}>{subject.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="assignment-due">Due date</Label>
                <Input id="assignment-due" type="date" value={assignmentForm.dueDate} onChange={(event) => setAssignmentForm({ ...assignmentForm, dueDate: event.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="assignment-class">Class</Label>
              <Input id="assignment-class" value={assignmentForm.classLevel === NO_CLASS ? '' : assignmentForm.classLevel} onChange={(event) => setAssignmentForm({ ...assignmentForm, classLevel: event.target.value || NO_CLASS })} placeholder="e.g. JSS 1A" />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDialog(null)}>Cancel</Button>
            <Button type="button" onClick={() => void saveAssignment()} disabled={saving || !assignmentForm.title.trim() || !assignmentForm.instructions.trim() || !assignmentForm.dueDate} className="bg-forest text-white hover:bg-forest-soft">
              {saving ? 'Saving…' : 'Set assignment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
