import { redirect } from 'next/navigation';

export default function AdminAdmissionsRedirect() {
  redirect('/admin/admissions-applications');
}
