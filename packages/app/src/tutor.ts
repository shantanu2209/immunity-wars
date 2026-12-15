/**
 * HOW THE IN-GAME TUTOR'S QUESTIONS TRAVEL (docs/LOOK_PLAN.md §49): to the tutor service, at
 * `/api/ask` on the page's own address. Only the UAT build has a tutor (`TUTOR_BUILD`), and it is
 * served behind our Google sign-in at an address whose `/api/` the server hands to the tutor
 * service (tools/tutor/deploy/uat-site.sh), so the sign-in cookie that let the page open goes with
 * each question. The public build and the Android build have none: nothing here is sent from them.
 */
import type { TutorOutcome, TutorTransport, TutorTurn } from '@immunity-wars/ui';

/** The build for UAT: `vite build --mode uat`. */
export const TUTOR_BUILD = import.meta.env.MODE === 'uat';

export function fetchTutor(base = ''): TutorTransport {
  return {
    async ask(
      lang: string,
      messages: readonly TutorTurn[],
      onText: (raw: string) => void,
      signal: AbortSignal,
    ): Promise<TutorOutcome> {
      const res = await fetch(`${base}/api/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ lang, messages }),
        signal,
      });
      if (res.status === 401 || res.redirected) return 'signedOut';
      if (res.status === 429) return 'tooMany';
      if (res.status === 503) return 'noKey';
      if (!res.ok || !res.body) return 'error';
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let raw = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        raw += decoder.decode(value, { stream: true });
        onText(raw);
      }
      raw += decoder.decode();
      onText(raw);
      return 'ok';
    },
  };
}
