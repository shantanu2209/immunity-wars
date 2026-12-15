/**
 * THE TUTOR'S SERVICE (docs/LOOK_PLAN.md §48). One small Node process on the game's server, beside
 * the relay and touching nothing of it, listening only on 127.0.0.1 behind Caddy at its own
 * address. It serves the page, signs our own accounts in with Google (src/auth.ts), and sends a
 * signed-in operator's question to Claude with the game's knowledge, streaming the answer back.
 *
 * WHAT IT KEEPS: nothing. No question, answer or address is written to a file or to the log. The
 * conversation lives in the page and comes with each question; the service forgets it when the
 * answer ends. It counts tokens in memory, so the cost can be read while it runs, and loses the
 * count when it stops.
 *
 * Run on a PC for testing with `--local`: no Google sign-in, the key read from the file named by
 * IW_TUTOR_KEY_FILE. It refuses to start that way where a Google client is configured, which is
 * the server, so the server cannot be started without its sign-in by mistake.
 */
import { readFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import Anthropic from '@anthropic-ai/sdk';

import {
  allowedSet,
  createSession,
  normalizeEmail,
  readSession,
  sessionCookie,
  verifyGoogleCredential,
  type AuthConfig,
} from './auth.ts';
import { langOf, languageLine, rules, type Lang } from './prompt.ts';
import { checkConversation, type Turn } from './conversation.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const LOCAL = process.argv.includes('--local');

// The model is the server's setting, TUTOR_MODEL, changed by `iw-tutor-model` (deploy/set-model.sh)
// without a new release: Opus 5.5 by default, Sonnet 5.5 at about half the cost (ruled 7 December
// 2026: Opus for the demos, with Sonnet ready if the credit runs low). List prices, US dollars per
// million tokens, for the running estimate only; a 1-hour cache write is twice the input price.
const MODELS = {
  'claude-opus-5-5': { input: 4, cacheWrite1h: 8, cacheRead: 0.2, output: 20 },
  'claude-sonnet-5-5': { input: 2, cacheWrite1h: 4, cacheRead: 0.1, output: 10 },
} as const;
type Model = keyof typeof MODELS;
const isModel = (value: string): value is Model => Object.hasOwn(MODELS, value);
const chosenModel = process.env.TUTOR_MODEL?.trim() || 'claude-opus-5-5';
if (!isModel(chosenModel)) {
  console.error(
    `TUTOR_MODEL must be one of ${Object.keys(MODELS).join(', ')}; it is ${chosenModel}.`,
  );
  process.exit(1);
}
const MODEL: Model = chosenModel;
const PRICE = MODELS[MODEL];
const ASKS_PER_HOUR = 120;

interface Built {
  english: string;
  hindi: string;
  medical: { en: string; hi: string };
  refused: { en: string; hi: string };
  release: string;
}

const built = JSON.parse(readFileSync(join(HERE, 'knowledge.json'), 'utf8')) as Built;
const page = readFileSync(join(HERE, 'site', 'index.html'));
const signInPage = readFileSync(join(HERE, 'site', 'signin.html'));
const SYSTEM = `${rules(built.medical)}${built.english}\n\n# THE GAME'S KNOWLEDGE IN HINDI\n${built.hindi}`;

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

if (LOCAL && process.env.GOOGLE_CLIENT_ID)
  fail('--local is for a PC: it refuses to run where a Google sign-in client is set.');

function apiKey(): string {
  if (LOCAL) {
    const file =
      process.env.IW_TUTOR_KEY_FILE ??
      fail('Set IW_TUTOR_KEY_FILE to the file that holds the test key.');
    return readFileSync(file, 'utf8')
      .replace(/^\uFEFF/, '')
      .trim();
  }
  return process.env.ANTHROPIC_API_KEY?.trim() ?? '';
}

const port = Number(process.env.PORT ?? (LOCAL ? 8790 : 8789));
const publicOrigin = LOCAL
  ? `http://127.0.0.1:${port}`
  : (process.env.PUBLIC_ORIGIN ?? fail('Set PUBLIC_ORIGIN.'));
const auth: AuthConfig = {
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? '',
  sessionSecret: process.env.SESSION_SECRET ?? '',
  allowedEmails: allowedSet(process.env.ALLOWED_EMAILS ?? ''),
  cookieSecure: !LOCAL,
};
if (
  !LOCAL &&
  (!auth.googleClientId || auth.sessionSecret.length < 32 || auth.allowedEmails.size === 0)
) {
  fail('Set GOOGLE_CLIENT_ID, SESSION_SECRET (32 or more characters) and ALLOWED_EMAILS.');
}

const key = apiKey();
const client = key ? new Anthropic({ apiKey: key }) : null;

const usage = { asks: 0, input: 0, cacheWrite: 0, cacheRead: 0, output: 0, refusals: 0, errors: 0 };
const recent = new Map<string, number[]>();

function send(
  res: ServerResponse,
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): void {
  const text = body === null ? '' : JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(text);
}

async function readJson(req: IncomingMessage, limit = 200_000): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > limit) throw new Error('too large');
    chunks.push(chunk as Buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || 'null');
}

function who(req: IncomingMessage): string | null {
  return LOCAL ? 'local test' : readSession(auth, req);
}

/**
 * THE UAT BUILD OF THE GAME (docs/LOOK_PLAN.md §49): served at an address of its own, whose `/api/`
 * and `/signin` Caddy hands to this service, and whose every other request Caddy lets through only
 * when `/api/gate` says the cookie is a signed-in operator's. Unset, there is no such address.
 */
const uatOrigin = LOCAL ? null : (process.env.UAT_ORIGIN?.trim() ?? null) || null;

/** A request that changes something must come from the tutor's own page, or the UAT game's. */
function sameOrigin(req: IncomingMessage): boolean {
  return (
    req.headers.origin === publicOrigin || (uatOrigin !== null && req.headers.origin === uatOrigin)
  );
}

function allowedNow(email: string, now = Date.now()): boolean {
  const hour = now - 3_600_000;
  const times = (recent.get(email) ?? []).filter((t) => t > hour);
  if (times.length >= ASKS_PER_HOUR) return false;
  times.push(now);
  recent.set(email, times);
  return true;
}

function estimateUSD(): number {
  return (
    (usage.input * PRICE.input +
      usage.cacheWrite * PRICE.cacheWrite1h +
      usage.cacheRead * PRICE.cacheRead +
      usage.output * PRICE.output) /
    1_000_000
  );
}

async function ask(req: IncomingMessage, res: ServerResponse, email: string): Promise<void> {
  if (!client) return send(res, 503, { error: 'The tutor has no API key yet.' });
  let body: unknown;
  try {
    body = await readJson(req);
  } catch {
    return send(res, 400, { error: 'Bad request' });
  }
  const shape = body as { lang?: unknown; messages?: unknown };
  const lang: Lang = langOf(shape.lang);
  const checked = checkConversation(shape.messages);
  if (typeof checked === 'string') return send(res, 400, { error: checked });
  if (!allowedNow(email)) return send(res, 429, { error: 'Too many questions this hour.' });

  const messages: Anthropic.Beta.BetaMessageParam[] = checked.map((turn: Turn) => ({
    role: turn.role,
    content: turn.content,
  }));
  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 8000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low' },
    system: [
      { type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral', ttl: '1h' } },
      { type: 'text', text: languageLine(lang) },
    ],
    messages,
  });
  req.on('close', () => {
    if (!res.writableEnded) stream.abort();
  });

  res.writeHead(200, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Accel-Buffering': 'no',
  });
  let wrote = false;
  stream.on('text', (delta) => {
    wrote = true;
    res.write(delta);
  });
  try {
    const final = await stream.finalMessage();
    usage.asks += 1;
    usage.input += final.usage.input_tokens;
    usage.cacheWrite += final.usage.cache_creation_input_tokens ?? 0;
    usage.cacheRead += final.usage.cache_read_input_tokens ?? 0;
    usage.output += final.usage.output_tokens;
    if (final.stop_reason === 'refusal') {
      usage.refusals += 1;
      if (!wrote) res.write(`[other]\n${built.refused[lang === 'hi' ? 'hi' : 'en']}`);
    }
  } catch (error) {
    usage.errors += 1;
    if (!res.writableEnded && !(error instanceof Anthropic.APIUserAbortError)) {
      const status = error instanceof Anthropic.APIError ? String(error.status) : 'network';
      // The error's kind only: never the question or the answer.
      console.error(`ask failed: ${status}`);
      res.write(wrote ? '\n\n[error]' : '[error]');
    }
  }
  res.end();
}

async function signIn(req: IncomingMessage, res: ServerResponse): Promise<void> {
  let body: unknown;
  try {
    body = await readJson(req, 20_000);
  } catch {
    return send(res, 400, { error: 'Bad request' });
  }
  const credential = (body as { credential?: unknown } | null)?.credential;
  const email =
    typeof credential === 'string' ? await verifyGoogleCredential(auth, credential) : null;
  if (!email)
    return send(res, 401, {
      error: 'Google sign-in could not be verified',
      googleClientId: auth.googleClientId,
    });
  if (!auth.allowedEmails.has(normalizeEmail(email))) {
    return send(res, 403, {
      error: 'This Google account may not use the tutor.',
      googleClientId: auth.googleClientId,
    });
  }
  send(res, 200, { email }, { 'Set-Cookie': createSession(auth, email) });
}

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://tutor');
  const path = url.pathname;
  const method = req.method ?? 'GET';

  if ((path === '/' || path === '/index.html') && method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache',
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(page);
    return;
  }
  if (path === '/signin' && method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache',
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(signInPage);
    return;
  }
  // THE GATE CADDY ASKS before it serves any file of the UAT game: yes for a signed-in operator,
  // and otherwise the way to the sign-in page, which Caddy passes on to the browser as it is.
  if (path === '/api/gate' && method === 'GET') {
    if (who(req)) return send(res, 204, null);
    res.writeHead(302, { Location: '/signin', 'Cache-Control': 'no-store' });
    res.end();
    return;
  }
  if (path === '/api/health' && method === 'GET')
    return send(res, 200, { ok: true, key: Boolean(client), model: MODEL, release: built.release });
  if (path === '/api/session' && method === 'GET') {
    const email = who(req);
    return email
      ? send(res, 200, { email, local: LOCAL })
      : send(res, 401, { googleClientId: auth.googleClientId });
  }
  if (path.startsWith('/api/') && method !== 'GET' && !sameOrigin(req))
    return send(res, 403, { error: 'Wrong origin' });
  if (path === '/api/session' && method === 'POST') {
    if (LOCAL) return send(res, 200, { email: 'local test', local: true });
    void signIn(req, res);
    return;
  }
  if (path === '/api/session' && method === 'DELETE')
    return send(res, 204, null, { 'Set-Cookie': sessionCookie(auth, '', 0) });

  const email = who(req);
  if (path.startsWith('/api/') && !email)
    return send(res, 401, { error: 'Sign in first', googleClientId: auth.googleClientId });
  if (path === '/api/ask' && method === 'POST' && email) {
    void ask(req, res, email);
    return;
  }
  if (path === '/api/usage' && method === 'GET') {
    return send(res, 200, {
      ...usage,
      estimatedUSD: Number(estimateUSD().toFixed(4)),
      model: MODEL,
    });
  }
  send(res, 404, { error: 'Not found' });
});

server.listen(port, '127.0.0.1', () => {
  console.log(
    `tutor ${built.release} on 127.0.0.1:${port}${LOCAL ? ' (local test, no sign-in)' : ''}; ${MODEL}; key ${client ? 'present' : 'MISSING'}`,
  );
});
