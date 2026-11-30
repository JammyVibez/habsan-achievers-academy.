import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MessagesWorkspace } from '@/components/messages/messages-workspace';

export const dynamic = 'force-dynamic';

export default function ChatPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <MessagesWorkspace
          eyebrow="Portal"
          title="Messages"
          description="Write to teachers and the school office. Replies arrive in the same inbox."
        />
      </main>
      <SiteFooter />
    </div>
  );
}
