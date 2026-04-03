'use client';

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

const COLORS = ['#0d9488', '#e11d48', '#4f46e5', '#a855f7', '#0ea5e9', '#db2777', '#6366f1', '#14b8a6'];

type Row = { name: string; value: number };

/** แสดงป้ายบน Pie เฉพาะชิ้นที่ใหญ่พอ — ชิ้นเล็กอ่านที่ Legend / Tooltip */
function pieLabel(props: { name?: string; percent?: number }) {
  const pct = props.percent ?? 0;
  if (pct < 0.08) return null;
  const name = props.name ?? '';
  const short = name.length > 10 ? `${name.slice(0, 8)}…` : name;
  return `${short} ${(pct * 100).toFixed(0)}%`;
}

export default function CategoryPieChart({ data }: { data: Row[] }) {
  if (data.length === 0) {
    return (
      <div className="chart-well flex h-72 flex-col items-center justify-center border border-dashed border-indigo-200/50 bg-indigo-50/25 px-4 text-center text-sm text-indigo-900/45">
        ยังไม่มีข้อมูลสำหรับแผนภูมิ
        <span className="mt-1 text-xs text-indigo-900/35">(สรุปจากชื่อหมวดในช่วงที่กรอง)</span>
      </div>
    );
  }

  return (
    <div className="chart-well recharts-font-scope h-72 min-h-[18rem] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%" minHeight={288}>
        <PieChart margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="40%"
            cy="50%"
            innerRadius={0}
            outerRadius={70}
            cornerRadius={6}
            paddingAngle={data.length > 5 ? 0.5 : 1.5}
            labelLine={data.length <= 7}
            label={data.length <= 10 ? pieLabel : false}
          >
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="#fff" strokeWidth={1} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value) => [`฿${Number(value).toLocaleString('th-TH')}`, 'จำนวน']}
            labelFormatter={(name) => String(name)}
            contentStyle={{
              fontFamily: 'var(--font-noto-thai), "Noto Sans Thai", ui-sans-serif, system-ui, sans-serif',
              fontSize: 13,
              borderRadius: 14,
                    border: '1px solid rgb(199 210 254 / 0.65)',
                    boxShadow: '0 12px 28px -8px rgb(0 0 191 / 0.09), 0 4px 12px -4px rgb(244 63 94 / 0.06)',
            }}
          />
          <Legend
            layout="vertical"
            align="right"
            verticalAlign="middle"
            wrapperStyle={{
              fontFamily: 'var(--font-noto-thai), "Noto Sans Thai", ui-sans-serif, system-ui, sans-serif',
              fontSize: 12,
              paddingLeft: 6,
              maxWidth: 200,
              maxHeight: 260,
              overflowY: 'auto',
            }}
            formatter={(value) => {
              const v = String(value);
              const total = data.reduce((s, d) => s + d.value, 0) || 1;
              const item = data.find((d) => d.name === v);
              const pct = item ? ((item.value / total) * 100).toFixed(1) : '0';
              const display = v.length > 20 ? `${v.slice(0, 18)}…` : v;
              return `${display} (${pct}%)`;
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
