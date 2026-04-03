'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, User } from 'lucide-react';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data.error === 'string' ? data.error : 'เข้าสู่ระบบไม่สำเร็จ');
        setLoading(false);
        return;
      }
      const role = data.role === 'user' ? 'user' : 'admin';
      const next = nextPath.startsWith('/') ? nextPath : '/';
      const dest =
        role === 'user'
          ? '/company-finance'
          : next;
      router.push(dest);
      router.refresh();
    } catch {
      setError('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้');
    }
    setLoading(false);
  }

  return (
    <div className="flex w-full flex-col items-center">
      <div className="mb-8 text-center">
        <div
          className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-2xl font-bold text-white shadow-lg"
          style={{ backgroundColor: '#0000BF' }}
        >
          M
        </div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">แอปเดียวจบ</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Mawell</h1>
        <p className="mt-2 text-sm text-slate-500">งาน · การเงินส่วนตัว · บริษัท — เข้าสู่ระบบเพื่อใช้งาน</p>
      </div>

      <div className="w-full rounded-2xl border border-slate-200/80 bg-white/90 p-8 shadow-xl shadow-slate-200/50 backdrop-blur">
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
          )}
          <div>
            <label htmlFor="username" className="mb-2 block text-sm font-medium text-slate-600">
              ชื่อผู้ใช้
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none ring-[#0000BF]/20 transition focus:border-[#0000BF] focus:ring-2"
                placeholder="เช่น admin"
                required
              />
            </div>
          </div>
          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-600">
              รหัสผ่าน
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none ring-[#0000BF]/20 transition focus:border-[#0000BF] focus:ring-2"
                placeholder="••••••••"
                required
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl py-3 text-sm font-semibold text-white shadow-md transition hover:opacity-95 disabled:opacity-60"
            style={{ backgroundColor: '#0000BF' }}
          >
            {loading ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบ'}
          </button>
        </form>
        <p className="mt-6 text-center text-xs text-slate-400">
          บัญชีเริ่มต้น: แอดมิน <code className="rounded bg-slate-100 px-1">admin</code> /{' '}
          <code className="rounded bg-slate-100 px-1">admin123</code> · ผู้ใช้{' '}
          <code className="rounded bg-slate-100 px-1">employee</code> /{' '}
          <code className="rounded bg-slate-100 px-1">employee123</code> (เห็นเฉพาะการเงินบริษัท)
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] w-full items-center justify-center text-slate-500">กำลังโหลด…</div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
