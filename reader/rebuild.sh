#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
mkdir -p 01/pages 02/pages
(cd 01 && node make.cjs)
(cd 02 && node full.cjs)
(cd 01 && READER=1 node make.cjs)
(cd 02 && READER=1 node full.cjs)
node reader/extract.cjs
node reader/build.cjs
