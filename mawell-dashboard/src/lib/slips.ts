import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';

export type SlipScope = 'personal' | 'company';

export function slipsWritableRoot(scope: SlipScope): string {
  return path.join(process.cwd(), 'data', 'slips', scope);
}

function isPathInside(parent: string, candidate: string): boolean {
  const p = path.resolve(parent) + path.sep;
  const c = path.resolve(candidate);
  return c === path.resolve(parent) || c.startsWith(p);
}

export async function saveUploadedSlip(scope: SlipScope, file: File | null): Promise<string> {
  if (!file || file.size === 0) return '';
  const buf = Buffer.from(await file.arrayBuffer());
  const rawExt = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const ext = /^[a-z0-9]{1,8}$/.test(rawExt) ? rawExt : 'jpg';
  const ym = new Date().toISOString().slice(0, 7);
  const dir = path.join(slipsWritableRoot(scope), ym);
  fs.mkdirSync(dir, { recursive: true });
  const name = `${randomUUID().replace(/-/g, '')}.${ext}`;
  const full = path.join(dir, name);
  fs.writeFileSync(full, buf);
  return `${ym}/${name}`;
}

export function findSlipPhysicalPath(scope: SlipScope, rel: string): string | null {
  if (!rel || rel.trim() === '') return null;
  if (rel.includes('..')) return null;
  const clean = path.normalize(rel).replace(/^[/\\]+/, '');

  const tryUnder = (root: string): string | null => {
    const full = path.resolve(root, clean);
    if (!isPathInside(root, full)) return null;
    if (fs.existsSync(full) && fs.statSync(full).isFile()) return full;
    return null;
  };

  return tryUnder(slipsWritableRoot(scope));
}

export function deleteSlipIfManaged(scope: SlipScope, rel: string): void {
  if (!rel) return;
  const full = findSlipPhysicalPath(scope, rel);
  if (!full) return;
  if (!isPathInside(slipsWritableRoot(scope), full)) return;
  try {
    fs.unlinkSync(full);
  } catch {
    /* ignore */
  }
}
