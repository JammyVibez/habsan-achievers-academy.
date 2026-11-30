import { StudentResultsPanel } from '@/components/student/student-results-panel';

export default function StudentResultsPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-deep">Student portal</p>
        <h1 className="mt-1.5 mb-1.5 font-heading text-[26px] font-semibold leading-tight tracking-tight text-forest sm:text-[30px]">
          My results
        </h1>
        <p className="text-[13px] text-muted-foreground">
          Results are locked behind a <strong>result checking PIN</strong> — the same PIN used on the public &quot;Check
          Results&quot; page. Get a PIN from the school office or the{' '}
          <a href="/pin-shop" className="text-primary underline">
            PIN shop
          </a>
          .
        </p>
      </div>
      <StudentResultsPanel />
    </div>
  );
}
