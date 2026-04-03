'use client';

import type { DateFilterState } from '@/lib/transaction-date-filter';

type Props = {
  filter: DateFilterState;
  onChange: (f: DateFilterState) => void;
  yearOptions: number[];
};

const MONTHS = [
  { v: 1, label: 'ม.ค.' },
  { v: 2, label: 'ก.พ.' },
  { v: 3, label: 'มี.ค.' },
  { v: 4, label: 'เม.ย.' },
  { v: 5, label: 'พ.ค.' },
  { v: 6, label: 'มิ.ย.' },
  { v: 7, label: 'ก.ค.' },
  { v: 8, label: 'ส.ค.' },
  { v: 9, label: 'ก.ย.' },
  { v: 10, label: 'ต.ค.' },
  { v: 11, label: 'พ.ย.' },
  { v: 12, label: 'ธ.ค.' },
];

function pickDefaultYear(yearOptions: number[], now: Date): number {
  const y = now.getFullYear();
  if (yearOptions.includes(y)) return y;
  return yearOptions[0] ?? y;
}

export default function FinanceFilterBar({ filter, onChange, yearOptions }: Props) {
  const now = new Date();
  const defaultYear = pickDefaultYear(yearOptions, now);

  return (
    <div className="dash-card mb-6 p-4 md:p-5">
      <p className="mb-3 text-sm font-semibold text-indigo-950/90">กรองตามช่วงเวลา</p>
      <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-end">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onChange({ mode: 'all' })}
            className={`text-sm font-medium transition ${
              filter.mode === 'all'
                ? 'rounded-full bg-[var(--color-primary)] px-4 py-2 text-white shadow-md shadow-indigo-900/15'
                : 'dash-btn-ghost'
            }`}
          >
            ทั้งหมด
          </button>
          <button
            type="button"
            onClick={() =>
              onChange({
                mode: 'month',
                year: filter.mode === 'month' ? filter.year : defaultYear,
                month: filter.mode === 'month' ? filter.month : 0,
              })
            }
            className={`text-sm font-medium transition ${
              filter.mode === 'month'
                ? 'rounded-full bg-[var(--color-primary)] px-4 py-2 text-white shadow-md shadow-indigo-900/15'
                : 'dash-btn-ghost'
            }`}
          >
            เดือน / ปี
          </button>
          <button
            type="button"
            onClick={() =>
              onChange({
                mode: 'range',
                from:
                  filter.mode === 'range'
                    ? filter.from
                    : new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10),
                to:
                  filter.mode === 'range'
                    ? filter.to
                    : now.toISOString().slice(0, 10),
              })
            }
            className={`text-sm font-medium transition ${
              filter.mode === 'range'
                ? 'rounded-full bg-[var(--color-primary)] px-4 py-2 text-white shadow-md shadow-indigo-900/15'
                : 'dash-btn-ghost'
            }`}
          >
            เลือกช่วงวันที่
          </button>
        </div>

        {filter.mode === 'month' && (
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs font-medium text-indigo-900/55">เดือน</label>
            <select
              value={filter.month}
              onChange={(e) =>
                onChange({ ...filter, month: Number(e.target.value) })
              }
              className="dash-field px-3 py-2 text-sm"
            >
              <option value={0}>ทุกเดือน</option>
              {MONTHS.map((m) => (
                <option key={m.v} value={m.v}>
                  {m.label}
                </option>
              ))}
            </select>
            <label className="text-xs font-medium text-indigo-900/55">ปี</label>
            <select
              value={filter.year}
              onChange={(e) =>
                onChange({ ...filter, year: Number(e.target.value) })
              }
              className="dash-field px-3 py-2 text-sm"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y + 543}
                </option>
              ))}
            </select>
            <span className="text-xs text-indigo-900/40">(พ.ศ.)</span>
          </div>
        )}

        {filter.mode === 'range' && (
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs font-medium text-indigo-900/55">จาก</label>
            <input
              type="date"
              value={filter.from}
              onChange={(e) => onChange({ ...filter, from: e.target.value })}
              className="dash-field px-3 py-2 text-sm"
            />
            <label className="text-xs font-medium text-indigo-900/55">ถึง</label>
            <input
              type="date"
              value={filter.to}
              onChange={(e) => onChange({ ...filter, to: e.target.value })}
              className="dash-field px-3 py-2 text-sm"
            />
          </div>
        )}
      </div>
    </div>
  );
}
