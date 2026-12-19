#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p pages release
node make.cjs
node pack.cjs
zip -q -0 -j release/School-01-Webtoon.zip pages/*.jpg
