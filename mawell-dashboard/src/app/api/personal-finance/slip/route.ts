import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { findSlipPhysicalPath } from '@/lib/slips';

export async function GET(request: NextRequest) {
  const rel = request.nextUrl.searchParams.get('rel');
  if (!rel) {
    return NextResponse.json({ error: 'Missing rel' }, { status: 400 });
  }
  const full = findSlipPhysicalPath('personal', rel);
  if (!full) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const buf = fs.readFileSync(full);
  const ext = path.extname(full).toLowerCase();
  const contentType =
    ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : ext === '.gif' ? 'image/gif' : 'image/jpeg';
  return new NextResponse(buf, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'private, max-age=3600',
    },
  });
}
