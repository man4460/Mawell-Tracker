export interface NotionTaskRow {
  id: string;
  name: string;
  status: string;
  category: string;
  dueMonth: string;
  assignee: string;
  notes: string;
  /** ลิงก์เปิดหน้าใน Notion (แท็บใหม่) */
  notionUrl: string;
}

/** ชื่อ property ใน Notion ที่ใช้ map แต่ละฟิลด์ (ตรงกับหัวคอลัมน์ใน Notion) */
export type NotionFieldKeys = {
  title: string;
  status: string;
  category: string;
  dueMonth: string;
  assignee: string;
  notes: string;
};

export function notionPagePublicUrl(pageId: string): string {
  const id = pageId.replace(/-/g, '');
  return `https://www.notion.so/${id}`;
}

export type NotionPageInput = {
  id: string;
  properties?: Record<string, unknown>;
};

/** ดึงข้อความจาก property หลายแบบที่ Notion ใช้จริง */
export function stringFromNotionProperty(props: Record<string, unknown>, key: string): string {
  const raw = props[key];
  if (!raw || typeof raw !== 'object') return '';
  const o = raw as Record<string, unknown>;
  const t = o.type;

  if (t === 'title' && Array.isArray(o.title)) {
    const first = o.title[0] as { plain_text?: string } | undefined;
    return first?.plain_text ?? '';
  }
  if (t === 'rich_text' && Array.isArray(o.rich_text)) {
    const first = o.rich_text[0] as { plain_text?: string } | undefined;
    return first?.plain_text ?? '';
  }
  if (t === 'select' && o.select && typeof o.select === 'object') {
    return ((o.select as { name?: string }).name ?? '').trim();
  }
  /** Notion "Status" column (ไม่ใช่ select) */
  if (t === 'status' && o.status && typeof o.status === 'object') {
    return ((o.status as { name?: string }).name ?? '').trim();
  }
  if (t === 'multi_select' && Array.isArray(o.multi_select) && o.multi_select.length > 0) {
    const first = o.multi_select[0] as { name?: string };
    return (first?.name ?? '').trim();
  }
  if (t === 'people' && Array.isArray(o.people) && o.people.length > 0) {
    const p = o.people[0] as { name?: string };
    return (p?.name ?? '').trim();
  }
  if (t === 'date' && o.date && typeof o.date === 'object') {
    const d = o.date as { start?: string; end?: string };
    if (d.start && d.end && d.start !== d.end) return `${d.start} → ${d.end}`;
    return d.start ?? '';
  }

  return '';
}

export function mapNotionPageToTask(page: NotionPageInput, keys: NotionFieldKeys): NotionTaskRow {
  const p = page.properties ?? {};
  return {
    id: page.id,
    name: stringFromNotionProperty(p, keys.title) || 'Untitled',
    status: stringFromNotionProperty(p, keys.status) || 'รอ',
    category: stringFromNotionProperty(p, keys.category) || 'ทั้งหมด',
    dueMonth: stringFromNotionProperty(p, keys.dueMonth),
    assignee: stringFromNotionProperty(p, keys.assignee),
    notes: stringFromNotionProperty(p, keys.notes),
    notionUrl: notionPagePublicUrl(page.id),
  };
}
