import TaskList from './TaskList';
import PageHeader from '@/components/PageHeader';
import { queryNotionTasks } from '@/lib/notion-query';

export default async function TasksPage() {
  const notionReady = !!(process.env.NOTION_TOKEN?.trim() && process.env.NOTION_DATABASE_ID?.trim());
  const result = await queryNotionTasks();
  const tasks = result.ok ? result.tasks : [];
  const notionFetchError =
    notionReady && !result.ok ? (result.message || 'ไม่ทราบสาเหตุ') : null;

  return (
    <div>
      <PageHeader
        title="งานที่ติดตาม (BOT)"
        description={`ดึงจาก Notion · ปัจจุบัน ${tasks.length} รายการ`}
      />
      {!notionReady && (
        <div className="mb-6 rounded-2xl border border-amber-200/80 bg-amber-50/90 px-4 py-3 text-sm text-amber-900 backdrop-blur-sm">
          <p className="font-medium">ยังไม่ได้ตั้งค่า Notion</p>
          <p className="mt-1">
            สร้างไฟล์ <code className="rounded bg-amber-100/80 px-1">mawell-dashboard/.env.local</code> แล้วใส่
            integration token กับ ID ของ database (หรือวาง URL ทั้งแถว — ระบบจะดึง UUID ให้)
          </p>
          <ul className="mt-2 list-inside list-disc space-y-0.5 text-xs">
            <li>
              <code className="rounded bg-amber-100/80 px-1">NOTION_TOKEN</code> — Internal Integration Secret จาก{' '}
              <a
                href="https://www.notion.so/my-integrations"
                className="font-medium underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                notion.so/my-integrations
              </a>
            </li>
            <li>
              <code className="rounded bg-amber-100/80 px-1">NOTION_DATABASE_ID</code> — จากลิงก์ database (ฝั่ง Notion:
              เชิญ integration เข้า database ด้วย)
            </li>
            <li className="text-amber-800/90">
              ถ้าชื่อคอลัมน์ไม่ตรงกับที่ระบบเดา ตั้งได้เช่น{' '}
              <code className="rounded bg-amber-100/80 px-1">NOTION_PROP_STATUS=ชื่อคอลัมน์</code>
            </li>
          </ul>
        </div>
      )}
      {notionFetchError && (
        <div className="mb-6 rounded-2xl border border-red-200/80 bg-red-50/90 px-4 py-3 text-sm text-red-900 backdrop-blur-sm">
          <p className="font-medium">ดึงข้อมูลจาก Notion ไม่สำเร็จ</p>
          <p className="mt-1 break-all font-mono text-xs opacity-90">{notionFetchError}</p>
          <p className="mt-2 text-xs text-red-800/80">
            ตรวจสอบว่า integration มีสิทธิ์เข้า database และ ID ถูกต้อง — ลองกด «โหลดใหม่» ด้านล่าง
          </p>
        </div>
      )}
      <TaskList initialTasks={tasks} notionReady={notionReady} />
    </div>
  );
}
