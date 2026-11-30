import { redirect } from 'next/navigation';

export default function AdminChatRedirect() {
  redirect('/admin/messages');
}
