'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export default function FinanceSlipThumb({
  scope,
  rel,
}: {
  scope: 'personal' | 'company';
  rel: string;
}) {
  const [open, setOpen] = useState(false);
  const base = scope === 'personal' ? '/api/personal-finance/slip' : '/api/company-finance/slip';
  const href = `${base}?rel=${encodeURIComponent(rel)}`;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const overlay = open ? (
      <div
        className="fixed inset-0 z-[9999] box-border flex items-center justify-center bg-indigo-950/65 p-3 backdrop-blur-md sm:p-5"
        style={{
          paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
          paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
          paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
        }}
        role="dialog"
        aria-modal="true"
        aria-label="สลิป"
        onClick={() => setOpen(false)}
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="absolute z-[10000] rounded-xl border border-white/30 bg-white/15 p-2.5 text-white backdrop-blur-sm transition hover:bg-white/25"
          style={{
            top: 'max(0.75rem, env(safe-area-inset-top))',
            right: 'max(0.75rem, env(safe-area-inset-right))',
          }}
          aria-label="ปิด"
        >
          <X className="h-5 w-5" />
        </button>
        <div
          className="flex max-h-[min(100dvh,100vh)] w-full max-w-[min(100dvw,100vw)] items-center justify-center"
          onClick={(e) => e.stopPropagation()}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={href}
            alt="สลิปเต็ม"
            className="max-h-[min(calc(100dvh-4.5rem),calc(100vh-4.5rem))] max-w-[min(calc(100dvw-2rem),calc(100vw-2rem))] h-auto w-auto object-contain rounded-2xl border border-white/20 shadow-2xl shadow-indigo-950/40"
          />
        </div>
      </div>
    ) : null;

  const canPortal = typeof document !== 'undefined';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="shrink-0 overflow-hidden rounded-lg border border-indigo-200/50 bg-white/90 shadow-sm transition hover:border-indigo-300/70 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2"
        title="ดูสลิป"
        aria-label="ดูสลิปขยาย"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={href} alt="" className="h-12 w-12 object-cover" loading="lazy" />
      </button>

      {overlay && canPortal ? createPortal(overlay, document.body) : null}
    </>
  );
}
