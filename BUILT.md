# Built — halftime-timer

Shipped work only, newest first (rules: CLAUDE.md, "Feature backlog, built list and ideas").

## 2027-01-01

- HT-4 — Smaller screens and split screen (v1.2.0)
  "Add a timer" now sits beside the clock, so the whole page fits your smaller monitor and half of your big screen without scrolling; in half of the small screen and on phones it is one column with bigger buttons.

## 2026-12-23

### Internal
- Full checks that wait stand in line, first come first served; a session the build runner started goes first (`scripts/full-check.mjs`, backlogkit BL-77)
- Only one full check runs on the PC at a time: a second one waits its turn (`scripts/full-check.mjs`, backlogkit BL-76)

## 2026-12-22

### Internal
- Saving the backlog, ideas and reports no longer uses up one of Vercel's 100 deployments a day (backlogkit BL-74, v1.1.1)
  Checked live: the push with this change made exactly one deployment; this line was then saved in a push of its own, to check that it makes none.

## 2026-11-24
### Internal
- docs: new "Blocked" rule in CLAUDE.md: a Blocked line that only waits for other items unblocks itself at the next build; a question needs a "?" and still waits for the owner

## 2026-11-21

- HT-3 — Shared layout: pinned header menu, chips instead of dropdowns (v1.1.0)
  A header now stays at the top (back / forward, "Timers › Halftime" breadcrumb, "Go anywhere" search on Ctrl+K, the Timers tab), your timers are "What" chips above the clock, and the address always says which timer is on screen.

## 2026-11-19

- Version number in the bottom-right corner
  The site shows its version (v1.0.0) small in the corner; hover it for the commit and build time.
- HT-1 — Open a countdown from a link
  A link like `?end=<time>&name=<text>` opens the app with that countdown already running (see README).

### Internal

- /version.json (no-cache), build step and vercel.json, CI that runs the tests and checks the version was bumped.
- Playwright e2e tests in `e2e/` (run against the live site by default).
