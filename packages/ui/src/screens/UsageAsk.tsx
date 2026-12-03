/**
 * THE ONE QUESTION THE GAME ASKS ABOUT ITSELF (docs/LOOK_PLAN.md §43; asked for on 3 and 4
 * December 2026): may it count how it is played?
 *
 * Asked once, after the first chapter of the lesson or a first finished game, as a dialog over the
 * title or the chapters; and asked again by the Settings switch whenever a player turns it on, so
 * that the switch cannot be turned on unread. It says what a yes does in the words of what happens: a few things are
 * counted, only the counts are sent, and never a name or anything about the player or the device.
 * `packages/app/src/usage.ts` is what makes each of those words true.
 *
 * THE TWO ANSWERS ARE DRAWN ALIKE, on purpose. Everywhere else a screen has one coral button, the
 * thing the screen is for. Here that would be the game leaning on a child towards yes, and a yes
 * that was leaned on is not one. Neither answer is the main one.
 *
 * GOING BACK IS NO. A dialog that came back each time it was dismissed would be the game asking
 * until it got the answer it wanted. The switch is in Settings for anyone who changes their mind.
 */
import { useRef, type ReactElement } from 'react';

import { t } from '../i18n';
import { KitButton } from '../kit/Button';
import { modalProps, useModal } from '../nav/modal';
import { useNavLayer } from '../nav/NavHost';

import { BODY, DIALOG, SCRIM, STACK } from './chrome';

export function UsageAsk({
  onAnswer,
}: {
  /** The player's answer. Going back is no. */
  onAnswer: (answer: 'yes' | 'no') => void;
}): ReactElement {
  const card = useRef<HTMLDivElement>(null);
  // A dialog on the navigation stack: the back gesture answers it, and the floating close stays
  // hidden, because a dialog is answered by its own buttons.
  useNavLayer('usage-ask', true, () => onAnswer('no'), false);
  useModal(card);
  return (
    <div style={SCRIM} data-usage-ask="">
      <div ref={card} style={DIALOG} {...modalProps(t('usage.ask.title'))}>
        <h2 style={{ ...BODY, marginTop: 0, fontWeight: 900 }}>{t('usage.ask.title')}</h2>
        <p style={BODY}>{t('usage.ask.body')}</p>
        <KitButton style={STACK} onPress={() => onAnswer('yes')} data-usage-answer="yes">
          {t('usage.ask.yes')}
        </KitButton>
        <KitButton style={STACK} onPress={() => onAnswer('no')} data-usage-answer="no">
          {t('usage.ask.no')}
        </KitButton>
      </div>
    </div>
  );
}
