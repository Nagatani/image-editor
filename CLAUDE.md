# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Architecture

This is a React + Rust/WASM image editor. There is no server; everything runs in the browser.

1. **Frontend (React/TypeScript)** in `src/`, built with Vite
   - `App.tsx` holds the whole UI and its state (`useReducer`)
   - `hooks/useImageWorker.ts` talks to the Web Worker
   - `components/` is **not** imported by `App.tsx`; edit `App.tsx` to change the UI

2. **Image processing (Rust/WASM)** in `crates/image-app/`
   - `src/lib.rs` contains every function exposed through `wasm-bindgen`
   - `src/{adjustments,filters,transforms,utils}/` are not declared as modules, so they are not compiled

3. **Web Worker** in `public/imageWorker.js` (plain JavaScript, not bundled)
   - Applies slider adjustments using the WASM copy in `public/assets/`

## Common Commands

```bash
npm run dev                 # Vite dev server + WASM watch (needs cargo-watch)
npm run dev:vite            # Vite dev server only
npm run build               # Optimized WASM, copy to public/assets, then Vite build
npm run build:wasm          # WASM only, into src/pkg
npm run preview             # Preview the production build
npm test -- --run           # Vitest, single run (npm test watches)
npm run lint                # ESLint
npm run typecheck           # Type-check (requires src/pkg from a WASM build)
npm run benchmark           # Criterion benchmarks (add -- --quick for a short run)
npm run docs                # API docs into docs/ (requires src/pkg)
cargo test --lib --manifest-path crates/image-app/Cargo.toml  # Rust tests
```

## Key Implementation Details

- `src/pkg/` is generated and not committed; build WASM before running the app, type check or docs
- `public/assets/` is generated but committed. `npm run dev` does not refresh it, so run
  `./scripts/copy-wasm-assets.sh` after a WASM build when Rust changes affect the worker
- Processing functions take encoded image bytes and return PNG bytes (`calculate_histogram` returns counts)
- Rust decodes only PNG, JPEG and TIFF. `src/utils/toEditableImage.ts` converts other formats to PNG on open
- The adjustment pipeline exists twice: `processImage` in `App.tsx` (fallback) and
  `public/imageWorker.js`. Keep the two in sync
- Transforms and one-click effects run on the main thread
- `log` in `lib.rs` is a no-op outside wasm32 so that native tests and benchmarks work
- Undo history lives in `src/utils/history.ts`; changes are recorded automatically once they settle.
  Snapshots reference `originalImage.url`, so never revoke that URL
- Planned work is listed in `TODO.md`

## CI

`.github/workflows/deploy.yml` runs all checks on pull requests and deploys `main` to GitHub Pages.
`main` is protected: changes go through a pull request with the `Rust tests` and
`Lint, test and build` checks passing. Renaming those jobs requires updating the branch protection.
