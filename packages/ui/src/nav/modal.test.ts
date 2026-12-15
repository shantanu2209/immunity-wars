import { describe, expect, it } from 'vitest';
import { MODAL_KEEP, inertOutside, type ModalNode } from './modal';

/** A plain stand-in for an element: enough of one for `inertOutside`, with no page. */
class Node implements ModalNode {
  inert = false;
  parentElement: Node | null = null;
  children: Node[] = [];
  constructor(
    readonly name: string,
    private readonly keep = false,
  ) {}
  add(...kids: Node[]): this {
    for (const k of kids) {
      k.parentElement = this;
      this.children.push(k);
    }
    return this;
  }
  hasAttribute(attr: string): boolean {
    return attr === MODAL_KEEP && this.keep;
  }
  querySelector(): Node | null {
    for (const c of this.children) {
      if (c.keep) return c;
      const deeper = c.querySelector();
      if (deeper) return deeper;
    }
    return null;
  }
}

describe('a modal layer makes the rest inert, and leaves the floating close', () => {
  it('a layer drawn into the body: the app is inert but the close inside it is not', () => {
    // body > [root > [screen, close], tutor]: the AI tutor's case on the UAT build.
    const screen = new Node('screen');
    const close = new Node('close', true);
    const root = new Node('root').add(screen, close);
    const tutor = new Node('tutor');
    const body = new Node('body').add(root, tutor);
    const made = inertOutside(tutor, body);
    expect(made.map((n) => n.name)).toEqual(['screen']);
    expect(close.inert).toBe(false);
    expect(root.inert).toBe(false);
  });

  it('a layer inside the app: its siblings are inert and the close beside it is kept', () => {
    const board = new Node('board');
    const close = new Node('close', true);
    const card = new Node('card');
    const root = new Node('root').add(board, card, close);
    const other = new Node('other');
    const body = new Node('body').add(root, other);
    const made = inertOutside(card, body);
    expect(made.map((n) => n.name).sort()).toEqual(['board', 'other']);
    expect(close.inert).toBe(false);
  });

  it('what is already inert is left for the layer that made it', () => {
    const old = new Node('old');
    old.inert = true;
    const layer = new Node('layer');
    const body = new Node('body').add(old, layer);
    expect(inertOutside(layer, body)).toEqual([]);
  });
});
