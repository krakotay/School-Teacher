#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
node reader/check-stage.cjs
mkdir -p 01/pages 02/pages reader/work/01 reader/work/02
(cd 01 && LETTER_PLATES=1 node make.cjs)
(cd 02 && LETTER_PLATES=1 node full.cjs)
(cd 01 && READER=1 node make.cjs)
(cd 02 && READER=1 node full.cjs)
node reader/extract.cjs
node reader/episodes.cjs
node reader/build.cjs
