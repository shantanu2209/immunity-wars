/**
 * `import.meta.env.PROD` is the one Vite build flag the shells read: the service worker registers
 * in a build and never under the dev server (`serviceWorker.ts`). Declared here rather than by
 * adding `vite/client` to this package's `types`, which its tsconfig keeps empty on purpose. The
 * shapes match Vite's own declaration, so the two merge wherever both are visible.
 *
 * `VITE_RELAY_URL` names a relay other than the deployed one, for a development relay (P3.7). Vite
 * puts a `VITE_` variable into the build only when it is set, so it is optional here.
 *
 * `VITE_APP_VERSION` is the version a build is released as, named by the deploy script, which names
 * the server's folder for it the same way; About shows it. Unset in any other build.
 *
 * `VITE_COUNT_URL` names where the counts of play are sent, for a development relay. Unset, a
 * released build sends beside the relay it names, and any other build sends nothing (`main.tsx`).
 *
 * `MODE` is the build's mode: `production` for the web build, `android` for the build made for the
 * Android shell (`vite.config.ts`), in which the service worker is not registered.
 */
interface ImportMetaEnv {
  PROD: boolean;
  MODE: string;
  readonly VITE_RELAY_URL?: string;
  /** `1` on a UAT build pointed at a relay that holds rooms for another body (section 84). */
  readonly VITE_OTHER_BODY_ROOMS?: string;
  readonly VITE_APP_VERSION?: string;
  readonly VITE_UAT_BUILD?: string;
  readonly VITE_COUNT_URL?: string;
  /** The class service, for a development run of the school pilot (`classroom.ts`). */
  readonly VITE_CLASS_URL?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
