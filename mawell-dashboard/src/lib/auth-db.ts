import crypto from 'crypto';
import { getAppDb } from '@/lib/db';

export type DbUserRole = 'admin' | 'user';

export type DbUser = {
  id: number;
  username: string;
  role: DbUserRole;
  created_at?: string;
};

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password, 'utf8').digest('hex');
}

export function getAuthDb(): ReturnType<typeof getAppDb> {
  return getAppDb();
}

export function verifyUser(
  username: string,
  password: string
): { id: number; username: string; role: DbUserRole } | null {
  const db = getAuthDb();
  try {
    const row = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as
      | {
          id: number;
          username: string;
          password_hash: string;
          role: DbUserRole;
        }
      | undefined;
    if (!row || row.password_hash !== hashPassword(password)) return null;
    return { id: row.id, username: row.username, role: row.role };
  } finally {
    db.close();
  }
}

export function listUsers(): DbUser[] {
  const db = getAuthDb();
  try {
    return db
      .prepare('SELECT id, username, role, created_at FROM users ORDER BY id')
      .all() as DbUser[];
  } finally {
    db.close();
  }
}

export function createUser(username: string, password: string, role: DbUserRole): { ok: true } | { ok: false; error: string } {
  const u = username.trim();
  if (!u || u.length < 2) return { ok: false, error: 'ชื่อผู้ใช้สั้นเกินไป' };
  if (!password || password.length < 4) return { ok: false, error: 'รหัสผ่านอย่างน้อย 4 ตัวอักษร' };
  const db = getAuthDb();
  try {
    db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run(
      u,
      hashPassword(password),
      role
    );
    return { ok: true };
  } catch {
    return { ok: false, error: 'ชื่อผู้ใช้ซ้ำหรือบันทึกไม่สำเร็จ' };
  } finally {
    db.close();
  }
}

export function deleteUser(id: number): { ok: boolean; error?: string } {
  const db = getAuthDb();
  try {
    const row = db.prepare('SELECT role FROM users WHERE id = ?').get(id) as { role: string } | undefined;
    if (!row) return { ok: false, error: 'ไม่พบผู้ใช้' };
    if (row.role === 'admin') {
      const admins = db.prepare(`SELECT COUNT(*) AS c FROM users WHERE role = 'admin'`).get() as { c: number };
      if (admins.c <= 1) return { ok: false, error: 'ต้องมีแอดมินอย่างน้อย 1 คน' };
    }
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    return { ok: true };
  } finally {
    db.close();
  }
}

export function updateUserRole(id: number, role: DbUserRole): { ok: boolean; error?: string } {
  const db = getAuthDb();
  try {
    const row = db.prepare('SELECT role FROM users WHERE id = ?').get(id) as { role: string } | undefined;
    if (!row) return { ok: false, error: 'ไม่พบผู้ใช้' };
    if (row.role === 'admin' && role === 'user') {
      const admins = db.prepare(`SELECT COUNT(*) AS c FROM users WHERE role = 'admin'`).get() as { c: number };
      if (admins.c <= 1) return { ok: false, error: 'ต้องมีแอดมินอย่างน้อย 1 คน' };
    }
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
    return { ok: true };
  } finally {
    db.close();
  }
}
