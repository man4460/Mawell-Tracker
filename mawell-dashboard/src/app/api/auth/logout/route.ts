import { NextRequest, NextResponse } from 'next/server';
import { cookieSecureFromRequest } from '@/lib/cookie-secure';
import { SESSION_COOKIE } from '@/lib/session';

export async function POST(request: NextRequest) {
  const res = NextResponse.json({ success: true });
  res.cookies.set(SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: cookieSecureFromRequest(request),
    path: '/',
    maxAge: 0,
  });
  return res;
}
