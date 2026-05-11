# Letter Expedition Architecture

## Overview

This project is a browser-only typing game built with native HTML, CSS, and JavaScript modules. A minimal Node server serves the static assets and falls back to `index.html` so the client-side routes work as a small SPA.

## Runtime Structure

- `server.mjs`
  - Serves static files from the repo root.
  - Falls back to `index.html` for unknown GET routes.
- `src/main.js`
  - Minimal browser bootstrap.
  - Locates `#app` and starts the application.
- `src/app.js`
  - Application coordinator.
  - Owns routing, render orchestration, timer lifecycle, and DOM event wiring.
- `src/views.js`
  - Pure template layer.
  - Produces markup for home, level list, gameplay, and result screens.
- `src/app-state.js`
  - UI-facing state helpers.
  - Centralizes progress refresh, unlock checks, total star aggregation, and post-result persistence updates.
- `src/game.js`
  - Domain logic.
  - Implements the gameplay state machine, input handling, timing, scoring, and result summarization.
- `src/storage.js`
  - Local persistence wrapper around `localStorage`.
- `src/data.js`
  - Static content and configuration for levels, keyboard rows, and session durations.
- `src/audio.js`
  - Small sound-effect helper for correct and incorrect key presses.

## Data Flow

1. `server.mjs` serves `index.html`.
2. `src/main.js` calls `initApp(app)`.
3. `src/app.js` loads persisted progress, resolves the current route, and renders the matching screen with `src/views.js`.
4. User actions are handled centrally:
   - Click actions route between screens or update settings.
   - Keydown events are passed to `handleKeyPress()` in `src/game.js`.
5. Completed sessions are summarized by `summarizeSession()` and persisted through `src/app-state.js` + `src/storage.js`.

## Module Boundaries

- Keep gameplay rules in `src/game.js`.
- Keep string-template rendering in `src/views.js`.
- Keep persistence-aware progress mutations in `src/app-state.js`.
- Keep browser event orchestration in `src/app.js`.

This separation keeps future feature work localized: UI changes should mostly stay in `views.js`, while gameplay rule changes should stay in `game.js`.
