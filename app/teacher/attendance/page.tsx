'use client';

import { useCallback, useEffect, useState } from 'react';
import { Calendar, Download, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { readJson } from '@/lib/api-json';

type Student = {
  id: string;
  name: string;
  admissionNumber: string;
  status: string | null;
  remarks: string;
};

const STATUS_OPTIONS = [
  { value: 'present', label: 'Present' },
  { value: 'absent', label: 'Absent' },
  { value: 'late', label: 'Late' },
  { value: 'excused', label: 'Excused' },
];

export default function TeacherAttendancePage() {
  const [classes, setClasses] = useState<string[]>([]);
  const [classLevel, setClassLevel] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setStatus('');
    try {
      const params = new URLSearchParams({ date });
      if (classLevel) params.set('classLevel', classLevel);
      const res = await fetch(`/api/teacher/attendance?${params.toString()}`, { credentials: 'include' });
      const { data, error: replyError } = await readJson(res);
      if (replyError) {
        setStatus(replyError);
        return;
      }
      setClasses(Array.isArray(data.classes) ? data.classes : []);
      setClassLevel(data.classLevel ?? '');
      setStudents(Array.isArray(data.students) ? data.students : []);
    } finally {
      setLoading(false);
    }
  }, [classLevel, date]);

  useEffect(() => {
    void load();
  }, [load]);

  function setStudentStatus(id: string, next: string) {
    setStudents((current) => current.map((student) => (student.id === id ? { ...student, status: next } : student)));
  }

  async function save() {
    setSaving(true);
    setStatus('');
    try {
      const res = await fetch('/api/teacher/attendance', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classLevel,
          date,
          records: students
            .filter((student) => student.status)
            .map((student) => ({ studentId: student.id, status: student.status, remarks: student.remarks })),
        }),
      });
      const { data, error: replyError } = await readJson(res);
      setStatus(replyError ?? `Saved attendance for ${data.saved} students.`);
      if (!replyError) await load();
    } finally {
      setSaving(false);
    }
  }

  const marked = students.filter((student) => student.status).length;

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-deep">Teacher portal</p>
        <h1 className="mt-1.5 font-heading text-[26px] font-semibold leading-tight tracking-tight text-forest sm:text-[30px]">
          Attendance
        </h1>
        <p className="mt-1.5 text-[13px] text-muted-foreground">
          Mark the register for a class you teach. Records save against the student and the date.
        </p>
      </div>

      <Card>
        <CardHeader className="border-b border-border">
          <CardTitle className="font-heading text-[16px] text-forest">Register</CardTitle>
          <CardDescription>Choose a class and date, then mark each student.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="attendance-class">Class</Label>
              <Select
                value={classLevel}
                onValueChange={(value) => {
                  setClassLevel(value);
                  setStudents([]);
                }}
              >
                <SelectTrigger id="attendance-class" className="w-48">
                  <SelectValue placeholder="Choose class" />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((item) => (
                    <SelectItem key={item} value={item}>{item}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="attendance-date">Date</Label>
              <Input
                id="attendance-date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="w-44"
              />
            </div>
            <Button type="button" variant="outline" onClick={() => void load()} disabled={loading}>
              <Calendar className="mr-2 h-4 w-4" /> Load register
            </Button>
            <Button type="button" variant="outline" asChild>
              <a href={`/api/teacher/attendance?classLevel=${encodeURIComponent(classLevel)}&format=csv`}>
                <Download className="mr-2 h-4 w-4" /> Export 30 days
              </a>
            </Button>
          </div>

          {status && <p className="text-[12.5px] text-muted-foreground">{status}</p>}

          {classes.length === 0 && !loading ? (
            <p className="py-6 text-center text-[13px] text-muted-foreground">
              You have no class assignments yet. Ask the school office to assign your subjects.
            </p>
          ) : students.length === 0 && !loading ? (
            <p className="py-6 text-center text-[13px] text-muted-foreground">No active students in this class.</p>
          ) : (
            <>
              <div className="overflow-x-auto rounded-md border border-border">
                <table className="w-full text-[12.5px]">
                  <thead className="bg-muted/60 text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-medium">Admission</th>
                      <th className="px-3 py-2 font-medium">Student</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2 font-medium">Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student) => (
                      <tr key={student.id} className="border-t border-border">
                        <td className="px-3 py-2 font-mono text-[11.5px] text-muted-foreground">{student.admissionNumber}</td>
                        <td className="px-3 py-2 font-medium text-forest">{student.name}</td>
                        <td className="px-3 py-2">
                          <Select value={student.status ?? undefined} onValueChange={(value) => setStudentStatus(student.id, value)}>
                            <SelectTrigger className="h-8 w-32">
                              <SelectValue placeholder="Not marked" />
                            </SelectTrigger>
                            <SelectContent>
                              {STATUS_OPTIONS.map((option) => (
                                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="px-3 py-2">
                          <Input
                            value={student.remarks}
                            onChange={(event) =>
                              setStudents((current) =>
                                current.map((item) => (item.id === student.id ? { ...item, remarks: event.target.value } : item)),
                              )
                            }
                            placeholder="Optional"
                            className="h-8"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[12px] text-muted-foreground">
                  {marked} of {students.length} students marked
                </p>
                <Button
                  type="button"
                  onClick={() => void save()}
                  disabled={saving || marked === 0 || !classLevel}
                  className="bg-forest text-white hover:bg-forest-soft"
                >
                  <Save className="mr-2 h-4 w-4" /> {saving ? 'Saving…' : 'Save register'}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
