# Security notes

**Recorded 19 August 2026.** Why this repository's Dependabot page shows critical vulnerabilities,
and why we have accepted them rather than upgraded.

This is a public repository. Anyone can see the alert count, and a count is not a finding. This
document is the finding.

> **Updated later the same day, at P2.2 commit 1: the vitest trigger fired, deliberately early.**
> vitest moved `2 → 4.1.11` — not `2 → 3` as §"The trigger" anticipated, because 3.2.7 (the
> final 3.x) carries an unfixable run-level false-red of its own (`FINDINGS.md` #43, #44). The
> upgrade landed *before* any server exists, alone, so a runner break could be attributed to the
> runner. **`pnpm audit` now reports zero advisories and zero unmet peers.** The final one —
> esbuild ≤0.24.2, via `tools/legacy-harness`'s directly pinned esbuild for `build:single` — was
> cleared by ruling in its own commit: pin moved to ^0.28 (also what vite 8 wants as a peer),
> verified by rebuilding `build:single` and **playing** both output artifacts in a browser
> through a full turn, not by the build exiting zero. A `pnpm` override also pins transitive
> `nanoid >= 3.3.18` (GHSA-2v37-7h3g-55p8), which the lockfile's stale in-range resolution would
> otherwise keep vulnerable. The counts and tables below are the 19 Aug 2026 *morning* state,
> kept as the record this acceptance was argued from.

---

## Re-argued 4 September 2026: the structural sentence is FALSE, and the property survives on a different basis

**Why this section exists.** GitHub showed seven high alerts on `main` while `CLAUDE.md` said
`pnpm audit` was clean — a documented-but-false claim in the file every session reads first.
And the acceptance below rests on *"this repository never starts a long-running server"*, which
stopped being true at P2.2 commit 2: there is a Vite dev server (`pnpm --filter
@immunity-wars/app dev`), and since the S25 touch passes there is `vite preview --host`, which
serves the built app on the local network to a phone. Shantanu's ruling: the acceptance cannot
be *assumed* to still hold; re-argue it per advisory. This is that argument. **Nothing has been
upgraded on the strength of it; report first.**

### What listens now, and what it loads

Two things listen, both started deliberately by a developer, never by a player, never by CI:

| Process | When | Listens on | Serves |
|---|---|---|---|
| Vite dev server | `pnpm --filter @immunity-wars/app dev` | `localhost:5173` | the workspace's own source, transformed |
| Vite preview | `vite preview --host` for the phone check | the LAN, for the duration of the check | the built `dist/` — static files |

Both are **vite 8.2.1**, which has **no open advisory**, and vite's resolved dependency tree
contains **none** of the three packages below (checked with `pnpm ls vite --depth 6`). So the
structural fact that replaces the old sentence is:

> ### No open advisory is in a process that listens. Every open advisory is in a one-shot tool the maintainer runs on inputs the maintainer chose.

That is weaker than the old sentence and it is the true one. It has to be re-checked whenever
a listening process gains a dependency, or an advisory lands on vite itself — the automatic
answer the old sentence gave is gone.

### The seven alerts are five advisories

GitHub counts one alert per (advisory × manifest): `sharp` appears twice (its declaring
manifest and the lockfile), and four separate advisories name `fast-uri`.

#### HIGH — `sharp` <0.35.0, libvips CVEs inherited (crafted-image parsing)

[GHSA-f88m-g3jw-g9cj](https://github.com/advisories/GHSA-f88m-g3jw-g9cj) · installed
**0.33.5** · devDependency of `tools/art-pipeline` only · patched in **0.35.0**

**Not reachable by anyone but the maintainer, on inputs the maintainer chose.** `pnpm
art:build` decodes the raw PNGs committed under the art pipeline — the assets Shantanu generated
in Google Flow, downloaded, judged and committed. The vulnerable code path is *decoding a crafted
image*; the images decoded are ours. One-shot; not in any server; not shipped (the app ships the
pipeline's WebP output, not `sharp`). **Cost of upgrading anyway:** a libvips change can move
WebP encoder bytes, and the pipeline's determinism is asserted byte-for-byte (`--verify`) —
so the bump means regenerating the outputs, re-running the contrast gate, and re-verifying,
not just bumping a version. Worth doing at a quiet moment; not a reason to stop.

#### HIGH ×4 — `fast-uri` <3.1.6, SSRF / host confusion in URI normalisation

[GHSA-jqff-g426-hqxp](https://github.com/advisories/GHSA-jqff-g426-hqxp),
[GHSA-f65p-4m7j-42xc](https://github.com/advisories/GHSA-f65p-4m7j-42xc),
[GHSA-fph4-wmhf-6fwf](https://github.com/advisories/GHSA-fph4-wmhf-6fwf),
[GHSA-5jgf-p345-68v8](https://github.com/advisories/GHSA-5jgf-p345-68v8) · installed
**3.1.5** · transitive, `dependency-cruiser → ajv → fast-uri` · patched in **3.1.6**

**Not reachable.** Every one of the four is a URI-normalisation flaw that matters when
*untrusted* URIs are normalised and then used to make requests. Here `fast-uri` is loaded by
`ajv` to resolve `$ref`s while validating dependency-cruiser's configuration
(`.dependency-cruiser.cjs`, ours) during `pnpm boundaries`. No network request is ever made
from that URI; the process exits. **Cost of fixing:** a one-line `pnpm.overrides` entry to
`>=3.1.6` — cheap, but the same caveat as before applies: an override outlives its reason.

#### HIGH — `extract-zip` ≤2.0.1, symlink path traversal on extraction — NO PATCH

[GHSA-jmr9-qjv8-65gv](https://github.com/advisories/GHSA-jmr9-qjv8-65gv) · installed
**2.0.1** · transitive, `puppeteer-core → @puppeteer/browsers → extract-zip` · **no patched
version exists**

**Not reachable.** The vulnerable path runs when puppeteer *downloads and unpacks a browser*.
`measure.ts` in `tools/perf/` (*removed on 25 November 2026: it drove the screens before Clay*) uses `puppeteer-core` with `executablePath` pointing at the system
Chrome and never calls the install API; no archive is ever extracted. There is nothing to
upgrade to; the only removal would be dropping puppeteer, which is the perf instrument.

### Verdict

**The acceptance stands, on the restated basis above, for all five.** Fixes are not required
by it. Two are cheap and one is impossible; whether to take the cheap ones is a ruling, not a
consequence of this document. `CLAUDE.md` is corrected the same day to say what is true.

### Rulings, 4 September 2026 (Shantanu), and what each leaves open

- **`fast-uri` — FIXED by override.** `pnpm-workspace.yaml` pins `'fast-uri@<3.1.6': '^3.1.6'`
  (resolved 3.1.7). Kept inside ajv's 3.x range on purpose: the first attempt (`>=3.1.6`) pulled
  4.1.4, a major past what ajv declares, which is more than "no behaviour change" promises.
  Verified by running `pnpm boundaries` — dependency-cruiser on the new version, same one
  warning as before. Four alerts cleared. Drop the override when the lockfile resolves past it.
- **`sharp` — TAKEN, 8 September 2026 (0.33.5 → 0.35.4), at the cost the deferral named,
  measured.** The deferral below stood because a libvips change can move WebP bytes and the
  pipeline asserts byte-for-byte determinism. It did move them, and more than bytes: rebuilt
  under 0.35.4, 82 of the 90 image files differed in bytes and 73 in decoded pixels, 2.2% of
  all pixels, by resampling jitter inside the shapes (adjacent palette shades swapping; alpha
  moved by at most 2 of 255), invisible at six times magnification on the three assets looked
  at, and **every measured field of the manifest identical** (contrast, dominant colour,
  light share, cover). So the outputs were regenerated in the same change, `--verify` is green
  again on 91 files, the pipeline's four control halves fire, and the provenance rows are
  unchanged because the raw sources are unchanged; only the output hashes moved. One type fix
  went with it: 0.35 resolves `import` to a new ESM declaration file with no namespace, so
  `sharp.OverlayOptions` became a named type import. Shantanu's ruling: the queue should not
  hold a bump that is not problematic, and this one was not, once measured.
  *The deferral as it was recorded, kept for the reasoning:* the pipeline asserts byte-for-byte
  determinism across its 29 assets (`--verify`), and a libvips change can move WebP encoder
  bytes. So the bump means regenerating and re-gating every asset — real work — against an
  advisory about decoding *crafted* images, when the only images decoded are our own committed
  art. Revisit when the pipeline next runs for another reason, and take the bump inside that run.
- **`extract-zip` — ACCEPTED WITH NO ACTION, not open.** No patched version exists and the
  vulnerable path (browser download and extraction) is never taken: the perf driver uses the
  system Chrome. There is nothing to schedule; this line is the disposition.

After the override, `pnpm audit` reported **two** advisories: `sharp` (then deferred) and
`extract-zip` (accepted, no action). GitHub showed three alerts for those two, because `sharp`
was counted once per manifest. **From 8 September 2026 `pnpm audit` is clean: `sharp` is
taken (above), and `extract-zip` left the lockfile with the puppeteer-core 25 bump (#67, 7
September), so its acceptance has nothing left to cover.** The property that replaced the old
acceptance sentence still holds and is now vacuous: no open advisory is in a process that
listens, because no advisory is open.

---

## The one thing to read

> ### Every advisory currently open requires a long-running server accepting requests. This repository never starts one.

That is a single structural fact and it settles all six at once. It is also the reason the
acceptance is not a per-advisory judgement that has to be re-argued each time a version moves —
the condition is about **what we run**, not about which release we are pinned to.

Every test command in this repository is one-shot and exits:

```
vitest run                                  the fast tier
vitest run --config vitest.coverage.config.ts --coverage
npx tsx tests/equivalence/full-corpus.ts    2,000 games, then exits
npx tsx tests/property/full-run.ts          10,002 games, then exits
```

No `--ui`. No `--watch`. No `--api`. No dev server, no preview server, no `esbuild --serve`.

**And nothing here ships.** The only third-party runtime dependency in anything installable is
**`zod`**, in `packages/content`. `packages/engine` depends on `content` and nothing else. Every
package named below is a devDependency — build and test tooling that no player ever executes.
(`tools/legacy` declares `qrcode` and `ws`, but it is deliberately excluded from the pnpm
workspace, so they are never installed.)

---

## Why GitHub says 12 and `pnpm audit` says 6

| | critical | high | moderate | total |
|---|---|---|---|---|
| GitHub Dependabot | 8 | 1 | 3 | **12** |
| `pnpm audit` | 1 | 2 | 3 | **6** |

**The critical gap is fully explained.** GitHub raises one alert per *(advisory × manifest)*.
Exactly **eight manifests** declare the affected package — seven declaring `vitest`, plus the root
declaring `@vitest/coverage-v8`:

```
package.json                    tests/manifest/package.json
tests/balance/package.json      tests/property/package.json
tests/equivalence/package.json  tools/ci/package.json
                                tools/dashboard/package.json
```

One advisory, eight alerts. `pnpm audit` deduplicates per advisory. **There are not eight critical
problems; there is one, counted eight times.**

**The high/moderate split — 1+3 against 2+3 — I could not reconcile without the alerts page, and I
have not invented a reason for it.** The likely cause is a difference in how the two sources
severity-rate the same transitive advisories, but that is a guess and is labelled as one. If it
matters later, the alerts page is the authority and this line should be replaced by what it says.

---

## The six, individually

### CRITICAL — `vitest` <3.2.6, arbitrary file read/execute when the UI server is listening

[GHSA-5xrq-8626-4rwp](https://github.com/advisories/GHSA-5xrq-8626-4rwp) · CWE-22, CWE-862 ·
installed **2.1.9** · **direct** dependency in 7 manifests

**Not reachable.** The advisory is explicitly conditioned on the Vitest UI server listening. That
requires `vitest --ui`, which requires the `@vitest/ui` package — **not declared anywhere in this
repository** — and the flag is never passed.

**Fix requires `>=3.2.6`. There is no 2.x backport.**

### HIGH — `vite` <=6.4.2, `server.fs.deny` bypass on Windows alternate paths

[GHSA-fx2h-pf6j-xcff](https://github.com/advisories/GHSA-fx2h-pf6j-xcff) · installed **5.4.21** ·
transitive, via `vitest`

**Not reachable.** Requires the Vite dev server serving HTTP. `vitest run` uses Vite in middleware
mode for module transformation and does not listen on a port without `--api`.

### HIGH — `nanoid` <3.3.18, custom generators can loop indefinitely when size is zero

[GHSA-2v37-7h3g-55p8](https://github.com/advisories/GHSA-2v37-7h3g-55p8) · installed **3.3.16** ·
transitive, via `vitest → vite → postcss`

**Not reachable.** Requires calling `nanoid` with `size: 0`; postcss calls it with the default size
for source-map identifiers. Denial of service only, in a process that already exits on its own.

This is the **only** advisory here fixable independently, via a `pnpm.overrides` entry. We have not
added one: it is a patch bump that changes nothing reachable, and an override is a permanent piece
of configuration that outlives the reason it was added.

### MODERATE — `esbuild` <=0.24.2, dev server responds to any website

[GHSA-67mh-4wv8-2f99](https://github.com/advisories/GHSA-67mh-4wv8-2f99) · installed **0.21.5**
(via `vite` 5) · transitive

**Not reachable.** Requires `esbuild --serve`. Never invoked. A second, already-patched esbuild
(**0.28.1**, via `tsx`) is also present; that one is not affected.

### MODERATE — `vite` <=6.4.1, path traversal in optimized-deps `.map` handling

[GHSA-4w7w-66w2-5vf9](https://github.com/advisories/GHSA-4w7w-66w2-5vf9) · installed **5.4.21** ·
transitive

**Not reachable.** Dev-server HTTP path.

### MODERATE — `vite` <=6.4.2, launch-editor NTLMv2 hash disclosure via UNC paths on Windows

[GHSA-v6wh-96g9-6wx3](https://github.com/advisories/GHSA-v6wh-96g9-6wx3) · installed **5.4.21** ·
transitive

**Not reachable.** Requires the dev server's error overlay and its "open in editor" action.

---

## Why we did not simply upgrade

Five of the six are locked behind one upgrade:

```
vitest 2.1.9 → >=3.2.6        major, 2 → 3, across 7 manifests
  └─ brings vite 5 → 6        clears three of the four remaining
      └─ brings esbuild >=0.24.3
```

`vitest 2` requires `vite ^5`, and the vite fixes need `>=6.4.3`, so vite cannot move without
vitest. **There is no patch-level escape for any of them.**

Clearing the page therefore costs a **major test-framework upgrade underneath all 511 tests** —
including the equivalence corpus, which is this project's oracle for the Task B port. Buying a
green Dependabot badge with an unreviewed jump of that size is the same trade this project has
refused everywhere else: a number that looks better, bought with a check nobody made.

**So the upgrade is scheduled on its own merits rather than performed as a security response.**
[`ROADMAP.md`](../ROADMAP.md) records it after Task G, where the corpus and the full test suite are
the check that it landed correctly.

---

## ⚠️ What would change this conclusion

**The acceptance rests entirely on "we never start a server".** That is true today and Phase 2 is
quite likely to want one — a Vite dev server is the ordinary way to build a React UI.

> **TRIGGER: if anything in this repository starts a long-running server, this document is void
> and `vitest 3` becomes urgent rather than scheduled.**

Concretely, any of these ends the reasoning above:

- adding `@vitest/ui`, or passing `--ui` / `--api` / `--watch` to vitest;
- running a **Vite dev server or preview server** for the Phase 2 React work;
- `esbuild --serve`, or any other tool that listens on a port during development;
- publishing anything that executes these dependencies on a user's machine.

The first two are Phase 2 work and are more likely than not. **Whoever adds a dev server owns
re-reading this file**, and the honest expectation is that they will find it no longer applies.

Nothing here is a reason to avoid a dev server. It is a reason to upgrade vitest in the same change
that introduces one.

> ⚠️ **Sequenced 19 Aug 2026, at the close of P2.1. "Same change" means two commits, in this
> order:**
>
> 1. **`vitest 2 → 3`, alone.** Every suite green under it, every `pnpm ci:selftest` control still
>    behaving. **Nothing listens on a port yet, so the acceptance above still holds while this
>    lands** — the reasoning is repaired *before* it is needed rather than at the moment it
>    collapses.
> 2. **The dev server.** This is what pulls the trigger, and by then the runner is known good.
>
> **Why not one commit.** `vitest` is the instrument every suite in this repository runs on, so a
> break there is stop-the-line under the instrument-versus-product rule in
> [`CLAUDE.md`](../CLAUDE.md) — and bundling it with the first UI code means a red suite cannot be
> attributed to the runner or to the new code. Two commits cost nothing and make the bisect
> trivial. Plan: [`P2_2_PLAN.md`](P2_2_PLAN.md) §0.

---

## Repository settings

Secret scanning, push protection, Dependabot alerts and Dependabot security updates are enabled —
see [`CI_SETUP.md`](CI_SETUP.md) steps 2 and 3. Dependency update pull requests are grouped weekly
so a two-person project is not buried in them.

**This pipeline uses no repository secrets at all.** If a step ever appears to need one, that is a
design change to discuss, not a value to paste in.

## Added 6 September 2026 — `vite-plugin-pwa`, and what a service worker is and is not

The web build now ships a service worker (`vite-plugin-pwa`, Workbox `generateSW`) so it is
offline, a Gate 1 item (FINDINGS #59). Two facts for the property this file keeps: the plugin
and Workbox run at BUILD time in the maintainer's process, on inputs the maintainer chose, so
they are in the one-shot-tool class, not the listening-process class; and the worker itself
runs in the player's browser, serving the build's own files from a cache, and opens no port.
`pnpm audit` after the addition: the same two dispositioned advisories, nothing new. What
would change this: an advisory on `workbox-*` or the plugin, re-checked whenever
`packages/app`'s dependencies move.

## Added 24 September 2026 — the relay: the first process that listens for other people's devices

P3.4 adds a relay (`packages/server`), which the brief warned would break this file's property the
day it shipped (`PHASE3_BRIEF.md` §6). It does not break it; it makes it carry weight for the first
time. Until now the only listening processes served the maintainer's own files to the maintainer's
own phone.

### What listens now

| Process | When | Listens on | Loads |
|---|---|---|---|
| The development relay | `pnpm --filter @immunity-wars/server relay` | `127.0.0.1:8787` by default; the LAN only when started with `HOST=0.0.0.0`, deliberately | `ws`, `zod`, and this repository's own `protocol`, `room`, `session-core`, `engine`, `content` |

P3.5 deploys this same relay to a server of ours (ruled 24 September 2026, replacing Cloudflare: at
first Oracle, and from 25 September Google Cloud, when Oracle's sign-up refused us), so the row
above is production's too. What P3.5 adds in front of it — a TLS front and
an operating system that is ours to patch — gets the same re-read when it lands.

- **`ws` 8.21.3**, pinned exactly, with **no dependencies of its own**: the only third-party code in
  the relay besides `zod`, which the protocol already used for every trust boundary.
- **`pnpm audit`, 24 September 2026: "No known vulnerabilities found."**
- **Re-read 26 September 2026, when `zod` moved from 4.6.2 to 4.6.5** (Dependabot, with `react-dom`
  19.3.0, `puppeteer-core` 25.11.0 and `fast-check` 4.10.2, and `react` 19.3.0 after them,
  [`FINDINGS.md`](FINDINGS.md) #92; none but `zod` is in the relay): `pnpm audit` again "No known
  vulnerabilities found", and the relay's set is still `ws`, `zod` and our own code.

> ### The property, restated for a relay: no open advisory is in a process that listens, and the relay's dependency set is `ws`, `zod` and our own code. Re-read whenever any of those moves, and whenever P3.5's deployment adds one.

### What the relay does about input it did not ask for

The relay is the first thing here reachable by a socket from someone who does not know a room code,
so it is written for that:

- **Every frame is limited twice**: 64 KiB on the wire (`maxPayload`) and 64 KiB **after
  decompression** (`CLIENT_FRAME_LIMIT`). The second matters more, because gzip inflates about a
  thousandfold; the relay stops reading a frame the moment it passes the limit. A four-megabyte
  bomb is refused in `relay.test.ts`, and the relay goes on serving.
- **A frame that is not a message closes that connection only.** Text frames, bad gzip, bad UTF-8,
  a body that does not parse, another version: each ends one socket, never the process.
- **Found while building it:** the framing left a rejected promise unobserved whenever a frame failed
  to decompress. Under Node that ends the process by default, so **one malformed frame would have
  closed every room on the relay.** The framing's own refusal tests reported it as unhandled errors,
  and it was fixed before anything listened.
- **A room holds at most 15 members** (protocol v4, ruled 26 September 2026): a newcomer to a full
  room is refused. Until then a room had no limit, so one code shared widely could fill it without end.
- **Room codes** are six characters from a 25-character alphabet, about 244 million codes, drawn
  from the platform's cryptographic randomness, with rejection sampling so that no character is
  favoured.
- **Logged on failure:** an error's message only. Never a frame, a name or a ref.

### Not built, and why each is acceptable for now

- **No TLS** on the development relay (`ws://`). It listens on this machine unless told otherwise;
  production is `wss://` with a certificate on our own server (P3.5).
- ~~No per-address rate limit or connection cap.~~ **Built at P3.5**, below. (It read: owed at
  P3.5, and before that, "where the platform provides the limiting", when that was Cloudflare.)
- **No `Origin` check.** A browser page on any site can open a WebSocket to the relay, but the relay
  keeps no cookies and grants nothing by origin, so there is nothing for a cross-site page to borrow
  that it could not get by connecting directly.

## Added 24 September 2026 — P3.5, the relay on our own server: what is built, and what is not yet run

The relay moved to a server of ours (brief v1.3; Google Cloud since v1.4), so what a managed platform
would have provided is ours to provide. **Built on the development PC and tested; nothing is deployed yet.**

### In the relay

- **Limits** (`packages/server/src/hub.ts`, `LIMITS`), counted by network address, held in memory
  only and never logged: 32 connections from one address and 1,000 on the relay; 10 messages a second
  per connection with bursts of 30, judged on arrival so a flood never enters the queue; 20 wrong room
  codes per address per 10 minutes, after which even a right code is refused, so a hit cannot be told
  from a miss; 30 seconds to join a room after connecting. **Generous on purpose:** Indian mobile
  networks put many customers behind one address, and so does a family's Wi-Fi. **Ruled as built,
  25 September 2026.**
- **The address** is the connection's own, unless it comes from the TLS front on the same machine, in
  which case it is the last `X-Forwarded-For` entry, the one the front wrote. Believed from anyone
  else, that header would let a sender choose the address it is counted by.
- **A heartbeat**: every connection is pinged every 20 seconds, and one that has not answered by the
  next ping is ended, so a silent phone shows as away within about 40 seconds (FINDINGS #84).
- Each has a test that must refuse and a twin that must permit, and a selftest control.

### On the server, by `packages/server/deploy/setup.sh`: RUN, 25 September 2026

- **Node and Caddy from their own signed package repositories**, and **automatic security updates for
  both as well as Ubuntu**, restarting at 03:30 IST only when an update needs it (ruled 25
  September 2026).
- **The system log keeps 7 days**, then deletes (ruled 25 September 2026). The filter below strips
  addresses from Caddy's logs; a future Caddy field it does not know would still age out within a
  week. Files are closed daily, because the log is trimmed by whole file.
- **The relay as its own user**, with no login and no home, fenced off by its service: no new
  privileges, a read-only system, no access to home folders or devices, network sockets only, 512 MB.
- **Caddy in front for the certificate, with no access log, and no addresses in any other log.** The
  second half was added after the first deploy (FINDINGS #85): Caddy's error log recorded the
  address, port and headers of a request that failed, and did, once, for this PC's own request.
  Every Caddy log now deletes those fields before it is written.
- **The firewall opened for ports 80 and 443 only**, in the cloud's own firewall (Google's HTTP and
  HTTPS rules) and, where the image has rules of its own, in the server's iptables.
- **One bundled file, not a checkout.** No repository, no package manager and no build tools on the
  server; the bundle is tested as itself before any deploy (`bundle-recipe` control).

**As deployed, 25 September 2026:** Google Cloud `e2-micro` in Mumbai, Ubuntu 26.04 LTS, Node
24.21.0 (NodeSource), Caddy 2.11.4 (Caddy's repository), certificate from Let's Encrypt. Checked on
the server: SSH accepts keys only (`passwordauthentication no`); automatic updates are allowed from
Ubuntu, NodeSource and Caddy's repository; the relay listens only on `127.0.0.1:8787`; the relay's
own log holds nothing but its start and stop lines.

**Repeat after any Caddy upgrade:** stop the relay for a few seconds, request
`https://<host>/relay` so that Caddy logs a 502, start the relay, and check that the newest
`http.log.error` line in `journalctl -u caddy` names no address but `127.0.0.1`. It was run on 25
September 2026 both before the filter (the address present) and after it (absent). Nothing runs it
automatically yet.

### What the property now covers

The listening process on the server loads Node, the bundle (`ws`, `zod` and our own code) and
Caddy in front of it, on Ubuntu. **`pnpm audit` covers only the bundle's part.** Node, Caddy and the
operating system are covered by their automatic security updates, which is a different kind of
cover: it depends on the updates arriving and installing, which the setup script's dry run shows and
nothing yet monitors.

---

## Added 30 September 2026 — seven alerts on the build's tools, cleared by two pins and a Dependabot bump

**What arrived.** Four advisories published overnight (29 September 2026, 23:44 to 23:54 UTC), which
GitHub raised as seven alerts on the lockfile, since each `brace-expansion` advisory named both of the
versions the lock then held:

| Advisory | Package | Severity | What it is |
|---|---|---|---|
| GHSA-6j4f-fj2g-mc7p | `brace-expansion` 2.x and 5.x | high | stack exhaustion on nested brace groups |
| GHSA-qhr7-859c-m2p7 | `brace-expansion` 2.x and 5.x | high | stack exhaustion in comma parsing |
| GHSA-q2hr-2g5m-vwhr | `brace-expansion` 2.x and 5.x | moderate | quadratic time on one rewrite |
| GHSA-hrr3-gc8f-f4qj | `fast-uri` 3.x | moderate | inconsistent host case normalisation |

**Where they sit: only in the build's and the linter's tools, on inputs the maintainer chose.**

- `brace-expansion` 5.0.9, through `eslint` > `minimatch` 10. Dependabot's dev-tooling bump took it
  to 5.0.12 the same morning (#121), which closed three of the alerts.
- `brace-expansion` 2.1.4, through `vite-plugin-pwa` > `workbox-build` > ... > `minimatch` 5,
  globbing the build's own output when the build writes the service worker.
- `fast-uri` 3.1.7, through `vite-plugin-pwa` > `workbox-build` > `ajv`, validating the plugin's own
  options at build time. The chain the 4 September pin was for, through dependency-cruiser, is gone.

**Not in a process that listens.** The relay's dependencies are still `protocol`, `room` and `ws`
(`pnpm --filter @immunity-wars/server ls --prod`). The dev and preview servers load `vite.config`,
which imports the PWA plugin, but the plugin imports `workbox-build` only when a build writes the
service worker (`loadWorkboxBuild`, a lazy `import()`), and our config turns the dev worker off
(`devOptions: { enabled: false }`). Nothing a player downloads contains either package.

**Taken anyway, on the 4 September ruling's terms: one line each, no behaviour change.**
`pnpm-workspace.yaml` pins `'brace-expansion@>=2.0.0 <2.1.7': '^2.1.7'`, inside `minimatch` 5's
range, and raises the `fast-uri` pin to `'fast-uri@<3.1.8': '^3.1.8'`, inside `ajv`'s 3.x. The lock
moved exactly two packages. `pnpm audit`: *"No known vulnerabilities found."* Ruled by Shantanu,
30 September 2026 (*"Yes please do the security fix first"*).

**No behaviour change, measured.** The one place either package runs is a build writing the service
worker, so the app was built on the old versions and on the new. Every file is byte-identical but
`sw.js`, whose precache list names the same 192 files with the same revisions, in a different order;
and the order is not the bump, since two builds on the same versions differ the same way.

> ### The property, re-read 30 September 2026: no open advisory is in a process that listens, because no advisory is open; the relay's dependency set is `ws`, `zod` and our own code.

## Added 1 October 2026 — the look prototype: one more thing that listens, and one advisory seen and not taken here

> **The prototype was removed the same day**, once the play screen had been measured on the S25 in
> its place ([`LOOK_L4_MEASUREMENT.md`](LOOK_L4_MEASUREMENT.md)): `tools/look-prototype/`, its
> preview on port 4180, and `pixi.js`, `three` and `@types/three`, which leave the lockfile with it
> (20 packages). What follows is the record of the hours it existed. **The advisory below is not
> the prototype's and is still open.** What listens now, for a phone check, is the app's own
> preview, as before.

**What listens.** `pnpm --filter @immunity-wars/look-prototype preview` is `vite preview --host` on
port 4180, started by the maintainer for the S25 measurement of stage L2
([`LOOK_PLAN.md`](LOOK_PLAN.md) §12) and stopped after it. It is the same kind of process as the
app's own phone-check preview above: it serves the built `dist/`, static files, to the home network
for the length of the check. It accepts nothing: there is no endpoint that takes input, and the
page it serves reads no file and sends nothing back.

**What it gained.** `pixi.js` and `three`, with `@types/three`, are dependencies of
`tools/look-prototype/` and of nothing else (ruled 1 October 2026). Both are code the browser runs,
bundled into the page. Neither is loaded by the server process, which is vite alone, so the
listening process's own dependency set is unchanged. `pnpm audit` reports nothing in either.

**One advisory, seen while installing them, that is not theirs.** `pnpm audit` is no longer clean:
GHSA-gfhx-hw2g-v5hg, low, `serialize-javascript` 7.1.1, reached through `packages/app` >
`vite-plugin-pwa` > `workbox-build` > `@rollup/plugin-terser`. It is present with and without this
change (checked by stashing it and auditing again), it is in a tool that runs when a build writes
the service worker, and it is in no process that listens. **It is not fixed here**: one thing to a
change, and a toolchain pin wants its own battery. It is recorded so that the line above it,
"no advisory is open", is not left standing as true.

> ### The property, re-read 1 October 2026: no open advisory is in a process that listens. One low advisory is open, in a build-time tool.

## Added 2 October 2026 — the one low advisory, cleared by a pin

**What was open.** GHSA-gfhx-hw2g-v5hg, low: `serialize-javascript` 7.1.1 leaves a `</script>`
unescaped inside a serialised function. Reached by one path: `packages/app` > `vite-plugin-pwa` >
`workbox-build` > `@rollup/plugin-terser`, which uses it to hand its own options to a worker when a
build minifies the service worker. Nothing of ours is serialised into a page by it, and it is in no
process that listens. Recorded on 1 October and left for a change of its own.

**Ruled.** Shantanu, 2 October 2026: *"Pleaee clear the advisory and then I will merge the
dependabot PRs."*

**What was done.** One override in `pnpm-workspace.yaml`, as for `fast-uri` and `brace-expansion`:
`serialize-javascript` at 7.1.1 resolves to 7.1.2, which is inside the plugin's own `^7.0.3` range;
pnpm keeps the locked 7.1.1 otherwise. One package in the lockfile changed, and nothing else.
`pnpm audit`: no known vulnerabilities.

**What was checked that the build is what it was.**

| Checked | Found |
|---|---|
| The service worker built without the pin and with it | With their lists of stored files put in one order, the two are the same: 134 entries, every revision the same, and every other byte the same |
| The same file from one build to the next, with the pin | Not always the same bytes: **the order of that list varies from build to build**, with the pin and without it: two builds without it gave two orders, and three with it gave two. It changes nothing a phone does; it is said here because "the file is byte for byte what it was" was the first thing looked for, and it is not true of this file even with nothing changed |
| The built app starts | `pnpm start:check`: started |
| A phone takes a newer build | `pnpm update:check`: on the title by itself; in a game not until the title; Update now under a version refusal |
| `pnpm verify` | Exit 0. 205 controls, every mutation changes its file |
| The full self-test, every control's own line read | **203 of 205 fired. Two did not**, and neither is the pin: [`FINDINGS.md`](FINDINGS.md) #122 and #123. Both fixed in the same change, and both fire |
| The manifest's controls | 7 run, each fired on what it targets; the manifest restored byte for byte |
| The coverage gate, from a deleted `coverage/` | Passes: 97.45% of 1,846 coverable arms, as before the pin |
| Two forced test runs, no cache | **The first failed**, on the relay's heartbeat test and nothing else, 36 seconds in: [`FINDINGS.md`](FINDINGS.md) #120, a test of how busy the machine was, now rewritten. The second: 17 tasks of 17, none cached |

**The battery found four defects in the checks and none in the pin.** A stale control and a
control that was a roll of the dice (#122, #123), a test that failed on a busy machine (#120), and,
found from the list of CI runs while reading why Dependabot's #136 was red, a nightly tier that had
been red or cancelled on 11 of 16 nights (#124). Each is an instrument, so each was fixed here and
not filed: what is measured with a check that is wrong cannot be trusted until it is right.

> ### The property, re-read 2 October 2026: no open advisory is in a process that listens, because no advisory is open.

## Added 2 October 2026 — one moderate advisory arrived with the Android shell, and was pinned the same day

**What arrived.** GHSA-w5hq-g745-h8pq, moderate: `uuid` before 11.1.1 does not check the bounds of
a buffer handed to its v3, v5 and v6 functions. One path: `packages/android` > `@capacitor/cli` >
`xcode` > `uuid` 7.0.3. It came in when Capacitor was added for the Android shell
([`LOOK_PLAN.md`](LOOK_PLAN.md) §26).

**Why it does not reach anything here.** `xcode` edits an iOS project file, and there is no iOS
project yet. It calls `uuid.v4()` and nothing else of `uuid`, with no buffer, read from its source:
the faulty functions are not called. It is a build tool the maintainer runs, in no process that
listens.

**Pinned all the same,** so that `pnpm audit` stays clean and the next advisory is not read past:
one override in `pnpm-workspace.yaml`, `uuid` below 11.1.1 to 11.1.1.

| Checked | Found |
|---|---|
| `pnpm audit` | No known vulnerabilities |
| `xcode` with the patched `uuid` | Loads, and generates an id of the form it expects: 11.1.1 still answers `require('uuid').v4`, which is all `xcode` asks of it |
| Capacitor's tool with it, on the Android side | Copied the app into the Android project (`cap sync`). The project itself had been generated before the pin |

**Not run:** the toolchain battery. This pin changes one package under a tool that is used for
nothing yet (the iOS half of Capacitor's tool); the battery is run before the Android work is
merged, on everything that work adds.

> ### The property, re-read 2 October 2026, with the Android shell: no open advisory is in a process that listens, because no advisory is open. The shell adds no process that listens: it is an app on a phone.

## Added 17 October 2026 — one high advisory seen after the day's Dependabot merges, and pinned

**What arrived.** GHSA-68fv-2mgg-jv7q, high: `source-map-js` before 1.2.2 can have its event loop
held up by a crafted source map, through the offsets of an indexed map's sections. One path,
sixteen ways round the workspace: `vitest` > `@vitest/coverage-v8` > `magicast` > `source-map-js`
1.2.1. GitHub raised it on `main` at 06:15 UTC on 17 October, as the first of the day's five
Dependabot pull requests (#164) merged; none of the five changed `source-map-js`.

**Why it does not reach anything here.** It is read when coverage is measured, over our own
source maps, in a one-shot run the maintainer starts. It is in no process that listens: not the
relay, and not the app, which ships none of it.

**Pinned all the same,** so that `pnpm audit` stays clean and the next advisory is not read past:
one override in `pnpm-workspace.yaml`, `source-map-js` below 1.2.2 to 1.2.2, inside `magicast`'s
own `^1.2.1` range.

| Checked | Found |
|---|---|
| `pnpm audit` | No known vulnerabilities |
| The lockfile | One version of `source-map-js` left, 1.2.2 |
| Coverage, which is what reads it | Measured from scratch with it, below |

**The toolchain battery** (`CLAUDE.md`, "Known issues"), run on this pin with the day's updates,
which are the move it exists for: vite 8.3.1 to 8.3.4 (#171); turbo 2.11.4 to 2.11.8, eslint,
typescript-eslint, prettier, dependency-cruiser and `@types/node` (#179, Dependabot's group in
place of #173); puppeteer-core (#172), sharp (#164) and ws (#166). On the PC, 17 October 2026.

| Part | Result |
|---|---|
| `pnpm verify` | Passed |
| The full self-test, read control by control | 257 of 257 behaved, each with its own line; the working tree clean after |
| The manifest's controls | 7 of 7 fired on exactly what each targets; the manifest restored byte for byte |
| `rm -rf coverage && pnpm coverage:all && pnpm coverage:gate` | 97.49% of 1,873 coverable arms, target 95%; the record committed is the record regenerated |
| Two forced test runs, `--force --continue` | 18 of 18 suites passed, twice |

- **What the battery does not cover:** the relay running with the new `ws` (#166). Its own tests
  pass on it; it is not deployed until the relay is.

> ### The property, re-read 17 October 2026: no open advisory is in a process that listens, because no advisory is open.

## Added 25 November 2026 — nine alerts no Dependabot update covered: seven cleared, two accepted

**What was open,** read from GitHub's own list after the day's Dependabot merges (all of them, on
his standing word that safe and ready pull requests are merged): one high alert, zod's, was cleared
by Dependabot's #194 that morning. Nine stayed open, none of them high:

| Alerts | Package | Severity | Reached through | Done |
|---|---|---|---|---|
| 35 to 38 | `fast-uri` 3.1.8 | 2 moderate, 2 low | `vite-plugin-pwa` > `workbox-build` > `ajv`, at build time; and `dependency-cruiser` > `ajv`, validating our own config | The existing override raised to 3.1.9, inside `ajv`'s 3.x range |
| 41 | `serialize-javascript` 7.1.2 | low | `workbox-build` > `@rollup/plugin-terser`, minifying the service worker at build time | The existing override raised to 7.1.3 and over, inside the plugin's ^7.0.3 range (7.1.4 resolved) |
| 33, 34 | `@vitest/mocker` 4.1.11 | 2 moderate | The test runner | `vitest` and `@vitest/coverage-v8` to 4.1.12, inside every package's ^4.1.11 range |
| 42, 43, by the Capacitor CLI's path | `glob` 13, `minimatch` 10 | 2 moderate | `@capacitor/cli` > `rimraf` 6.1.3, removing the Android project's build folders | An override, `rimraf` to 6.1.4, which asks for `glob` ^14.0.3 and is inside the CLI's ^6.0.1 range |
| 42, 43, by the service worker's path | `glob` 11.1.0, `minimatch` 10.2.6 | 2 moderate | `vite-plugin-pwa` > `workbox-build` 7.4.1 > `glob` ^11, globbing our own build output when the app is built | **Accepted.** `workbox-build`'s latest release still asks for `glob` ^11; the fixes are in `glob` 14 and `minimatch` 11, majors it does not allow, and forcing them would change how the service worker's list of files is made |

`typescript-eslint` went to 8.74.0 with them, which asks for `minimatch` ^11 where 8.73 asked
for 10; the lint that reads every file is what holds it.

**Why the two accepted do not reach anything here.** `glob`'s alert is an AbortSignal's
cancellation being bypassed, and `workbox-build` hands it no signal. `minimatch`'s is a crafted
pattern taking long to match, and the patterns are ours, in the build's own config. Both run once,
when the maintainer builds the app, over files the build itself wrote. **Neither is in a process
that listens:** not the relay, and not the app, which ships none of it. Drop the acceptance when
`workbox-build` asks for a patched `glob`.

| Checked | Found |
|---|---|
| `pnpm audit`, before | 7 vulnerabilities, 3 low and 4 moderate |
| `pnpm audit`, after | 2 moderate: `glob` 11.1.0 and `minimatch` 10.2.6, both by `workbox-build` alone |
| The lockfile | `fast-uri` 3.1.9; `serialize-javascript` 7.1.4; `@vitest/mocker` 4.1.12; `rimraf` 6.1.4 with `glob` 14.0.6 |

**The toolchain battery** (`CLAUDE.md`, "Known issues"), owed by the runner's move, run on the PC
before this merged, 25 November 2026, every part's own lines read:

| Part | Found |
|---|---|
| `pnpm verify` | Passed |
| The full self-test, read control by control | 286 of 286 behaved: red where each must be, green where each must be. The working tree clean after |
| The manifest's controls | 7 run, each firing on exactly the assertions it targets; the manifest restored byte for byte |
| Coverage from scratch, and its gate | Coverable branch coverage 97.49%, of a 95% target; 47 coverable arms uncovered; the gate passes |
| Two forced test runs | 18 tasks of 18 each time, every one on vitest 4.1.12 |
| The working tree after | No file changed |

> ### The property, re-read 25 November 2026: no open advisory is in a process that listens. Two are open, both in the one-shot build, both accepted above.

## Added 4 December 2026 — 26 advisories, one of them in the relay: `ws` pinned the same day

`pnpm audit` was run on 4 December while something else was being built, and said 26 where it had
said 2 on 25 November. Nothing here had changed to cause it: the advisories were published since.
**One of them was in the process that listens for other people's devices.**

| Package | Advisories | Reaches us through | In a process that listens? | Done |
|---|---|---|---|---|
| **`ws` below 8.23.0** | 1 high (GHSA-37g9-w4hg-h9qr, published 1 December 2026) | **The relay, on 8.22.0** | **Yes** | **Pinned to 8.23.1, here** |
| `tar` below 8 | 20: 19 high, 1 moderate | `@capacitor/cli`, when the Android project is synced | No | Open |
| `cross-spawn` 7.0 | 1 critical (GHSA-ghv9-86vm-4v8m: command injection on Windows when spawning batch files) | `eslint` | No | Open |
| `terser` below 5.51.3 | 1 moderate | `vite` and `vitest`, at build | No | Open |
| `glob`, `minimatch` | 3 moderate; two were accepted on 25 November, one is new | `workbox-build`, at build | No | Open |

### The one in the relay

**What it is.** A peer that stops reading and floods ping frames makes the other side queue the
pong it sends automatically for each one, without limit, until its memory is gone and the process
is killed. `ws` 8.23.0 ends a connection once 60 automatic pongs are waiting to be sent
(`maxPendingAutoPongs`, on by default).

**What it meant here.** A socket to `/relay` is open to anyone: no room code is needed to connect.
The relay's service is limited to 512 MB and restarts by itself, so what the attack would cost is
**every game being played together at that moment**, since rooms live in memory, and as often as
it was repeated. No name and nothing kept is exposed by it. The relay's heartbeat ends a peer that
does not answer within 40 seconds, which bounds how long one connection can do it, not how much it
can queue in that time.

**What was done.** `ws` is pinned exactly, as before, at **8.23.1**, the release after the fix.
The lockfile's whole change is that one package: `puppeteer-core`'s copy, which was already 8.23.0,
moves with it. The relay passes no option that turns the limit off.

| Checked | Found |
|---|---|
| The relay's tests on 8.23.1, the one that plays against the bundle among them | 41 of 41 |
| The advisory's own proof of concept, against the relay on this PC, twice | The relay ended the flooding peer after 197 and after 316 pings, in 10 ms each time, and went on answering |
| `pnpm audit`, after | 25: the table above without its first row |
| `pnpm verify` | Passed |

- **Seen once by hand, not held by a test.** A test of it would depend on how much the operating
  system buffers before a pong counts as waiting, which differs by machine.
- **Not checked:** whether it was ever used against the relay. Nothing has been reported.
- **Not deployed by this.** The relay on the server is still 8.22.0 until it is deployed, which is
  Shantanu's word, and its restart ends any game being played together at that moment.
  *Deployed 4 December 2026, 10:07 IST, on his word* (`docs/LOOK_PLAN.md` §42): the relay on the
  server is 8.23.1, read back from the bundle there, which has the bound on waiting pongs.
- **`pnpm audit` said 26 again before that deploy:** a second advisory for `cross-spawn`
  (GHSA-m6qr-m48x-3xhh, high) had arrived, through the same one-shot tools as the first: eslint,
  Capacitor's CLI and the build of the service worker. Nothing of it is in the relay, whose own
  dependencies are `ws` and two packages of this repository. It joins the sweep.

### Nothing on GitHub had said so

- **GitHub's alerts for this repository had none for `ws`.** Read on 4 December: nine open, eight
  for `tar` and one for `minimatch`, though the `ws` advisory had been reviewed in GitHub's own
  database on 1 December. Nor one for `cross-spawn` or `terser`.
- **Dependabot had not offered the update.** `ws` 8.23.0 was released on 12 November, and
  Dependabot ran on three Mondays after it. On the last, 30 November, it opened four updates of
  the five it may have open at once, so it was not short of room. Why it left `ws` out is not
  known: its own log on GitHub would say, and was not read.
- **So the alerts page is not enough by itself.** `pnpm audit` is what found this, by chance, on a
  day it happened to be run. It is not run by any gate here.

### The other 25, and why they wait

None is in a process that listens. Each is in a tool the maintainer runs once, on files the
maintainer chose: the linter, the build, and the Capacitor tool that copies the built app into the
Android project. `cross-spawn`'s is the one marked critical: it needs a batch file's arguments to
come from someone else, and `eslint` here is given only this repository's own files.

Clearing them moves the toolchain (`eslint`'s and `vite`'s dependencies, and a major version of
`tar` under Capacitor), which is owed the full battery (`CLAUDE.md`, "Known issues"). It is to be
done with Dependabot's five waiting updates, `vite` among them, as one piece of work.

> ### The property, re-read 4 December 2026: with `ws` pinned, no open advisory is in a process that listens. 25 are open, all in one-shot tools, none accepted for good: they are owed a sweep.

*Made the same day: "the sweep", the last section of this file. 22 are open, each accepted there.*

## Added 4 December 2026 — the relay answers one HTTP path and writes one file

The counts of play ([`LOOK_PLAN.md`](LOOK_PLAN.md) §43) add to the one process that listens for
other people's devices. Built, **not deployed**.

### What changed in the relay

| | Before | Now |
|---|---|---|
| Its HTTP server | Made by `ws`, which answered every request that was not a socket's with 426 | Node's own `http` server, made by the relay, with `ws` attached to it. Every path answers 426 as before, but one |
| `POST /count` | 426 | When the relay is told to keep counts: one increment read, and answered by status alone |
| What it writes | Nothing: it imported no filesystem API | One file of weekly totals, in the one directory its service may write (`StateDirectory`); `ProtectSystem=strict` is unchanged |
| Its dependencies | `ws`, `zod`, our own code | The same. **No dependency was added** |

### What it does about input it did not ask for

- **A body is at most 96 bytes.** Past that the request is refused with 413 at the chunk that
  crosses the line and its connection is destroyed, so a large body is never read.
- **A body is one key from a list of 24, and nothing else,** by a strict schema. Anything else is
  400. Nothing a request carried is logged, and nothing but the key is read.
- **One source may send 120 increments a minute;** past that, 429, and an honest phone keeps the
  increment for later. The address is a key in a map for one minute and is then forgotten. Behind
  Caddy it is the last entry of `X-Forwarded-For`, the one Caddy wrote, as for the socket's limit.
- **The file** is written whole to a second name and renamed, so a stop in the middle leaves the
  old file. A file the relay cannot read is never written over.
- **`Access-Control-Allow-Origin: *`,** because the Android app is another origin and must be able
  to tell counted from refused. The answer has no body and the relay keeps no cookie, so a page on
  another site gets nothing by it that it could not get by posting directly.

### Accepted, and said

- **The totals can be inflated.** The path takes no secret, because a secret inside an app is not
  one. Any page or script can post counts, and the limit only bounds how fast: 120 a minute from
  one address. They are reported as counts received.
- **No limit of its own on open HTTP connections** to that path beyond Node's own timeouts. Caddy
  is what the internet reaches.

### `pnpm audit`, and this change

**This change adds no third-party package:** the lockfile's whole difference is two links between
this repository's own packages (the app to the protocol, and the walk to the relay). What `pnpm
audit` said on the day it was built, and what was done about it, is the section before this one.

## Added 4 December 2026 — the sweep

The sweep the section before last said was owed: Dependabot's five waiting updates and the 26
advisories `pnpm audit` gave on `main` at `7934d29`, as one piece of work, under the full battery.
None of the 26 was in the relay, whose own dependencies are `ws` and two packages of this
repository.

### The updates

| Dependabot | Package | From | To | Where |
|---|---|---|---|---|
| #220 | `@types/react` | 19.3.0 | 19.3.3 | `app`, `ui` |
| #222 | `vite` | 8.3.8 | ^8.4.0, resolved 8.4.1 | `app` |
| #223 | `fast-check` | 4.10.2 | 4.11.0 | `tests/property` |
| #224 | `pnpm/action-setup` | 6.1.0 | 6.1.1, pinned by its commit `73e4699` | the three workflows, ten steps |
| #229 | `@types/node`, `dependency-cruiser`, `eslint`, `eslint-config-prettier` | 26.6.6, 18.8.0, 10.15.0, 10.1.8 | 26.6.11, 18.9.0, 10.16.0, 10.1.9 | the root, `android`, `app`, `ui` |

`vite` 8.4.0 is Dependabot's; the lock took 8.4.1, released 2 December, the newest inside the
range it wrote. It brings one optional dependency new to the lock,
`napi-windows-process-start-time`, a prebuilt native addon for Windows from one of vite's own
maintainers: it ships its binary and runs no install script, so `allowBuilds` is unchanged.
Dependabot's own lock for #222 carried the same package.

### The advisories

| Package | Advisories | Reaches us through | Done |
|---|---|---|---|
| `cross-spawn` 7.0.6 | 1 critical (GHSA-ghv9-86vm-4v8m), 1 high (GHSA-m6qr-m48x-3xhh), both on Windows | `eslint`; `@capacitor/cli` > `@ionic/utils-subprocess`; `workbox-build` > `glob` > `foreground-child` | **Cleared:** an override to ^7.1.0, inside every consumer's ^7.0.3 or ^7.0.6; 7.1.2 resolved |
| `terser` 5.51.2 | 1 moderate (GHSA-6jpm-p5cq-9q44) | `vite`'s optional minifier; `workbox-build` > `@rollup/plugin-terser` | **Cleared:** an override to ^5.51.3, inside every consumer's ^5; 5.51.4 resolved |
| `tar` 7.5.22 | 1 high fixed in 7.x (GHSA-ph3c-p786-j4rp) | `@capacitor/cli` | **Cleared:** an override to ^7.5.24, inside the CLI's ^7.5.3 |
| `tar` 7.5.24 | 19: 18 high, 1 moderate, fixed only in tar 8 | `@capacitor/cli` | **Accepted,** below |
| `glob` 11.1.0 | 1 moderate (GHSA-3g3m-2fjr-6pw4), accepted 25 November | `vite-plugin-pwa` > `workbox-build` 7.4.1 | **Accepted,** as before |
| `minimatch` 10.2.6 | 2 moderate: GHSA-g3hv-75wg-m249, accepted 25 November; GHSA-c859-jr93-m5j4, new | `workbox-build` > `glob` 11 | **Accepted,** as before, with the new one |

**What the `cross-spawn` fix changes.** It is not "no behaviour change": 7.1 escapes arguments
differently on Windows when it runs a command through `cmd.exe`, quoting each one whole, refusing a
line break, and running a batch file by its resolved path. Here `eslint` calls it only for
`--init`, `--inspect-config` and `--env-info`, none of which a gate runs; `glob`'s
`foreground-child` only in `glob`'s own command line, which nothing runs; and Capacitor's CLI for
the commands it runs itself. Gradle's batch file is run by our own scripts, through Node's
`execSync`, not by the CLI. **Capacitor's CLI is not exercised by this sweep:** the Android build
is not run by it. The next `pnpm android:apk` on the PC is the first `cap sync android` on
`cross-spawn` 7.1.2 and `tar` 7.5.24.

### Accepted: `tar`'s nineteen

- **Why it cannot be pinned.** Every one is fixed only in `tar` 8, and `@capacitor/cli` asks for
  `^7.5.3`: in 8.5.3, which the shell uses, in 8.6.3, and in 9.0.0, released 3 December 2026.
  Forcing 8 under it is outside what it declares, and the CLI's use of it would be untested here.
- **Why it does not reach anything here.** The CLI calls `tar` for one thing, `extract`, and only
  on archives inside its own package (`assets/android-template.tar.gz`,
  `capacitor-cordova-android-plugins.tar.gz` and three for iOS), when a platform is added, synced
  or migrated. No archive from anyone else reaches it. It runs on the maintainer's PC, in no
  process that listens, and nothing of it is in the app or the relay.
- **Drop the acceptance** when Capacitor's CLI asks for `tar` 8.

### Accepted, as on 25 November: `glob` and `minimatch` under `workbox-build`

`workbox-build` 7.4.1 is still its latest and still asks for `glob` ^11.0.1, which asks for
`minimatch` ^10.1.1; the fixes are in `glob` 13.0.7 and `minimatch` 11.0.8, majors neither
allows. The new `minimatch` advisory is `minimatch.escape()` matching more or less than the
literal it was given; `workbox-build` escapes nothing, and its patterns are ours, in the build's
own config. The reasoning of 25 November stands for all three.

| Checked | Found |
|---|---|
| `pnpm audit`, before | 26: 1 critical, 20 high, 5 moderate |
| `pnpm audit`, after | 22: 18 high, 4 moderate. `tar` 19, `minimatch` 2, `glob` 1, every one accepted above |
| The lockfile | One version each of `cross-spawn` (7.1.2), `terser` (5.51.4) and `tar` (7.5.24) |

### The toolchain battery

| Part | Result |
|---|---|
| `pnpm verify` | Passed |
| The full self-test, every control's own line read | 311 gates, each red where it must be and green where it must be; the working tree clean after |
| The manifest's controls | 7, each fired on exactly what it targets |
| `coverage:all` from scratch, then the coverage gate | Passed: statements 96.73%, branches 90.04%; 20 arms deferred until a competent bot, as before |
| Two forced test runs, one after the other | 18 tasks of 18 each, none cached |
| `build:single`, `build`, the web build, the start check | Each passed: both single-file artifacts open; the worker stores 143 entries; the build starts with no error |
| `pnpm audit` | **Not read in the battery:** the PC's network was down when its turn came, and it failed to fetch. Run again on the branch when the network was back: 22, the table above |
| The working tree after the battery | No file changed |

- **The battery ran on the sweep's own commit**, before `main`'s two later merges (a new card's
  font, and the store's pictures) were merged into the branch; `pnpm verify` was run again after
  that merge.
- **Not run:** the Android build, so Capacitor's CLI on the new `cross-spawn` and `tar` is not
  exercised (above); and the Gate 1 audit, since nothing a player sees changed.

> ### The property, re-read 4 December 2026: no open advisory is in a process that listens. 22 are open, all in one-shot tools the maintainer runs on inputs the maintainer chose, each accepted above with what would end it.

## Added 22 December 2026 — every alert cleared

GitHub showed 29 open alerts on `main` at `b8c5301` (22 high, 6 moderate, 1 low). `pnpm audit`
agreed. None was in the app, the relay, the tutor or the Android app's own runtime: the relay ships
`ws`, the tutor the Anthropic SDK, the app React, react-dom and zod. Every one was in a build or
test tool. Most had been accepted on 25 November and 4 December; the rest were new since. Shantanu asked for
all of them to be cleared, not accepted (*"ideally let's address all 29, I don't like pending
issues even minor ones"*), so the acceptances of 25 November and 4 December are withdrawn.

| Alerts | Package | Reaches us through | Done |
|---|---|---|---|
| 22 (21 high, 1 moderate) | `tar` 7.5.24 | `@capacitor/cli` 8.5.3, which asked for `^7.5.3` | **Cleared:** `@capacitor/cli` to 8.7.1, which asks for `tar` ^8.0.2; 8.1.12 resolved. The pin of 4 December is removed |
| 1 high | `plist` 3.1.1 | `@capacitor/cli` (`cordova.js`, `util/spm.js`), `native-run`, `simple-plist` (under `xcode`) | **Cleared:** an override to ^5.2.2, **outside** their ^3.1.0 |
| 1 moderate | `glob` 11.1.0 | `vite-plugin-pwa` > `workbox-build` 7.4.1 | **Cleared:** an override to ^14.0.6, **outside** its ^11.0.1 |
| 2 moderate | `minimatch` 10.2.6 | `glob` 11, above | **Cleared** with it: `glob` 14 asks for `minimatch` ^11 |
| 1 low | `minimatch` 11.0.9 | `eslint`, `typescript-eslint`, `glob` 14 | **Cleared:** an override to ^11.0.10, inside every range; 11.0.20 resolved |
| 2 moderate | `semver` 6.3.1 and 7.8.5 | Babel (6); `@capacitor/cli`, `sharp` (7) | **Cleared:** overrides to ^6.3.2 and ^7.8.6, inside every range |

### What was checked for the two outside their range

- **`glob` 14 under `workbox-build`.** `workbox-build` calls one function, `globSync(pattern, { cwd,
  follow, ignore })` in `get-file-details.js`. Both versions were run on the built app with the
  service worker's own pattern: 340 files each with no ignore list and 109 each with one, the same
  files in the same order. The web build's worker precaches 264 entries from those files.
- **`plist` 5 under Capacitor's CLI.** `plist` 5 is an ES module; on Node 22 it loads through
  `require()`. Every caller uses only `parse` and `build`, which it still exports, and the CLI's
  `tslib.__importDefault` form gets them too: `build` then `parse` gives the same value back.
  `cordova.js` and `util/spm.js` load, `cap --version` answers 8.7.1, and `cap sync android` ran
  through on a fresh Android web build. Its callers otherwise are iOS paths, which nothing here has.
- **Capacitor's CLI on 8.7.1 with its runtime on 8.5.3.** The app's own `@capacitor/android` and
  `@capacitor/core` are not moved, so the Android app's code is the same. The CLI's minor version
  being ahead of the runtime is allowed inside one major.

| Checked | Found |
|---|---|
| `pnpm audit`, before | 29: matches GitHub's alerts |
| `pnpm audit`, after | No known vulnerabilities |
| `pnpm verify` | Passed |
| The web build | Passed; 264 entries precached |
| The Android web build, then `cap sync android` | Passed |
| **Not run here** | The Gradle build and the S25 check (`pnpm android:apk`, `pnpm android:check`), which need the PC. The next `pnpm android:apk` there is the first Gradle build after the CLI's `cap sync` on 8.7.1 |

**Drop each override** when its consumers' own ranges reach the fix: `plist` when Capacitor's CLI,
`native-run` and `simple-plist` ask for `plist` 5; `glob` when `workbox-build` asks for `glob` 13.0.7
or later.
