'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import { ArrowDownToLine, ArrowUpFromLine, FileSpreadsheet, History, RefreshCw, UsersRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type Student = { id: string; admissionNumber: string; name: string; classLabel: string; status: string };
type ImportRow = { firstName: string; lastName: string; dateOfBirth: string; classAssigned: string; parentGuardianName: string; parentPhone: string; parentEmail: string; gender: string; address: string; medicalInfo: string };
type PreviewRow = { row: number; errors: string[] };
type ImportedStudent = { admissionNumber: string; email: string; defaultPassword: string };
type HistoryRow = { id: string; at: string; type: string; action: string; actor: string; entity: string; admissionNumber: string; detail: string };

const importFields = ['firstName', 'lastName', 'dateOfBirth', 'classAssigned', 'parentGuardianName', 'parentPhone', 'parentEmail', 'gender', 'address', 'medicalInfo'] as const;
const aliases: Record<string, keyof ImportRow> = {
  firstname: 'firstName', 'first name': 'firstName', lastname: 'lastName', 'last name': 'lastName',
  dateofbirth: 'dateOfBirth', 'date of birth': 'dateOfBirth', dob: 'dateOfBirth', classassigned: 'classAssigned', class: 'classAssigned',
  parentguardianname: 'parentGuardianName', 'parent / guardian name': 'parentGuardianName', 'parent name': 'parentGuardianName',
  parentphone: 'parentPhone', 'parent phone': 'parentPhone', phone: 'parentPhone', parentemail: 'parentEmail', 'parent email': 'parentEmail', email: 'parentEmail',
  gender: 'gender', address: 'address', medicalinfo: 'medicalInfo', 'medical information': 'medicalInfo',
};

function parseCsv(text: string): string[][] {
  const records: string[][] = [];
  let record: string[] = []; let cell = ''; let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted && char === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) { record.push(cell); cell = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      record.push(cell); records.push(record); record = []; cell = '';
    } else cell += char;
  }
  if (cell || record.length) { record.push(cell); records.push(record); }
  return records;
}

function toImportRows(raw: string[][]): ImportRow[] {
  if (raw.length < 2) return [];
  const headers = raw[0].map((cell) => aliases[String(cell ?? '').replace(/^\uFEFF/, '').trim().toLowerCase().replace(/\s+/g, ' ')]);
  return raw.slice(1).filter((line) => line.some((cell) => String(cell ?? '').trim())).map((line) => {
    const output = Object.fromEntries(importFields.map((key) => [key, ''])) as ImportRow;
    line.forEach((cell, index) => { const key = headers[index]; if (key) output[key] = String(cell ?? '').trim(); });
    return output;
  });
}

export default function StudentOperationsPage() {
  const [classes, setClasses] = useState<string[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [actions, setActions] = useState<Record<string, 'promote' | 'demote' | 'repeat'>>({});
  const [promotionPreview, setPromotionPreview] = useState<Array<{ id: string; admissionNumber: string; name: string; currentClass: string; nextClass: string; action: string }>>([]);
  const [fileName, setFileName] = useState('');
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [importPreview, setImportPreview] = useState<{ total: number; valid: number; invalidRows: PreviewRow[] } | null>(null);
  const [importedStudents, setImportedStudents] = useState<ImportedStudent[]>([]);
  const [historyRows, setHistoryRows] = useState<HistoryRow[]>([]);
  const [historyPage, setHistoryPage] = useState(0);
  const [historyMore, setHistoryMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const activeStudents = useMemo(() => students.filter((s) => s.status === 'active' && (!selectedClass || s.classLabel === selectedClass)), [students, selectedClass]);

  const jsonRequest = useCallback(async (url: string, init?: RequestInit) => {
    const response = await fetch(url, { credentials: 'include', ...init });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
    return data;
  }, []);

  const loadBase = useCallback(async () => {
    try {
      const [classData, studentData] = await Promise.all([jsonRequest('/api/admin/classes'), jsonRequest('/api/admin/students')]);
      setClasses(classData.classes ?? []);
      setStudents(studentData.students ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load student records'); }
  }, [jsonRequest]);

  useEffect(() => { void loadBase(); }, [loadBase]);

  async function chooseFile(file?: File) {
    setFileName(file?.name ?? ''); setImportRows([]); setImportPreview(null); setImportedStudents([]); setError(''); setMessage('');
    if (!file) return;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('Import files are limited to 5 MB.');
      let rows: ImportRow[];
      if (file.name.toLowerCase().endsWith('.csv')) {
        rows = toImportRows(parseCsv(await file.text()));
      } else {
        const form = new FormData(); form.set('file', file); form.set('mode', 'preview');
        setLoading(true);
        const preview = await jsonRequest('/api/admin/students/import', { method: 'POST', body: form });
        rows = preview.rows;
        setImportPreview({ total: preview.total, valid: preview.valid, invalidRows: preview.invalidRows });
      }
      if (!rows.length) throw new Error('The selected file has no student rows.');
      if (rows.length > 100) throw new Error('Import is limited to 100 students per batch.');
      setImportRows(rows);
      if (file.name.toLowerCase().endsWith('.csv')) {
        setLoading(true);
        const preview = await jsonRequest('/api/admin/students/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'preview', rows }) });
        setImportPreview(preview);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not read this file'); }
    finally { setLoading(false); }
  }

  async function applyImport() {
    if (!importRows.length || !importPreview || importPreview.invalidRows.length) return;
    setLoading(true); setError(''); setMessage('');
    try {
      const result = await jsonRequest('/api/admin/students/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'import', rows: importRows }) });
      setImportedStudents(result.students ?? []);
      setMessage(`${result.imported} student records imported. Copy the generated login details now; they will not be shown again here.`);
      setImportRows([]); setImportPreview(null); setFileName(''); await loadBase();
    } catch (e) { setError(e instanceof Error ? e.message : 'Import failed'); }
    finally { setLoading(false); }
  }

  function toggleStudent(id: string, checked: boolean) {
    setSelectedIds((ids) => checked ? [...ids, id] : ids.filter((value) => value !== id));
    setActions((value) => ({ ...value, [id]: value[id] ?? 'promote' }));
    setPromotionPreview([]);
  }

  async function previewPromotion() {
    if (!selectedIds.length) return;
    setLoading(true); setError(''); setMessage('');
    try {
      const result = await jsonRequest('/api/admin/students/promotion', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'preview', classLevel: selectedClass, decisions: selectedIds.map((id) => ({ id, action: actions[id] ?? 'promote' })) }) });
      setPromotionPreview(result.rows ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not prepare promotion preview'); }
    finally { setLoading(false); }
  }

  async function applyPromotion() {
    if (!promotionPreview.length) return;
    setLoading(true); setError(''); setMessage('');
    try {
      const result = await jsonRequest('/api/admin/students/promotion', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'apply', classLevel: selectedClass, decisions: promotionPreview.map((row) => ({ id: row.id, action: row.action, expectedClass: row.currentClass })) }) });
      setMessage(`${result.updated} student class decisions saved with history.`);
      setSelectedIds([]); setPromotionPreview([]); await loadBase();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not apply class decisions'); }
    finally { setLoading(false); }
  }

  async function loadHistory(page = 1, append = false) {
    setLoading(true); setError('');
    try {
      const result = await jsonRequest(`/api/admin/students/history?page=${page}`);
      setHistoryRows((current) => append ? [...current, ...result.rows] : result.rows);
      setHistoryPage(page); setHistoryMore(Boolean(result.hasMore));
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load history'); }
    finally { setLoading(false); }
  }

  return (
    <div className="space-y-6">
      <header className="border-b border-border pb-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-deep">Student records</p>
        <h1 className="mt-1.5 font-heading text-3xl font-semibold text-forest">Student operations</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">Review bulk changes before saving them. Every applied operation is recorded for traceability.</p>
      </header>
      {error && <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</p>}
      {message && <p role="status" className="rounded-md border border-emerald-700/20 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{message}</p>}

      <Tabs defaultValue="import" className="space-y-5">
        <TabsList className="grid h-auto w-full grid-cols-3">
          <TabsTrigger value="import" className="gap-2"><FileSpreadsheet className="h-4 w-4" />Import</TabsTrigger>
          <TabsTrigger value="promotion" className="gap-2"><UsersRound className="h-4 w-4" />Class decisions</TabsTrigger>
          <TabsTrigger value="history" className="gap-2" onClick={() => { if (!historyRows.length) void loadHistory(1); }}><History className="h-4 w-4" />History</TabsTrigger>
        </TabsList>

        <TabsContent value="import" className="space-y-5">
          <Card>
            <CardHeader><CardTitle>Import students</CardTitle><CardDescription>Choose a CSV or Excel workbook with the student details below. The preview validates every row before any account is created.</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <Input aria-label="Student import file" type="file" accept=".csv,.xlsx" onChange={(event) => void chooseFile(event.target.files?.[0])} className="max-w-md" />
                <Button variant="outline" onClick={() => { window.location.href = '/api/admin/students/import'; }}><ArrowDownToLine className="mr-2 h-4 w-4" />Download template</Button>
              </div>
              {fileName && <p className="text-sm text-muted-foreground">File: {fileName}</p>}
              <p className="text-xs text-muted-foreground">Required: firstName, lastName, dateOfBirth (YYYY-MM-DD), classAssigned, parentPhone and parentEmail. Optional: parentGuardianName, gender, address and medicalInfo. Up to 100 rows.</p>
              {importPreview && <div className="rounded-md border p-4 text-sm"><p className="font-medium">Preview: {importPreview.valid} valid of {importPreview.total} rows</p>{importPreview.invalidRows.length > 0 && <div className="mt-3 max-h-52 space-y-2 overflow-auto text-destructive">{importPreview.invalidRows.map((entry) => <p key={entry.row}>Row {entry.row}: {entry.errors.join('; ')}</p>)}</div>}</div>}
              <Button onClick={() => void applyImport()} disabled={loading || !importPreview || importPreview.valid !== importPreview.total || !importRows.length}><ArrowUpFromLine className="mr-2 h-4 w-4" />{loading ? 'Working…' : `Import ${importRows.length || ''} students`}</Button>
              {importedStudents.length > 0 && <div className="max-h-72 overflow-auto rounded-md border p-4"><p className="mb-2 text-sm font-medium">New account credentials — copy and share securely</p><table className="w-full text-xs"><thead><tr className="border-b text-left"><th className="p-2">Admission</th><th className="p-2">Email</th><th className="p-2">Temporary password</th></tr></thead><tbody>{importedStudents.map((student) => <tr key={student.admissionNumber} className="border-b"><td className="p-2 font-mono">{student.admissionNumber}</td><td className="p-2">{student.email}</td><td className="p-2 font-mono">{student.defaultPassword}</td></tr>)}</tbody></table></div>}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="promotion" className="space-y-5">
          <Card>
            <CardHeader><CardTitle>Promotion, demotion and repetition</CardTitle><CardDescription>Select active students, choose each outcome and review the proposed class changes before applying them.</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-3"><Select value={selectedClass} onValueChange={(value) => { setSelectedClass(value); setSelectedIds([]); setPromotionPreview([]); }}><SelectTrigger className="w-56"><SelectValue placeholder="Choose a class" /></SelectTrigger><SelectContent>{classes.map((cls) => <SelectItem key={cls} value={cls}>{cls}</SelectItem>)}</SelectContent></Select><Button variant="outline" onClick={() => void loadBase()}><RefreshCw className="mr-2 h-4 w-4" />Refresh list</Button></div>
              {!selectedClass ? <p className="py-4 text-sm text-muted-foreground">Choose a class to load its active students.</p> : <div className="max-h-[28rem] overflow-auto rounded-md border"><table className="w-full text-sm"><thead className="sticky top-0 bg-muted"><tr><th className="p-3 text-left">Select</th><th className="p-3 text-left">Student</th><th className="p-3 text-left">Admission</th><th className="p-3 text-left">Decision</th></tr></thead><tbody>{activeStudents.map((student) => <tr key={student.id} className="border-t"><td className="p-3"><Checkbox checked={selectedIds.includes(student.id)} onCheckedChange={(checked) => toggleStudent(student.id, checked === true)} aria-label={`Select ${student.name}`} /></td><td className="p-3">{student.name}</td><td className="p-3 font-mono text-xs">{student.admissionNumber}</td><td className="p-3"><Select value={actions[student.id] ?? 'promote'} onValueChange={(value: 'promote' | 'demote' | 'repeat') => { setActions((current) => ({ ...current, [student.id]: value })); setPromotionPreview([]); }} disabled={!selectedIds.includes(student.id)}><SelectTrigger className="w-36"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="promote">Promote</SelectItem><SelectItem value="demote">Demote</SelectItem><SelectItem value="repeat">Repeat</SelectItem></SelectContent></Select></td></tr>)}{activeStudents.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">No active students in this class.</td></tr>}</tbody></table></div>}
              <Button onClick={() => void previewPromotion()} disabled={loading || !selectedIds.length}>Preview {selectedIds.length} decisions</Button>
              {promotionPreview.length > 0 && <div className="space-y-3 rounded-md border p-4"><p className="font-medium">Review proposed changes</p><div className="max-h-60 overflow-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left"><th className="p-2">Student</th><th className="p-2">Current class</th><th className="p-2">New class / outcome</th><th className="p-2">Decision</th></tr></thead><tbody>{promotionPreview.map((row) => <tr key={row.id} className="border-b"><td className="p-2">{row.name} <span className="block text-xs text-muted-foreground">{row.admissionNumber}</span></td><td className="p-2">{row.currentClass}</td><td className="p-2">{row.nextClass}</td><td className="p-2 capitalize">{row.action}</td></tr>)}</tbody></table></div><Button onClick={() => void applyPromotion()} disabled={loading}>Apply reviewed decisions</Button></div>}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-5">
          <Card><CardHeader><CardTitle>Student and admin history</CardTitle><CardDescription>Recorded class decisions and student-record changes, newest first.</CardDescription></CardHeader><CardContent className="space-y-4"><Button variant="outline" onClick={() => void loadHistory(1)} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" />Refresh history</Button><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left"><th className="p-3">When</th><th className="p-3">Action</th><th className="p-3">Student / record</th><th className="p-3">Details</th><th className="p-3">By</th></tr></thead><tbody>{historyRows.map((row) => <tr key={row.id} className="border-b align-top"><td className="whitespace-nowrap p-3">{new Date(row.at).toLocaleString()}</td><td className="p-3">{row.action}</td><td className="p-3">{row.entity}<span className="block text-xs text-muted-foreground">{row.admissionNumber}</span></td><td className="max-w-md break-words p-3">{row.detail}</td><td className="p-3">{row.actor}</td></tr>)}{!historyRows.length && <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">Select History or refresh to load recorded changes.</td></tr>}</tbody></table></div>{historyMore && <Button variant="outline" disabled={loading} onClick={() => void loadHistory(historyPage + 1, true)}>Load more</Button>}</CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
