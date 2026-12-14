'use client';

import Image from 'next/image';
import { SCHOOL_BRAND, reportTitleForTerm, schoolPhoneLine } from '@/lib/school-brand';
import { NIGERIAN_GRADING_SCALE } from '@/lib/grading';

export type ReportCardViewData = {
  studentName: string;
  admissionNumber: string;
  className: string;
  academicSession: string;
  term: string;
  results: Array<{
    subject: string;
    ca1: number;
    ca2: number;
    exam: number;
    total: number;
    grade: string;
    comment: string;
    minInClass?: number | null;
    maxInClass?: number | null;
    classAverage?: number | null;
    positionInSubject?: string;
  }>;
  gpa: number;
  overallGrade: string;
  position: string;
  totalFinalScore?: number;
  averageScore?: number;
  classLowestFinalScore?: number | null;
  classHighestFinalScore?: number | null;
  overallRemark?: string;
  schoolClosed?: string;
  nextTermBegins?: string;
  attendance: {
    daysPresent: number;
    daysAbsent: number;
    daysLate: number;
  };
  conduct: string;
  comments: string;
  classTeacherComment?: string;
  principalComment?: string;
};

function fmt(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

function gradeBadgeClass(grade: string): string {
  switch (grade) {
    case 'A':
      return 'bg-emerald-100 text-emerald-800 ring-emerald-200';
    case 'B':
      return 'bg-sky-100 text-sky-800 ring-sky-200';
    case 'C':
      return 'bg-amber-100 text-amber-800 ring-amber-200';
    case 'D':
      return 'bg-orange-100 text-orange-800 ring-orange-200';
    case 'E':
      return 'bg-slate-100 text-slate-700 ring-slate-200';
    case 'F':
      return 'bg-red-100 text-red-800 ring-red-200';
    default:
      return 'bg-slate-100 text-slate-700 ring-slate-200';
  }
}

function deriveTotals(data: ReportCardViewData) {
  const totalFinalScore =
    data.totalFinalScore ??
    Math.round(data.results.reduce((sum, row) => sum + row.total, 0) * 100) / 100;
  const averageScore =
    data.averageScore ??
    (data.results.length > 0
      ? Math.round((totalFinalScore / data.results.length) * 100) / 100
      : 0);
  const overallRemark = data.overallRemark ?? (averageScore >= 50 ? 'PASS' : 'FAIL');
  return { totalFinalScore, averageScore, overallRemark };
}

function Fact({ label, value, emphasis }: { label: string; value: string; emphasis?: boolean }) {
  return (
    <div className="border-[#d6ddd4] px-3 py-2.5 [&:not(:nth-child(3n))]:border-r border-b [&:nth-last-child(-n+3)]:border-b-0">
      <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-slate-500">{label}</p>
      <p
        className={`mt-1 truncate text-[12.5px] ${
          emphasis ? 'font-mono font-bold text-emerald-950' : 'font-semibold text-slate-800'
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function Metric({
  label,
  value,
  featured,
}: {
  label: string;
  value: string;
  featured?: boolean;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-md border px-3 py-2.5 ${
        featured
          ? 'border-emerald-950 bg-[linear-gradient(160deg,#16573a,#082a19)] text-white shadow-sm'
          : 'border-emerald-900/15 bg-[linear-gradient(180deg,rgba(255,255,255,.96),rgba(246,249,244,.96))]'
      }`}
    >
      <p
        className={`text-[9px] font-semibold uppercase tracking-[0.12em] ${
          featured ? 'text-white/70' : 'text-slate-500'
        }`}
      >
        {label}
      </p>
      <p
        className={`mt-1 font-serif text-xl font-semibold leading-none ${
          featured ? 'text-white' : 'text-emerald-950'
        }`}
      >
        {value}
      </p>
      {featured ? (
        <span
          aria-hidden="true"
          className="absolute right-0 top-0 h-0 w-0 border-l-[26px] border-t-[26px] border-l-transparent border-t-[#b98a2e]/85"
        />
      ) : null}
    </div>
  );
}

export function ReportCardView({ data }: { data: ReportCardViewData }) {
  const { totalFinalScore, averageScore, overallRemark } = deriveTotals(data);
  const principalComment = data.principalComment || data.comments;
  const teacherComment = data.classTeacherComment || 'Satisfactory progress this term.';
  const today = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <article className="relative overflow-hidden rounded-xl border border-emerald-900/15 bg-[#fffdf8] shadow-[0_18px_45px_rgba(8,42,25,0.14)]">
      {/* Centered school crest sits behind the whole report */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center">
        <Image
          src={SCHOOL_BRAND.logoPrintPath ?? SCHOOL_BRAND.logoPath}
          alt=""
          width={720}
          height={720}
          className="w-[78%] max-w-[520px] select-none opacity-[0.07] mix-blend-multiply grayscale"
          priority={false}
        />
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-3 z-0 rounded-lg border border-[#b98a2e]/40" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-[18px] z-0 rounded-md border border-emerald-900/15" />

      <div className="relative z-10">
        <header className="grid grid-cols-[auto_1fr] items-center gap-4 border-b border-[#b98a2e]/35 px-4 pb-3.5 pt-5 sm:grid-cols-[auto_1fr_auto] sm:px-6">
          <div className="flex h-[68px] w-[62px] items-center justify-center rounded-md border border-emerald-900/15 bg-white shadow-[inset_0_0_0_3px_rgba(185,138,46,0.12)]">
            <Image
              src={SCHOOL_BRAND.logoPath}
              alt={`${SCHOOL_BRAND.shortName} logo`}
              width={96}
              height={104}
              className="h-14 w-auto"
              priority
            />
          </div>
          <div className="text-center">
            <h2 className="font-serif text-[15px] font-bold uppercase leading-tight tracking-[0.05em] text-[#082a19] sm:text-lg">
              {SCHOOL_BRAND.name}
            </h2>
            <span className="mx-auto mt-1.5 block h-px w-24 bg-[#b98a2e] relative after:absolute after:left-1/2 after:top-[-2.5px] after:h-1 after:w-1 after:-translate-x-1/2 after:rotate-45 after:bg-[#b98a2e]" />
            <p className="mt-1 text-[11px] font-semibold text-[#16573a]">{SCHOOL_BRAND.address}</p>
            <p className="text-[10px] text-slate-500">TEL: {schoolPhoneLine()}</p>
            <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.16em] text-[#b98a2e]">
              {SCHOOL_BRAND.motto}
            </p>
          </div>
          <div className="hidden w-32 rounded-md border border-emerald-900/20 border-t-[3px] border-t-[#0b3d24] bg-white/80 px-2 py-2 text-center sm:block">
            <p className="text-[8px] font-semibold uppercase tracking-[0.16em] text-slate-500">Session</p>
            <p className="text-[11px] font-bold text-[#082a19]">{data.academicSession}</p>
            <p className="mt-1.5 text-[8px] font-semibold uppercase tracking-[0.16em] text-slate-500">Term</p>
            <p className="text-[11px] font-bold text-[#082a19]">{data.term}</p>
          </div>
        </header>

        <div className="px-4 pb-5 pt-4 sm:px-6">
          <div className="mb-4 flex items-center gap-3">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#b98a2e]/70" />
            <h3 className="whitespace-nowrap rounded-full bg-[linear-gradient(180deg,#16573a,#082a19)] px-5 py-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.22em] text-white shadow-sm sm:text-[11.5px]">
              {reportTitleForTerm(data.term)}
            </h3>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#b98a2e]/70" />
          </div>

          <section className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
            <div className="grid grid-cols-1 overflow-hidden rounded-md border border-[#d6ddd4] bg-white/75 sm:grid-cols-3">
              <Fact label="Student's Name" value={data.studentName} emphasis />
              <Fact label="Admission No" value={data.admissionNumber} emphasis />
              <Fact label="Class" value={data.className} />
              <Fact label="Class Position" value={data.position} />
              <Fact label="School Closed" value={data.schoolClosed || '—'} />
              <Fact label="Next Term Begins" value={data.nextTermBegins || '—'} />
            </div>
            <div className="flex min-h-[88px] w-full items-center justify-center rounded-md border border-dashed border-emerald-900/30 bg-white/60 px-3 text-center text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-500 sm:w-[74px]">
              Student
              <br />
              Photo
            </div>
          </section>

          <section className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Metric label="Total Final Score" value={fmt(totalFinalScore)} />
            <Metric label="Average Score" value={fmt(averageScore)} />
            <Metric label="GPA · Grade" value={`${fmt(data.gpa)} · ${data.overallGrade}`} />
            <Metric label="Overall Remark" value={overallRemark} featured />
          </section>

          <div className="mb-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-sm border-y border-emerald-900/10 bg-[#b98a2e]/5 px-3 py-1.5 text-[10px] text-slate-600">
            <span>
              Class Lowest <b className="text-[#082a19]">{fmt(data.classLowestFinalScore)}</b>
            </span>
            <span>
              Class Highest <b className="text-[#082a19]">{fmt(data.classHighestFinalScore)}</b>
            </span>
            <span>
              Attendance <b className="text-[#082a19]">{data.attendance.daysPresent}</b> present ·{' '}
              <b className="text-[#082a19]">{data.attendance.daysAbsent}</b> absent ·{' '}
              <b className="text-[#082a19]">{data.attendance.daysLate}</b> late
            </span>
            <span>
              Conduct <b className="text-[#082a19]">{data.conduct}</b>
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.08em] ${
                overallRemark === 'PASS' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
              }`}
            >
              {overallRemark}
            </span>
          </div>

          <div className="overflow-x-auto rounded-md border border-emerald-900/20 bg-white/90">
            <table className="w-full min-w-[820px] border-collapse text-[10.5px]">
              <thead>
                <tr className="bg-[linear-gradient(180deg,#16573a,#082a19)] text-white [&>th]:border-b-2 [&>th]:border-b-[#b98a2e] [&>th]:px-1.5 [&>th]:py-2 [&>th]:text-[9px] [&>th]:font-bold [&>th]:uppercase [&>th]:leading-tight [&>th]:tracking-[0.07em]">
                  <th className="text-left">Subjects</th>
                  <th className="text-center">CA1<span className="block font-normal opacity-70">20</span></th>
                  <th className="text-center">CA2<span className="block font-normal opacity-70">20</span></th>
                  <th className="text-center">Exam<span className="block font-normal opacity-70">60</span></th>
                  <th className="text-center">Total<span className="block font-normal opacity-70">100</span></th>
                  <th className="text-center">Min</th>
                  <th className="text-center">Max</th>
                  <th className="text-center">Class Avg</th>
                  <th className="text-center">PosT</th>
                  <th className="text-left">Remark</th>
                  <th className="text-center">Grade</th>
                </tr>
              </thead>
              <tbody>
                {data.results.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="px-3 py-6 text-center text-slate-500">
                      No subject results recorded for this term.
                    </td>
                  </tr>
                ) : (
                  data.results.map((row, idx) => (
                    <tr
                      key={`${row.subject}-${idx}`}
                      className="border-b border-emerald-900/10 last:border-b-0 even:bg-emerald-900/[0.035]"
                    >
                      <td className="px-1.5 py-1.5 font-bold text-[#082a19]">{row.subject}</td>
                      <td className="px-1.5 py-1.5 text-center">{fmt(row.ca1)}</td>
                      <td className="px-1.5 py-1.5 text-center">{fmt(row.ca2)}</td>
                      <td className="px-1.5 py-1.5 text-center">{fmt(row.exam)}</td>
                      <td className="bg-[#b98a2e]/10 px-1.5 py-1.5 text-center font-extrabold text-[#082a19]">
                        {fmt(row.total)}
                      </td>
                      <td className="px-1.5 py-1.5 text-center text-slate-500">{fmt(row.minInClass)}</td>
                      <td className="px-1.5 py-1.5 text-center text-slate-500">{fmt(row.maxInClass)}</td>
                      <td className="px-1.5 py-1.5 text-center text-slate-500">{fmt(row.classAverage)}</td>
                      <td className="px-1.5 py-1.5 text-center">{row.positionInSubject || '—'}</td>
                      <td className="px-1.5 py-1.5 text-[10px] text-slate-600">{row.comment}</td>
                      <td className="px-1.5 py-1.5 text-center">
                        <span
                          className={`inline-block min-w-[1.65rem] rounded px-1.5 py-0.5 text-[10px] font-extrabold ring-1 ${gradeBadgeClass(row.grade)}`}
                        >
                          {row.grade}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-emerald-900/15 border-l-[3px] border-l-[#b98a2e] bg-white/70 px-3 py-2 text-[9.5px] text-slate-600">
            <span className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#082a19]">
              Key to Ratings
            </span>
            {NIGERIAN_GRADING_SCALE.map((s) => (
              <span key={s.grade} className="whitespace-nowrap">
                <b className="text-[#b98a2e]">{s.grade}</b> {s.min}–{s.max}
              </span>
            ))}
          </div>

          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <div className="min-h-[76px] rounded-md border border-emerald-900/20 bg-white/85 px-3.5 py-2.5">
              <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#b98a2e]">
                Class Teacher&apos;s Comment
              </p>
              <p className="mt-1.5 font-serif text-[12px] italic text-slate-800">{teacherComment}</p>
            </div>
            <div className="min-h-[76px] rounded-md border border-emerald-900/20 bg-white/85 px-3.5 py-2.5">
              <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#b98a2e]">
                Principal&apos;s Comment
              </p>
              <p className="mt-1.5 font-serif text-[12px] italic text-slate-800">{principalComment}</p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 items-end gap-4">
            <div className="text-center">
              <div className="h-7 border-b border-emerald-900/45" />
              <p className="mt-1.5 text-[8.5px] font-bold uppercase tracking-[0.12em] text-slate-500">
                Class Teacher
              </p>
            </div>
            <div className="justify-self-center text-center">
              <div className="-rotate-6 rounded-full border-[1.6px] border-emerald-900/55 bg-white/60 px-3 py-3 text-[#082a19]">
                <p className="text-[8px] font-extrabold uppercase leading-tight">
                  {SCHOOL_BRAND.shortName}
                </p>
                <p className="text-[6.5px] uppercase tracking-[0.16em] text-[#b98a2e]">Official</p>
                <p className="text-[6.5px] text-slate-500">{today}</p>
              </div>
            </div>
            <div className="text-center">
              <div className="h-7 border-b border-emerald-900/45" />
              <p className="mt-1.5 text-[8.5px] font-bold uppercase tracking-[0.12em] text-slate-500">
                Principal
              </p>
            </div>
          </div>

          <p className="mt-4 text-center text-[8px] uppercase tracking-[0.1em] text-slate-400">
            Issued by {SCHOOL_BRAND.name} · Valid without alteration · Printed {today}
          </p>
        </div>
      </div>
    </article>
  );
}
