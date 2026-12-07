/**
 * WHO MAY USE THE TUTOR: only the Google accounts on the server's list (ruled 7 December 2026: the
 * tutor is run by us on our own demo machines, behind a Google sign-in). Three steps:
 *
 *   1. the page's "Sign in with Google" button hands the server a Google ID token;
 *   2. Google's own token endpoint checks its signature, and the server checks that it was issued
 *      for this sign-in client, by Google, for an address Google has verified, on the list;
 *   3. the server answers with a cookie it signs itself, holding the address and an expiry, and
 *      checks the list again on every request, so taking an address off the list ends its session.
 *
 * The address is the operator's own (an adult's); nothing about a visitor is ever in it. Nothing is
 * stored on the server: the cookie carries all of it.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage } from 'node:http';

export const COOKIE_NAME = 'iw_tutor_session';
const SESSION_DAYS = 30;

export interface AuthConfig {
  googleClientId: string;
  sessionSecret: string;
  allowedEmails: ReadonlySet<string>;
  cookieSecure: boolean;
}

export function normalizeEmail(email: string): string {
  const trimmed = email.trim().toLowerCase();
  const at = trimmed.lastIndexOf('@');
  if (at < 0) return trimmed;
  let local = trimmed.slice(0, at);
  let domain = trimmed.slice(at + 1);
  // Gmail ignores dots in the local part and treats googlemail.com as gmail.com.
  if (domain === 'googlemail.com') domain = 'gmail.com';
  if (domain === 'gmail.com') local = local.replace(/\./g, '');
  return `${local}@${domain}`;
}

export function allowedSet(list: string): Set<string> {
  return new Set(
    list
      .split(',')
      .map(normalizeEmail)
      .filter((e) => e.includes('@')),
  );
}

const sign = (secret: string, value: string): string =>
  createHmac('sha256', secret).update(value).digest('base64url');

export function sessionCookie(config: AuthConfig, value: string, maxAgeSeconds: number): string {
  return (
    `${COOKIE_NAME}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}` +
    (config.cookieSecure ? '; Secure' : '')
  );
}

export function createSession(config: AuthConfig, email: string, now = Date.now()): string {
  const payload = Buffer.from(
    JSON.stringify({ e: email, x: now + SESSION_DAYS * 86_400_000 }),
  ).toString('base64url');
  return sessionCookie(
    config,
    `${payload}.${sign(config.sessionSecret, payload)}`,
    SESSION_DAYS * 86_400,
  );
}

/** The signed-in address, or null: an absent, forged, expired or no-longer-allowed session. */
export function readSession(
  config: AuthConfig,
  req: IncomingMessage,
  now = Date.now(),
): string | null {
  const entry = (req.headers.cookie ?? '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_NAME}=`));
  if (!entry) return null;
  const [payload, mac] = entry.slice(COOKIE_NAME.length + 1).split('.');
  if (!payload || !mac) return null;
  const expected = Buffer.from(sign(config.sessionSecret, payload));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const { e: email, x: expires } = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8'),
    ) as { e?: unknown; x?: unknown };
    if (typeof email !== 'string' || typeof expires !== 'number') return null;
    if (now > expires || !config.allowedEmails.has(normalizeEmail(email))) return null;
    return email;
  } catch {
    return null;
  }
}

/** Google checks the token's signature; this checks it was issued for this client, to an allowed address. */
export async function verifyGoogleCredential(
  config: AuthConfig,
  credential: string,
): Promise<string | null> {
  const res = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
  );
  if (!res.ok) return null;
  const token = (await res.json()) as Record<string, unknown>;
  const issuerOk =
    token.iss === 'accounts.google.com' || token.iss === 'https://accounts.google.com';
  const verified = token.email_verified === 'true' || token.email_verified === true;
  if (
    token.aud !== config.googleClientId ||
    !issuerOk ||
    !verified ||
    typeof token.email !== 'string'
  )
    return null;
  return token.email;
}
