#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
mkdir -p 01/pages 02/pages reader/work/01 reader/work/02
(cd 01 && LETTER_PLATES=1 node make.cjs)
(cd 02 && LETTER_PLATES=1 node full.cjs)
(cd 01 && READER=1 node make.cjs)
(cd 02 && READER=1 node full.cjs)
(cd 01 && READER=bare node make.cjs)
(cd 02 && READER=bare node full.cjs)
node reader/extract.cjs
node reader/build.cjs
