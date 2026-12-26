/**
 * THE SMALL PICTURES ON THE SCREENS' BUTTONS (stage L5): drawn in code, in the ink of whatever they
 * sit on, so they have no colour of their own and nothing to license. Each is decoration beside a
 * word that says the same thing, so each is hidden from a reader.
 */
import type { ReactElement } from 'react';

export type ScreenIconKind =
  | 'play'
  | 'together'
  | 'learn'
  | 'rules'
  | 'outbreak'
  | 'settings'
  | 'about'
  | 'library'
  | 'again'
  | 'home';

const PATH: Record<ScreenIconKind, ReactElement> = {
  play: <path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none" />,
  together: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3 19c.4-3.4 2.8-5.2 6-5.2s5.6 1.8 6 5.2" />
      <circle cx="17" cy="9.5" r="2.5" />
      <path d="M17.2 13.9c2.2.2 3.6 1.7 3.9 4.3" />
    </>
  ),
  learn: (
    <>
      <path d="M2.5 9.5 12 5l9.5 4.5L12 14z" />
      <path d="M6.5 12v4c1.5 1.4 3.3 2 5.5 2s4-.6 5.5-2v-4" />
    </>
  ),
  rules: (
    <>
      <path d="M4 5.5h5.5A2.5 2.5 0 0 1 12 8v11a2 2 0 0 0-2-2H4z" />
      <path d="M20 5.5h-5.5A2.5 2.5 0 0 0 12 8v11a2 2 0 0 1 2-2h6z" />
    </>
  ),
  outbreak: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 7.5v5" />
      <circle cx="12" cy="16" r="0.8" fill="currentColor" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.42 1.1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </>
  ),
  about: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5" />
      <circle cx="12" cy="7.8" r="0.6" fill="currentColor" />
    </>
  ),
  library: (
    <>
      <path d="M5 4.5h11a2 2 0 0 1 2 2v13H7a2 2 0 0 1-2-2z" />
      <path d="M5 16.5a2 2 0 0 1 2-2h11" />
    </>
  ),
  again: (
    <>
      <path d="M19 12a7 7 0 1 1-2.3-5.2" />
      <path d="M19.5 4.5v4.2h-4.2" />
    </>
  ),
  home: (
    <>
      <path d="M4 11.5 12 5l8 6.5" />
      <path d="M6.5 10v9h11v-9" />
    </>
  ),
};

export function ScreenIcon({
  kind,
  size = '1.25em',
}: {
  kind: ScreenIconKind;
  size?: string;
}): ReactElement {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flex: '0 0 auto' }}
    >
      {PATH[kind]}
    </svg>
  );
}
