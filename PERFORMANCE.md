# Performance

Image processing runs in Rust. In the app it is compiled to WebAssembly and slider
adjustments run in a Web Worker. This document covers the native benchmarks for the
Rust functions.

## Running the benchmarks

Criterion is a dev-dependency, so only a Rust toolchain is needed.

```bash
npm run benchmark                 # Full run
npm run benchmark -- --quick      # Faster, less precise run

# One group only
cargo bench --manifest-path crates/image-app/Cargo.toml --bench performance filters
```

Groups: `basic_adjustments`, `advanced_adjustments`, `professional_tools`, `filters`,
`transforms`, `memory_intensive`.

The HTML report is written to `crates/image-app/target/criterion/report/index.html`.
Benchmarks do not run in CI.

## Reference results

Measured on 2026-12-26 on an Apple M3 with Rust 1.99.1, using `--quick`. Times are in
milliseconds for a square synthetic RGB image of the given size.

| Group | Function | 512 px | 1024 px | 2048 px |
|---|---|---:|---:|---:|
| basic_adjustments | `brightness` | 3.3 | 12.8 | 50.2 |
| basic_adjustments | `contrast` | 4.1 | 16.0 | 63.7 |
| basic_adjustments | `saturation` | 3.2 | 12.6 | 50.4 |
| basic_adjustments | `white_balance` | 3.6 | 14.0 | 55.6 |
| advanced_adjustments | `hue` | 6.4 | 25.1 | 101 |
| advanced_adjustments | `exposure` | 3.0 | 11.7 | 46.3 |
| advanced_adjustments | `vibrance` | 5.6 | 22.1 | 90.2 |
| advanced_adjustments | `highlights` | 3.5 | 13.2 | 53.2 |
| advanced_adjustments | `shadows` | 3.4 | 13.2 | 52.9 |
| professional_tools | `curves` | 3.3 | 12.7 | 50.3 |
| professional_tools | `levels` | 3.2 | 12.4 | 48.8 |
| professional_tools | `histogram_equalization` | 3.8 | 14.7 | 59.9 |
| professional_tools | `histogram_calculation` | 2.2 | 8.4 | 32.7 |
| filters | `gaussian_blur` | 7.5 | 33.8 | 165 |
| filters | `sharpen` | 4.7 | 23.7 | 71.9 |
| filters | `sepia` | 3.3 | 13.0 | 51.0 |
| filters | `grayscale` | 2.6 | 10.0 | 39.3 |
| filters | `emboss` | 4.4 | 17.0 | 67.1 |
| filters | `vignette` | 3.3 | 12.9 | 50.5 |
| filters | `noise_reduction` | 15.9 | 63.9 | 259 |
| transforms | `rotate_90` | 2.5 | 9.9 | 50.0 |
| transforms | `rotate_arbitrary` | 4.5 | 17.9 | 72.4 |
| transforms | `flip_horizontal` | 2.5 | 9.5 | 37.4 |
| transforms | `flip_vertical` | 2.5 | 9.3 | 36.4 |
| transforms | `resize` | 4.2 | 16.5 | 74.3 |
| transforms | `crop` | 2.1 | 7.9 | 30.6 |

How to read these numbers:

- They are **native** timings, not WebAssembly timings. Expect different results in a browser.
- Every function decodes its input and encodes its output as PNG, except
  `calculate_histogram`, which only decodes. The timings include that work.
- The test image is a smooth gradient. Photographs compress differently, so their
  decode and encode times will differ.

## What affects speed in the app

- **Active adjustments**: each non-default adjustment is a separate WASM call with its own
  PNG decode and encode, so cost grows with the number of adjustments in use.
- **Debouncing**: slider changes are debounced before processing starts.
- **Where it runs**: slider adjustments run in `public/imageWorker.js`. Rotation, flips,
  crop, resize and one-click effects run on the main thread and can briefly block the UI.

## Build settings

`npm run build` uses the release profile in `crates/image-app/Cargo.toml` (`opt-level = 3`,
LTO, one codegen unit, `panic = "abort"`) and enables the WASM `simd128`, `bulk-memory` and
`mutable-globals` target features. `wasm-pack` runs `wasm-opt`; if `wasm-opt` is also on your
`PATH`, the build script makes another pass with `-Oz`.

## Improvement ideas

- Decode once, apply all adjustments to the pixel buffer, and encode once.
- Move the main-thread operations into the worker.
- Remove or start using the `rayon` and `wide` dependencies, which no code uses today.
