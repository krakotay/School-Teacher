#!/usr/bin/env bash
# Local Linux x86-64 setup using the same assets as .github/workflows/comic.yml.
set -euo pipefail
cd "$(dirname "$0")/.."
envdir="$PWD/reader/work/env"
mkdir -p "$envdir/fonts"
export XDG_CACHE_HOME="$envdir/cache"
if ! fc-list :lang=zh family | grep -q 'Noto Sans CJK SC'; then
  echo 'Install fonts-noto-cjk before building the reader.' >&2
  exit 1
fi

if [[ ! -x "$envdir/usr/bin/photocraft-cli" ]]; then
  curl -fsSL --retry 3 https://github.com/storytold/photocraft/releases/download/v0.24.6/photocraft-0.24.6-linux-x86_64.deb -o "$envdir/photocraft.deb"
  (cd "$envdir" && echo '56588294050866c4918ef84c8b50f19002ee9f34f5e8e85d787da04f6b72e1c2  photocraft.deb' | sha256sum -c)
  dpkg-deb -x "$envdir/photocraft.deb" "$envdir"
fi
for face in Condensed-{Regular,Medium,MediumItalic,SemiBold,Bold,ExtraBold,Heavy,HeavyItalic} -{Medium,MediumItalic,HeavyItalic}; do
  font="FiraSans$face.otf"
  if [[ ! -s "$envdir/fonts/$font" ]]; then
    curl -fsSL --retry 3 "https://raw.githubusercontent.com/pop-os/fonts/2da23d5e76bf724c49875e8fd328e1fd5a6de80e/fira/$font" -o "$envdir/$font"
    mv "$envdir/$font" "$envdir/fonts/"
  fi
done
cat > "$envdir/activate.sh" <<'ACTIVATE'
export XDG_DATA_HOME="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export FIRA_DIR="$XDG_DATA_HOME/fonts"
export XDG_CACHE_HOME="$XDG_DATA_HOME/cache"
export PATH="$XDG_DATA_HOME/usr/bin:$PATH"
ACTIVATE
source "$envdir/activate.sh"
mapfile -t deps < <(node -e "for (const [name,v] of Object.entries(require('./01/package.json').dependencies)) console.log(name+'@'+v)")
npm install --cache "$envdir/npm" --no-save --no-package-lock --no-audit --no-fund "${deps[@]}"
photocraft-cli --version
echo 'source reader/work/env/activate.sh && ./reader/rebuild.sh'
