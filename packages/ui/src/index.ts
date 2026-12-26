/**
 * @immunity-wars/ui
 *
 * React components. First real occupant: the board, laid out at render time from
 * `geometry.json` through content's validated loader, taking a plain `ViewState` so the same
 * component renders authoritative views and burst frames alike. Since stage L4 of the look it is
 * drawn in Clay, as pictures on the page (`board/ClayBoard.tsx`).
 */

export const PACKAGE_NAME = '@immunity-wars/ui';

export { ClayBoard } from './board/ClayBoard';
export { classOf, pieceFor } from './board/clay';
export {
  buildNodeModel,
  type InspectInfo,
  type InspectInvader,
  type DisplayToken,
  type Unavailable,
  type ReadyTurn,
} from './board/Board';
export { InspectSheet } from './panels/InspectSheet';
export { PieceStrip, type PieceChip } from './panels/PieceStrip';
export {
  actionRows,
  dockRows,
  ACTION_CATALOGUE,
  DOCK_OMITS,
  DOCK_ROW_SLOTS,
  MOVE_LIKE,
  type ActionRow,
  type DockRow,
} from './play/offered';
export { shouldDraw, type DrawMoment } from './play/autoDraw';
export { EVERY_SEAT, type SeatRule } from './play/offered';
export {
  ALONE,
  addPoint,
  allocationActions,
  budgetsOf,
  drawersFor,
  perspectiveOf,
  planned,
  poolLeft,
  removePoint,
  seenBy,
  tableChanges,
  tableSummary,
  type Budgets,
  type Draft,
  type Perspective,
  type Table,
} from './play/table';
export {
  ActionsView,
  AdvanceButton,
  PlayArea,
  SpreadView,
  TabRow,
  Toast,
  TopBar,
  type ActionsUndo,
  type Banner,
  type MiddleTab,
} from './play/Frame';
export { ChatIcon, MenuIcon } from './panels/BarIcons';
export { DockSheet, TargetList } from './panels/DockSheet';
export { Drawer, type DrawerKind } from './panels/Drawer';
export {
  effectBanner,
  effectChips,
  turnLine,
  turnShort,
  logLinesOf,
  apTermLines,
  type EffectChip,
} from './play/effects';
export { ArrivalsGrid, ArrivalsNotes } from './play/Arrivals';
export { ANTIBODIES_DO, antibodiesDo, counterSentence, type AntibodiesDo } from './play/counters';
export {
  beatKey,
  beatsToPlay,
  spreadStory,
  type SpreadBeat,
  type StoryLine,
} from './play/spreadStory';
export { revealCrisis, type RevealArrival, type RevealCrisis } from './dialogs/RevealBody';
export { EffectsStrip } from './panels/EffectsStrip';
export { PathogenCard, type PathogenCardSubject } from './panels/PathogenCard';
export { CellCard, type CellCardSubject } from './panels/CellCard';
export {
  AllocationBlock,
  PathogenList,
  PlanningScreen,
  spentCellsLine,
  type PlanningCell,
} from './play/PlanningScreen';
export {
  planningModel,
  depthOf,
  whereText,
  type PlanningModel,
  type PlanningGroup,
  type Depth,
  placeName,
} from './play/planning';
export { invaderNowLine } from './panels/invaderNow';
export { PauseSheet } from './panels/PauseSheet';
export {
  TutorProvider,
  TutorAskButton,
  TutorChat,
  useTutor,
  splitAnswer,
  type TutorTransport,
  type TutorTurn,
  type TutorOutcome,
  type TutorSubject,
} from './tutor/Tutor';
export { UpdateDot, updatesComeFromTheStore } from './panels/UpdateNow';
export { PlayScreen, type PlaySessionLike, type PlayControlsCtx } from './play/PlayScreen';
export { TitleScreen, type SaveSummary } from './screens/TitleScreen';
export { ChaptersScreen } from './screens/ChaptersScreen';
export { OutbreaksScreen, badgeLabel, starLabel } from './screens/OutbreaksScreen';
export { UsageAsk } from './screens/UsageAsk';
export { DifficultyScreen } from './screens/DifficultyScreen';
export { ModeScreen, choosableModes, modeIsOpen, shouldChooseMode } from './screens/ModeScreen';
export {
  ANTIVENOM_AT_START,
  DIFFICULTIES,
  DIVIDES_ON,
  DIVIDES_TWICE_ON,
  LYMPH_SPREADS_ON,
  MEMORY_FROM,
  ORGAN_HEALS,
  PATHOGEN_X_IN_TEN,
  PRACTICE_ADDS,
  PRESENTATION_RAISES,
  WORM_START,
  cardsATurn,
  differenceRows,
  differenceSummary,
  type DifferenceId,
  type DifferenceRow,
  type DifficultyKey,
  type MemoryFrom,
  type WormStart,
} from './screens/difficultyFacts';
export { TogetherScreen } from './screens/TogetherScreen';
export { LobbyScreen } from './screens/LobbyScreen';
export { ConnectionLost } from './panels/ConnectionLost';
export { entryRefusal, refusalFromClose, refusalText, type LobbyRoom } from './together/model';
export { SettingsScreen, type DeleteSaveBlock, type ChoiceRow } from './screens/SettingsScreen';
export { HelpScreen, HELP_SECTION_KEYS, type HelpSectionKey } from './screens/HelpScreen';
export { AboutScreen } from './screens/AboutScreen';
export { CrashScreen, type CrashCase } from './screens/CrashScreen';
export { ErrorBoundary, CrashForTesting, type CrashDetail } from './screens/ErrorBoundary';
export { SaveFailedNotice } from './panels/SaveFailedNotice';
export {
  FLOAT_RESERVE,
  FloatingClose,
  NavHost,
  useNav,
  useNavLayer,
  useNavLayerWith,
  useNavState,
  type NavState,
  type Nav,
  type NavLayerApi,
} from './nav/NavHost';
export { type CloseLabel } from './nav/stack';
export {
  LibraryScreen,
  libraryType,
  whyForDisease,
  type LibraryView,
} from './screens/LibraryScreen';
export { ResultScreen, type ResultStats } from './screens/ResultScreen';
export {
  beatText,
  cellDisplayName,
  cellRoleText,
  diseaseDisplayName,
  familyDisplayName,
  organDisplayName,
  organEffectText,
  residentDisplayName,
  routeDisplayName,
  typeDisplayName,
} from './names';
export {
  t,
  hasKey,
  setLocale,
  currentLocale,
  registerLocale,
  type UiLocale,
  type LocaleCatalogues,
} from './i18n';
export * as boardGeometry from './board/geometry';
export {
  offeredActions,
  BODY_ONLY_WITH,
  bodyOffers,
  type Offered,
  type BoardOffer,
  type ButtonOffer,
} from './play/offered';
export { producibleFamilies, produceFor, produceOffers } from './play/offered';
export { AntibodyPanel, type FamilyRow, type FamilyDetail } from './panels/AntibodyPanel';
export {
  BodyPanel,
  type BodyPanelData,
  type VaccineRow,
  type PanelButton,
} from './panels/BodyPanel';
export { diseaseLabel, CLONE_TARGET } from './play/offered';
export { LogPanel, RichText, type LogLine } from './panels/LogPanel';
export { engineText, engineLogText, type LogText } from './engineText';
// THE GUIDED GAME (stage L6): the rules of where a player is in the lesson, for the tests that hold
// them to the engine. The light itself is the play screen's own, and is not offered here.
export {
  GUIDE_START,
  afterAccepted,
  afterTold,
  chapterOf,
  chapterStart,
  guideBeat,
  holdsTheDraw,
  lessonBeats,
  lessonOver,
  resumeAt,
  sameAction,
  showHooks,
  shownNames,
  stepAt,
  stepCount,
  stopsFor,
  type GuideBeat,
  type GuideMove,
  type LessonBeat,
  type GuidePos,
  type GuideStage,
} from './guide/model';

export { Announcer } from './play/Announcer';
export { createFrameStore } from './play/frameStore';
export { SPOKEN_ONLY } from './kit/spoken';
export { TableView } from './panels/TableView';
export { TableMessages, sayText, type TableLine } from './panels/TableMessages';
export { Spotlight } from './guide/Spotlight';

// THE CLAY KIT (stage L3, docs/LOOK_PLAN.md §13) is NOT exported from here. It has its own entry,
// `@immunity-wars/ui/kit`, so that only the kit page pulls it in: exported from this file it rode
// along in the chunk every player downloads (measured in the first build: the shared chunk carried
// the kit's colours). It joins this file when the screens are built from it, at L4.
export { ClassJoinScreen, type ClassJoinRefusal } from './school/ClassJoinScreen';
export { ClassProjectorScreen, type ClassTotalsView } from './school/ClassProjectorScreen';
