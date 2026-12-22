# Zero Day — Final Cleanup & Full QA Report

Date: 2026-12-20
Project: `zero-day` v1.0.0 (100% frontend-only educational cryptography web app)
Node: `v22.24.0`

> **Scope-change addendum (2026-12-22):** Two classical ciphers (**Monoalphabetic Substitution** and **Row-Column Transposition**, both status `Educational`) were added, bringing the registry to **14 algorithms** (9 Classical, 2 Modern, 2 Public-key, 1 Hash) and **15 known-answer vectors**. Classical algorithms now carry a `technique` label (`Substitution` or `Transposition`), and Vigenere is explicitly labeled as polyalphabetic substitution. The table below preserves the original 2026-12-20 baseline QA audit.

---

## 1. Baseline vs After Comparison

| Metric | Baseline | After Cleanup & QA | Status |
|---|---|---|---|
| Routes (`src/routes.jsx`) | 16 child paths (incl. index & `*`) | 16 child paths (unchanged) | Pass |
| Page files (`src/pages/`) | 14 pages | 14 pages (unchanged) | Pass |
| Test files | 3 | 4 (+`src/tests/qa.test.jsx`) | Pass |
| Automated tests | 63 passed (63) | **69 passed (69)** | Pass |
| Known-answer vectors | 13 / 13 passing | **13 / 13 passing** | Pass |
| `index-*.js` chunk | `63.42 kB` | `63.26 kB` (gzip `19.03 kB`) | Pass |
| `ar-*.js` lazy chunk | `30.42 kB` | `30.15 kB` (gzip `10.21 kB`) | Pass |
| `AlgorithmPage-*.js` | `86.15 kB` | `86.15 kB` (gzip `17.85 kB`) | Pass |
| `vendor-react-*.js` | `424.88 kB` | `424.88 kB` (gzip `129.01 kB`) | Pass |
| `vendor-router-*.js` | `91.46 kB` | `91.46 kB` (gzip `30.08 kB`) | Pass |
| `vendor-i18n-*.js` | `57.13 kB` | `57.13 kB` (gzip `18.74 kB`) | Pass |
| Vite `__dirname` warning | Present | **Removed** | Pass |
| i18n keys (EN / AR parity) | 488 / 488 | **485 / 485** (3 unused removed, 0 mismatches) | Pass |
| Circular imports | 0 | **0** | Pass |
| `TODO`/`FIXME`/`console.*` in `src/` | 0 | **0** | Pass |
| External requests (123 browser navigations) | Not audited | **0** | Pass |
| Console errors / warnings (123 navigations) | Not audited | **0 / 0** | Pass |

---

## 2. Stage 1 — Cleanup Report

| File / Item | Action | Reason |
|---|---|---|
| `src/utils/debounce.js` | Deleted | Unused file — zero imports anywhere in `src/` |
| `src/i18n/en.json` & `src/i18n/ar.json` | Removed `app.tagline`, `common.roundNotice`, `game.completed` | Unused keys (`common.roundNotice` was a leftover Round A placeholder) |
| `package.json` | Renamed `"react-example"` → `"zero-day"`, version `"1.0.0"`, script `"clean": "rm -rf dist"` | Accurate app name and removed obsolete `server.js` reference |
| `package.json` (`dependencies`) | Removed `@google/genai`, `dotenv`, `express` | Unused starter server/AI dependencies; Zero Day is 100% frontend-only |
| `package.json` (`devDependencies`) | Removed `autoprefixer`, `esbuild`, `tsx`, `@types/express`; moved build/lint/test packages out of `dependencies` | Removed unused starter deps; clean split of 9 runtime vs 16 dev packages |
| `vite.config.ts` | Replaced `__dirname` with `const rootDir = path.dirname(fileURLToPath(import.meta.url))` | Eliminated Vite `configLoader: 'native'` warning while preserving AI Studio asset-copy plugin |
| `src/hooks/useGameProgress.js`, `usePresenterMode.js`, `useReducedMotion.js`, `useStepPlayer.js`, `useTheme.js`, `useToast.js` | Added short factual JSDoc headers | Readability standard across all main hooks |
| `README.md` | Removed `debounce` from `src/utils/` tree comment | Keeps docs consistent with cleaned codebase |
| `.gitignore` | Verified (unchanged) | Covers `node_modules/`, `build/`, `dist/`, `coverage/`, `.DS_Store`, `*.log`, `.env*` (`!.env.example`) |

### Safe to delete after local export
Platform/preview-only files not needed to run Zero Day locally:
- `metadata.json`
- `public/assets/aistudio/` (uploaded Stitch HTML and Markdown reference exports)
- `.env.example` (no environment variables required)
- `copy-unbundled-src-assets` plugin inside `vite.config.ts` (if `src/assets/` is unused)

---

## 3. Bug Log

| ID | Severity | Where | Steps to Reproduce | Cause | Files Changed | Fix | Re-test Result |
|---|---|---|---|---|---|---|---|
| BUG-001 | Medium | `src/content/learn/playfair.json` | Open Playfair Learn tab and check worked example table for `PLAYFAIR EXAMPLE` | `DE` (same column) was mislabeled `"Rectangle corners"`, and `EG` (rectangle corners) was labeled `"Same column / rectangle"` | `src/content/learn/playfair.json` | Updated `DE` → `"Same column"` and `EG` → `"Rectangle corners"` (verified against `buildPlayfairGrid('PLAYFAIR EXAMPLE')`) | Fixed — verified grid coordinates and rebuilt |
| BUG-002 | Low | `src/data/timeline.json` | Open `/timeline` and read nodes top to bottom | `des-epoch` (`1977`) appeared before `dh-epoch` (`1976`) | `src/data/timeline.json` | Reordered `dh-epoch` (`1976`) before `des-epoch` (`1977`) | Fixed — verified by `qa.test.jsx` (`Timeline renders events in chronological order`) |
| BUG-003 | Low | `src/content/learn/one-time-pad.json` | Open One-Time Pad Learn tab → Strengths | `strengths[0]` omitted the explicit `"at least as long as the message"` and `"kept secret"` conditions | `src/content/learn/one-time-pad.json` | Updated `strengths[0]` to state all four Shannon conditions explicitly | Fixed — verified in file & build |
| BUG-004 | Low | `src/pages/NotFound.jsx` & `src/components/ui/EmptyState.jsx` | Visit an unknown URL or unknown `/algorithms/:id` and inspect heading hierarchy | `EmptyState` always rendered `<h3>`, leaving the 404 page with zero `<h1>` elements | `src/components/ui/EmptyState.jsx`, `src/pages/NotFound.jsx` | Added `headingLevel = 'h3'` prop on `EmptyState`; passed `headingLevel="h1"` on `NotFound` | Fixed — verified by `qa.test.jsx` and 64/64 browser viewport checks |
| BUG-005 | Low | `src/pages/NotFound.jsx` | Click `"Back home"` on the 404 page | Used `window.location.assign('/')` (full page reload) instead of React Router SPA navigation | `src/pages/NotFound.jsx` | Replaced with `useNavigate()('/')` | Fixed — verified by `lint`, `build`, and `qa.test.jsx` |
| BUG-006 | Medium | `src/components/ui/CategoryChip.jsx` | Open `/algorithms` at `360×780` and measure category filter button height | Interactive chips used `h-9` (`36px`), below the `44px` minimum mobile touch target | `src/components/ui/CategoryChip.jsx` | Changed to `min-h-11 sm:min-h-9` | Fixed — re-measured in Chromium at `360×780`: all 5 chips are `44px` tall |
| BUG-007 | Medium | `src/components/ui/Textarea.jsx` | Open `/attack-lab/caesar-brute-force` at `360×780` and measure `Copy`/`Clear` buttons | Toolbar buttons used `h-8` (`32×34px`), below `44px` mobile touch target | `src/components/ui/Textarea.jsx` | Changed to `min-h-11 min-w-11 justify-center sm:min-w-0 sm:min-h-8` | Fixed — re-measured in Chromium at `360×780`: `Copy` and `Clear` are `44×44px` |

*(Note: `Toggle` switch track renders visually at `44×24px`, while its wrapping `<label>` row is `>= 44px` tall and toggles the switch on tap. Left unchanged to preserve visual design.)*

---

## 4. Stage 2 — Algorithms QA Test Plan

| Test Case | Description | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| S2-A1 | All 12 `/algorithms/:id/:tab` routes (48 total) | Render cleanly, 1 `<h1>`, no overflow, no raw i18n keys | 48/48 passed in headless Chromium (`algoTabIssues: []`) | Pass |
| S2-A2 | Status badges & Educational notice on all 12 | Exact mapping (Caesar=Educational, DES=Legacy, AES/RSA=Secure, SHA-256=Not Encryption) | Verified via registry, unit tests, and rendered pages | Pass |
| S2-A3 | `TryPanel` Caesar encrypt, swap, decrypt, clear | `HELLO` +3 → `KHOOR` → swap → `HELLO` → clear | Verified in `components.test.jsx` | Pass |
| S2-A4 | Edge inputs: empty, whitespace, Arabic, English, mixed, emoji, punctuation, multiline, 10,000 chars, 10,001 chars | Exact round-trip where applicable; >10,000 chars rejected cleanly | Executed across Node test harness: 130+ assertions passed | Pass |
| S2-A5 | `ResultBlock` copy + Text/Hex/Base64 switch | Clipboard spy called; `Hello` ↔ `48656c6c6f` ↔ `SGVsbG8=` | Verified in `components.test.jsx` | Pass |
| S2-A6 | Keyboard: Tab order, Enter/Space, Arrow keys on Tabs/SegmentedControl | `ArrowRight` moves tab focus/selection | `Tabs` ArrowRight tested in `components.test.jsx`; full manual screen-reader walk pending | Pass (partial — screen reader under Manual) |
| S2-B1 | Caesar shifts 1, 13, 25; invalid 0, 26, text; case & non-letters preserved | Valid round-trips; invalid shifts fail cleanly | Executed in Node harness + `crypto.test.js` | Pass |
| S2-B2 | Vigenere key advances only on A–Z; spaces/digits rejected | `A1B 2C!` + `BC` → `B1D 2D!`; invalid keys fail | Executed in Node harness + `crypto.test.js` | Pass |
| S2-B3 | Playfair vector, J→I merge, doubles/odd padding, Arabic-only rejection | `BMODZBXDNABEKUDMUIXMMOUVIF`, J→I, even length, clean error | Executed in Node harness + `crypto.test.js` | Pass |
| S2-B4 | Rail Fence rails 2..10, rails > length error, Arabic/emoji/multiline exact | Exact Unicode code-point round-trip; rails > len rejected | Executed in Node harness + `crypto.test.js` | Pass |
| S2-B5 | Hill 2×2 & 3×3 (`ACT`→`POH`), non-invertible error, padding note | Exact vector, invertible check, `noteKey: notices.hillNormalized` | Executed in Node harness + `crypto.test.js` | Pass |
| S2-B6 | One-Time Pad `crypto.getRandomValues` key & length mismatch | Valid 5-char A–Z random key; mismatch fails | Executed in Node harness + `crypto.test.js` | Pass |
| S2-B7 | Enigma `AAAAA`→`BDZGO`, reciprocal, no self-mapping, double-step `ADU`→`ADV`→`AEW`→`BFX`, plugboard validation (dup/self/>10), non-letters no step | All rules enforced accurately | Executed in Node harness + `crypto.test.js` | Pass |
| S2-B8 | DES 8-char & 16-hex keys, random IV uniqueness, wrong key & corrupt base64 | Two encryptions differ; Unicode rt ok; errors friendly | Executed in Node harness + `crypto.test.js` | Pass |
| S2-B9 | AES GCM/CBC × 128/256, unique IV/salt, wrong pw, tamper fail, no AES-192/CTR in UI | All 4 combos pass; tamper rejected; quiz distractor mentions omitting AES-192 | Executed in Node harness + `components.test.jsx` + grep | Pass |
| S2-B10 | RSA Learn (prime/coprime/n-too-small/steps) & Real 2048-bit (keygen, Unicode rt, >190B fail, wrong key, bad ct) | All passed cleanly; keys kept in memory only | Executed in Node harness + `crypto.test.js` | Pass |
| S2-B11 | Diffie-Hellman `p=23, g=5, a=6, b=15` → `A=8, B=19, S=2`; invalid params | Exact textbook values; invalid `p/g/a/b` rejected | Executed in Node harness + `crypto.test.js` | Pass |
| S2-B12 | SHA-256 `""`, `"abc"`, Unicode, avalanche bit diff out of 256 | Exact FIPS vectors + bit count out of 256 | Executed in Node harness + `crypto.test.js` | Pass |
| S2-C1 | Visualizer `StepPlayer` controls (play/pause/step/speed/scrubber/reset) | Steps advance and pause/reset properly | Tested in `components.test.jsx` | Pass |
| S2-C2 | Remaining 7 algorithms on Visualize tab | Show empty state linking to Learn | Verified across 48/48 algorithm×tab browser check | Pass |
| S2-D1 | `VideoFacade` null URL + click-to-load `youtube-nocookie.com` iframe | Null → `"Video coming soon"`; fake URL loads iframe only after click | Tested in `qa.test.jsx` (no URL committed to `videos.json`) | Pass |
| S2-D2 | `QuizPlayer` right/wrong answer feedback, Next, score, Try again | Score & feedback render accurately | Tested in `components.test.jsx` | Pass |
| S2-E1 | Content accuracy review: all 12 `learn/*.json`, all 12 `quiz/*.json` (48 Qs), `timeline.json` | Accurate claims, 1 valid `correctIndex` per question, chronological timeline, OTP conditions explicit | 3 content bugs caught & fixed (`BUG-001`, `BUG-002`, `BUG-003`); all 48/48 quiz indices validated | Fail-then-Fixed |

---

## 5. Stage 3 — Pages & Tools QA Test Plan

| Test Case | Description | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| S3-1 | Home (`/`) hero buttons, path cards, algorithm chips, `"See all algorithms"` | Render cleanly, 1 `<h1>`, no overflow | Verified in 4-viewport Chromium check | Pass |
| S3-2 | Algorithms (`/algorithms`) search, category filter, empty state | Filters accurately; `"No algorithm found."` shown on miss | Verified in `components.test.jsx` + Chromium (`360px` chips fixed in `BUG-006`) | Fail-then-Fixed |
| S3-3 | Attack Lab hub + Caesar Brute-Force (`PHHW PH...` shift 3), RSA Factoring (`3233, 17` → `53, 61, 3120, 2753`) | Both tools produce exact mathematical outputs *(Frequency Analysis was later removed in an approved scope change; Attack Lab now has 2 tools)* | Verified in `attackLab.test.js`, `components.test.jsx`, and live Chromium | Pass |
| S3-4 | Secret Chat: plaintext/encrypted/tampered AES-GCM 256, Eve panel, Bob red rejection alert | Real AES-GCM in-memory key, byte-flip rejected by Bob | Verified in `components.test.jsx` + Chromium screenshot (badge wrap fixed previously) | Pass |
| S3-5 | Game: Hub + 3 missions (`m1` Caesar, `m2` Vigenere, `m3` Rail Fence), runtime ciphertext, EN/AR dialogue, stars in `zd.progress` | Mission 1 solved end-to-end (3/3 stars), EN + AR RTL verified | Verified in `attackLab.test.js`, `components.test.jsx`, and live Chromium (`360px` AR light) | Pass |
| S3-6 | Self-Test: 13/13 vectors pass + simulated failure display | 13/13 pass normally; simulated failure shows `0 of 13 vectors passed` & `FAIL` badge | Pass verified in `components.test.jsx`; failure verified in `qa.test.jsx` | Pass |
| S3-7 | Timeline (`/timeline`) chronology & expandable nodes | `1976` DH before `1977` DES, nodes expand to `"Open algorithm"` link | Fixed `BUG-002`; verified in `qa.test.jsx` | Fail-then-Fixed |
| S3-8 | About (`/about`) team, supervisor, video slot, privacy note | Clean layout across all 4 viewports | Verified in 4-viewport Chromium sweep | Pass |
| S3-9 | Settings (`/settings`) theme, motion, presenter mode persistence | Writes only `zd.*` keys to `localStorage` | Verified in `qa.test.jsx` (`zd.theme`, `zd.motion`, `zd.presenter`) | Pass |
| S3-10 | Header, `MoreMenu`, bottom tab bar, Footer | Bottom tab bar visible `<1024px`, hidden `>=1024px` | Verified in `components.test.jsx` + 64/64 Chromium viewport checks | Pass |
| S3-11 | `NotFound` (`*` & unknown `/algorithms/:id`) + `ErrorBoundary` | 1 `<h1>`, SPA navigate home, friendly error recovery | Fixed `BUG-004` & `BUG-005`; verified in `qa.test.jsx` | Fail-then-Fixed |

---

## 6. Stage 4 — Cross-Cutting QA Test Plan

| Test Case | Description | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| S4-1 | Responsive sweep: 16 pages × 4 viewports (`360`, `768`, `1024`, `1440`) | Zero horizontal scroll, 1 `<h1>`, bottom nav breakpoint correct | 64/64 passed (`vpIssues: []`) | Pass |
| S4-2 | Touch target audit at `360px` | Interactive controls `>= 44px` | Found & fixed `BUG-006` (`CategoryChip`: `44px`) & `BUG-007` (`Textarea` Copy/Clear: `44×44px`). `Toggle` track is `44×24px` inside full-height `<label>` row. | Fail-then-Fixed |
| S4-3 | Light & Dark themes measured WCAG contrast (`src/styles/tokens.css`) | All text/status pairs `>= 4.5:1` (WCAG AA) | **26/26 pairs passed AA** (lowest: `5.02:1` `status-legacy` light; highest: `17.28:1` `text` light) | Pass |
| S4-4 | Languages & RTL (`dir="rtl"`, `theme="light"`, `360px` across 11 routes) | No overflow, no raw keys, exact EN/AR key parity | 11/11 RTL checks passed (`rtlIssues: []`); `485` EN / `485` AR keys, `0` diffs | Pass |
| S4-5 | Network & Storage audit | 0 external requests; only `zd.*` keys in `localStorage` | `externalReqs: []`; `lsKeys: ["zd.theme", "zd.lang"]` (plus `zd.motion`, `zd.presenter`, `zd.progress` in tests) | Pass |
| S4-6 | Console audit across 123 navigations | 0 errors, 0 warnings | `0` errors, `0` warnings across all navigations | Pass |
| S4-7 | Security grep scan (`Math.random`, `eval`, `new Function`, `dangerouslySetInnerHTML`, secrets) | Zero unsafe patterns in runtime code | Only comments & quiz distractor text matched | Pass |
| S4-8 | `vercel.json` CSP review | Allows self-hosted fonts/styles/scripts & `youtube-nocookie.com` iframe on play | Verified exact directives; zero external requests during normal use | Pass |
| S4-9 | Final regression (`test`, `lint`, `build`) | All green, >= 63 tests, 13 vectors | **69/69 tests passed**, lint exit `0`, build succeeded in `1.92s` | Pass |
| S4-10 | Screen reader announcement walkthrough (NVDA/VoiceOver) | All dynamic results, errors, Enigma lamps, tabs read clearly | Needs real AT device | Needs manual verification |
| S4-11 | Physical keyboard typing on Enigma & real mobile touch feel | Smooth keystrokes & lamp glow on real phone/desktop | Needs human/device test | Needs manual verification |
| S4-12 | Production Vercel deploy CSP verification | Headers served identically on Vercel | Not run (no Vercel deployment performed in this local container) | Not run |

### Measured WCAG Contrast Ratios (`src/styles/tokens.css`)
- **Dark theme**: `text`/`bg` `15.53:1`, `text`/`surface` `14.05:1`, `text-muted`/`bg` `8.21:1`, `text-muted`/`surface` `7.43:1`, `on-primary`/`primary` `8.46:1`, `primary`/`surface` `7.65:1`, `status-secure` `8.52:1`, `status-legacy` `9.81:1`, `status-broken` `5.92:1`, `status-educational` `6.44:1`, `status-not-encryption` `8.87:1`, `tooltip` `15.53:1` — **all AA**.
- **Light theme**: `text`/`bg` `16.26:1`, `text`/`surface` `17.28:1`, `text-muted`/`bg` `6.49:1`, `text-muted`/`surface` `6.90:1`, `on-primary`/`primary` `5.93:1`, `primary`/`bg` `5.58:1`, `status-secure` `5.48:1`, `status-legacy` `5.02:1`, `status-broken` `6.47:1`, `status-educational` `6.70:1`, `status-not-encryption` `7.10:1`, `tooltip` `16.26:1` — **all AA**.

---

## 7. Not Run
- **Production Vercel header test**: Not run because this workspace does not deploy to Vercel. After deploying, verify `Content-Security-Policy` headers in DevTools Network → Response Headers.
- **Real YouTube embed playback**: Not run against a live video ID because `src/content/videos.json` intentionally keeps all URLs `null` until you supply real links. Tested with a synthetic URL inside `src/tests/qa.test.jsx` only.

## 8. Needs Manual Verification
1. **Screen reader walkthrough (VoiceOver / NVDA)**:
   - Open `/`, press Tab to verify the Skip link moves focus to `#main-content`.
   - On `/algorithms/caesar/try`, run Encrypt and verify the output and error alerts are announced via `aria-live`.
   - On `/algorithms/enigma/try`, step letters and confirm status/lamp announcements make sense.
   - Switch to Arabic (`AR`) and verify RTL reading order matches visual layout.
2. **Real mobile device (iOS Safari / Android Chrome, ~360–390px)**:
   - Tap category chips on `/algorithms` and Copy/Clear buttons on `/attack-lab/caesar-brute-force`.
   - Confirm the bottom tab bar does not overlap footer/content or OS safe-area gesture bar.
3. **Physical keyboard on Enigma & Reduced Motion OS setting**:
   - Open `/algorithms/enigma/try`, type letters `A–Z` on your physical keyboard, and verify lamps light without lag.
   - Enable OS "Reduce motion" and confirm Dialogue typewriter and visualizer transitions jump immediately.
4. **Human visual check of Game illustrations & Enigma vintage machine**:
   - Inspect `/algorithms/enigma/try` and `/game/m1` in both Dark and Light themes and verify visual polish matches `DESIGN.md`.

## 9. Open Questions & Decisions Made
- **`Toggle` switch visual height**: The `<button role="switch">` pill track is `24px` tall (`w-11 h-6`) while its clickable `<label>` container exceeds `44px`. Kept the pill visual untouched so design matches `DESIGN.md`.
- **Long-form Learn/Quiz translations**: Kept in English as specified in `PROJECT_REQUIREMENTS.md` §13; all UI chrome, Timeline, and Game dialogue/hints are fully bilingual (EN + AR).
- **Starter `vite.config.ts` platform plugin**: Kept `copy-unbundled-src-assets` intact so AI Studio preview/builds continue resolving `/src/assets/` if ever added, while fixing the `__dirname` warning via `fileURLToPath`.
