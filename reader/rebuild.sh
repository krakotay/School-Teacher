#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
(cd 01 && READER=1 node make.cjs)
(cd 02 && READER=1 node full.cjs)
node reader/extract.cjs
node reader/build.cjs
