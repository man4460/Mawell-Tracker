import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE, verifyAndParseSession } from '@/lib/session';

function getSecret(): string {
  const s = process.env.MAWELL_SESSION_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === 'development') {
    return 'dev-only-mawell-session-secret-change-in-production';
  }
  return '';
}

function isUserAllowedPath(pathname: string): boolean {
  if (pathname === '/login') return true;
  if (pathname.startsWith('/company-finance')) return true;
  if (pathname === '/api/auth/login' || pathname === '/api/auth/logout') return true;
  if (pathname.startsWith('/api/company-finance')) return true;
  return false;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.endsWith('.ico') ||
    pathname.endsWith('.png')
  ) {
    return NextResponse.next();
  }

  const secret = getSecret();
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifyAndParseSession(token, secret);

  if (pathname === '/login') {
    if (session) {
      const url = request.nextUrl.clone();
      url.pathname = session.role === 'user' ? '/company-finance' : '/';
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  if (pathname === '/api/auth/login') {
    return NextResponse.next();
  }

  if (!session) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  if (session.role === 'user' && !isUserAllowedPath(pathname)) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const url = request.nextUrl.clone();
    url.pathname = '/company-finance';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
};
