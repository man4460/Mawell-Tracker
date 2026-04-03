import {
  mapNotionPageToTask,
  type NotionFieldKeys,
  type NotionPageInput,
  type NotionTaskRow,
} from '@/lib/notion-map';

const NOTION_VERSION = '2022-06-28';
const MAX_PAGES = 8;

export type NotionQueryResult =
  | { ok: true; tasks: NotionTaskRow[] }
  | { ok: false; status: number; message: string };

function getEnv(): { token: string; databaseId: string } | null {
  const token = process.env.NOTION_TOKEN?.trim();
  const rawId = process.env.NOTION_DATABASE_ID?.trim();
  if (!token || !rawId) return null;
  const databaseId = normalizeNotionDatabaseId(rawId);
  return { token, databaseId };
}

/** รองรับวางทั้ง UUID หรือ URL ของ Notion */
export function normalizeNotionDatabaseId(raw: string): string {
  const s = raw.trim();
  const uuidInUrl = s.match(
    /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i
  );
  if (uuidInUrl) return uuidInUrl[1];
  const compact = s.replace(/-/g, '');
  if (/^[0-9a-f]{32}$/i.test(compact)) {
    return `${compact.slice(0, 8)}-${compact.slice(8, 12)}-${compact.slice(12, 16)}-${compact.slice(16, 20)}-${compact.slice(20)}`;
  }
  return s;
}

type DbProperties = Record<string, { type?: string }>;

async function fetchDatabaseMeta(
  token: string,
  databaseId: string
): Promise<
  | { ok: true; titleKey: string; schemaKeys: Set<string> }
  | { ok: false; status: number; message: string }
> {
  const response = await fetch(`https://api.notion.com/v1/databases/${databaseId}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'Notion-Version': NOTION_VERSION,
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    const text = await response.text();
    return { ok: false, status: response.status, message: text.slice(0, 800) };
  }

  const data = (await response.json()) as { properties?: DbProperties };
  const properties = data.properties ?? {};
  const schemaKeys = new Set(Object.keys(properties));

  let titleKey = '';
  for (const [key, val] of Object.entries(properties)) {
    if (val?.type === 'title') {
      titleKey = key;
      break;
    }
  }

  if (!titleKey) {
    return {
      ok: false,
      status: 500,
      message: 'Notion database ไม่มีคอลัมน์ประเภท Title (ชื่อเรื่อง)',
    };
  }

  return { ok: true, titleKey, schemaKeys };
}

function envProp(name: string): string | undefined {
  const v = process.env[name]?.trim();
  return v || undefined;
}

function pickFieldKey(
  schemaKeys: Set<string>,
  envName: string,
  candidates: string[]
): string {
  const fromEnv = envProp(envName);
  if (fromEnv && schemaKeys.has(fromEnv)) return fromEnv;
  for (const c of candidates) {
    if (schemaKeys.has(c)) return c;
  }
  return candidates[0];
}

function buildFieldKeys(titleKey: string, schemaKeys: Set<string>): NotionFieldKeys {
  return {
    title: titleKey,
    status: pickFieldKey(schemaKeys, 'NOTION_PROP_STATUS', [
      'Status',
      'สถานะ',
      'State',
      'สถานะงาน',
    ]),
    category: pickFieldKey(schemaKeys, 'NOTION_PROP_CATEGORY', [
      'Category',
      'หมวด',
      'หมวดหมู่',
      'Type',
      'ประเภท',
    ]),
    dueMonth: pickFieldKey(schemaKeys, 'NOTION_PROP_DUE_MONTH', [
      'Due Month',
      'Due',
      'กำหนด',
      'วันครบ',
      'เดือนครบ',
      'Due date',
    ]),
    assignee: pickFieldKey(schemaKeys, 'NOTION_PROP_ASSIGNEE', [
      'Assignee',
      'ผู้รับผิดชอบ',
      'Owner',
      'มอบหมาย',
      'People',
    ]),
    notes: pickFieldKey(schemaKeys, 'NOTION_PROP_NOTES', [
      'Notes',
      'หมายเหตุ',
      'Description',
      'รายละเอียด',
    ]),
  };
}

/**
 * ดึงรายการจาก Notion Database (รองรับหลายหน้า query)
 * อ่าน schema เพื่อหา title column และจับคู่ชื่อคอลัมน์ไทย/อังกฤษ
 */
export async function queryNotionTasks(): Promise<NotionQueryResult> {
  const env = getEnv();
  if (!env) {
    return { ok: false, status: 503, message: 'Notion not configured' };
  }

  const { token, databaseId } = env;

  const meta = await fetchDatabaseMeta(token, databaseId);
  if (!meta.ok) {
    return meta;
  }

  const fieldKeys = buildFieldKeys(meta.titleKey, meta.schemaKeys);

  const allResults: unknown[] = [];
  let cursor: string | undefined;
  let pages = 0;

  try {
    while (pages < MAX_PAGES) {
      const body: Record<string, unknown> = {
        page_size: 100,
        sorts: [{ timestamp: 'last_edited_time', direction: 'descending' }],
      };
      if (cursor) body.start_cursor = cursor;

      const response = await fetch(`https://api.notion.com/v1/databases/${databaseId}/query`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Notion-Version': NOTION_VERSION,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        cache: 'no-store',
      });

      if (!response.ok) {
        const text = await response.text();
        return { ok: false, status: response.status, message: text.slice(0, 800) };
      }

      const data = (await response.json()) as {
        results?: unknown[];
        has_more?: boolean;
        next_cursor?: string | null;
      };

      const batch = Array.isArray(data.results) ? data.results : [];
      allResults.push(...batch);

      if (!data.has_more || !data.next_cursor) break;
      cursor = data.next_cursor;
      pages += 1;
    }

    const tasks = allResults.map((page) =>
      mapNotionPageToTask(page as NotionPageInput, fieldKeys)
    );
    return { ok: true, tasks };
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    return { ok: false, status: 500, message };
  }
}
