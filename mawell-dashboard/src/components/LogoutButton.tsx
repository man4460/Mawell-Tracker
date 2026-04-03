'use client';

import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-indigo-950/65 transition-colors hover:bg-rose-50/90 hover:text-rose-700"
    >
      <LogOut className="h-5 w-5 shrink-0 text-indigo-400/80 transition-colors group-hover:text-rose-600" />
      ออกจากระบบ
    </button>
  );
}
