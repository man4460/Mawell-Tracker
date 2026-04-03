'use client';

import { useCallback, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import type { NotionTask } from '@/lib/notion';

const statusStyles: Record<string, string> = {
  '✅ เสร็จแล้ว': 'bg-emerald-100 text-emerald-700',
  '🔄 กำลังดำเนินการ': 'bg-yellow-100 text-yellow-700',
  '⚠️ ติดปัญหา': 'bg-red-100 text-red-700',
  '📝 รอดำเนินการ': 'bg-slate-100 text-slate-600',
};

const categories = ['ทั้งหมด', '🚛 ขนส่ง', '📦 จัดจ้าง', '💰 งบ/IT', '📋 ทะเบียน', 'พัฒนาทีม', '📁 Project'];

/** งานที่ถือว่าเสร็จ (รองรับชื่อจาก Notion หลายแบบ) */
function isDoneStatus(status: string): boolean {
  const t = status.trim();
  if (!t) return false;
  if (t.includes('✅')) return true;
  if (/เสร็จแล้ว/i.test(t)) return true;
  if (/^(done|complete|closed|completed)$/i.test(t)) return true;
  return false;
}

/** ตัวเลขยิ่งน้อยยิ่งอยู่บน — ติดปัญหาก่อน แล้วกำลังทำ แล้วรอ */
const ACTIVE_STATUS_ORDER: Record<string, number> = {
  '⚠️ ติดปัญหา': 0,
  '🔄 กำลังดำเนินการ': 1,
  '📝 รอดำเนินการ': 2,
  รอ: 3,
};

function activeStatusRank(status: string): number {
  if (status in ACTIVE_STATUS_ORDER) return ACTIVE_STATUS_ORDER[status];
  return 40;
}

function sortActiveTasks(a: NotionTask, b: NotionTask): number {
  const ra = activeStatusRank(a.status);
  const rb = activeStatusRank(b.status);
  if (ra !== rb) return ra - rb;
  const da = (a.dueMonth || '').trim();
  const db = (b.dueMonth || '').trim();
  if (da && !db) return -1;
  if (!da && db) return 1;
  if (da && db && da !== db) return da.localeCompare(db, 'th');
  return a.name.localeCompare(b.name, 'th');
}

function sortDoneTasks(a: NotionTask, b: NotionTask): number {
  return a.name.localeCompare(b.name, 'th');
}

function partitionAndSortTasks(list: NotionTask[]): { active: NotionTask[]; done: NotionTask[] } {
  const active: NotionTask[] = [];
  const done: NotionTask[] = [];
  for (const t of list) {
    if (isDoneStatus(t.status)) done.push(t);
    else active.push(t);
  }
  active.sort(sortActiveTasks);
  done.sort(sortDoneTasks);
  return { active, done };
}

function TaskCard({ task }: { task: NotionTask }) {
  return (
    <div
      className="dash-card p-5 transition hover:shadow-[0_18px_36px_-12px_rgb(0_0_191_/_0.12)]"
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <h3 className="pr-2 font-semibold text-indigo-950/90">{task.name}</h3>
        <span
          className={`shrink-0 rounded-full px-2 py-1 text-xs whitespace-nowrap ${statusStyles[task.status] || 'bg-slate-100'}`}
        >
          {task.status}
        </span>
      </div>
      <div className="space-y-1 text-sm">
        <p className="text-indigo-950/55">📁 {task.category}</p>
        <p className="text-indigo-950/55">📅 {task.dueMonth || '-'}</p>
        <p className="text-indigo-950/55">👤 {task.assignee || '-'}</p>
      </div>
      {task.notes ? (
        <p className="mt-3 line-clamp-2 text-xs text-indigo-950/45">{task.notes}</p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2 border-t border-indigo-100/50 pt-3">
        <a
          href={task.notionUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-primary)] hover:underline"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          เปิดใน Notion
        </a>
      </div>
    </div>
  );
}

export default function TaskList({
  initialTasks,
  notionReady,
}: {
  initialTasks: NotionTask[];
  notionReady: boolean;
}) {
  const [tasks, setTasks] = useState<NotionTask[]>(initialTasks);
  const [activeTab, setActiveTab] = useState('ทั้งหมด');
  const [loading, setLoading] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!notionReady) return;
    setLoading(true);
    setClientError(null);
    try {
      const res = await fetch('/api/tasks', { cache: 'no-store' });
      const data = (await res.json()) as NotionTask[] | { error?: string; detail?: string };
      if (!res.ok) {
        const msg =
          typeof data === 'object' && data !== null && 'detail' in data && data.detail
            ? String(data.detail)
            : typeof data === 'object' && data !== null && 'error' in data && data.error
              ? String(data.error)
              : `HTTP ${res.status}`;
        setClientError(msg);
        return;
      }
      setTasks(Array.isArray(data) ? data : []);
    } catch (e) {
      setClientError(e instanceof Error ? e.message : 'โหลดไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  }, [notionReady]);

  const filteredTasks =
    activeTab === 'ทั้งหมด' ? tasks : tasks.filter((t) => t.category === activeTab);

  const { active: activeTasks, done: doneTasks } = partitionAndSortTasks(filteredTasks);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveTab(cat)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === cat
                  ? 'border-transparent text-white shadow-sm'
                  : 'dash-btn-ghost border-indigo-200/55 !rounded-full'
              }`}
              style={activeTab === cat ? { backgroundColor: '#0000BF' } : undefined}
            >
              {cat}
            </button>
          ))}
        </div>
        {notionReady && (
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200/50 bg-white/60 px-4 py-2.5 text-sm font-medium text-indigo-900/80 shadow-sm backdrop-blur-sm transition hover:bg-indigo-50/80 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'กำลังโหลด…' : 'โหลดใหม่จาก Notion'}
          </button>
        )}
      </div>

      {clientError && (
        <div className="mb-4 rounded-xl border border-red-200/80 bg-red-50/90 px-3 py-2 text-sm text-red-800">
          <span className="font-medium">โหลดใหม่ไม่สำเร็จ:</span>{' '}
          <span className="break-all font-mono text-xs">{clientError}</span>
        </div>
      )}

      {filteredTasks.length === 0 ? (
        <div className="py-12 text-center text-slate-500">
          {tasks.length === 0 && notionReady
            ? 'ยังไม่มีงาน — ตรวจสอบว่า Notion database มีแถวและ integration มีสิทธิ์อ่าน'
            : 'ไม่มีงานในหมวดนี้'}
        </div>
      ) : (
        <div className="space-y-10">
          <section>
            <h2 className="mb-1 text-sm font-semibold tracking-wide text-indigo-950/90 uppercase">
              ต้องทำก่อน
            </h2>
            <p className="mb-4 text-xs text-indigo-950/45">
              เรียงตามความเร่งด่วน: ติดปัญหา → กำลังทำ → รอดำเนินการ จากนั้นตามกำหนด/ชื่อ
            </p>
            {activeTasks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-indigo-200/60 bg-indigo-50/40 px-4 py-6 text-center text-sm text-indigo-950/50">
                ไม่มีงานที่ยังไม่เสร็จในมุมมองนี้
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {activeTasks.map((task) => (
                  <TaskCard key={task.id} task={task} />
                ))}
              </div>
            )}
          </section>

          {doneTasks.length > 0 ? (
            <section className="border-t border-indigo-100/80 pt-10">
              <h2 className="mb-1 text-sm font-semibold tracking-wide text-emerald-800/90 uppercase">
                เสร็จแล้ว
              </h2>
              <p className="mb-4 text-xs text-indigo-950/45">
                {doneTasks.length} รายการ — แยกจากงานที่ยังต้องทำ
              </p>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 opacity-90">
                {doneTasks.map((task) => (
                  <TaskCard key={task.id} task={task} />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
