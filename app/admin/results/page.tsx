"use client"

import { useCallback, useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ResultUploadForm } from "@/components/teacher/result-upload-form"
import { ManageResultsTable, type ManageResultRow } from "@/components/results/manage-results-table"
import { BulkResultPrinting } from "@/components/results/bulk-result-printing"
import { Upload, Download } from "lucide-react"
import { readJson } from "@/lib/api-json"

export default function AdminResultsPage() {
  const [selectedClass, setSelectedClass] = useState("")
  const [selectedTeacher, setSelectedTeacher] = useState("")
  const [selectedSession, setSelectedSession] = useState("")
  const [selectedTerm, setSelectedTerm] = useState("")
  const [teachers, setTeachers] = useState<Array<{ id: string; name: string }>>([])
  const [sessions, setSessions] = useState<Array<{ id: string; sessionName: string; terms: Array<{ id: string; termName: string }> }>>([])
  const [rows, setRows] = useState<ManageResultRow[]>([])
  const [reloadKey, setReloadKey] = useState(0)
  const [classes, setClasses] = useState<string[]>([])
  const [loadingRows, setLoadingRows] = useState(false)
  const [bulkMessage, setBulkMessage] = useState("")
  const [generatingCards, setGeneratingCards] = useState(false)
  const [tab, setTab] = useState("overview")
  const [summary, setSummary] = useState({
    totalStudents: 0,
    uploaded: 0,
    pending: 0,
    averageScore: null as number | null,
    byClass: [] as Array<{ classLevel: string; totalStudents: number; uploaded: number; pending: number; average: number | null }>,
    bySubject: [] as Array<{ subject: string; count: number; average: number; highest: number; lowest: number }>,
  })

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/admin/results/summary", { credentials: "include" })
        const { data, error: replyError } = await readJson(res)
        if (replyError) return
        setSummary({
          totalStudents: data.totalStudents ?? 0,
          uploaded: data.uploaded ?? 0,
          pending: data.pending ?? 0,
          averageScore: data.averageScore ?? null,
          byClass: Array.isArray(data.byClass) ? data.byClass : [],
          bySubject: Array.isArray(data.bySubject) ? data.bySubject : [],
        })
      } catch {
        // no-op
      }
    }
    void load()
  }, [])

  const loadFiltersAndRows = useCallback(async () => {
    setLoadingRows(true)
    try {
      const params = new URLSearchParams()
      if (selectedSession) params.set("sessionId", selectedSession)
      if (selectedTerm) params.set("termId", selectedTerm)
      if (selectedTeacher && selectedTeacher !== "all") params.set("teacherId", selectedTeacher)
      const res = await fetch(`/api/admin/results/list?${params.toString()}`, { credentials: "include" })
      const { data, error: replyError } = await readJson(res)
      if (replyError) return
      const loadedSessions = Array.isArray(data.sessions) ? data.sessions : []
      setSessions(loadedSessions)
      setTeachers(Array.isArray(data.teachers) ? data.teachers : [])
      setRows(Array.isArray(data.rows) ? data.rows : [])
      if (!selectedSession && data.current?.sessionId) setSelectedSession(data.current.sessionId)
      if (!selectedTerm && data.current?.termId) setSelectedTerm(data.current.termId)
      setClasses(Array.isArray(data.classes) ? data.classes : [])
    } finally {
      setLoadingRows(false)
    }
  }, [selectedSession, selectedTerm, selectedTeacher])

  useEffect(() => {
    void loadFiltersAndRows()
  }, [loadFiltersAndRows, reloadKey])

  const termsForSession = sessions.find((s) => s.id === selectedSession)?.terms ?? []

  async function generateAllReportCards() {
    setBulkMessage("")
    if (!selectedClass || !selectedSession || !selectedTerm) {
      setBulkMessage("Select class, session and term first.")
      return
    }

    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      setBulkMessage('Allow pop-ups to open the generated report cards.')
      return
    }

    setGeneratingCards(true)
    try {
      const res = await fetch("/api/admin/results/bulk-report-cards", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classLevel: selectedClass, sessionId: selectedSession, termId: selectedTerm }),
      })
      const { data, error: replyError } = await readJson(res)
      if (replyError) throw new Error(replyError)

      const cards = Array.isArray(data.cards) ? data.cards as Array<{ html: string }> : []
      if (!cards.length) throw new Error('No report cards could be generated for this class and term.')

      const parsedCards = cards.map((card) => new DOMParser().parseFromString(card.html, 'text/html'))
      const styles = Array.from(parsedCards[0].querySelectorAll('style')).map((style) => style.textContent ?? '').join('\n')
      const sheets = parsedCards.map((doc) => doc.querySelector('.sheet')?.outerHTML).filter(Boolean).join('\n')
      if (!sheets) throw new Error('The report cards were empty.')

      printWindow.document.open()
      printWindow.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Class report cards</title><style>${styles}\n.bulk-actions{width:210mm;margin:12px auto;display:flex;justify-content:center;gap:8px}.bulk-actions button{border:0;border-radius:6px;background:#0b4d2c;color:white;padding:10px 16px;font-weight:700;cursor:pointer}.sheet{break-after:page;page-break-after:always}.sheet:last-child{break-after:auto;page-break-after:auto}@media print{.bulk-actions{display:none!important}.sheet{margin:0 auto;box-shadow:none}}</style></head><body><div class="bulk-actions"><button type="button" onclick="window.print()">Print / Save all as PDF</button><button type="button" onclick="window.close()">Close</button></div>${sheets}</body></html>`)
      printWindow.document.close()
      setBulkMessage(`Generated ${cards.length} report cards. Use “Print / Save all as PDF” in the new tab to download them together.`)
    } catch (error) {
      printWindow.close()
      setBulkMessage(error instanceof Error ? error.message : 'Failed to generate report cards')
    } finally {
      setGeneratingCards(false)
    }
  }

  function exportResults() {
    const params = new URLSearchParams()
    if (selectedSession) params.set("sessionId", selectedSession)
    if (selectedTerm) params.set("termId", selectedTerm)
    if (selectedClass) params.set("classLevel", selectedClass)
    window.location.href = `/api/admin/results/export?${params.toString()}`
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-5">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-deep">Academics</p>
          <h1 className="mt-1.5 font-heading text-[26px] font-semibold leading-tight tracking-tight text-forest sm:text-[30px]">
            Results
          </h1>
          <p className="mt-1.5 max-w-2xl text-[13px] text-muted-foreground">
            Record scores, review what has been uploaded and generate report cards.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setTab("upload")}>
            <Upload className="mr-2 h-4 w-4" />
            Bulk Upload
          </Button>
          <Button onClick={exportResults} className="bg-forest text-white hover:bg-forest-soft">
            <Download className="mr-2 h-4 w-4" />
            Export Results
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Students</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-heading font-bold text-2xl">{summary.totalStudents}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Results Uploaded</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-heading font-bold text-2xl text-forest">{summary.uploaded}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-heading font-bold text-2xl text-gold-deep">{summary.pending}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Average Score</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-heading font-bold text-2xl">
              {summary.averageScore === null ? "—" : `${summary.averageScore}%`}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="space-y-6">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="upload">Upload results</TabsTrigger>
          <TabsTrigger value="by-class">Manage uploaded</TabsTrigger>
          <TabsTrigger value="by-subject">By Subject</TabsTrigger>
          <TabsTrigger value="report-cards">Report Cards</TabsTrigger>
          <TabsTrigger value="bulk-print">Bulk Print</TabsTrigger>
        </TabsList>

        <TabsContent value="upload">
          <ResultUploadForm key={reloadKey} onUploaded={() => setReloadKey((k) => k + 1)} />
        </TabsContent>

        <TabsContent value="overview">
          <Card>
            <CardHeader>
              <CardTitle>Results Overview</CardTitle>
              <CardDescription>Summary of results across all classes</CardDescription>
            </CardHeader>
            <CardContent>
              {summary.byClass.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-muted-foreground">
                  No classes have students on record yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {summary.byClass.map((item, index) => (
                    <div key={index} className="flex items-center justify-between rounded-lg border border-border p-4">
                      <div>
                        <p className="font-semibold">{item.classLevel}</p>
                        <p className="text-sm text-muted-foreground">
                          {item.uploaded}/{item.totalStudents} students
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-primary">{item.average === null ? "—" : `${item.average}%`}</p>
                        <p className="text-sm text-muted-foreground">
                          {item.pending > 0 ? `${item.pending} pending` : "Complete"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="by-class">
          <Card>
            <CardHeader>
              <CardTitle>Results by Class</CardTitle>
              <CardDescription>View and manage results for specific classes</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <Select value={selectedClass} onValueChange={setSelectedClass}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Select class" />
                  </SelectTrigger>
                  <SelectContent>
                    {classes.map((cls) => (
                      <SelectItem key={cls} value={cls}>{cls}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={selectedTeacher} onValueChange={setSelectedTeacher}>
                  <SelectTrigger className="w-56">
                    <SelectValue placeholder="Teacher (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All teachers</SelectItem>
                    {teachers.map((t) => (
                      <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={selectedSession} onValueChange={setSelectedSession}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Select session" />
                  </SelectTrigger>
                  <SelectContent>
                    {sessions.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.sessionName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={selectedTerm} onValueChange={setSelectedTerm}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Select term" />
                  </SelectTrigger>
                  <SelectContent>
                    {termsForSession.map((t) => (
                      <SelectItem key={t.id} value={t.id}>{t.termName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-sm text-muted-foreground">
                Edit or delete uploaded results if there was a mistake. Changes apply to the selected session and term.
              </p>
              <ManageResultsTable
                loading={loadingRows}
                rows={(selectedClass ? rows.filter((r) => r.classLevel === selectedClass) : rows).slice(0, 500)}
                onRefresh={() => setReloadKey((k) => k + 1)}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="by-subject">
          <Card>
            <CardHeader>
              <CardTitle>Results by Subject</CardTitle>
              <CardDescription>View performance across different subjects</CardDescription>
            </CardHeader>
            <CardContent>
              {summary.bySubject.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-muted-foreground">
                  No results have been uploaded for the current term yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {summary.bySubject.map((item) => (
                    <div key={item.subject} className="flex items-center justify-between rounded-lg border border-border p-4">
                      <div>
                        <p className="font-semibold">{item.subject}</p>
                        <p className="text-sm text-muted-foreground">
                          {item.count} {item.count === 1 ? "result" : "results"} · range {item.lowest}% – {item.highest}%
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-primary">{item.average}%</p>
                        <p className="text-sm text-muted-foreground">Average</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="report-cards">
          <Card>
            <CardHeader>
              <CardTitle>Generate Report Cards</CardTitle>
              <CardDescription>Create and download student report cards</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <Select value={selectedClass} onValueChange={setSelectedClass}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Select class" />
                  </SelectTrigger>
                  <SelectContent>
                    {classes.map((cls) => (
                      <SelectItem key={cls} value={cls}>{cls}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={selectedSession} onValueChange={setSelectedSession}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Select session" />
                  </SelectTrigger>
                  <SelectContent>
                    {sessions.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.sessionName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={selectedTerm} onValueChange={setSelectedTerm}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Select term" />
                  </SelectTrigger>
                  <SelectContent>
                    {termsForSession.map((t) => (
                      <SelectItem key={t.id} value={t.id}>{t.termName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Button onClick={() => void generateAllReportCards()} disabled={generatingCards}>
                  <Download className="mr-2 h-4 w-4" />
                  {generatingCards ? 'Generating…' : 'Generate All'}
                </Button>
              </div>
              {bulkMessage && (
                <p className="text-sm text-muted-foreground">{bulkMessage}</p>
              )}

              <div className="p-4 rounded-lg bg-muted">
                <p className="text-sm text-muted-foreground">
                  Report cards will be generated as PDF files and can be downloaded individually or in bulk.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="bulk-print">
          <BulkResultPrinting />
        </TabsContent>
      </Tabs>
    </div>
  )
}
