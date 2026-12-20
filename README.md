# Juegos en Familia

[![Netlify Status](https://api.netlify.com/api/v1/badges/358af544-76bc-4b11-a31e-15852247c770/deploy-status)](https://app.netlify.com/projects/juegosenfamilia/deploys)

**Live app:** [juegosenfamilia.netlify.app](https://juegosenfamilia.netlify.app/)

A unified Spanish-language suite of family games, scorekeepers, printable A4 generators, and interactive utilities.

## Included Apps & Routes

| Route | App | Highlights |
| :--- | :--- | :--- |
| `/` | **Inicio** | Filterable hub (`Juegos de Mesa`, `Imprimibles`, `Música`) built from the game registry |
| `/qwirkle` | **Anotador de Qwirkle** | 1–4 players, live leader badge, `+6 Qwirkle!` bonus, undo, and move history |
| `/pictionary` | **Pictionary Studio A4** | Serpentine A4 landscape board, A4 portrait cards (6 or 8 per page), optional double-sided backs, ink-saver mode, and editable `localStorage` word bank |
| `/bingo` | **Gran Bingo 90** | 90-ball draw engine, Spanish voice synthesis, auto-play with Screen WakeLock, Línea/Bingo grace countdown, confetti, and printable A4 tickets |
| `/piano` | **Partituras Piano Infantil** | 14 white keys (Fa3–Mi5) with shapes and colors, MusicXML/`.mxl`/MIDI/ABC import, transposition + auto-fit, Web Audio playback, interactive toy piano, and SVG/PNG/PDF A4 export |

## Highlights

- **Slide-over hamburger menu (`☰`)** to switch seamlessly between apps from anywhere in the suite.
- **Dark (default) & Light themes** persisted in `localStorage`, while printable previews and sheets stay crisp white.
- **Route-scoped A4 printing** via `usePrintPageStyle` (`@page` landscape/portrait orientation and clean `print:hidden` UI chrome).
- **Zero external CDN runtime scripts** — all runtime libraries are bundled locally via Vite.

## Tech Stack

- **Vite** + **React 18** + **TypeScript (strict)**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router v7**
- **lucide-react**, **abcjs**, **jspdf**, **jszip**, **canvas-confetti**

## Getting Started

```bash
npm install
npm run dev        # Start local development server
npm run typecheck  # Run strict TypeScript check
npm run build      # Typecheck and build production bundle into dist/
npm run preview    # Preview the production build locally
```

## Adding a New Game

All routes, hamburger drawer entries, and Home page cards are driven by a single source of truth: [`src/games/registry.ts`](./src/games/registry.ts).

To keep new additions consistent (and guide AI coding agents automatically), see:
- [`AGENTS.md`](./AGENTS.md) — Repository architecture, rules, and conventions
- [`.agents/skills/add-game/SKILL.md`](./.agents/skills/add-game/SKILL.md) — Step-by-step workflow and design system reference for adding a game or tool

## Deployment (Netlify)

This repository includes a preconfigured [`netlify.toml`](./netlify.toml):
- Build command: `npm run build`
- Publish directory: `dist`
- SPA fallback redirect: `/*` → `/index.html` (`200`)

Connect the GitHub repository to Netlify and it will build and deploy with no extra configuration.

## License

This project is licensed under the [MIT License](./LICENSE).
