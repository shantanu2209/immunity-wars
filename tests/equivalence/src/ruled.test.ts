/**
 * THE ORACLE'S OWN RULES (`ruled.ts`): the original as ruled is the original with every ruled edit
 * applied, each matching exactly once, in order. Both halves: an edit that matches is applied, and
 * one that does not, or that matches twice, is REFUSED, because a stale edit would leave the oracle
 * silently the original.
 */
import { describe, expect, it } from 'vitest';

import { applyRuled, legacySource, originalLegacySource } from './engine.js';
import { RULED } from './ruled.js';

describe('the original, as ruled', () => {
  it('is the original with every ruled edit applied, and only them', () => {
    expect(legacySource()).toBe(applyRuled(originalLegacySource(), RULED));
    if (RULED.length === 0) expect(legacySource()).toBe(originalLegacySource());
    else expect(legacySource()).not.toBe(originalLegacySource());
  });

  it('applies an edit that matches exactly once, in order', () => {
    const edits = [
      { queue: 'Q0', name: 'first', find: 'let _uid=0;', replace: 'let _uid=0; /*a*/' },
      { queue: 'Q0', name: 'second, over the first', find: '/*a*/', replace: '/*b*/' },
    ];
    const out = applyRuled(originalLegacySource(), edits);
    expect(out).toContain('let _uid=0; /*b*/');
    expect(out).not.toContain('/*a*/');
  });

  it('REFUSES an edit that matches nothing: it is stale', () => {
    expect(() =>
      applyRuled(originalLegacySource(), [
        { queue: 'Q0', name: 'stale', find: 'this is not in the original', replace: '' },
      ]),
    ).toThrow(/matched 0 times/);
  });

  it('REFUSES an edit that matches more than once: it would change what nobody ruled', () => {
    expect(() =>
      applyRuled(originalLegacySource(), [
        { queue: 'Q0', name: 'ambiguous', find: 'g.invaders', replace: 'g.invaders' },
      ]),
    ).toThrow(/expected exactly 1/);
  });

  it('names every edit by its place in the queue', () => {
    // Q1 to Q10, the queue as ruled on 5 and 6 September 2026; Q11, venom, ruled after it ran;
    // Q12, the gentlest difficulty called Easy, ruled on 1 and 2 October; Q13, a game's first
    // turns written, for the guided game, ruled on 2 October; Q14, coat as the one word for
    // what an antibody does to a bacterium, a worm or a parasite, ruled the same day; Q15,
    // Diphtheria and Anthrax as bacteria that release their toxins; Q16, a hidden pathogen; Q17, a
    // NET that holds only what is outside cells; and Q18, transfusion malaria in the blood stage,
    // both ruled to be done on 6 December 2026; Q19, a game handed what is already in the body,
    // for scenarios (section 52, the second foundation, 17 December 2026); Q20, a game made of
    // some of the diseases and organs, for modes that play some packs (section 53); Q21, the Skin
    // (section 54); Q22, a card going to its real organ where it is in play (section 55); Q23, the
    // first batch of new cards (section 56); Q24, the Gut (section 57); Q25, the urinary and
    // reproductive tract (section 58); Q26, the lymph nodes as places (section 59); Q27, the
    // body's own flora (section 60); Q28, the Eyes (section 62); Q29, bones and joints
    // (section 63); Q30, from mother to baby (section 64); Q31, the weakened body (section 65);
    // Q32, the food and water pack (section 66); Q33, the ticks and mosquitoes pack (section 67);
    // Q34, the breathing pack (section 68); Q35, the skin and touch pack (section 69); Q36,
    // the haemorrhagic fevers pack (section 70); Q37, the sexual and urinary pack (section 71);
    // Q38, the locked hospital pack (section 72); Q39, conditions the body picks up in play
    // (section 74); Q40, the rare pack (section 75); Q41, the locked opportunists pack
    // (section 76); Q42, the mouth and teeth (section 77); Q43, the ears (section 78); Q44,
    // lice and fleas (section 79); Q45, the cards the parts already built can hold (section
    // 80); and Q46, the Muscles (section 81).
    for (const r of RULED)
      expect(r.queue, r.name).toMatch(/^Q([1-9]|1[0-9]|2[0-9]|3[0-9]|4[0-9]|50)$/);
  });
});
