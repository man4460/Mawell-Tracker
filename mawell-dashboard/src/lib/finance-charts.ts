export function transactionsToCategoryPie(
  transactions: { category: string; amount: number }[]
): { name: string; value: number }[] {
  const map = new Map<string, number>();
  for (const t of transactions) {
    const c = t.category || 'ไม่ระบุหมวด';
    map.set(c, (map.get(c) ?? 0) + t.amount);
  }
  return Array.from(map.entries())
    .map(([name, value]) => ({ name, value }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value);
}
