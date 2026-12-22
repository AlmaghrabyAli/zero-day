# Zero Day — Educational Cryptography Web App

Zero Day is a 100% frontend-only educational cryptography website built with React, Vite, JavaScript/JSX, and Tailwind CSS. Every cipher, attack tool, visualization, self-test vector, secret-chat simulation, and spy mission runs locally in your browser using pure JavaScript and the Web Crypto API.

There is **no backend, no database, no API server, and no external network calls during use**. Fonts are self-hosted via `@fontsource/*`, icons are bundled via `lucide-react`, and external YouTube embeds load only if a real URL is configured **and** the user clicks play.

## Features

- **14 Real Algorithms** (with registry-driven `/algorithms/:id/:tab` pages):
  - **Classical (9)**: Caesar (monoalphabetic substitution), Monoalphabetic Substitution, Vigenere (polyalphabetic substitution), Playfair, Rail Fence (transposition), Row-Column Transposition, Hill, One-Time Pad, Enigma (interactive vintage machine with real stepping & double-step anomaly)
  - **Legacy (1)**: DES (from-scratch Feistel + S-boxes, CBC + PKCS#7, raw single-block test helper)
  - **Modern / Secure (2)**: AES (Web Crypto AES-GCM/CBC, 128/256-bit, PBKDF2-SHA-256 600,000 iterations), RSA (BigInt Learn mode + 2048-bit RSA-OAEP Real mode with 190-byte limit)
  - **Key Agreement & Hashing (3)**: Diffie-Hellman (BigInt), SHA-256 (Web Crypto digest + avalanche bit-diff visualizer)
- **Visualizers**: Interactive step players for 13 algorithms (Enigma's interactive machine lives in its Try tab).
- **Learn & Quiz**: Concise lessons with an *"Explain like I'm 5"* toggle, worked examples, video facade slots (`youtube-nocookie.com` click-to-load), and 4-question quizzes for all 14 algorithms.
- **Attack Lab**:
  - Caesar Brute-Force (all 25 shifts scored against English frequencies)
  - Small RSA Factoring (BigInt trial division for `n < 10¹²`)
- **Secret Chat**: Real in-memory AES-GCM 256 simulation with Alice, Eve, and Bob panels, encryption toggle, tamper byte-flip toggle, and 3-step guided scenarios.
- **Spy Game**: 3 missions (Caesar, Vigenere, Rail Fence) with runtime-generated ciphertexts, EN/AR dialogue, hints, star scoring, and numeric progress saved locally.
- **Self-Test**: Live runner executing all 15 known-answer vectors using the exact same crypto modules as the UI.
- **Timeline, About, Settings**: 8 historical milestones, team credits, language toggle (EN/AR with RTL), theme toggle (dark/light/system), reduced motion toggle, Presenter Mode, and game-progress reset.

## Local Setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000` (or the port shown by Vite).

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint (`src`) and TypeScript check (`tsc --noEmit`) |
| `npm run test` | Run Vitest unit and component tests |

## Project Structure

```text
src/
├── components/
│   ├── cipher/        # TryPanel, FieldRenderer, ResultBlock, EducationalNotice, ExampleButton
│   ├── enigma/        # EnigmaMachine, RotorWindow, Lampboard, KeyboardPad, OutputScreen
│   ├── game/          # CharacterAvatar, DialogueBox, MissionPuzzle
│   ├── layout/        # AppShell, Header, MoreMenu, MobileTabBar, Footer, Breadcrumbs, PageHeader
│   ├── learn/         # LearnView, QuizPlayer
│   ├── ui/            # Reusable design-system primitives
│   └── visualizers/   # StepPlayer, CaesarWheel, VigenereTable, RsaSteps, AvalancheView
├── content/           # Learn JSON, Quiz JSON (14 each), videos.json
├── context/           # Theme, Presenter, Toast, GameProgress providers
├── crypto/            # 14 pure crypto modules, attackLab.js, testVectors.js, helpers/
├── data/              # algorithms.js registry, timeline.json, missions.json
├── hooks/             # useCipher, useStepPlayer, useTheme, useToast, useReducedMotion, etc.
├── i18n/              # English (eager) + Arabic (lazy-loaded) translation bundles
├── pages/             # Route-level lazy-loaded pages
├── styles/            # tokens.css (dark/light + vintage Enigma tokens)
├── tests/             # Vitest crypto, Attack Lab, and React Testing Library tests
└── utils/             # cn, clamp, clipboard, format, errors
```

## Privacy & Security

- Only non-sensitive preferences are stored in `localStorage`: `zd.theme`, `zd.lang`, `zd.presenter`, `zd.motion`, and numeric game stars (`zd.progress`).
- Plaintext, ciphertext, passwords, and encryption keys are **never** persisted or logged.
- All security randomness uses `crypto.getRandomValues`.
- `vercel.json` includes SPA fallback rewrites and a strict Content Security Policy (allowing self-hosted scripts/styles/fonts and `https://www.youtube-nocookie.com` frames only on click-to-play).

## Team

Project **Zero Day** — Supervisor: **Eng. David Kamal**

Contributors: Almaghraby Ali Abdalshafy, Ahmed Walid Allam, Mostafa Alaa Darwish, Omar Osama Saber, Ahmed Hammam Gabr.
