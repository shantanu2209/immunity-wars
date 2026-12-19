# The Immunity Wars

[![CI](https://github.com/shantanu2209/immunity-wars/actions/workflows/ci.yml/badge.svg)](https://github.com/shantanu2209/immunity-wars/actions/workflows/ci.yml)
[![Nightly](https://github.com/shantanu2209/immunity-wars/actions/workflows/nightly.yml/badge.svg)](https://github.com/shantanu2209/immunity-wars/actions/workflows/nightly.yml)

> The CI badge reflects the **per-push** tier only. What that does and does not prove is
> stated on the [results dashboard](https://shantanu2209.github.io/immunity-wars/), which is
> the honest place to look — a green badge is a smaller claim than it appears.

**A cooperative board game where players are immune cells defending a body against real diseases — and accurate immunology is the winning strategy.**

Seven immune cell types. Six antigen classes. Ninety-six real diseases. Six ways into the body,
seven organs to protect, and new infections arriving for 15 to 30 turns, by difficulty. Nobody wins alone:
remove any single cell role from the team and the win rate collapses. That structural
interdependence is the point — it is what makes the cooperation genuine rather than asserted.

The game exists as a printed board and as a digital version. This repository is the digital one:
an offline-capable app, **live on the web and on Android**.

- **Play in the browser:** <https://immunity-wars.flameofprometheus.com>
- **Android:** [Google Play](https://play.google.com/store/apps/details?id=com.kartikchaudhary.immunitywars),
  in 178 countries since October 2026
- **The studio:** [Flame of Prometheus](https://flameofprometheus.com)

Where this is going: [ROADMAP.md](ROADMAP.md).

---

## Why it exists

Most games that claim to teach science teach a simplified cartoon of it. This one takes the
opposite bet: that the real immunology is *more* interesting than the simplification, and that a
child who learns why an encapsulated bacterium resists being eaten until an antibody tags it has
learned something true and durable.

Every mechanic is grounded in real biology and defensible to a scientist. That is a hard
constraint on the design, not a marketing line — and it is also what makes the game balanced.
When the accurate mechanics were added during development, an exploit that let one cell win
alone collapsed from a 100% win rate to 2%.

The longer aim is reach: a free, printable, offline-capable game in the languages Indian children
actually learn in, so that a school without reliable internet or a budget for materials can still
use it.

---

## Status

**Released.** The web app and the Android app are live, with a guided lesson in seven chapters,
three difficulties, private rooms for up to 15 players, and 20 languages (11 of them Indian),
translated by AI and not yet read by native speakers. Development continues on new organs,
new diseases and new ways to play, built behind locked packs that today's game does not deal.

Where the work stands, phase by phase, is in [CLAUDE.md](CLAUDE.md) and
[docs/LOOK_PLAN.md](docs/LOOK_PLAN.md); what is ruled and not yet built is in
[docs/TODO.md](docs/TODO.md).

### About the security alerts

GitHub's Dependabot page may show open alerts. Each one is accepted on the record, with what
would end it, in [docs/SECURITY_NOTES.md](docs/SECURITY_NOTES.md): they sit in build tools that
run once on inputs we chose, not in anything that serves players. Run `pnpm audit` as well as
reading the alerts.

---

## Credits

**Game design and concept — Kartik Chaudhary.** The rules, the immunology, the board, the cards,
the balance of roles. Every mechanic in this game is his, and every one is grounded in real
biology. He was 13 when this version was built.

**Build direction and project lead — Shantanu Chaudhary.** Architecture decisions, design review,
testing, and the standard that nothing ships unless the science is right.

**Code implementation — written with Claude (Anthropic).** The TypeScript engine, test suites and
application code were generated in collaboration with Claude, under the direction above. Kartik
designed the game; he did not write the source code, and this repository should not be read as
claiming otherwise.

Repository hosted on Shantanu's GitHub account; Kartik does not have one.

---

## Recognition

- 3rd place (second runner-up), KVRSS SMART (Science Meets ART) Awards 2025–26
- Presented at the University of Hyderabad grant showcase, August 2026
- SBI Youth Ideathon 2026: Top 60 in India, school category (16 December 2026, IIT Delhi)
- India STEM Innovation Challenge 2026: first place (8–9 December 2026, Bharat Mandapam, New Delhi; AICRA and the India STEM Mission)

---

## Licence

Source code is licensed under the **Apache License 2.0** — see [LICENSE](LICENSE).

Game content — board artwork, card designs, rulebook and study materials — is **all rights
reserved, by decision** (20 August 2026). No content licence is declared and none is pending:
whether AI-generated artwork is copyrightable at all is legally unsettled, and rather than
resolve that ourselves we grant nothing. The reasoning is in [LICENSES.md](LICENSES.md).

If you are a teacher who wants to use this in a classroom: that is exactly what it is for.
Go ahead — and if you want it in writing for your school, open an issue and ask.
