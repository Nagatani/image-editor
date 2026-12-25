#!/bin/bash

# Run the Criterion benchmarks. Extra arguments are passed to Criterion,
# e.g. ./scripts/benchmark.sh --quick

set -e

cd "$(dirname "$0")/../crates/image-app"

cargo bench --bench performance -- "$@"

echo "HTML report: crates/image-app/target/criterion/report/index.html"
