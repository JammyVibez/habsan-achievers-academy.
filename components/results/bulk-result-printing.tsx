'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertCircle,
  CheckCircle,
  Download,
  FileDown,
  Files,
  Loader,
  Printer,
  Search,
  SkipForward,
  X,
  XCircle,
} from 'lucide-react';
import { readJson } from '@/lib/api-json';
import { cn } from '@/lib/utils';
import {
  ResultPdfBuilder,
  buildCombinedPrintDocument,
  buildSingleResultPdf,
  downloadBlob,
  loadLogoDataUrl,
  openPrintWindow,
  safeFilePart,
  writePrintWindow,
  yieldToBrowser,
  type LogoReplacement,
} from '@/lib/bulk-print-pdf';

type StudentOption = {
  id: string;
  name: string;
  admissionNumber: string;
  classLevel: string;
  hasResults: boolean;
  resultCount: number;
};

type SessionOption = {
  id: string;
  sessionName: string;
  isCurrent?: boolean;
  terms: Array<{ id: string; termName: string; isCurrent?: boolean }>;
};

type ReadyCard = {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  className: string;
  html: string;
};

type ReportStatus = 'pending' | 'ready' | 'skipped' | 'failed';

type ReportRow = {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  className: string;
  status: ReportStatus;
  reason?: string;
  fileName?: string;
  pdfUrl?: string;
};

type JobMode = 'print' | 'combined-pdf' | 'individual-pdf';

type ProgressState = {
  done: number;
  total: number;
  label: string;
};

const BATCH_SIZE = 25;

/** Loads the logo from this page's own address, then swaps it in where the card HTML expects it. */
async function loadCardLogo(htmlLogoSrc: string, logoPath: string): Promise<LogoReplacement> {
  if (!htmlLogoSrc) return null;
  let fetchUrl = htmlLogoSrc;
  if (logoPath) {
    try {
      fetchUrl = new URL(logoPath, window.location.origin).toString();
    } catch {
      // Keep the server address if the browser cannot parse the path.
    }
  }
  const loaded = await loadLogoDataUrl(fetchUrl);
  return loaded ? { url: htmlLogoSrc, dataUrl: loaded.dataUrl } : null;
}

function statusLabel(status: ReportStatus) {
  switch (status) {
    case 'ready':
      return 'Generated';
    case 'skipped':
      return 'Skipped';
    case 'failed':
      return 'Failed';
    default:
      return 'Waiting';
  }
}

export function BulkResultPrinting() {
  const [metaLoading, setMetaLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [metaReady, setMetaReady] = useState(false);
  const [sessions, setSessions] = useState<SessionOption[]>([]);
  const [classes, setClasses] = useState<string[]>([]);
  const [sessionId, setSessionId] = useState('');
  const [termId, setTermId] = useState('');
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [selected, setSelected] = useState<Record<string, StudentOption>>({});

  const [busy, setBusy] = useState(false);
  const [activeMode, setActiveMode] = useState<JobMode | null>(null);
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [reportRows, setReportRows] = useState<ReportRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [printDoc, setPrintDoc] = useState<{ title: string; subtitle: string; html: string } | null>(null);
  const [combinedFile, setCombinedFile] = useState<{ url: string; fileName: string } | null>(null);

  const canceledRef = useRef(false);
  const jobCounterRef = useRef(0);
  const blobUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    return () => {
      for (const url of blobUrlsRef.current) URL.revokeObjectURL(url);
      blobUrlsRef.current = [];
    };
  }, []);

  // First load: filters, classes, sessions and the current term.
  useEffect(() => {
    let active = true;
    async function loadInitial() {
      setMetaLoading(true);
      try {
        const res = await fetch('/api/admin/results/bulk-print', { credentials: 'include', cache: 'no-store' });
        const { data, error: replyError } = await readJson(res);
        if (!active) return;
        if (replyError) {
          setError(replyError);
          return;
        }
        setSessions(Array.isArray(data.sessions) ? (data.sessions as SessionOption[]) : []);
        setClasses(Array.isArray(data.classes) ? (data.classes as string[]) : []);
        setStudents(Array.isArray(data.students) ? (data.students as StudentOption[]) : []);
        if (data.current?.sessionId) {
          setSessionId(String(data.current.sessionId));
          setTermId(String(data.current.termId ?? ''));
        } else if (Array.isArray(data.sessions) && data.sessions[0]) {
          const first = data.sessions[0] as SessionOption;
          setSessionId(first.id);
          const currentTerm = first.terms.find((term) => term.isCurrent) ?? first.terms[0];
          setTermId(currentTerm?.id ?? '');
        }
      } catch {
        if (active) setError('Could not load the bulk print page. Check your connection and try again.');
      } finally {
        if (active) {
          setMetaLoading(false);
          setMetaReady(true);
        }
      }
    }
    void loadInitial();
    return () => {
      active = false;
    };
  }, []);

  const loadStudents = useCallback(async () => {
    setStudentsLoading(true);
    try {
      const params = new URLSearchParams();
      if (sessionId) params.set('sessionId', sessionId);
      if (termId) params.set('termId', termId);
      if (selectedClasses.length > 0) params.set('classLevels', selectedClasses.join(','));
      if (debouncedSearch) params.set('search', debouncedSearch);

      const res = await fetch(`/api/admin/results/bulk-print?${params.toString()}`, {
        credentials: 'include',
        cache: 'no-store',
      });
      const { data, error: replyError } = await readJson(res);
      if (replyError) {
        setError(replyError);
        return;
      }
      setError(null);
      if (Array.isArray(data.sessions)) setSessions(data.sessions as SessionOption[]);
      if (Array.isArray(data.classes)) setClasses(data.classes as string[]);
      setStudents(Array.isArray(data.students) ? (data.students as StudentOption[]) : []);
    } catch {
      setError('Could not load the student list. Check your connection and try again.');
    } finally {
      setStudentsLoading(false);
    }
  }, [sessionId, termId, selectedClasses, debouncedSearch]);

  useEffect(() => {
    if (!metaReady) return;
    void loadStudents();
  }, [metaReady, loadStudents]);

  // Keep the details of selected students in step with the list that loaded last.
  useEffect(() => {
    setSelected((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const student of students) {
        const existing = next[student.id];
        if (existing && (existing.hasResults !== student.hasResults || existing.resultCount !== student.resultCount)) {
          next[student.id] = student;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [students]);

  const termsForSession = useMemo(
    () => sessions.find((session) => session.id === sessionId)?.terms ?? [],
    [sessions, sessionId],
  );
  const sessionName = sessions.find((session) => session.id === sessionId)?.sessionName ?? '';
  const termName = termsForSession.find((term) => term.id === termId)?.termName ?? '';

  const selectedStudents = useMemo(
    () =>
      Object.values(selected).sort(
        (a, b) => a.classLevel.localeCompare(b.classLevel) || a.admissionNumber.localeCompare(b.admissionNumber),
      ),
    [selected],
  );
  const selectedCount = selectedStudents.length;

  const selectableShown = useMemo(() => students.filter((student) => student.hasResults), [students]);
  const allShownSelected = selectableShown.length > 0 && selectableShown.every((student) => selected[student.id]);

  const groupedStudents = useMemo(() => {
    const groups = new Map<string, StudentOption[]>();
    for (const student of students) {
      const list = groups.get(student.classLevel) ?? [];
      list.push(student);
      groups.set(student.classLevel, list);
    }
    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [students]);

  function clearOutput() {
    for (const url of blobUrlsRef.current) URL.revokeObjectURL(url);
    blobUrlsRef.current = [];
    setReportRows([]);
    setCombinedFile(null);
  }

  function resetForSelectionChange() {
    clearOutput();
    setError(null);
    setNotice(null);
    setProgress(null);
  }

  function handleSessionChange(value: string) {
    setSessionId(value);
    const terms = sessions.find((session) => session.id === value)?.terms ?? [];
    const preferred = terms.find((term) => term.isCurrent) ?? terms[0];
    setTermId(preferred?.id ?? '');
    setSelected({});
    resetForSelectionChange();
  }

  function handleTermChange(value: string) {
    setTermId(value);
    setSelected({});
    resetForSelectionChange();
  }

  function toggleClass(classLevel: string) {
    setSelectedClasses((prev) =>
      prev.includes(classLevel) ? prev.filter((item) => item !== classLevel) : [...prev, classLevel],
    );
  }

  function toggleStudent(student: StudentOption) {
    if (!student.hasResults) return;
    setSelected((prev) => {
      const next = { ...prev };
      if (next[student.id]) delete next[student.id];
      else next[student.id] = student;
      return next;
    });
    setError(null);
  }

  function toggleClassStudents(classLevel: string, studentList: StudentOption[]) {
    const withResults = studentList.filter((student) => student.hasResults);
    const allPicked = withResults.length > 0 && withResults.every((student) => selected[student.id]);
    setSelected((prev) => {
      const next = { ...prev };
      for (const student of withResults) {
        if (allPicked) delete next[student.id];
        else next[student.id] = student;
      }
      return next;
    });
    setError(null);
  }

  function selectAllShown() {
    if (allShownSelected) {
      setSelected((prev) => {
        const next = { ...prev };
        for (const student of selectableShown) delete next[student.id];
        return next;
      });
    } else {
      setSelected((prev) => {
        const next = { ...prev };
        for (const student of selectableShown) next[student.id] = student;
        return next;
      });
    }
    setError(null);
  }

  function reopenPrintDoc(doc: { html: string }) {
    const win = openPrintWindow();
    if (!win) {
      setError('Allow pop-ups in your browser to open the print view.');
      return;
    }
    writePrintWindow(win, doc.html);
  }

  async function runJob(mode: JobMode) {
    if (busy) return;
    if (!sessionId || !termId) {
      setError('Choose the academic session and term first.');
      return;
    }
    const targets = selectedStudents;
    if (targets.length === 0) {
      setError('Select at least one student with results.');
      return;
    }

    let printWin: Window | null = null;
    if (mode === 'print') {
      printWin = openPrintWindow();
      if (!printWin) {
        setError('Allow pop-ups in your browser to open the print view.');
        return;
      }
    }

    clearOutput();
    setError(null);
    setNotice(null);
    setPrintDoc(null);
    canceledRef.current = false;
    const jobId = jobCounterRef.current + 1;
    jobCounterRef.current = jobId;

    const rows: ReportRow[] = targets.map((student) => ({
      studentId: student.id,
      studentName: student.name,
      admissionNumber: student.admissionNumber,
      className: student.classLevel,
      status: 'pending',
    }));
    setReportRows(rows);
    setBusy(true);
    setActiveMode(mode);
    setProgress({ done: 0, total: targets.length, label: 'Collecting results…' });

    const readyCards: ReadyCard[] = [];
    let logoSource = '';
    let logoPath = '';
    let usedPrintWindow = false;
    let printWindowOpen = Boolean(printWin);

    const closePrintWindow = () => {
      if (printWin && printWindowOpen) {
        printWin.close();
        printWindowOpen = false;
      }
    };

    try {
      // Step 1: ask the server for the report cards in small batches so the page stays responsive.
      for (let start = 0; start < targets.length; start += BATCH_SIZE) {
        if (canceledRef.current) break;
        const batch = targets.slice(start, start + BATCH_SIZE);
        let batchData: { results?: Array<Record<string, unknown>>; logoSrc?: string; logoPath?: string } | null =
          null;
        let batchError: string | null = null;

        try {
          const res = await fetch('/api/admin/results/bulk-print', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId, termId, studentIds: batch.map((student) => student.id) }),
          });
          const { data, error: replyError } = await readJson(res);
          if (replyError) batchError = replyError;
          else
            batchData = data as {
              results?: Array<Record<string, unknown>>;
              logoSrc?: string;
              logoPath?: string;
            };
          if (batchData && typeof batchData.logoSrc === 'string' && batchData.logoSrc) {
            logoSource = batchData.logoSrc;
          }
          if (batchData && typeof batchData.logoPath === 'string' && batchData.logoPath) {
            logoPath = batchData.logoPath;
          }
        } catch {
          batchError = 'The connection was lost while building these report cards.';
        }

        if (jobId !== jobCounterRef.current) return;

        const byId = new Map<string, Record<string, unknown>>();
        for (const item of batchData?.results ?? []) {
          if (typeof item.studentId === 'string') byId.set(item.studentId, item);
        }

        for (const student of batch) {
          const row = rows.find((item) => item.studentId === student.id);
          if (!row) continue;
          const item = byId.get(student.id);
          if (!item) {
            row.status = 'failed';
            row.reason = batchError ?? 'No report card was returned for this student.';
            continue;
          }
          if (item.status === 'ready' && typeof item.html === 'string') {
            readyCards.push({
              studentId: student.id,
              studentName: String(item.studentName ?? student.name),
              admissionNumber: String(item.admissionNumber ?? student.admissionNumber),
              className: String(item.className ?? student.classLevel),
              html: item.html,
            });
          } else if (item.status === 'skipped') {
            row.status = 'skipped';
            row.reason = String(item.reason ?? 'No results uploaded for this term.');
          } else {
            row.status = 'failed';
            row.reason = String(item.reason ?? 'The report card could not be built.');
          }
        }

        const processed = Math.min(start + BATCH_SIZE, targets.length);
        setReportRows([...rows]);
        setProgress({
          done: processed,
          total: targets.length,
          label: `Checked ${processed} of ${targets.length} students…`,
        });
        await yieldToBrowser();
      }

      if (jobId !== jobCounterRef.current) {
        closePrintWindow();
        return;
      }

      if (canceledRef.current) {
        closePrintWindow();
        setProgress(null);
        setNotice('Generation stopped. No PDF was built for this selection.');
        return;
      }

      // Step 2: produce the output chosen by the admin.
      if (mode === 'print') {
        if (readyCards.length === 0) {
          closePrintWindow();
          throw new Error('No report cards could be prepared. Check the report below for details.');
        }
        const title = `Report cards — ${termName || 'Selected term'}`;
        const subtitle = `${readyCards.length} student${readyCards.length === 1 ? '' : 's'} · ${sessionName} · ${termName}. Each report card starts on a new page.`;
        // The print tab starts at about:blank, so the logo needs the public address of this page.
        const printLogoUrl = logoPath ? new URL(logoPath, window.location.origin).toString() : logoSource;
        const printCards = logoSource
          ? readyCards.map((card) => ({ html: card.html.split(logoSource).join(printLogoUrl) }))
          : readyCards;
        const doc = buildCombinedPrintDocument({ cards: printCards, title, subtitle });
        if (!doc) {
          closePrintWindow();
          throw new Error('The report cards were empty.');
        }
        writePrintWindow(printWin as Window, doc);
        usedPrintWindow = true;
        printWindowOpen = false;
        setPrintDoc({ title, subtitle, html: doc });
        setProgress({ done: targets.length, total: targets.length, label: 'Print view opened in a new tab.' });
      } else if (mode === 'combined-pdf') {
        if (readyCards.length === 0) {
          throw new Error('No report cards could be prepared. Check the report below for details.');
        }
        const logo = await loadCardLogo(logoSource, logoPath);
        const builder = new ResultPdfBuilder(logo);
        const failedInPdf: string[] = [];

        for (let index = 0; index < readyCards.length; index += 1) {
          if (canceledRef.current) break;
          const card = readyCards[index];
          try {
            await builder.addCard(card.html);
          } catch {
            failedInPdf.push(card.studentId);
            const row = rows.find((item) => item.studentId === card.studentId);
            if (row) {
              row.status = 'failed';
              row.reason = 'The PDF page could not be drawn for this student.';
            }
          }
          const done = index + 1;
          setProgress({
            done,
            total: readyCards.length,
            label: `Creating PDF page ${done} of ${readyCards.length}…`,
          });
          setReportRows([...rows]);
          await yieldToBrowser();
        }

        if (canceledRef.current) {
          setProgress(null);
          setNotice('Generation stopped. The combined PDF was not saved.');
          return;
        }
        if (builder.pageCount === 0) {
          throw new Error('No PDF pages could be created. Check the report below for details.');
        }

        const blob = await builder.toBlob();
        const fileName = `${safeFilePart(`Report-Cards-${sessionName}-${termName}`)}.pdf`;
        downloadBlob(blob, fileName);
        const url = URL.createObjectURL(blob);
        blobUrlsRef.current.push(url);
        setCombinedFile({ url, fileName });

        for (const card of readyCards) {
          if (failedInPdf.includes(card.studentId)) continue;
          const row = rows.find((item) => item.studentId === card.studentId);
          if (row) row.status = 'ready';
        }
        setReportRows([...rows]);
        setNotice(
          `Combined PDF saved with ${builder.pageCount} page${builder.pageCount === 1 ? '' : 's'}.${failedInPdf.length ? ` ${failedInPdf.length} student(s) failed.` : ''}`,
        );
        setProgress({ done: readyCards.length, total: readyCards.length, label: 'Combined PDF is ready.' });
      } else {
        // Individual PDF files: one file per student, each kept in the report below.
        if (readyCards.length === 0) {
          throw new Error('No report cards could be prepared. Check the report below for details.');
        }
        const logo = await loadCardLogo(logoSource, logoPath);
        for (let index = 0; index < readyCards.length; index += 1) {
          if (canceledRef.current) break;
          const card = readyCards[index];
          const row = rows.find((item) => item.studentId === card.studentId);
          try {
            const blob = await buildSingleResultPdf(card.html, logo);
            const fileName = `${safeFilePart(`${card.className}-${card.admissionNumber}-${termName}`)}.pdf`;
            const url = URL.createObjectURL(blob);
            blobUrlsRef.current.push(url);
            if (row) {
              row.status = 'ready';
              row.pdfUrl = url;
              row.fileName = fileName;
            }
          } catch {
            if (row) {
              row.status = 'failed';
              row.reason = 'The PDF file could not be created for this student.';
            }
          }
          const done = index + 1;
          setProgress({
            done,
            total: readyCards.length,
            label: `Creating PDF ${done} of ${readyCards.length}: ${card.studentName}`,
          });
          setReportRows([...rows]);
          await yieldToBrowser();
        }

        if (canceledRef.current) {
          setProgress(null);
          setNotice('Generation stopped. PDF files made before stopping are still in the report below.');
          return;
        }
        const made = rows.filter((row) => row.status === 'ready').length;
        setNotice(`${made} individual PDF file${made === 1 ? '' : 's'} ready. Use Download on each student below.`);
        setProgress({ done: readyCards.length, total: readyCards.length, label: 'Individual PDFs are ready.' });
      }
    } catch (err) {
      if (!usedPrintWindow) closePrintWindow();
      setError(err instanceof Error ? err.message : 'Could not build the report cards. Please try again.');
      setProgress(null);
    } finally {
      setActiveMode(null);
      setBusy(false);
    }
  }

  async function downloadAllIndividual() {
    const files = reportRows.filter((row) => row.pdfUrl && row.fileName);
    if (files.length === 0) return;
    setNotice('Downloading each PDF file. Allow multiple downloads if your browser asks.');
    for (const file of files) {
      const link = document.createElement('a');
      link.href = file.pdfUrl as string;
      link.download = file.fileName as string;
      document.body.appendChild(link);
      link.click();
      link.remove();
      await new Promise((resolve) => setTimeout(resolve, 450));
    }
  }

  const reportSummary = useMemo(() => {
    const ready = reportRows.filter((row) => row.status === 'ready').length;
    const skipped = reportRows.filter((row) => row.status === 'skipped').length;
    const failed = reportRows.filter((row) => row.status === 'failed').length;
    const pending = reportRows.filter((row) => row.status === 'pending').length;
    return { ready, skipped, failed, pending };
  }, [reportRows]);

  const percent = progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Bulk Result Printing</CardTitle>
        <CardDescription>
          Pick the session and term, choose classes or single students, then print all report cards together or
          download PDF files. Every report card keeps the school template and starts on a new page.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {notice && !error && (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-700" />
            <AlertDescription className="text-green-900">{notice}</AlertDescription>
          </Alert>
        )}

        {/* Step 1: filters */}
        <section className="space-y-3 rounded-lg border bg-muted/30 p-4">
          <p className="text-sm font-semibold text-forest">1. Choose session, term and classes</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="bulk-session">Academic session</Label>
              <Select value={sessionId} onValueChange={handleSessionChange} disabled={busy || metaLoading}>
                <SelectTrigger id="bulk-session">
                  <SelectValue placeholder={metaLoading ? 'Loading…' : 'Select session'} />
                </SelectTrigger>
                <SelectContent>
                  {sessions.map((session) => (
                    <SelectItem key={session.id} value={session.id}>
                      {session.sessionName}
                      {session.isCurrent ? ' (current)' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bulk-term">Term</Label>
              <Select value={termId} onValueChange={handleTermChange} disabled={busy || metaLoading || !sessionId}>
                <SelectTrigger id="bulk-term">
                  <SelectValue placeholder="Select term" />
                </SelectTrigger>
                <SelectContent>
                  {termsForSession.map((term) => (
                    <SelectItem key={term.id} value={term.id}>
                      {term.termName}
                      {term.isCurrent ? ' (current)' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bulk-search">Find a student</Label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="bulk-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Name or admission number"
                  className="pl-9 pr-9"
                  disabled={busy}
                />
                {search ? (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Classes (choose one or more)</Label>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant={selectedClasses.length === 0 ? 'default' : 'outline'}
                onClick={() => setSelectedClasses([])}
                disabled={busy}
              >
                All classes
              </Button>
              {classes.map((classLevel) => {
                const active = selectedClasses.includes(classLevel);
                return (
                  <Button
                    key={classLevel}
                    type="button"
                    size="sm"
                    variant={active ? 'default' : 'outline'}
                    onClick={() => toggleClass(classLevel)}
                    disabled={busy}
                  >
                    {classLevel}
                  </Button>
                );
              })}
            </div>
            {selectedClasses.length === 0 ? (
              <p className="text-xs text-muted-foreground">Showing students from every class.</p>
            ) : (
              <p className="text-xs text-muted-foreground">Showing classes: {selectedClasses.join(', ')}.</p>
            )}
          </div>
        </section>

        {/* Step 2: students */}
        <section className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-forest">2. Select students</p>
              <p className="text-xs text-muted-foreground">
                {studentsLoading
                  ? 'Loading students…'
                  : `${students.length} student${students.length === 1 ? '' : 's'} shown · ${selectableShown.length} with results · ${selectedCount} selected`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={selectAllShown}
                disabled={busy || selectableShown.length === 0}
              >
                {allShownSelected ? 'Unselect all shown' : 'Select all shown'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setSelected({})}
                disabled={busy || selectedCount === 0}
              >
                Clear selection
              </Button>
            </div>
          </div>

          <div className="max-h-[22rem] overflow-y-auto rounded-lg border bg-background">
            {studentsLoading && students.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
                <Loader className="h-4 w-4 animate-spin" />
                Loading students…
              </div>
            ) : groupedStudents.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No students match these filters. Try another class or clear the search.
              </p>
            ) : (
              groupedStudents.map(([classLevel, list]) => {
                const withResults = list.filter((student) => student.hasResults);
                const picked = withResults.filter((student) => selected[student.id]).length;
                const allPicked = withResults.length > 0 && picked === withResults.length;
                return (
                  <div key={classLevel} className="border-b last:border-b-0">
                    <div className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-muted/80 px-3 py-2 backdrop-blur">
                      <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                        <Checkbox
                          checked={allPicked ? true : picked > 0 ? 'indeterminate' : false}
                          onCheckedChange={() => toggleClassStudents(classLevel, list)}
                          disabled={busy || withResults.length === 0}
                          aria-label={`Select all students in ${classLevel} with results`}
                        />
                        {classLevel}
                        <span className="font-normal text-muted-foreground">
                          ({picked}/{withResults.length} selected)
                        </span>
                      </label>
                    </div>
                    <ul>
                      {list.map((student) => {
                        const isSelected = Boolean(selected[student.id]);
                        return (
                          <li key={student.id}>
                            <label
                              className={cn(
                                'flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm hover:bg-muted/40',
                                !student.hasResults && 'cursor-not-allowed opacity-70',
                                isSelected && 'bg-primary/5',
                              )}
                            >
                              <span className="flex min-w-0 items-center gap-3">
                                <Checkbox
                                  checked={isSelected}
                                  onCheckedChange={() => toggleStudent(student)}
                                  disabled={busy || !student.hasResults}
                                  aria-label={`Select ${student.name}`}
                                />
                                <span className="min-w-0">
                                  <span className="block truncate font-medium">{student.name}</span>
                                  <span className="block font-mono text-xs text-muted-foreground">
                                    {student.admissionNumber}
                                  </span>
                                </span>
                              </span>
                              {student.hasResults ? (
                                <span className="shrink-0 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                                  {student.resultCount} subject{student.resultCount === 1 ? '' : 's'}
                                </span>
                              ) : (
                                <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                                  No results yet
                                </span>
                              )}
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Students marked “No results yet” cannot be selected, so no empty report card is printed.
          </p>
        </section>

        {/* Step 3: generate */}
        <section className="space-y-3 rounded-lg border bg-muted/30 p-4">
          <p className="text-sm font-semibold text-forest">3. Print or download</p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={() => void runJob('print')}
              disabled={busy || selectedCount === 0}
              className="bg-green-600 hover:bg-green-700"
            >
              {activeMode === 'print' ? (
                <Loader className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Printer className="mr-2 h-4 w-4" />
              )}
              Bulk Print ({selectedCount})
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void runJob('combined-pdf')}
              disabled={busy || selectedCount === 0}
            >
              {activeMode === 'combined-pdf' ? (
                <Loader className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileDown className="mr-2 h-4 w-4" />
              )}
              Download combined PDF
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void runJob('individual-pdf')}
              disabled={busy || selectedCount === 0}
            >
              {activeMode === 'individual-pdf' ? (
                <Loader className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Files className="mr-2 h-4 w-4" />
              )}
              Download individual PDFs
            </Button>
            {busy && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  canceledRef.current = true;
                }}
              >
                Stop
              </Button>
            )}
          </div>

          {progress && (
            <div className="space-y-2 rounded-md border bg-background p-3">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  {busy ? <Loader className="h-4 w-4 shrink-0 animate-spin" /> : <CheckCircle className="h-4 w-4 shrink-0 text-green-700" />}
                  <span className="truncate">{progress.label}</span>
                </span>
                <span className="shrink-0 font-medium text-muted-foreground">
                  {progress.done}/{progress.total}
                </span>
              </div>
              <Progress value={percent} />
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            Bulk Print opens a print-ready tab with all report cards. Use “Print / Save as PDF” there. The PDF buttons
            save files to your device.             Large classes are processed in batches of 25, so the page stays usable.
          </p>

          {printDoc && (
            <Button type="button" variant="outline" size="sm" onClick={() => reopenPrintDoc(printDoc)} disabled={busy}>
              <Printer className="mr-2 h-4 w-4" />
              Open the print view again
            </Button>
          )}
        </section>

        {/* Report */}
        {reportRows.length > 0 && (
          <section className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-forest">Generation report</p>
                <p className="text-xs text-muted-foreground">
                  {reportSummary.ready} generated · {reportSummary.skipped} skipped · {reportSummary.failed} failed
                  {reportSummary.pending > 0 ? ` · ${reportSummary.pending} waiting` : ''}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {combinedFile && (
                  <a
                    href={combinedFile.url}
                    download={combinedFile.fileName}
                    className="inline-flex h-9 items-center rounded-md border px-3 text-sm font-medium hover:bg-muted"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download combined PDF again
                  </a>
                )}
                {reportRows.some((row) => row.pdfUrl) && (
                  <Button type="button" size="sm" variant="outline" onClick={() => void downloadAllIndividual()}>
                    <Download className="mr-2 h-4 w-4" />
                    Download all files
                  </Button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="border-b bg-muted/60">
                  <tr>
                    <th className="p-2.5 text-left font-semibold">Student</th>
                    <th className="p-2.5 text-left font-semibold">Admission No</th>
                    <th className="p-2.5 text-left font-semibold">Class</th>
                    <th className="p-2.5 text-left font-semibold">Status</th>
                    <th className="p-2.5 text-right font-semibold">File</th>
                  </tr>
                </thead>
                <tbody>
                  {reportRows.map((row) => (
                    <tr key={row.studentId} className="border-b last:border-b-0">
                      <td className="p-2.5 font-medium">{row.studentName}</td>
                      <td className="p-2.5 font-mono text-xs text-muted-foreground">{row.admissionNumber}</td>
                      <td className="p-2.5">{row.className}</td>
                      <td className="p-2.5">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium',
                            row.status === 'ready' && 'bg-green-100 text-green-800',
                            row.status === 'skipped' && 'bg-amber-100 text-amber-800',
                            row.status === 'failed' && 'bg-red-100 text-red-800',
                            row.status === 'pending' && 'bg-muted text-muted-foreground',
                          )}
                        >
                          {row.status === 'ready' && <CheckCircle className="h-3.5 w-3.5" />}
                          {row.status === 'skipped' && <SkipForward className="h-3.5 w-3.5" />}
                          {row.status === 'failed' && <XCircle className="h-3.5 w-3.5" />}
                          {row.status === 'pending' && <Loader className="h-3.5 w-3.5 animate-spin" />}
                          {statusLabel(row.status)}
                        </span>
                        {row.reason ? (
                          <span className="mt-1 block text-xs text-muted-foreground">{row.reason}</span>
                        ) : null}
                      </td>
                      <td className="p-2.5 text-right">
                        {row.pdfUrl && row.fileName ? (
                          <a
                            href={row.pdfUrl}
                            download={row.fileName}
                            className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium hover:bg-muted"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Download PDF
                          </a>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </CardContent>
    </Card>
  );
}
