/**
 * A LAYER THAT IS ALL THERE IS, FOR A SCREEN READER TOO (screen reader support, ruled 25 November
 * 2026; docs/LOOK_PLAN.md §34 and §36).
 *
 * A dialog, the menu, a card and the messages each cover the screen, and a finger cannot reach what
 * is behind them. A screen reader does not go by what covers what: it reads the page's elements in
 * their order, so behind the game's menu it went on reading the board, the tiles and End turn, and
 * could press them. Nothing told its user that a dialog had opened at all.
 *
 * So a layer that is modal to the eye is made modal to everything, while it is up:
 *
 *   - everything that is not the layer, or on the way up from it, is made INERT: not read, not
 *     focused, not pressed. The browser does this, and takes it out of what a screen reader is told;
 *   - focus is moved to the layer, which is what makes a screen reader announce it by its name, and
 *     is put back where it was when the layer goes;
 *   - the one close that floats over every layer (`FloatingClose`) is kept, by its own mark: it is
 *     the layer's way out and stands outside it.
 *
 * The layer itself says what it is: `role="dialog"`, `aria-modal`, and a name.
 *
 * Held on the built app by `pnpm sr:walk`, which reads Chrome's own accessibility tree with each
 * layer open. Control: pnpm ci:selftest sr-walk-a-layer-hides-what-is-behind.
 */
import { useEffect, type RefObject } from 'react';

/** The mark of something that stays reachable beside a modal layer: the floating close. */
export const MODAL_KEEP = 'data-modal-keep';

/** The attributes a modal layer's own element carries, with the name it is announced by. */
export const modalProps = (
  label: string,
): { role: 'dialog'; 'aria-modal': true; 'aria-label': string; tabIndex: -1 } => ({
  role: 'dialog',
  'aria-modal': true,
  'aria-label': label,
  tabIndex: -1,
});

/**
 * While `active`, everything outside the element is inert and focus is in it. Call it from the
 * layer's own component, with a ref on the element that carries `modalProps`.
 */
export function useModal(ref: RefObject<HTMLElement | null>, active = true): void {
  useEffect(() => {
    const layer = ref.current;
    if (!active || !layer || typeof document === 'undefined') return undefined;
    let made = inertOutside(layer, document.body);
    // The floating close is drawn a moment after the layer opens, when the host has heard of the
    // layer. If it arrives inside something already made inert, it is taken out of it.
    const keepArrived = (added: Node): boolean =>
      added instanceof Element &&
      (added.hasAttribute(MODAL_KEEP) || added.querySelector(`[${MODAL_KEEP}]`) !== null);
    const watch = new MutationObserver((changes) => {
      if (!changes.some((c) => Array.from(c.addedNodes).some(keepArrived))) return;
      for (const el of made) el.inert = false;
      made = inertOutside(layer, document.body);
    });
    watch.observe(document.body, { childList: true, subtree: true });
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    layer.focus({ preventScroll: true });
    return () => {
      watch.disconnect();
      for (const el of made) el.inert = false;
      if (before?.isConnected === true) before.focus({ preventScroll: true });
    };
  }, [ref, active]);
}

/** What `inertOutside` needs of an element: so it is tested on plain objects, with no page. */
export interface ModalNode {
  inert?: boolean;
  readonly parentElement: object | null;
  readonly children: ArrayLike<object>;
  hasAttribute(name: string): boolean;
  querySelector(selector: string): unknown;
}

/**
 * Makes inert everything outside `layer`, up to `top`, and returns what it made inert.
 *
 * A kept element (the floating close) may sit deep inside something beside the layer: a layer
 * drawn into the page's body, as the AI tutor is, has the whole app beside it, and the close is
 * inside the app. Making the app inert would make the close inert with it, since inert is inherited,
 * and the layer could not be shut (15 December 2026, on the UAT build). So what holds a kept element
 * is gone into, and only its other parts are made inert.
 */
export function inertOutside<N extends ModalNode>(layer: N, top: N): N[] {
  const made: N[] = [];
  const quieten = (el: N): void => {
    // What is already inert is some other layer's doing, and stays that layer's to undo.
    if (el.inert === true || el.hasAttribute(MODAL_KEEP)) return;
    if (el.querySelector(`[${MODAL_KEEP}]`) !== null) {
      for (const child of Array.from(el.children as ArrayLike<N>)) quieten(child);
      return;
    }
    el.inert = true;
    made.push(el);
  };
  let node: N = layer;
  while (node.parentElement && node !== top) {
    const parent = node.parentElement as N;
    for (const beside of Array.from(parent.children as ArrayLike<N>)) {
      if (beside !== node) quieten(beside);
    }
    node = parent;
  }
  return made;
}
