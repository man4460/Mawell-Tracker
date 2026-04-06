import { NextRequest, NextResponse } from 'next/server';
import { cookieSecureFromRequest } from '@/lib/cookie-secure';
import { SESSION_COOKIE, getSessionSecret, signSession } from '@/lib/session';
import { verifyUser } from '@/lib/auth-db';

export async function POST(request: NextRequest) {
  const secret = getSessionSecret();
  if (!secret) {
    return NextResponse.json({ error: 'ไม่พบ MAWELL_SESSION_SECRET' }, { status: 503 });
  }

  let body: { username?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'รูปแบบข้อมูลไม่ถูกต้อง' }, { status: 400 });
  }

  const username = (body.username ?? '').trim();
  const password = body.password ?? '';

  if (!username || !password) {
    return NextResponse.json({ error: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน' }, { status: 400 });
  }

  const user = verifyUser(username, password);
  if (!user) {
    return NextResponse.json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' }, { status: 401 });
  }

  const token = await signSession(user.username, user.role, secret);
  const res = NextResponse.json({ success: true, role: user.role });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: cookieSecureFromRequest(request),
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
