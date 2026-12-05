#!/usr/bin/env bash
# Footage of IMACX App V2: the prototype pages at the root of its repo, on their own mock data,
# with real client and brand names replaced (scripts/demo/appv2.mjs). Twelve stills for the
# mosaic, and scroll takes at 30 fps for the screens shown full frame.
# Output stays local (video/public/captures/appv2/ is ignored).
# Usage: bash scripts/capture-appv2.sh [path to the imacx-app-v2 repo]
set -euo pipefail
cd "$(dirname "$0")/.."
app="${1:-D:/Projects/Imacx/imacx-app-v2}"
port=8741
dest="public/captures/appv2"
python -m http.server "$port" --bind 127.0.0.1 --directory "$app" >/dev/null 2>&1 &
server=$!
trap 'kill $server 2>/dev/null || true' EXIT
sleep 1
base="http://127.0.0.1:$port/"
mkdir -p "$dest/screens"
node scripts/capture-screens.mjs --base "$base" --out work/takes/appv2-screens --scale 1 --transform scripts/demo/appv2.mjs \
  dashboard=Dashboard.html orcamentos=Orcamentos.html producao=Producao.html logistica=Logistica.html \
  faturacao=Faturacao.html materiais=Materiais.html operacoes=Operacoes.html designflow=Fluxo-de-Design.html \
  analise=Analise-Financeira.html designanalise=Analise-de-Design.html ferias=Ferias.html paletizacao=Paletizacao.html
for f in work/takes/appv2-screens/*.png; do
  ffmpeg -loglevel error -y -i "$f" -q:v 2 "$dest/screens/$(basename "${f%.png}").jpg"
done
take() { # name, page, scroll end, seconds
  node scripts/capture-scroll.mjs --url "$base$2" --out "$dest/$1" --fps 30 --format jpeg --locale pt-PT \
    --transform scripts/demo/appv2.mjs --from 0 --to "$3" --seconds "$4" --ease inout --settle 0.5 --hold 0.4
}
take dashboard    Dashboard.html          322 2.0
take producao     Producao.html           640 2.0
take analise      Analise-Financeira.html 700 2.0
take paletizacao  Paletizacao.html        454 1.6
take orcamentos   Orcamentos.html         155 1.4
