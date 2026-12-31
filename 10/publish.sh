#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
node reader/edition.cjs 10
