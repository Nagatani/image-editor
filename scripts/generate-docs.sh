#!/bin/bash

# Generate API documentation for the Rust crate and the TypeScript code.
# Requires `npm install` and a WASM build (src/pkg) for type resolution.

set -e

cd "$(dirname "$0")/.."

cargo doc --no-deps --manifest-path crates/image-app/Cargo.toml --target-dir docs/rust
# TypeDoc is run through npx rather than installed as a dependency. It brings its own
# TypeScript version, so type checking is left to `npm run typecheck`.
npx --yes typedoc@0.28.20 --skipErrorChecking

echo "Rust API:       docs/rust/doc/image_app/index.html"
echo "TypeScript API: docs/typescript/index.html"
