import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import SQLite from 'better-sqlite3';
import { ensureDbDirectory, getAppDbFilePath } from '@/lib/db-paths';
import { slipsWritableRoot } from '@/lib/slips';

type SqliteDatabase = InstanceType<typeof SQLite>;

export type FinanceBook = 'personal' | 'company';

export type ApiTransaction = {
  id: number;
  date: string;
  description: string;
  category: string;
  amount: number;
  type: 'income' | 'expense';
  slipPath: string | null;
};

type Row = {
  id: number;
  book?: string;
  date: string;
  type: string;
  category: string;
  amount: number;
  note?: string | null;
  description?: string | null;
  slip_path?: string | null;
};

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password, 'utf8').digest('hex');
}

function columnNames(db: SqliteDatabase, table: string): Set<string> {
  const rows = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  return new Set(rows.map((r) => r.name));
}

function addColumnIfMissing(db: SqliteDatabase, table: string, name: string, ddlFragment: string) {
  const cols = columnNames(db, table);
  if (!cols.has(name)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${ddlFragment}`);
  }
}

function ensureMigrationsTable(db: SqliteDatabase) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id TEXT PRIMARY KEY NOT NULL
    )
  `);
}

function hasMigration(db: SqliteDatabase, id: string): boolean {
  const row = db.prepare('SELECT 1 FROM _migrations WHERE id = ?').get(id) as { 1: number } | undefined;
  return !!row;
}

function markMigration(db: SqliteDatabase, id: string) {
  db.prepare('INSERT OR IGNORE INTO _migrations (id) VALUES (?)').run(id);
}

function ensureUsersTable(db: SqliteDatabase) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'user')),
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);
}

function seedDefaultUsersIfEmpty(db: SqliteDatabase) {
  const row = db.prepare('SELECT COUNT(*) AS c FROM users').get() as { c: number };
  if (row.c > 0) return;
  const ins = db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)');
  ins.run('admin', hashPassword('admin123'), 'admin');
  ins.run('employee', hashPassword('employee123'), 'user');
}

function importAuthFromLegacyFile(db: SqliteDatabase) {
  const authPath = path.join(process.cwd(), 'data', 'auth.db');
  if (!fs.existsSync(authPath)) return;
  const abs = path.resolve(authPath);
  const alias = 'legacy_auth';
  db.prepare(`ATTACH DATABASE ? AS ${alias}`).run(abs);
  try {
    const ok = db
      .prepare(`SELECT 1 FROM ${alias}.sqlite_master WHERE type='table' AND name='users'`)
      .get() as { 1: number } | undefined;
    if (!ok) return;
    db.exec(`
      INSERT OR IGNORE INTO main.users (username, password_hash, role, created_at)
      SELECT username, password_hash, role, COALESCE(created_at, datetime('now'))
      FROM ${alias}.users
    `);
  } finally {
    db.exec(`DETACH DATABASE ${alias}`);
  }
}

function importTransactionsFromFile(db: SqliteDatabase, filePath: string, book: FinanceBook) {
  if (!fs.existsSync(filePath)) return;
  const abs = path.resolve(filePath);
  const alias = `leg_${book}`;
  db.prepare(`ATTACH DATABASE ? AS ${alias}`).run(abs);
  try {
    const ok = db
      .prepare(`SELECT 1 FROM ${alias}.sqlite_master WHERE type='table' AND name='transactions'`)
      .get() as { 1: number } | undefined;
    if (!ok) return;
    const ins = db.prepare(`
      INSERT INTO main.transactions (book, date, type, category, note, description, amount, slip_path, created_at)
      SELECT ?, date, type, category,
        COALESCE(note, ''),
        COALESCE(description, ''),
        amount,
        COALESCE(slip_path, ''),
        COALESCE(created_at, datetime('now'))
      FROM ${alias}.transactions
    `);
    ins.run(book);
  } finally {
    db.exec(`DETACH DATABASE ${alias}`);
  }
}

function copyLegacySlips(db: SqliteDatabase, book: FinanceBook, legacySlipsDir: string) {
  if (!fs.existsSync(legacySlipsDir)) return;
  const destRoot = slipsWritableRoot(book);
  const rows = db
    .prepare(`SELECT slip_path FROM transactions WHERE book = ? AND slip_path != ''`)
    .all(book) as { slip_path: string }[];
  for (const { slip_path } of rows) {
    const rel = slip_path.trim();
    if (!rel || rel.includes('..') || /^https?:\/\//i.test(rel)) continue;
    const src = path.join(legacySlipsDir, rel);
    const dest = path.join(destRoot, rel);
    if (fs.existsSync(dest)) continue;
    if (fs.existsSync(src)) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(src, dest);
    }
  }
}

function pathContainsSegment(absPath: string, segment: string): boolean {
  const n = absPath.replace(/\\/g, '/');
  return n.includes(`/${segment}/`) || n.endsWith(`/${segment}`);
}

/** ไฟล์ SQLite เก่าที่อาจนำเข้าได้ — ใช้สำรองก่อน migrate ครั้งแรก */
function allLegacySqliteSourcesForBackup(): { abs: string; fileName: string }[] {
  const cwd = process.cwd();
  const pairs: { path: string; fileName: string }[] = [
    { path: path.join(cwd, 'data', 'auth.db'), fileName: 'auth.db' },
    { path: path.join(cwd, 'data', 'personal.db'), fileName: 'personal.db' },
    { path: path.join(cwd, 'data', 'company.db'), fileName: 'company.db' },
    { path: path.resolve(cwd, '../finance-tracker/finance.db'), fileName: 'finance-tracker-finance.db' },
    { path: path.resolve(cwd, '../mawell-company/mawell-company.db'), fileName: 'mawell-company.db' },
  ];
  const seen = new Set<string>();
  const out: { abs: string; fileName: string }[] = [];
  for (const { path: p, fileName } of pairs) {
    const abs = path.resolve(p);
    if (!fs.existsSync(abs) || seen.has(abs)) continue;
    seen.add(abs);
    out.push({ abs, fileName });
  }
  return out;
}

/** สำรองไฟล์ .db ที่เกี่ยวข้องก่อนรวมฐานข้อมูลครั้งแรก (กันข้อมูลหายถ้าแหล่งนำเข้าหายไปทีหลัง) */
function backupLegacySqliteFilesBeforeUnify(): string | null {
  const sources = allLegacySqliteSourcesForBackup();
  if (sources.length === 0) return null;
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const dir = path.join(process.cwd(), 'data', 'db-backups', `pre-unify-${stamp}`);
  fs.mkdirSync(dir, { recursive: true });
  for (const { abs, fileName } of sources) {
    try {
      fs.copyFileSync(abs, path.join(dir, fileName));
    } catch (err) {
      console.warn('[mawell-db] สำรองไม่สำเร็จ:', abs, err);
    }
  }
  console.info('[mawell-db] สำรองไฟล์ฐานข้อมูลเก่าไว้ที่', dir);
  return dir;
}

function resolvePersonalDbSource(): string | null {
  const cwd = process.cwd();
  const a = path.join(cwd, 'data', 'personal.db');
  if (fs.existsSync(a)) return a;
  const b = path.resolve(cwd, '../finance-tracker/finance.db');
  return fs.existsSync(b) ? b : null;
}

function resolveCompanyDbSource(): string | null {
  const cwd = process.cwd();
  const a = path.join(cwd, 'data', 'company.db');
  if (fs.existsSync(a)) return a;
  const b = path.resolve(cwd, '../mawell-company/mawell-company.db');
  return fs.existsSync(b) ? b : null;
}

function runLegacyImportOnce(db: SqliteDatabase) {
  if (hasMigration(db, 'unified_v1')) return;

  const backupDir = backupLegacySqliteFilesBeforeUnify();

  db.exec('BEGIN IMMEDIATE');
  try {
    importAuthFromLegacyFile(db);

    const personalSrc = resolvePersonalDbSource();
    if (personalSrc) {
      importTransactionsFromFile(db, personalSrc, 'personal');
      if (pathContainsSegment(personalSrc, 'finance-tracker')) {
        copyLegacySlips(db, 'personal', path.resolve(process.cwd(), '../finance-tracker/slips'));
      }
    }

    const companySrc = resolveCompanyDbSource();
    if (companySrc) {
      importTransactionsFromFile(db, companySrc, 'company');
      if (pathContainsSegment(companySrc, 'mawell-company')) {
        copyLegacySlips(db, 'company', path.resolve(process.cwd(), '../mawell-company/slips'));
      }
    }

    const txCount = (db.prepare('SELECT COUNT(*) AS c FROM transactions').get() as { c: number }).c;
    if (txCount === 0) {
      console.warn(
        '[mawell-db] หลังนำเข้ายังไม่มีธุรกรรม — ถ้าคุณเคยมีข้อมูลเก่า อาจเป็นเพราะลบโฟลเดอร์/ไฟล์เก่าก่อนรันแอปครั้งแรก'
      );
      if (backupDir) {
        console.warn('[mawell-db] ลองดูสำรองที่:', backupDir, 'หรือ Time Machine / ถังขยะ');
      }
    }

    markMigration(db, 'unified_v1');
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

function migrateTransactionsTable(db: SqliteDatabase) {
  const exists = db
    .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='transactions'`)
    .get() as { name: string } | undefined;

  if (!exists) {
    db.exec(`
      CREATE TABLE transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        book TEXT NOT NULL CHECK(book IN ('personal', 'company')),
        date TEXT NOT NULL,
        type TEXT NOT NULL,
        category TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL DEFAULT '',
        amount REAL NOT NULL,
        slip_path TEXT NOT NULL DEFAULT '',
        created_at TEXT DEFAULT (datetime('now'))
      )
    `);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_transactions_book_date ON transactions (book, date DESC, id DESC)`);
    return;
  }

  addColumnIfMissing(db, 'transactions', 'book', "TEXT NOT NULL DEFAULT 'personal'");
  addColumnIfMissing(db, 'transactions', 'note', "TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, 'transactions', 'description', "TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, 'transactions', 'slip_path', "TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, 'transactions', 'created_at', "TEXT DEFAULT (datetime('now'))");

  db.exec(`UPDATE transactions SET note = description WHERE (note IS NULL OR note = '') AND description IS NOT NULL AND description != ''`);
  db.exec(`UPDATE transactions SET description = note WHERE (description IS NULL OR description = '') AND note IS NOT NULL AND note != ''`);
  db.exec(`UPDATE transactions SET type = 'income' WHERE type = 'รายรับ'`);
  db.exec(`UPDATE transactions SET type = 'expense' WHERE type = 'รายจ่าย'`);

  db.exec(`CREATE INDEX IF NOT EXISTS idx_transactions_book_date ON transactions (book, date DESC, id DESC)`);
}

function migrateAppSchema(db: SqliteDatabase) {
  ensureMigrationsTable(db);
  ensureUsersTable(db);
  migrateTransactionsTable(db);
  runLegacyImportOnce(db);
  seedDefaultUsersIfEmpty(db);
}

export function getAppDb(): SqliteDatabase {
  const filePath = getAppDbFilePath();
  ensureDbDirectory(filePath);
  const db = new SQLite(filePath);
  db.pragma('journal_mode = WAL');
  migrateAppSchema(db);
  return db;
}

export function rowToApiTransaction(row: Row): ApiTransaction {
  const note = row.note ?? '';
  const desc = row.description ?? '';
  const text = note || desc;
  let type: 'income' | 'expense' = 'expense';
  if (row.type === 'income' || row.type === 'รายรับ') type = 'income';
  if (row.type === 'expense' || row.type === 'รายจ่าย') type = 'expense';
  const slip = row.slip_path?.trim() ?? '';
  return {
    id: row.id,
    date: row.date,
    description: text,
    category: row.category,
    amount: row.amount,
    type,
    slipPath: slip.length > 0 ? slip : null,
  };
}

export function listTransactionsByBook(db: SqliteDatabase, book: FinanceBook): ApiTransaction[] {
  const rows = db
    .prepare('SELECT * FROM transactions WHERE book = ? ORDER BY date DESC, id DESC')
    .all(book) as Row[];
  return rows.map(rowToApiTransaction);
}

export function getTransactionRowById(
  db: SqliteDatabase,
  id: number,
  book: FinanceBook
): Row | undefined {
  return db.prepare('SELECT * FROM transactions WHERE id = ? AND book = ?').get(id, book) as Row | undefined;
}

export function insertTransaction(
  db: SqliteDatabase,
  book: FinanceBook,
  input: {
    date: string;
    type: 'income' | 'expense';
    category: string;
    description: string;
    amount: number;
    slipPath: string;
  }
) {
  const text = input.description.trim();
  return db
    .prepare(
      `INSERT INTO transactions (book, date, type, category, note, description, amount, slip_path)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      book,
      input.date,
      input.type,
      input.category,
      text,
      text,
      input.amount,
      input.slipPath
    );
}

export function updateTransaction(
  db: SqliteDatabase,
  id: number,
  book: FinanceBook,
  input: {
    date: string;
    type: 'income' | 'expense';
    category: string;
    description: string;
    amount: number;
    slipPath: string;
  }
) {
  const text = input.description.trim();
  db.prepare(
    `UPDATE transactions SET date = ?, type = ?, category = ?, note = ?, description = ?, amount = ?, slip_path = ?
     WHERE id = ? AND book = ?`
  ).run(input.date, input.type, input.category, text, text, input.amount, input.slipPath, id, book);
}

export function deleteTransactionById(db: SqliteDatabase, id: number, book: FinanceBook) {
  db.prepare('DELETE FROM transactions WHERE id = ? AND book = ?').run(id, book);
}
