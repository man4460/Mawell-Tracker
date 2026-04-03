import fs from 'fs';
import path from 'path';

/** ไฟล์ SQLite เดียวของแอป (ผู้ใช้ + ธุรกรรมส่วนตัว/บริษัท) — กำหนดทับด้วย MAWELL_DB */
export function getAppDbFilePath(): string {
  const fromEnv = process.env.MAWELL_DB;
  if (fromEnv && fromEnv.trim() !== '') {
    return path.resolve(fromEnv.trim());
  }
  return path.join(process.cwd(), 'data', 'mawell.db');
}

export function ensureDbDirectory(filePath: string) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
}
