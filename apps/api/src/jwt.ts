import { createHmac, timingSafeEqual } from 'node:crypto';

export interface JwtClaims {
  sub: number;
  email: string;
  name: string;
  role: string;
  iss: string;
  iat: number;
  exp: number;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4));
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/') + pad;
  return Buffer.from(b64, 'base64').toString('utf8');
}

export function signJwt(
  payload: Omit<JwtClaims, 'iss' | 'iat' | 'exp'>,
  secret: string,
  ttlSeconds: number = 900
): string {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: JwtClaims = {
    ...payload,
    iss: 'https://api-universe.local',
    iat: now,
    exp: now + ttlSeconds,
  };
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(JSON.stringify(fullPayload));
  const data = `${header}.${body}`;
  const sig = base64UrlEncode(createHmac('sha256', secret).update(data).digest());
  return `${data}.${sig}`;
}

export function verifyJwt(token: string, secret: string): JwtClaims | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, bodyB64, sigB64] = parts;
  if (!headerB64 || !bodyB64 || !sigB64) return null;

  try {
    const header = JSON.parse(base64UrlDecode(headerB64)) as { alg?: string };
    if (header.alg !== 'HS256') return null;

    const expectedSig = base64UrlEncode(
      createHmac('sha256', secret).update(`${headerB64}.${bodyB64}`).digest()
    );
    const a = Buffer.from(sigB64);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

    const claims = JSON.parse(base64UrlDecode(bodyB64)) as JwtClaims;
    const now = Math.floor(Date.now() / 1000);
    if (typeof claims.exp !== 'number' || claims.exp < now) return null;
    return claims;
  } catch {
    return null;
  }
}
