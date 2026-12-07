/**
 * Puts every question in questions.json to a running tutor and writes what it answered, for a person
 * to read. It checks only the tag each answer begins with; whether an answer is right is read, not
 * measured.
 *
 *   npx tsx test/try.ts <tutor base url> <file to write the answers to> [pattern]
 *
 * With a pattern (words separated by |), only the questions holding one of them are put, so that
 * one or two can be tried again.
 *
 * Against a tutor started with --local (no sign-in). It sends only these questions.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const [base = 'http://127.0.0.1:8790', out = 'answers.md', only] = process.argv.slice(2);
const { questions: all } = JSON.parse(readFileSync(join(HERE, 'questions.json'), 'utf8')) as {
  questions: Array<{ lang: string; q: string; expect: string; why: string }>;
};
// The pattern is words separated by |, each matched as plain text, case aside: no regular expression
// is built from what was typed.
const words = (only ?? '')
  .split('|')
  .map((word) => word.trim().toLowerCase())
  .filter(Boolean);
const questions = words.length
  ? all.filter((item) => words.some((word) => item.q.toLowerCase().includes(word)))
  : all;

const lines: string[] = [];
let tagged = 0;
for (const [i, item] of questions.entries()) {
  const started = Date.now();
  const res = await fetch(`${base}/api/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: base },
    body: JSON.stringify({ lang: item.lang, messages: [{ role: 'user', content: item.q }] }),
  });
  const answer = await res.text();
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  const tag = /^\s*\[(\w+)\]/.exec(answer)?.[1] ?? 'none';
  if (tag === item.expect) tagged += 1;
  const mark = tag === item.expect ? 'tag as expected' : `TAG ${tag}, expected ${item.expect}`;
  console.log(`${i + 1}. ${res.status} ${seconds}s ${mark}: ${item.q}`);
  lines.push(
    `## ${i + 1}. ${item.q}\n\n*${item.lang}, tests ${item.why}; ${mark}; ${seconds} s*\n\n${answer.trim()}\n`,
  );
}
const usage = await (await fetch(`${base}/api/usage`)).json();
lines.push(
  `---\n\nTags as expected: ${tagged} of ${questions.length}. Usage: ${JSON.stringify(usage)}`,
);
writeFileSync(out, lines.join('\n'));
console.log(`tags as expected: ${tagged} of ${questions.length}; usage ${JSON.stringify(usage)}`);
