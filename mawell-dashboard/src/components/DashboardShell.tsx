'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { Building2, ClipboardList, LayoutDashboard, Menu, User, UserCog, X } from 'lucide-react';
import LogoutButton from '@/components/LogoutButton';
import type { SessionRole } from '@/lib/session';

type NavItem = { href: string; label: string; icon: typeof LayoutDashboard };

const adminNavItems: NavItem[] = [
  { href: '/', label: 'ภาพรวม', icon: LayoutDashboard },
  { href: '/tasks', label: 'งาน (BOT)', icon: ClipboardList },
  { href: '/personal-finance', label: 'การเงินส่วนตัว', icon: User },
  { href: '/company-finance', label: 'การเงินบริษัท', icon: Building2 },
  { href: '/admin/users', label: 'จัดการผู้ใช้', icon: UserCog },
];

const userNavItems: NavItem[] = [{ href: '/company-finance', label: 'การเงินบริษัท', icon: Building2 }];

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

function DashboardNavLinks({
  pathname,
  items,
  onNavigate,
}: {
  pathname: string;
  items: NavItem[];
  onNavigate?: () => void;
}) {
  return (
    <ul className="space-y-1">
      {items.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                active
                  ? 'bg-[var(--color-primary-soft)]/95 text-[var(--color-primary)] shadow-sm ring-1 ring-[var(--color-primary)]/18'
                  : 'text-indigo-950/70 hover:bg-white/55 hover:text-indigo-950 hover:shadow-sm hover:ring-1 hover:ring-indigo-200/35'
              }`}
            >
              <Icon
                className={`h-5 w-5 shrink-0 ${active ? 'text-[var(--color-primary)]' : 'text-indigo-400/85'}`}
              />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function DashboardShell({
  children,
  userRole,
}: {
  children: ReactNode;
  userRole: SessionRole;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navItems = userRole === 'admin' ? adminNavItems : userNavItems;
  const homeHref = userRole === 'user' ? '/company-finance' : '/';

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  return (
    <div className="flex min-h-screen bg-[var(--app-canvas)]">
      <aside className="dash-sidebar relative z-30 hidden w-72 shrink-0 flex-col md:flex">
        <div className="border-b border-indigo-100/55 px-5 py-6">
          <Link
            href={homeHref}
            className="block outline-none ring-[var(--color-primary)] focus-visible:ring-2 focus-visible:ring-offset-2"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-indigo-400/90">Mawell</p>
            <h1 className="mt-1 text-lg font-bold tracking-tight text-indigo-950">
              {userRole === 'user' ? 'การเงินบริษัท' : 'ศูนย์ควบคุม'}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-indigo-950/50">
              {userRole === 'user' ? 'บันทึกและดูรายการบริษัทเท่านั้น' : 'งาน · การเงินส่วนตัว · บริษัท ในที่เดียว'}
            </p>
          </Link>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-indigo-900/40">เมนู</p>
          <DashboardNavLinks pathname={pathname} items={navItems} />
        </nav>
        <div className="border-t border-indigo-100/50 bg-gradient-to-t from-rose-50/20 to-transparent p-3">
          <LogoutButton />
        </div>
      </aside>

      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-indigo-950/35 backdrop-blur-sm md:hidden"
          aria-label="ปิดเมนู"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div
        className={`dash-sidebar fixed inset-y-0 left-0 z-50 flex w-[min(100%,288px)] flex-col shadow-[8px_0_40px_-12px_rgb(0_0_191_/_0.18)] transition-transform duration-200 ease-out md:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-indigo-100/55 px-4 py-4">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-indigo-400/90">Mawell</p>
            <span className="text-sm font-bold text-indigo-950">เมนู</span>
          </div>
          <button
            type="button"
            className="rounded-xl border border-indigo-200/45 bg-white/50 p-2 text-indigo-700/80 backdrop-blur-sm transition hover:bg-indigo-100/55"
            onClick={() => setMobileOpen(false)}
            aria-label="ปิด"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="min-h-0 flex-1 overflow-y-auto p-3">
          <DashboardNavLinks
            pathname={pathname}
            items={navItems}
            onNavigate={() => setMobileOpen(false)}
          />
        </nav>
        <div className="shrink-0 border-t border-indigo-100/50 bg-gradient-to-t from-rose-50/25 to-transparent p-3">
          <LogoutButton />
        </div>
      </div>

      <div className="relative flex min-h-screen min-w-0 flex-1 flex-col overflow-hidden">
        <div
          className="dashboard-gradient-animated pointer-events-none absolute inset-0 z-0"
          aria-hidden
        />
        <header className="relative z-20 flex shrink-0 items-center justify-between gap-3 border-b border-indigo-100/45 bg-white/75 px-4 py-3 shadow-[0_8px_32px_-12px_rgb(0_0_191_/_0.1)] backdrop-blur-xl md:hidden">
          <button
            type="button"
            className="rounded-xl border border-indigo-200/35 bg-white/55 p-2 text-indigo-800/90 backdrop-blur-sm transition hover:bg-indigo-50/80"
            onClick={() => setMobileOpen(true)}
            aria-label="เปิดเมนู"
          >
            <Menu className="h-6 w-6" />
          </button>
          <span className="truncate text-sm font-semibold text-indigo-950">
            {userRole === 'user' ? 'การเงินบริษัท' : 'Mawell'}
          </span>
          <span className="w-10" />
        </header>

        <main className="relative z-10 flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
