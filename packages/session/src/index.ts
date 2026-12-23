/**
 * @immunity-wars/session
 *
 * Seam 1. The only way `packages/ui` and `packages/app` may talk to the game — enforced by the
 * `ui-app-no-engine` and `ui-app-no-unresolvable` rules in `.dependency-cruiser.cjs`, each with a
 * negative control, and by `boundaries-ui-content-permitted` proving the permitted edge still is.
 */

export type {
  ActionOutcome,
  BurstFrame,
  Listener,
  NewGameConfig,
  PlayerRef,
  OutbreakView,
  PrecomputedQueries,
  ProductionSummary,
  ScopedQueries,
  Selection,
  Session,
  SessionEvent,
  SessionNotice,
  SessionView,
  UndoAvailability,
  Unsubscribe,
  ViewState,
} from './types.js';
export { NO_SELECTION } from './types.js';

export { LocalSession, SaveTooNew, type LocalSessionOptions } from './local.js';
export { canContinue, saveFit, type SaveFit } from './saveFit.js';
export {
  lessonAction,
  playLessonTo,
  replayLesson,
  seededDice,
  type LessonReplay,
} from './lesson.js';
export { poolFor, type Pool } from '@immunity-wars/session-core';
export { UNSEEN_NAME } from '@immunity-wars/session-core';
export {
  scenarioBadges,
  scenarioStars,
  startScenario,
  watchHurt,
  type ScenarioResult,
} from './scenario.js';
export { RelayError, RelayRoom, RelaySession, type RelayOptions, type RoomEvent } from './relay.js';
export { asPlayerRef, newPlayerRef } from './player-ref.js';
export { MemoryStorage, type SavedGame, type Storage } from './storage.js';
export { IndexedDbStorage } from './indexeddb.js';
export { ALL_UI_QUERIES } from './queries.js';

export const PACKAGE_NAME = '@immunity-wars/session';
