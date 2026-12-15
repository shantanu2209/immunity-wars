/**
 * THE SCHOOL PILOT, A STUDENT'S SIDE (asked for 15 December 2026; on the private test build and its
 * open class address only). A student types the class code the teacher shows, and then plays as
 * always. The screen says, before the code is typed, exactly what joining sends: that this phone
 * joined, each chapter finished, each game won or lost, and never a name.
 *
 * On the teacher's build the same screen offers the projector view as well.
 */
import { useState, type ReactElement } from 'react';

import { t } from '../i18n';
import { KitButton } from '../kit/Button';
import { CARD, BODY, FIELD, GROUP, LEAD, PAGE, SAY, STACK, TITLE, WARN } from '../screens/chrome';
import { codeComplete, normaliseCode } from '../together/model';

export type ClassJoinRefusal = 'no-class' | 'unreachable';

export function ClassJoinScreen({
  member,
  busy,
  refusal,
  onJoin,
  onLeave,
  onTeach = null,
}: {
  /** The class this phone is in, or null. */
  member: string | null;
  busy: boolean;
  refusal: ClassJoinRefusal | null;
  onJoin: (code: string) => void;
  onLeave: () => void;
  /** The teacher's projector view; null where this build has none. */
  onTeach?: (() => void) | null;
}): ReactElement {
  const [code, setCode] = useState('');
  return (
    <div style={PAGE} data-screen="class-join">
      <h1 style={TITLE}>{t('class.title')}</h1>
      <p style={LEAD}>{t('class.lead')}</p>

      {member !== null ? (
        <>
          <div style={CARD} data-class="member">
            <p style={{ ...BODY, marginTop: 0, fontWeight: 900 }}>
              {t('class.inClass', { code: member })}
            </p>
            <p style={BODY}>{t('class.sends')}</p>
          </div>
          <KitButton data-class="leave" style={STACK} onPress={onLeave}>
            {t('class.leave')}
          </KitButton>
        </>
      ) : (
        <>
          <div style={CARD}>
            <p style={{ ...BODY, marginTop: 0 }}>{t('class.sends')}</p>
          </div>
          <label style={{ ...GROUP, display: 'block', marginTop: 18 }}>
            {t('class.codeLabel')}
            <input
              data-class="code"
              style={{ ...FIELD, letterSpacing: '0.3em', textTransform: 'uppercase' }}
              value={code}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setCode(normaliseCode(e.target.value))}
            />
          </label>
          <KitButton
            kind="main"
            data-class="join"
            style={STACK}
            unavailable={busy || !codeComplete(code)}
            onPress={() => onJoin(code)}
          >
            {t('class.join')}
          </KitButton>
        </>
      )}

      {busy ? <p style={SAY}>{t('class.connecting')}</p> : null}
      {refusal ? (
        <p style={WARN} role="alert" data-class="refusal">
          {t(refusal === 'no-class' ? 'class.noClass' : 'class.unreachable')}
        </p>
      ) : null}

      {onTeach ? (
        <KitButton data-class="teach" style={{ marginTop: 28 }} onPress={onTeach}>
          {t('class.teach')}
        </KitButton>
      ) : null}
    </div>
  );
}
