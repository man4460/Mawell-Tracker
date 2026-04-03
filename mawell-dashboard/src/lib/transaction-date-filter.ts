import { endOfDay, parseISO, startOfDay } from 'date-fns';

export type TransactionLike = { date: string };

/** `month === 0` = ทุกเดือนในปีที่เลือก */
export type DateFilterState =
  | { mode: 'all' }
  | { mode: 'month'; year: number; month: number }
  | { mode: 'range'; from: string; to: string };

export function defaultDateFilter(): DateFilterState {
  const y = new Date().getFullYear();
  return { mode: 'month', year: y, month: 0 };
}

export function filterTransactionsByDate<T extends TransactionLike>(items: T[], filter: DateFilterState): T[] {
  if (filter.mode === 'all') return items;

  return items.filter((t) => {
    const d = parseISO(t.date);
    if (Number.isNaN(d.getTime())) return false;
    if (filter.mode === 'month') {
      if (d.getFullYear() !== filter.year) return false;
      if (filter.month === 0) return true;
      return d.getMonth() + 1 === filter.month;
    }
    let a = parseISO(filter.from);
    let b = parseISO(filter.to);
    if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return true;
    if (a > b) {
      const t = a;
      a = b;
      b = t;
    }
    const from = startOfDay(a);
    const to = endOfDay(b);
    return d >= from && d <= to;
  });
}

export function yearsFromTransactions<T extends TransactionLike>(items: T[]): number[] {
  const set = new Set<number>();
  const yNow = new Date().getFullYear();
  for (let y = yNow; y >= yNow - 10; y--) set.add(y);
  for (const t of items) {
    const d = parseISO(t.date);
    if (!Number.isNaN(d.getTime())) set.add(d.getFullYear());
  }
  return Array.from(set).sort((a, b) => b - a);
}
