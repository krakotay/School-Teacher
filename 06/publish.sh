#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node build.cjs "$@"
node index.cjs
(cd work; zip -q -0 ../release/School-06-Webtoon.zip 0{01..57}.jpg)
unzip -tq release/School-06-Webtoon.zip
