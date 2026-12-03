'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Plus, Download, Edit, Trash2, Eye } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AddTeacherModal } from '@/components/admin/add-teacher-modal';

type ApiTeacher = {
  id: string;
  staffId: string;
  name: string;
  email: string;
  phone: string;
  subjects: string[];
  classes: string[];
  homeroomClass: string;
  subjectClassAssignments: { subject: string; classLevel: string }[];
  status: string;
};

type SubjectOption = { id: string; name: string };

function formatTeacherStatus(status: string) {
  return status.replace(/_/g, ' ');
}

export default function AdminTeachersPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [detailTeacher, setDetailTeacher] = useState<ApiTeacher | null>(null);
  const [editTeacher, setEditTeacher] = useState<ApiTeacher | null>(null);
  const [deleteTeacher, setDeleteTeacher] = useState<ApiTeacher | null>(null);
  const [transferDialogOpen, setTransferDialogOpen] = useState(false);
  const [transferSubject, setTransferSubject] = useState('');
  const [transferFromId, setTransferFromId] = useState('');
  const [transferToId, setTransferToId] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [teachers, setTeachers] = useState<ApiTeacher[]>([]);
  const [subjectOptions, setSubjectOptions] = useState<SubjectOption[]>([]);
  const [classOptions, setClassOptions] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const teachersWithTransferSubject = teachers.filter((teacher) => teacher.subjects.includes(transferSubject));
  const transferSource = teachers.find((teacher) => teacher.id === transferFromId);
  const transferTarget = teachers.find((teacher) => teacher.id === transferToId);

  const filteredTeachers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter((teacher) => {
      return (
        teacher.staffId.toLowerCase().includes(q) ||
        teacher.name.toLowerCase().includes(q) ||
        teacher.email.toLowerCase().includes(q) ||
        teacher.phone.toLowerCase().includes(q) ||
        teacher.status.toLowerCase().includes(q) ||
        teacher.subjects.some((s) => s.toLowerCase().includes(q)) ||
        teacher.classes.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [teachers, searchTerm]);

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/teachers', { credentials: 'include' });
      if (res.status === 401 || res.status === 403) {
        setError('You do not have access to this list.');
        setTeachers([]);
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load teachers');
      setTeachers(data.teachers ?? []);
      setSubjectOptions(data.subjects ?? []);
      setClassOptions(data.classes ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load teachers');
      setTeachers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTeachers();
  }, [loadTeachers]);

  async function handleSaveEdit() {
    if (!editTeacher) return;
    setActionLoading(true);
    setActionError(null);
    try {
      const [firstName, ...rest] = editTeacher.name.trim().split(/\s+/);
      const lastName = rest.join(' ') || '-';
      const res = await fetch('/api/admin/teachers', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editTeacher.id,
          firstName,
          lastName,
          phone: editTeacher.phone === '—' ? '' : editTeacher.phone,
          homeroomClass: editTeacher.homeroomClass,
          status: editTeacher.status,
          subjectClassAssignments: editTeacher.subjectClassAssignments,
          transferSubjectClassAssignments: editTeacher.subjectClassAssignments.filter((assignment) =>
            !teachers.find((teacher) => teacher.id === editTeacher.id)?.subjectClassAssignments.some((current) =>
              current.subject.toLowerCase() === assignment.subject.toLowerCase() && current.classLevel.toLowerCase() === assignment.classLevel.toLowerCase(),
            ),
          ),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update teacher');
      setEditTeacher(null);
      await loadTeachers();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Failed to update teacher');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleTransferSubject() {
    if (!transferSource || !transferTarget || !transferSubject) return;
    setActionLoading(true);
    setActionError(null);
    try {
      const sourceAssignments = transferSource.subjectClassAssignments.filter((assignment) => assignment.subject === transferSubject);
      const assignmentKeys = new Set(transferTarget.subjectClassAssignments.map((assignment) => `${assignment.subject.toLowerCase()}|${assignment.classLevel.toLowerCase()}`));
      const mergedAssignments = [
        ...transferTarget.subjectClassAssignments,
        ...sourceAssignments.filter((assignment) => !assignmentKeys.has(`${assignment.subject.toLowerCase()}|${assignment.classLevel.toLowerCase()}`)),
      ];
      const nameParts = transferTarget.name.trim().split(" ").filter(Boolean);
      const firstName = nameParts.shift() ?? "";
      const lastName = nameParts.join(" ") || "-";
      const res = await fetch('/api/admin/teachers', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: transferTarget.id,
          firstName,
          lastName,
          phone: transferTarget.phone === '—' ? '' : transferTarget.phone,
          homeroomClass: transferTarget.homeroomClass,
          status: transferTarget.status,
          subjectClassAssignments: mergedAssignments,
          transferSubjectClassAssignments: sourceAssignments,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reassign subject');
      setTransferDialogOpen(false);
      setTransferSubject('');
      setTransferFromId('');
      setTransferToId('');
      await loadTeachers();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Failed to reassign subject');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDeleteTeacher() {
    if (!deleteTeacher) return;
    setActionLoading(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/teachers?id=${encodeURIComponent(deleteTeacher.id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete teacher');
      setDeleteTeacher(null);
      await loadTeachers();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Failed to delete teacher');
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <Dialog open={transferDialogOpen} onOpenChange={(open) => {
        setTransferDialogOpen(open);
        if (!open) setActionError(null);
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reassign a subject</DialogTitle>
            <DialogDescription>Move every class assignment for a subject from one teacher to another. The former teacher will lose access to those assignments.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Select value={transferSubject} onValueChange={(subject) => {
              setTransferSubject(subject);
              const owners = teachers.filter((teacher) => teacher.subjects.includes(subject));
              setTransferFromId(owners[0]?.id ?? '');
              setTransferToId(teachers.find((teacher) => teacher.id !== owners[0]?.id)?.id ?? '');
              setActionError(null);
            }} disabled={actionLoading}>
              <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
              <SelectContent>
                {[...new Set(teachers.flatMap((teacher) => teacher.subjects))].sort().map((subject) => <SelectItem key={subject} value={subject}>{subject}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={transferFromId} onValueChange={(id) => {
              setTransferFromId(id);
              if (id === transferToId) setTransferToId(teachers.find((teacher) => teacher.id !== id)?.id ?? '');
            }} disabled={actionLoading || !transferSubject}>
              <SelectTrigger><SelectValue placeholder="Current teacher" /></SelectTrigger>
              <SelectContent>
                {teachersWithTransferSubject.map((teacher) => <SelectItem key={teacher.id} value={teacher.id}>{teacher.name} · {teacher.staffId}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={transferToId} onValueChange={setTransferToId} disabled={actionLoading || !transferFromId}>
              <SelectTrigger><SelectValue placeholder="New teacher" /></SelectTrigger>
              <SelectContent>
                {teachers.filter((teacher) => teacher.id !== transferFromId).map((teacher) => <SelectItem key={teacher.id} value={teacher.id}>{teacher.name} · {teacher.staffId}</SelectItem>)}
              </SelectContent>
            </Select>
            {transferSource && transferSubject ? (
              <p className="text-xs text-muted-foreground">{transferSource.subjectClassAssignments.filter((assignment) => assignment.subject === transferSubject).length} class assignment(s) will move with {transferSubject}.</p>
            ) : null}
            {actionError ? <p className="text-sm text-destructive">{actionError}</p> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setTransferDialogOpen(false)} disabled={actionLoading}>Cancel</Button>
            <Button type="button" onClick={() => void handleTransferSubject()} disabled={actionLoading || !transferSource || !transferTarget || transferSource.id === transferTarget.id || !transferSource.subjectClassAssignments.some((assignment) => assignment.subject === transferSubject)}>{actionLoading ? 'Reassigning…' : 'Reassign subject'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AddTeacherModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onTeacherAdded={() => {
          void loadTeachers();
        }}
      />

      <Dialog open={detailTeacher !== null} onOpenChange={(o) => !o && setDetailTeacher(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Teacher details</DialogTitle>
            <DialogDescription>Staff ID {detailTeacher?.staffId}</DialogDescription>
          </DialogHeader>
          {detailTeacher ? (
            <dl className="grid gap-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Name</dt>
                <dd className="font-medium">{detailTeacher.name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Email</dt>
                <dd className="break-all">{detailTeacher.email}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Phone</dt>
                <dd>{detailTeacher.phone || '—'}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Subjects</dt>
                <dd className="mt-1 flex flex-wrap gap-1">
                  {detailTeacher.subjects.length === 0 ? (
                    <span>—</span>
                  ) : (
                    detailTeacher.subjects.map((s) => (
                      <Badge key={s} variant="secondary" className="text-xs">
                        {s}
                      </Badge>
                    ))
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Classes</dt>
                <dd className="mt-1 flex flex-wrap gap-1">
                  {detailTeacher.classes.length === 0 ? (
                    <span>—</span>
                  ) : (
                    detailTeacher.classes.map((c) => (
                      <Badge key={c} variant="outline" className="text-xs">
                        {c}
                      </Badge>
                    ))
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Status</dt>
                <dd className="capitalize">{formatTeacherStatus(detailTeacher.status)}</dd>
              </div>
            </dl>
          ) : null}
          <DialogFooter>
            <Button type="button" onClick={() => setDetailTeacher(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editTeacher !== null} onOpenChange={(o) => !o && setEditTeacher(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit teacher</DialogTitle>
            <DialogDescription>Update teacher details and manage the subjects assigned to each class.</DialogDescription>
          </DialogHeader>
          {editTeacher ? (
            <div className="space-y-3">
              <Input
                value={editTeacher.name}
                onChange={(e) => setEditTeacher({ ...editTeacher, name: e.target.value })}
                placeholder="Teacher name"
                disabled={actionLoading}
              />
              <Input
                value={editTeacher.phone === '—' ? '' : editTeacher.phone}
                onChange={(e) => setEditTeacher({ ...editTeacher, phone: e.target.value })}
                placeholder="Phone number"
                disabled={actionLoading}
              />
              <Input
                value={editTeacher.homeroomClass}
                onChange={(e) => setEditTeacher({ ...editTeacher, homeroomClass: e.target.value })}
                placeholder="Homeroom class (optional)"
                disabled={actionLoading}
              />
              <div className="space-y-2 border-t pt-3">
                <div>
                  <h3 className="text-sm font-medium">Subject assignments</h3>
                  <p className="text-xs text-muted-foreground">Assign subjects by class. Saving transfers any matching class/subject assignment from another teacher.</p>
                </div>
                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {editTeacher.subjectClassAssignments.map((assignment, index) => (
                    <div key={`${assignment.subject}-${assignment.classLevel}-${index}`} className="flex gap-2">
                      <Select
                        value={assignment.subject}
                        onValueChange={(value) => setEditTeacher({
                          ...editTeacher,
                          subjectClassAssignments: editTeacher.subjectClassAssignments.map((item, itemIndex) => itemIndex === index ? { ...item, subject: value } : item),
                        })}
                        disabled={actionLoading}
                      >
                        <SelectTrigger className="min-w-0 flex-1"><SelectValue placeholder="Subject" /></SelectTrigger>
                        <SelectContent>
                          {subjectOptions.map((subject) => <SelectItem key={subject.id} value={subject.name}>{subject.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Select
                        value={assignment.classLevel}
                        onValueChange={(value) => setEditTeacher({
                          ...editTeacher,
                          subjectClassAssignments: editTeacher.subjectClassAssignments.map((item, itemIndex) => itemIndex === index ? { ...item, classLevel: value } : item),
                        })}
                        disabled={actionLoading}
                      >
                        <SelectTrigger className="min-w-0 flex-1"><SelectValue placeholder="Class" /></SelectTrigger>
                        <SelectContent>
                          {classOptions.map((classLevel) => <SelectItem key={classLevel} value={classLevel}>{classLevel}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        aria-label={`Remove ${assignment.subject} from ${assignment.classLevel}`}
                        onClick={() => setEditTeacher({
                          ...editTeacher,
                          subjectClassAssignments: editTeacher.subjectClassAssignments.filter((_, itemIndex) => itemIndex !== index),
                        })}
                        disabled={actionLoading}
                      ><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  ))}
                  {editTeacher.subjectClassAssignments.length === 0 ? <p className="text-sm text-muted-foreground">No subjects assigned.</p> : null}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={actionLoading || subjectOptions.length === 0 || classOptions.length === 0}
                  onClick={() => setEditTeacher({
                    ...editTeacher,
                    subjectClassAssignments: [...editTeacher.subjectClassAssignments, { subject: subjectOptions[0]!.name, classLevel: classOptions[0]! }],
                  })}
                ><Plus className="mr-2 h-4 w-4" />Add subject assignment</Button>
              </div>
              <Select
                value={editTeacher.status}
                onValueChange={(value) => setEditTeacher({ ...editTeacher, status: value })}
                disabled={actionLoading}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">active</SelectItem>
                  <SelectItem value="on_leave">on leave</SelectItem>
                  <SelectItem value="terminated">terminated</SelectItem>
                </SelectContent>
              </Select>
              {actionError ? <p className="text-sm text-destructive">{actionError}</p> : null}
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEditTeacher(null)} disabled={actionLoading}>
              Cancel
            </Button>
            <Button type="button" onClick={() => void handleSaveEdit()} disabled={actionLoading}>
              {actionLoading ? 'Saving…' : 'Save changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteTeacher !== null} onOpenChange={(o) => !o && setDeleteTeacher(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete teacher</DialogTitle>
            <DialogDescription>
              This removes the teacher account permanently. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm">
            Delete <span className="font-semibold">{deleteTeacher?.name}</span> (
            <span className="font-mono">{deleteTeacher?.staffId}</span>)?
          </p>
          {actionError ? <p className="text-sm text-destructive">{actionError}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTeacher(null)} disabled={actionLoading}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={() => void handleDeleteTeacher()} disabled={actionLoading}>
              {actionLoading ? 'Deleting…' : 'Delete teacher'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="flex flex-col gap-4 border-b border-border pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-deep">People</p>
          <h1 className="mt-1.5 font-heading text-[26px] font-semibold leading-tight tracking-tight text-forest sm:text-[30px]">
            Teachers
          </h1>
          <p className="mt-1.5 max-w-2xl text-[13px] text-muted-foreground">
            Staff records, homeroom assignments and the subjects each teacher carries.
          </p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={() => {
            setActionError(null);
            setTransferSubject('');
            setTransferFromId('');
            setTransferToId('');
            setTransferDialogOpen(true);
          }}>
            Reassign subject
          </Button>
          <Button variant="outline" asChild>
            <a href="/api/admin/teachers?format=csv">
              <Download className="mr-2 h-4 w-4" />
              Export
            </a>
          </Button>
          <Button type="button" onClick={() => setModalOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Teacher
          </Button>
        </div>
      </div>

      {error && (
        <p className="rounded-md border border-destructive/50 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>All Teachers</CardTitle>
              <CardDescription>View and manage teacher records (live data)</CardDescription>
            </div>
            <div className="relative w-full md:w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search staff, name, subject, class…"
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            {loading ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Loading teachers…</p>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="px-4 py-3 text-left text-sm font-medium">Staff ID</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Name</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Email</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Phone</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Subjects</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Classes</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Status</th>
                    <th className="px-4 py-3 text-right text-sm font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTeachers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-sm text-muted-foreground">
                        No teachers match your search.
                      </td>
                    </tr>
                  ) : (
                    filteredTeachers.map((teacher) => (
                      <tr key={teacher.id} className="border-b">
                        <td className="px-4 py-3 text-sm font-medium">{teacher.staffId}</td>
                        <td className="px-4 py-3 text-sm">{teacher.name}</td>
                        <td className="px-4 py-3 text-sm">{teacher.email}</td>
                        <td className="px-4 py-3 text-sm">{teacher.phone}</td>
                        <td className="px-4 py-3 text-sm">
                          <div className="flex flex-wrap gap-1">
                            {teacher.subjects.length === 0 ? (
                              <span className="text-xs text-muted-foreground">—</span>
                            ) : (
                              teacher.subjects.map((subject) => (
                                <Badge key={subject} variant="secondary" className="text-xs">
                                  {subject}
                                </Badge>
                              ))
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <div className="flex flex-wrap gap-1">
                            {teacher.classes.length === 0 ? (
                              <span className="text-xs text-muted-foreground">—</span>
                            ) : (
                              <>
                                {teacher.classes.slice(0, 2).map((cls) => (
                                  <Badge key={cls} variant="outline" className="text-xs">
                                    {cls}
                                  </Badge>
                                ))}
                                {teacher.classes.length > 2 && (
                                  <Badge variant="outline" className="text-xs">
                                    +{teacher.classes.length - 2}
                                  </Badge>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <Badge variant={teacher.status === 'active' ? 'default' : 'secondary'}>
                            {formatTeacherStatus(teacher.status)}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-2">
                            <Button type="button" size="sm" variant="outline" onClick={() => setDetailTeacher(teacher)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setActionError(null);
                                setEditTeacher({ ...teacher, subjectClassAssignments: [...teacher.subjectClassAssignments] });
                              }}
                            >
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              onClick={() => {
                                setActionError(null);
                                setDeleteTeacher(teacher);
                              }}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
