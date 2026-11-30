import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { ElearningHub } from '@/components/elearning/elearning-hub';

export const dynamic = 'force-dynamic';

export default function ElearningPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <ElearningHub />
      </main>
      <SiteFooter />
    </div>
  );
}
