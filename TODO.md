# TODO

Known issues and planned work. For what the app can do today, see the [README](README.md).

## Known issues

- [ ] **Saturation shifts hue instead**: `adjust_saturation` in `crates/image-app/src/lib.rs` calls `huerotate`, so the Saturation slider rotates colors rather than changing their intensity.
- [ ] **WebP, AVIF, BMP and TIFF files can be opened but not edited**: the file picker accepts them, but the `image` crate is built with only the `png` and `jpeg` features, so decoding fails.
- [ ] **Undo does not record slider changes on their own**: history is saved when an image is loaded and around transforms and one-click effects only.
- [ ] **`useEffect` dependency warning in `App.tsx`**: `react-hooks/exhaustive-deps` reports missing dependencies. Adding them could re-trigger processing, so this needs care.

## Features

- [ ] Histogram display (`calculate_histogram` and `HistogramDisplay` exist, but `App.tsx` does not use them)
- [ ] Keyboard shortcuts for undo and redo

## Code cleanup

- [ ] Use the components in `src/components/` from `App.tsx`, or remove them. `App.tsx` currently renders its own controls.
- [ ] Use the modules in `crates/image-app/src/{adjustments,filters,transforms,utils}/` from `lib.rs`, or remove them. They are not compiled today.
- [ ] Remove or start using the `rayon` and `wide` dependencies.
- [ ] Remove debug `console.log` calls.

## Tooling

- [ ] Migrate from ESLint 9, which is no longer supported, to a supported version.

Performance ideas are listed in [PERFORMANCE.md](PERFORMANCE.md#improvement-ideas).
