#!/bin/bash
set -eu
cd "$(dirname "$0")"
node full.cjs
node pack.cjs
zip -q -0 -j release/School-02-Webtoon.zip pages/*.jpg
