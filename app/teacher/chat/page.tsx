import { MessagesWorkspace } from '@/components/messages/messages-workspace';

export const dynamic = 'force-dynamic';

export default function TeacherChatPage() {
  return (
    <MessagesWorkspace
      eyebrow="Teacher portal"
      title="Messages"
      description="Write to your students, colleagues and the school office."
    />
  );
}
