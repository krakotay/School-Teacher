#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node src/script.cjs
node build.cjs "$@"
node index.cjs
(cd work; zip -q -0 ../release/School-07-Webtoon.zip 0{01..84}.jpg)
unzip -tq release/School-07-Webtoon.zip
