/**
 * THE QUESTION ABOUT THE COUNTS OF PLAY (docs/LOOK_PLAN.md §43): a dialog with a name, that says
 * where the answer can be changed, and whose two answers are drawn alike. A yes that the screen
 * leaned on is not a yes, and the players are children.
 * Control: pnpm ci:selftest usage-ask-answers-are-drawn-alike.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { setLocale, t } from '../i18n';

import { UsageAsk } from './UsageAsk';

const ask = (): string =>
  renderToStaticMarkup(createElement(UsageAsk, { onAnswer: () => undefined }));

/** A button's opening tag, with the hook that tells the two apart taken out. */
const drawn = (html: string, answer: 'yes' | 'no'): string =>
  (new RegExp(`<button[^>]*data-usage-answer="${answer}"[^>]*>`).exec(html)?.[0] ?? '').replace(
    `data-usage-answer="${answer}"`,
    '',
  );

describe('the question about the counts of play', () => {
  it('is a dialog with a name, and says both answers', () => {
    const html = ask();
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain(`aria-label="${t('usage.ask.title')}"`);
    expect(html).toContain(t('usage.ask.yes'));
    expect(html).toContain(t('usage.ask.no'));
  });

  it('draws its two answers alike: neither is the main one', () => {
    const html = ask();
    const yes = drawn(html, 'yes');
    expect(yes, 'THE YES BUTTON WAS NOT FOUND').not.toBe('');
    expect(yes, 'THE TWO ANSWERS ARE NOT DRAWN ALIKE').toBe(drawn(html, 'no'));
  });

  it('says what is counted, what is never sent, and where the answer can be changed', () => {
    const body = t('usage.ask.body');
    expect(body).toContain('counts');
    expect(body).toContain('never sends your name');
    expect(body).toContain(t('settings.title'));
  });

  it('is asked in Hindi when the game is in Hindi', () => {
    setLocale('hi');
    try {
      const html = ask();
      expect(html).toContain(t('usage.ask.yes'));
      expect(t('usage.ask.yes')).not.toBe('Yes, count them');
      expect(t('usage.ask.body')).toContain(t('settings.title'));
    } finally {
      setLocale('en');
    }
  });
});
