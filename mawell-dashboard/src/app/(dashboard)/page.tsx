import Link from 'next/link';
import { ClipboardList, Building2, User, ArrowUpRight, Sparkles } from 'lucide-react';

const modules = [
  {
    href: '/tasks',
    title: 'งาน (BOT)',
    description: 'ติดตามสถานะจาก Notion แยกหมวด ขนส่ง งบ/IT ฯลฯ',
    icon: ClipboardList,
    className:
      'md:col-span-2 md:row-span-1 border-violet-200/60 bg-gradient-to-br from-white via-violet-50/40 to-white',
    iconBg: 'bg-[var(--color-primary)] text-white',
  },
  {
    href: '/personal-finance',
    title: 'การเงินส่วนตัว',
    description: 'รายรับ รายจ่าย กราฟ และรายการ — บัญชีคุณเอง',
    icon: User,
    className: 'border-teal-200/50 bg-gradient-to-br from-white to-teal-50/35',
    iconBg: 'bg-teal-600 text-white',
  },
  {
    href: '/company-finance',
    title: 'การเงินบริษัท',
    description: 'แยกเต็มที่จากส่วนตัว สำหรับมาเวล',
    icon: Building2,
    className: 'border-violet-200/50 bg-gradient-to-br from-white to-violet-50/30',
    iconBg: 'bg-violet-600 text-white',
  },
] as const;

export default function DashboardHomePage() {
  return (
    <div className="space-y-8">
      <section className="dash-card relative overflow-hidden p-6 md:p-8">
        <div
          className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-gradient-to-br from-[var(--color-primary-soft)] via-white to-red-100/50 opacity-70 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-16 h-48 w-48 rounded-full bg-gradient-to-tr from-blue-200/40 to-transparent opacity-60 blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50/80 px-3 py-1 text-xs font-medium text-slate-600">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              แอปเดียว — งานและการเงิน
            </p>
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">สวัสดี, ยินดีต้อนรับสู่ Mawell</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500">
              เลือกโมดูลด้านล่างเพื่อดูงานที่ติดตาม หรือจัดการรายรับรายจ่ายทั้งส่วนตัวและบริษัทในที่เดียว
            </p>
          </div>
          <Link
            href="/tasks"
            className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-[var(--color-primary)] px-4 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-[var(--color-primary-hover)]"
          >
            เริ่มที่งาน
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-400">โมดูล</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:grid-rows-[auto_auto]">
          {modules.map(({ href, title, description, icon: Icon, className, iconBg }) => (
            <Link
              key={href}
              href={href}
              className={`dash-card group relative flex flex-col p-6 transition hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-12px_rgb(0_0_191_/_0.15),0_12px_24px_-10px_rgb(220_38_38_/_0.08)] ${className}`}
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl shadow-sm ${iconBg}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-slate-200/80 bg-white/70 p-2 text-slate-400 transition group-hover:border-[var(--color-primary)]/30 group-hover:text-[var(--color-primary)]">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-900">{title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-500">{description}</p>
              <span className="mt-5 text-sm font-semibold text-[var(--color-primary)]">เปิดใช้งาน</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
