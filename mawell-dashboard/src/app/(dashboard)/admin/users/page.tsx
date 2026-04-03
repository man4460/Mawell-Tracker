'use client';

import { useEffect, useState } from 'react';
import PageHeader from '@/components/PageHeader';
import { Plus, Trash2, Shield, User } from 'lucide-react';

type Row = { id: number; username: string; role: 'admin' | 'user'; created_at?: string };

export default function AdminUsersPage() {
  const [users, setUsers] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'admin' | 'user'>('user');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/users');
      if (!res.ok) throw new Error('load failed');
      setUsers(await res.json());
    } catch {
      setUsers([]);
    }
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, role }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data.error === 'string' ? data.error : 'บันทึกไม่สำเร็จ');
        setBusy(false);
        return;
      }
      setUsername('');
      setPassword('');
      setRole('user');
      await load();
    } catch {
      setError('เชื่อมต่อไม่สำเร็จ');
    }
    setBusy(false);
  }

  async function handleRoleChange(id: number, nextRole: 'admin' | 'user') {
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, role: nextRole }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(typeof data.error === 'string' ? data.error : 'อัปเดตไม่สำเร็จ');
      return;
    }
    await load();
  }

  async function handleDelete(id: number) {
    if (!confirm('ลบผู้ใช้นี้?')) return;
    const res = await fetch(`/api/admin/users?id=${id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(typeof data.error === 'string' ? data.error : 'ลบไม่สำเร็จ');
      return;
    }
    await load();
  }

  return (
    <div>
      <PageHeader
        title="จัดการผู้ใช้"
        description="แอดมินเห็นทุกโมดูล · ผู้ใช้ทั่วไปเข้าได้เฉพาะการเงินบริษัท"
      />

      <div className="mb-8 dash-card p-5 md:p-6">
        <h3 className="mb-4 font-semibold text-slate-800">เพิ่มผู้ใช้</h3>
        <form onSubmit={handleCreate} className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-end">
          {error && (
            <div className="w-full rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
          )}
          <input
            type="text"
            placeholder="ชื่อผู้ใช้"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm md:w-48"
            required
            minLength={2}
          />
          <input
            type="password"
            placeholder="รหัสผ่าน"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm md:w-48"
            required
            minLength={4}
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as 'admin' | 'user')}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm md:w-44"
          >
            <option value="user">ผู้ใช้ (เฉพาะการเงินบริษัท)</option>
            <option value="admin">แอดมิน</option>
          </select>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            เพิ่ม
          </button>
        </form>
      </div>

      <div className="dash-card p-5 md:p-6">
        <h3 className="mb-4 font-semibold text-slate-800">รายชื่อผู้ใช้</h3>
        {loading ? (
          <p className="text-slate-500">กำลังโหลด…</p>
        ) : users.length === 0 ? (
          <p className="text-slate-500">ไม่มีผู้ใช้</p>
        ) : (
          <div className="max-h-[28rem] overflow-y-auto rounded-xl border border-slate-100">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">ชื่อผู้ใช้</th>
                  <th className="px-4 py-3">บทบาท</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="bg-white hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-medium text-slate-800">{u.username}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {u.role === 'admin' ? (
                          <Shield className="h-4 w-4 text-[var(--color-primary)]" />
                        ) : (
                          <User className="h-4 w-4 text-slate-400" />
                        )}
                        <select
                          value={u.role}
                          onChange={(e) => void handleRoleChange(u.id, e.target.value as 'admin' | 'user')}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
                        >
                          <option value="user">ผู้ใช้</option>
                          <option value="admin">แอดมิน</option>
                        </select>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDelete(u.id)}
                        className="inline-flex rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="ลบ"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
