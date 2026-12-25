# TODO

Planned work. For what the app can do today, see the [README](README.md).

## Features

- [ ] Histogram display (`calculate_histogram` and `HistogramDisplay` exist, but `App.tsx` does not use them)
- [ ] Keyboard shortcuts for undo and redo

## Code cleanup

- [ ] Use the components in `src/components/` from `App.tsx`, or remove them. `App.tsx` currently renders its own controls.
- [ ] Use the modules in `crates/image-app/src/{adjustments,filters,transforms,utils}/` from `lib.rs`, or remove them. They are not compiled today.
- [ ] Remove debug `console.log` calls.

## Tooling

- [ ] Move to TypeScript 7 once `typescript-eslint` supports it, then remove the `ignore` entry in `.github/dependabot.yml`.

Performance ideas are listed in [PERFORMANCE.md](PERFORMANCE.md#improvement-ideas).
