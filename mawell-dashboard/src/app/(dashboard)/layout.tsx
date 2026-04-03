import { cookies } from 'next/headers';
import DashboardShell from '@/components/DashboardShell';
import { SESSION_COOKIE, getSessionSecret, verifyAndParseSession } from '@/lib/session';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const session = await verifyAndParseSession(token, getSessionSecret());
  const userRole = session?.role ?? 'admin';

  return <DashboardShell userRole={userRole}>{children}</DashboardShell>;
}
