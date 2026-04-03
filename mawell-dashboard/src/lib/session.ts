export const SESSION_COOKIE = 'mawell_session';

export type SessionRole = 'admin' | 'user';

export type SessionPayload = {
  username: string;
  role: SessionRole;
};

export function getSessionSecret(): string {
  const s = process.env.MAWELL_SESSION_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === 'development') {
    return 'dev-only-mawell-session-secret-change-in-production';
  }
  return '';
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function utf8ToBase64Url(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!);
  const base64 = btoa(bin);
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUtf8(b64url: string): string {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  const bin = atob(b64 + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export async function signSession(
  username: string,
  role: SessionRole,
  secret: string,
  maxAgeSec = 60 * 60 * 24 * 7
): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + maxAgeSec;
  const payload = utf8ToBase64Url(JSON.stringify({ u: username, r: role, exp }));
  const sig = await hmacSha256Hex(secret, payload);
  return `${payload}.${sig}`;
}

export async function verifyAndParseSession(
  token: string | undefined,
  secret: string
): Promise<SessionPayload | null> {
  if (!secret || !token) return null;
  const dot = token.lastIndexOf('.');
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!/^[0-9a-f]{64}$/i.test(sig)) return null;
  const expected = await hmacSha256Hex(secret, payload);
  if (expected.length !== sig.length) return null;
  let ok = 0;
  for (let i = 0; i < expected.length; i++) {
    ok |= expected.charCodeAt(i) ^ sig.toLowerCase().charCodeAt(i);
  }
  if (ok !== 0) return null;
  try {
    const data = JSON.parse(base64UrlToUtf8(payload)) as { u?: string; r?: string; exp?: number };
    if (typeof data.exp !== 'number' || typeof data.u !== 'string') return null;
    if (data.exp < Math.floor(Date.now() / 1000)) return null;
    const role: SessionRole = data.r === 'user' ? 'user' : 'admin';
    return { username: data.u, role };
  } catch {
    return null;
  }
}

export async function verifySessionToken(token: string | undefined, secret: string): Promise<boolean> {
  const s = await verifyAndParseSession(token, secret);
  return s !== null;
}
