#!/usr/bin/env bash
# Prueba y abre Shell Quest.
#
#   ./probar.sh              pruebas + servidor local + abre el juego en tu navegador (Ctrl+C para parar)
#   ./probar.sh --sin-abrir  solo las pruebas; termina con código 1 si algo falla (útil para CI)
#   PUERTO=9000 ./probar.sh  usa otro puerto (por defecto 8000)
#
# Necesita: Python3 (servidor). Opcional: node (pruebas unitarias) y Chrome/Chromium (prueba de humo).
set -uo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PUERTO="${PUERTO:-8000}"
ABRIR=1
[[ "${1:-}" == "--sin-abrir" ]] && ABRIR=0
FALLOS=0
TMP="$(mktemp -d)"
SERVIDOR=""

limpiar() { [[ -n "$SERVIDOR" ]] && kill "$SERVIDOR" 2>/dev/null; rm -rf "$TMP"; }
trap limpiar EXIT
trap 'echo; echo "Servidor detenido."; exit 0' INT

titulo() { printf '\n\033[1;36m== %s ==\033[0m\n' "$1"; }
bien()   { printf '\033[32m✔ %s\033[0m\n' "$1"; }
mal()    { printf '\033[31m✘ %s\033[0m\n' "$1"; FALLOS=$((FALLOS + 1)); }
aviso()  { printf '\033[33m! %s\033[0m\n' "$1"; }

command -v python3 >/dev/null || { mal "Falta Python3: hace falta para el servidor local."; exit 1; }

# ---------- 1. pruebas unitarias ----------
titulo "Pruebas unitarias (reglas de batalla, misiones, Python del laboratorio)"
if command -v node >/dev/null; then
  if (cd "$DIR" && node --test tests/*.test.js >"$TMP/unit.log" 2>&1); then
    bien "$(grep -E '^# pass' "$TMP/unit.log" | sed 's/# pass/pruebas superadas:/')"
  else
    mal "Fallaron pruebas unitarias:"
    grep -E '^not ok|AssertionError|Error' "$TMP/unit.log" | head -20
  fi
else
  aviso "node no está instalado: me salto las pruebas unitarias."
fi

# ---------- 2. servidor local ----------
titulo "Servidor local"
puerto_libre() { python3 -c "import socket,sys; s=socket.socket(); sys.exit(s.connect_ex(('127.0.0.1',$1))==0)"; }
if ! puerto_libre "$PUERTO"; then
  NUEVO="$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')"
  aviso "El puerto $PUERTO está ocupado: uso el $NUEVO."
  PUERTO="$NUEVO"
fi
python3 -m http.server "$PUERTO" --bind 127.0.0.1 --directory "$DIR" >"$TMP/server.log" 2>&1 &
SERVIDOR=$!
URL="http://127.0.0.1:$PUERTO/"
for _ in $(seq 1 50); do puerto_libre "$PUERTO" || break; sleep 0.1; done
if puerto_libre "$PUERTO"; then mal "El servidor no arrancó:"; cat "$TMP/server.log"; exit 1; fi
bien "Sirviendo el juego en $URL"

# ---------- 3. prueba de humo en un navegador sin ventana ----------
titulo "Prueba de humo (juega una misión y una batalla en Chrome sin ventana)"
buscar_chrome() {
  local c
  for c in chromium chromium-browser google-chrome google-chrome-stable chrome; do
    command -v "$c" >/dev/null && { command -v "$c"; return; }
  done
  # navegador que instala Playwright
  ls -d "$HOME"/.cache/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell 2>/dev/null | tail -1
}
CHROME="$(buscar_chrome)"
if [[ -n "$CHROME" ]]; then
  # perfil temporal: no toca tu Chrome ni tu progreso guardado
  timeout 120 "$CHROME" --headless --disable-gpu --user-data-dir="$TMP/perfil" \
    --virtual-time-budget=20000 --dump-dom "${URL}tests/e2e.html" >"$TMP/e2e.html" 2>"$TMP/e2e.err"
  RESULTADO="$(python3 -c "import html,re,sys; m=re.search(r'<pre id=\"R\">(.*?)</pre>', open(sys.argv[1]).read(), re.S); print(html.unescape(m.group(1)) if m else 'RESULT: sin resultado')" "$TMP/e2e.html")"
  grep -E '^(ok|FAIL)' <<<"$RESULTADO" | sed 's/^ok   - /  ✔ /; s/^FAIL - /  ✘ /'
  if grep -q 'RESULT: PASS' <<<"$RESULTADO"; then bien "Prueba de humo superada"; else mal "La prueba de humo falló"; grep -q "RESULT:" <<<"$RESULTADO" || tail -5 "$TMP/e2e.err"; fi
else
  aviso "No encontré Chrome/Chromium: me salto la prueba de humo. Puedes abrir ${URL}tests/e2e.html en tu navegador para hacerla a mano."
fi

# ---------- 4. resultado y abrir el juego ----------
titulo "Resultado"
if (( FALLOS )); then mal "$FALLOS bloque(s) de pruebas fallaron."; else bien "Todo en orden."; fi

if (( ! ABRIR )); then exit $(( FALLOS > 0 )); fi

echo
echo "Abriendo $URL …"
for abrir in xdg-open open wslview; do
  command -v "$abrir" >/dev/null && { "$abrir" "$URL" >/dev/null 2>&1 & break; }
done
echo "Si no se abre solo, copia la dirección en tu navegador."
echo "Pulsa Ctrl+C para detener el servidor."
wait "$SERVIDOR"
