/**
 * The conversation a page sends with each question, checked before any of it goes to Claude: it
 * starts with a question, alternates question and answer, ends with a question, and is short. The
 * answers in it are the tutor's own earlier answers, sent back by the page so a follow-up question
 * makes sense; the service keeps none of it.
 */
export interface Turn {
  role: 'user' | 'assistant';
  content: string;
}

export const MAX_TURNS = 31;
export const MAX_QUESTION = 2_000;
export const MAX_ANSWER = 12_000;

/** The conversation if it is well formed, or the reason it is not. */
export function checkConversation(value: unknown): Turn[] | string {
  if (!Array.isArray(value) || value.length === 0) return 'No question';
  if (value.length > MAX_TURNS) return 'The conversation is too long: start again';
  const turns: Turn[] = [];
  for (const [i, item] of value.entries()) {
    const turn = item as { role?: unknown; content?: unknown } | null;
    const role = i % 2 === 0 ? 'user' : 'assistant';
    if (!turn || turn.role !== role || typeof turn.content !== 'string')
      return 'The conversation is not in order';
    const content = turn.content.trim();
    if (content.length === 0) return 'An empty question';
    if (content.length > (role === 'user' ? MAX_QUESTION : MAX_ANSWER))
      return 'A question is too long';
    turns.push({ role, content });
  }
  if (turns[turns.length - 1]?.role !== 'user') return 'The conversation must end with a question';
  return turns;
}
