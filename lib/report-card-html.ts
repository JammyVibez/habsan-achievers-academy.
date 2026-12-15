import type { ReportCardPayload } from '@/lib/report-card';
import { SCHOOL_BRAND, reportTitleForTerm, schoolPhoneLine } from '@/lib/school-brand';
import { NIGERIAN_GRADING_SCALE } from '@/lib/grading';

function esc(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmt(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

function gradeClass(grade: string): string {
  switch (grade) {
    case 'A':
      return 'grade-a';
    case 'B':
      return 'grade-b';
    case 'C':
      return 'grade-c';
    case 'D':
      return 'grade-d';
    case 'E':
      return 'grade-e';
    case 'F':
      return 'grade-f';
    default:
      return 'grade-e';
  }
}

export type BuildReportCardHtmlOptions = {
  /** Absolute origin for logo/assets when opening print window, e.g. https://example.com */
  assetOrigin?: string;
  autoPrint?: boolean;
};

export function buildReportCardHtml(
  data: ReportCardPayload,
  options: BuildReportCardHtmlOptions = {},
): string {
  const origin = (options.assetOrigin ?? '').replace(/\/$/, '');
  const logoSrc = `${origin}${SCHOOL_BRAND.logoPrintPath ?? SCHOOL_BRAND.logoPath}`;
  const autoPrint = Boolean(options.autoPrint);
  const reportTitle = reportTitleForTerm(data.term);

  const rows = data.results
    .map(
      (r) => `
          <tr>
            <td class="subject">${esc(r.subject)}</td>
            <td class="num">${esc(fmt(r.ca1))}</td>
            <td class="num">${esc(fmt(r.ca2))}</td>
            <td class="num">${esc(fmt(r.exam))}</td>
            <td class="num total">${esc(fmt(r.total))}</td>
            <td class="num muted">${esc(fmt(r.minInClass))}</td>
            <td class="num muted">${esc(fmt(r.maxInClass))}</td>
            <td class="num muted">${esc(fmt(r.classAverage))}</td>
            <td class="num">${esc(r.positionInSubject)}</td>
            <td class="remark">${esc(r.comment)}</td>
            <td class="grade-cell"><span class="grade-badge ${gradeClass(r.grade)}">${esc(r.grade)}</span></td>
          </tr>`,
    )
    .join('');

  const keyRows = NIGERIAN_GRADING_SCALE.map(
    (s) => `<span class="key-item"><b>${esc(s.grade)}</b> ${s.min}–${s.max}</span>`,
  ).join('');

  const today = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(SCHOOL_BRAND.shortName)} — ${esc(reportTitle)} — ${esc(data.studentName)}</title>
  <style>
    :root {
      --forest: #0b3d24;
      --forest-deep: #082a19;
      --forest-soft: #16573a;
      --gold: #b98a2e;
      --gold-soft: #e7c87f;
      --ink: #14231b;
      --muted: #5b6b60;
      --line: #d6ddD4;
      --paper: #fffdf8;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      color: var(--ink);
      background: #e9ece6;
      font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif;
      font-size: 11px;
      line-height: 1.35;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet {
      width: 210mm;
      min-height: 297mm;
      margin: 18px auto;
      padding: 11mm 11mm 12mm;
      position: relative;
      overflow: hidden;
      background:
        radial-gradient(circle at 15% 4%, rgba(11, 61, 36, 0.05), transparent 42%),
        radial-gradient(circle at 88% 96%, rgba(185, 138, 46, 0.07), transparent 40%),
        var(--paper);
      box-shadow: 0 18px 45px rgba(8, 42, 25, 0.18);
    }
    /* Soft crest watermark behind the report, centered on the page */
    .watermark {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 0;
      pointer-events: none;
    }
    .watermark img {
      width: 132mm;
      max-width: 90%;
      height: auto;
      opacity: 0.2;
      filter: contrast(1.05);
      mix-blend-mode: multiply;
    }
    .frame,
    .frame-inner {
      position: absolute;
      pointer-events: none;
      z-index: 3;
      border-radius: 3px;
    }
    .frame {
      inset: 5mm;
      border: 1.4px solid rgba(185, 138, 46, 0.55);
    }
    .frame-inner {
      inset: 6.6mm;
      border: 0.9px solid rgba(11, 61, 36, 0.28);
    }
    .content {
      position: relative;
      z-index: 2;
      display: flex;
      flex-direction: column;
      min-height: calc(297mm - 23mm);
    }
    /* ---------- Masthead ---------- */
    .masthead {
      display: grid;
      grid-template-columns: 26mm 1fr 34mm;
      align-items: center;
      gap: 5mm;
      padding-bottom: 3mm;
    }
    .crest {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 24mm;
      height: 27mm;
      border-radius: 4px;
      background: #fff;
      border: 1px solid rgba(11, 61, 36, 0.18);
      box-shadow: inset 0 0 0 3px rgba(185, 138, 46, 0.12);
    }
    .crest img { width: 21mm; height: auto; }
    .school { text-align: center; }
    .school h1 {
      margin: 0;
      font-family: Georgia, "Times New Roman", serif;
      font-size: 21px;
      line-height: 1.12;
      letter-spacing: 0.045em;
      text-transform: uppercase;
      color: var(--forest-deep);
    }
    .school .rule {
      width: 46mm;
      height: 0;
      margin: 2.4mm auto;
      border-top: 1.6px solid var(--gold);
      position: relative;
    }
    .school .rule::after {
      content: "";
      position: absolute;
      left: 50%;
      top: -2.2px;
      width: 4px;
      height: 4px;
      margin-left: -2px;
      transform: rotate(45deg);
      background: var(--gold);
    }
    .school .addr { margin: 0; font-size: 10.5px; font-weight: 600; color: var(--forest); }
    .school .tel { margin: 1px 0 0; font-size: 9.5px; color: var(--muted); }
    .school .motto {
      margin: 2mm 0 0;
      font-size: 9px;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--gold);
      font-weight: 700;
    }
    .term-card {
      border: 1px solid rgba(11, 61, 36, 0.22);
      border-top: 3px solid var(--forest);
      background: rgba(255, 255, 255, 0.8);
      padding: 2.5mm 2mm;
      text-align: center;
    }
    .term-card span {
      display: block;
      font-size: 7.5px;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: var(--muted);
    }
    .term-card strong {
      display: block;
      font-size: 10px;
      color: var(--forest-deep);
      margin-bottom: 1.6mm;
    }
    .term-card strong:last-child { margin-bottom: 0; }
    /* ---------- Title bar ---------- */
    .titlebar {
      margin: 1mm 0 4mm;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 3mm;
    }
    .titlebar .bar {
      flex: 1;
      height: 1px;
      background: linear-gradient(90deg, transparent, rgba(185, 138, 46, 0.7));
    }
    .titlebar .bar.right { background: linear-gradient(90deg, rgba(185, 138, 46, 0.7), transparent); }
    .titlebar h2 {
      margin: 0;
      padding: 1.6mm 6mm;
      border-radius: 999px;
      background: linear-gradient(180deg, var(--forest-soft), var(--forest-deep));
      color: #fff;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.24em;
      text-transform: uppercase;
      white-space: nowrap;
      box-shadow: 0 2px 6px rgba(8, 42, 25, 0.18);
    }
    /* ---------- Student identity ---------- */
    .identity {
      display: grid;
      grid-template-columns: 1fr 20mm;
      gap: 4mm;
      margin-bottom: 3.5mm;
    }
    .facts {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      border: 1px solid var(--line);
      border-radius: 3px;
      overflow: hidden;
      background: rgba(255, 255, 255, 0.72);
    }
    .fact {
      padding: 2mm 2.6mm;
      border-right: 1px solid var(--line);
      border-bottom: 1px solid var(--line);
    }
    .fact:nth-child(3n) { border-right: 0; }
    .fact:nth-last-child(-n + 3) { border-bottom: 0; }
    .fact span {
      display: block;
      font-size: 7.5px;
      letter-spacing: 0.13em;
      text-transform: uppercase;
      color: var(--muted);
    }
    .fact strong {
      display: block;
      margin-top: 0.8mm;
      font-size: 10.5px;
      color: var(--ink);
      font-weight: 700;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .photo {
      border: 1px dashed rgba(11, 61, 36, 0.35);
      border-radius: 3px;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      font-size: 7.5px;
      line-height: 1.25;
      color: var(--muted);
      background: rgba(255, 255, 255, 0.6);
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    /* ---------- Score metrics ---------- */
    .metrics {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 2.4mm;
      margin-bottom: 2.4mm;
    }
    .metric {
      position: relative;
      padding: 2.6mm 3mm;
      border: 1px solid rgba(11, 61, 36, 0.18);
      border-radius: 3px;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.9), rgba(246, 249, 244, 0.9));
    }
    .metric span {
      display: block;
      font-size: 7.5px;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--muted);
    }
    .metric strong {
      display: block;
      margin-top: 1mm;
      font-family: Georgia, "Times New Roman", serif;
      font-size: 16px;
      line-height: 1;
      color: var(--forest-deep);
    }
    .metric.featured {
      background: linear-gradient(160deg, var(--forest-soft), var(--forest-deep));
      border-color: var(--forest-deep);
    }
    .metric.featured span { color: rgba(255, 255, 255, 0.72); }
    .metric.featured strong { color: #fff; }
    .metric.featured::after {
      content: "";
      position: absolute;
      inset: 0 0 auto auto;
      width: 0;
      height: 0;
      border-top: 7mm solid var(--gold);
      border-left: 7mm solid transparent;
      opacity: 0.85;
      border-top-right-radius: 3px;
    }
    .remark-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 0 5mm;
      align-items: center;
      justify-content: center;
      margin-bottom: 4mm;
      padding: 1.6mm 3mm;
      font-size: 9px;
      color: var(--muted);
      border-top: 1px solid rgba(11, 61, 36, 0.12);
      border-bottom: 1px solid rgba(11, 61, 36, 0.12);
      background: rgba(185, 138, 46, 0.05);
    }
    .remark-strip b { color: var(--forest-deep); }
    .pill {
      display: inline-block;
      padding: 0.6mm 2.4mm;
      border-radius: 999px;
      font-size: 8px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .pill.pass { background: #dcf5e3; color: #10623a; }
    .pill.fail { background: #fde4e4; color: #a11d1d; }
    /* ---------- Results table ---------- */
    .table-wrap {
      border: 1px solid rgba(11, 61, 36, 0.25);
      border-radius: 3px;
      overflow: hidden;
      background: rgba(255, 255, 255, 0.88);
    }
    table.results {
      width: 100%;
      border-collapse: collapse;
      font-size: 9px;
    }
    table.results thead th {
      background: linear-gradient(180deg, var(--forest-soft), var(--forest-deep));
      color: #fff;
      font-size: 7.5px;
      font-weight: 700;
      letter-spacing: 0.07em;
      text-transform: uppercase;
      padding: 2.2mm 1.4mm;
      border-right: 1px solid rgba(255, 255, 255, 0.14);
      border-bottom: 2px solid var(--gold);
      white-space: nowrap;
    }
    table.results thead th:last-child { border-right: 0; }
    table.results tbody td {
      padding: 2.1mm 1.4mm;
      border-bottom: 1px solid rgba(11, 61, 36, 0.1);
      border-right: 1px solid rgba(11, 61, 36, 0.08);
      vertical-align: middle;
    }
    table.results tbody td:last-child { border-right: 0; }
    table.results tbody tr:nth-child(even) { background: rgba(11, 61, 36, 0.035); }
    table.results tbody tr:last-child td { border-bottom: 0; }
    table.results td.subject { text-align: left; font-weight: 700; color: var(--forest-deep); }
    table.results td.num, table.results th.num { text-align: center; }
    table.results td.total { font-weight: 800; color: var(--forest-deep); background: rgba(185, 138, 46, 0.09); }
    table.results td.muted { color: var(--muted); }
    table.results td.remark { font-size: 8.5px; color: var(--muted); }
    .grade-cell { text-align: center; }
    .grade-badge {
      display: inline-block;
      min-width: 6mm;
      padding: 0.6mm 1.4mm;
      border-radius: 3px;
      font-weight: 800;
      font-size: 9px;
    }
    .grade-a { background: #d9f2e0; color: #0f6b3c; }
    .grade-b { background: #dfeafd; color: #1c4ed8; }
    .grade-c { background: #fdf3cf; color: #9a6b06; }
    .grade-d { background: #ffe9d6; color: #b34d0d; }
    .grade-e { background: #eceef0; color: #4b5a52; }
    .grade-f { background: #fbe0e0; color: #a81c1c; }
    /* ---------- Key ---------- */
    .key {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 1.4mm 3mm;
      margin: 3mm 0;
      padding: 2mm 3mm;
      border: 1px solid rgba(11, 61, 36, 0.16);
      border-left: 3px solid var(--gold);
      border-radius: 3px;
      background: rgba(255, 255, 255, 0.7);
      font-size: 8px;
      color: var(--muted);
    }
    .key-title {
      font-size: 7.5px;
      font-weight: 800;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--forest-deep);
    }
    .key-item { white-space: nowrap; }
    .key-item b { color: var(--gold); }
    /* ---------- Comments ---------- */
    .comments {
      display: grid;
      grid-template-columns: 1fr 1fr;
      grid-auto-rows: 1fr;
      flex: 1 1 auto;
      gap: 3mm;
      margin-bottom: 4mm;
      align-items: stretch;
    }
    .comment {
      position: relative;
      padding: 2.6mm 3mm 3mm;
      border: 1px solid rgba(11, 61, 36, 0.2);
      border-radius: 3px;
      background: rgba(255, 255, 255, 0.85);
      min-height: 26mm;
      display: flex;
      flex-direction: column;
    }
    .comment h3 {
      margin: 0 0 1.4mm;
      font-size: 7.5px;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--gold);
      font-weight: 800;
    }
    .comment p {
      margin: 0;
      font-family: Georgia, "Times New Roman", serif;
      font-size: 10px;
      font-style: italic;
      color: var(--ink);
    }
    /* ---------- Signatures ---------- */
    .signatures {
      margin-top: auto;
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 4mm;
      align-items: end;
      padding-top: 3mm;
    }
    .sign-line { text-align: center; }
    .sign-line .line {
      border-bottom: 1px solid rgba(11, 61, 36, 0.55);
      height: 8mm;
    }
    .sign-line .role {
      margin-top: 1.2mm;
      font-size: 7.5px;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--muted);
      font-weight: 700;
    }
    .stamp {
      justify-self: center;
      text-align: center;
      border: 1.6px solid rgba(11, 61, 36, 0.55);
      border-radius: 50%;
      width: 24mm;
      height: 24mm;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.6mm;
      transform: rotate(-8deg);
      color: var(--forest-deep);
      background: rgba(255, 255, 255, 0.55);
      padding: 2mm;
    }
    .stamp .top { font-size: 8px; font-weight: 800; letter-spacing: 0.05em; line-height: 1.1; text-transform: uppercase; }
    .stamp .mid { font-size: 6px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--gold); }
    .stamp .date { font-size: 6px; color: var(--muted); }
    .doc-foot {
      margin-top: 2.5mm;
      text-align: center;
      font-size: 7px;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: rgba(91, 107, 96, 0.85);
    }
    .actions {
      width: 210mm;
      margin: 0 auto 22px;
      display: flex;
      gap: 8px;
      justify-content: center;
    }
    .actions button {
      border: 0;
      background: var(--forest-deep);
      color: #fff;
      padding: 10px 18px;
      border-radius: 8px;
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
    }
    .actions button.secondary { background: #46554b; }
    @media print {
      html, body { margin: 0 !important; padding: 0 !important; background: #fff; }
      /* One sheet is always exactly one A4 page: it fits inside the page box and never splits. */
      .sheet {
        width: 209.5mm;
        height: 296.5mm;
        min-height: 0;
        margin: 0 auto !important;
        padding: 9mm 10mm 9mm;
        box-shadow: none !important;
        overflow: hidden;
        break-inside: avoid;
        page-break-inside: avoid;
        break-after: page;
        page-break-after: always;
      }
      .sheet:last-child {
        break-after: auto;
        page-break-after: auto;
      }
      .content {
        min-height: 0;
        height: 100%;
      }
      .actions { display: none !important; }
      @page { size: A4 portrait; margin: 0; }
    }
  </style>
</head>
<body>
  <div class="actions">
    <button type="button" onclick="window.print()">Print / Save as PDF</button>
    <button type="button" class="secondary" onclick="window.close()">Close</button>
  </div>

  <div class="sheet">
    <div class="frame"></div>
    <div class="frame-inner"></div>
    <div class="watermark" aria-hidden="true">
      <img src="${esc(logoSrc)}" alt="" />
    </div>

    <div class="content">
      <header class="masthead">
        <div class="crest"><img src="${esc(logoSrc)}" alt="${esc(SCHOOL_BRAND.shortName)} logo" /></div>
        <div class="school">
          <h1>${esc(SCHOOL_BRAND.name)}</h1>
          <div class="rule"></div>
          <p class="addr">${esc(SCHOOL_BRAND.address)}</p>
          <p class="tel">TEL: ${esc(schoolPhoneLine())}</p>
          <p class="motto">${esc(SCHOOL_BRAND.motto)}</p>
        </div>
        <div class="term-card">
          <span>Session</span>
          <strong>${esc(data.academicSession)}</strong>
          <span>Term</span>
          <strong>${esc(data.term)}</strong>
        </div>
      </header>

      <div class="titlebar">
        <div class="bar"></div>
        <h2>${esc(reportTitle)}</h2>
        <div class="bar right"></div>
      </div>

      <section class="identity">
        <div class="facts">
          <div class="fact"><span>Student&rsquo;s Name</span><strong>${esc(data.studentName)}</strong></div>
          <div class="fact"><span>Admission No</span><strong>${esc(data.admissionNumber)}</strong></div>
          <div class="fact"><span>Class</span><strong>${esc(data.className)}</strong></div>
          <div class="fact"><span>Class Position</span><strong>${esc(data.position)}</strong></div>
          <div class="fact"><span>School Closed</span><strong>${esc(data.schoolClosed || '—')}</strong></div>
          <div class="fact"><span>Next Term Begins</span><strong>${esc(data.nextTermBegins || '—')}</strong></div>
        </div>
        <div class="photo">Student<br />Photo</div>
      </section>

      <section class="metrics">
        <div class="metric"><span>Total Final Score</span><strong>${esc(fmt(data.totalFinalScore))}</strong></div>
        <div class="metric"><span>Average Score</span><strong>${esc(fmt(data.averageScore))}</strong></div>
        <div class="metric"><span>GPA &middot; Grade</span><strong>${esc(fmt(data.gpa))} &middot; ${esc(data.overallGrade)}</strong></div>
        <div class="metric featured"><span>Overall Remark</span><strong>${esc(data.overallRemark)}</strong></div>
      </section>

      <div class="remark-strip">
        <span>Class Lowest <b>${esc(fmt(data.classLowestFinalScore))}</b></span>
        <span>Class Highest <b>${esc(fmt(data.classHighestFinalScore))}</b></span>
        <span>Attendance <b>${data.attendance.daysPresent}</b> present &middot; <b>${data.attendance.daysAbsent}</b> absent &middot; <b>${data.attendance.daysLate}</b> late</span>
        <span>Conduct <b>${esc(data.conduct)}</b></span>
        <span class="pill ${data.overallRemark === 'PASS' ? 'pass' : 'fail'}">${esc(data.overallRemark)}</span>
      </div>

      <div class="table-wrap">
        <table class="results">
          <colgroup>
            <col style="width:23%" />
            <col style="width:7%" />
            <col style="width:7%" />
            <col style="width:8%" />
            <col style="width:9%" />
            <col style="width:7%" />
            <col style="width:7%" />
            <col style="width:8%" />
            <col style="width:8%" />
            <col style="width:11%" />
            <col style="width:5%" />
          </colgroup>
          <thead>
            <tr>
              <th>Subjects</th>
              <th class="num">CA1<br /><span style="font-weight:400;opacity:.75">20</span></th>
              <th class="num">CA2<br /><span style="font-weight:400;opacity:.75">20</span></th>
              <th class="num">Exam<br /><span style="font-weight:400;opacity:.75">60</span></th>
              <th class="num">Total<br /><span style="font-weight:400;opacity:.75">100</span></th>
              <th class="num">Min</th>
              <th class="num">Max</th>
              <th class="num">Class Avg</th>
              <th class="num">PosT</th>
              <th>Remark</th>
              <th>Grade</th>
            </tr>
          </thead>
          <tbody>
            ${rows || '<tr><td colspan="11" style="text-align:center;padding:6mm;color:#5b6b60">No subject results recorded for this term</td></tr>'}
          </tbody>
        </table>
      </div>

      <div class="key">
        <span class="key-title">Key to Ratings</span>
        ${keyRows}
      </div>

      <div class="comments">
        <div class="comment">
          <h3>Class Teacher&rsquo;s Comment</h3>
          <p>${esc(data.classTeacherComment)}</p>
        </div>
        <div class="comment">
          <h3>Principal&rsquo;s Comment</h3>
          <p>${esc(data.principalComment || data.comments)}</p>
        </div>
      </div>

      <div class="signatures">
        <div class="sign-line">
          <div class="line"></div>
          <div class="role">Class Teacher</div>
        </div>
        <div class="stamp">
          <div class="top">${esc(SCHOOL_BRAND.shortName)}</div>
          <div class="mid">Official</div>
          <div class="date">${esc(today)}</div>
        </div>
        <div class="sign-line">
          <div class="line"></div>
          <div class="role">${data.principalSignature ? 'Principal — Signed' : 'Principal'}</div>
        </div>
      </div>

      <p class="doc-foot">This result is issued by ${esc(SCHOOL_BRAND.name)} and is valid without alteration &middot; Printed ${esc(today)}</p>
    </div>
  </div>
  ${autoPrint ? '<script>window.addEventListener("load", function () { setTimeout(function () { window.print(); }, 350); });</script>' : ''}
</body>
</html>`;
}
