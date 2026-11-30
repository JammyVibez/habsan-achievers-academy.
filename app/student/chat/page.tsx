import { MessagesWorkspace } from '@/components/messages/messages-workspace';

export const dynamic = 'force-dynamic';

export default function StudentChatPage() {
  return (
    <MessagesWorkspace
      eyebrow="Student portal"
      title="Messages"
      description="Message your teachers or the school office. Replies appear in your inbox."
    />
  );
}
