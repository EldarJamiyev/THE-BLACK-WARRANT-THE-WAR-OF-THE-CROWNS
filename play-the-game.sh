#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [ ! -f ".env" ] && [ -f ".env.example" ]; then
  cp ".env.example" ".env"
  echo "[Setup] Created .env from .env.example. Configure keys in AI Settings inside the game."
fi

check_node_20() {
  local node_bin="$1"
  local major
  major="$("$node_bin" -p 'Number(process.versions.node.split(".")[0])' 2>/dev/null || echo 0)"
  [ "$major" -ge 20 ]
}

if command -v node >/dev/null 2>&1 && check_node_20 "$(command -v node)"; then
  echo "===================================================================="
  echo " THE BLACK WARRANT: THE WAR OF THE CROWNS - Pure-2D (Node.js 20+)"
  echo "===================================================================="
  echo "Starting local server (127.0.0.1:3000) and opening browser..."
  exec node server.mjs --open
fi

echo "[!] Node.js 20+ was not found on PATH. Checking Python 3 static fallback..."
if command -v python3 >/dev/null 2>&1; then
  URL="http://127.0.0.1:3000/game.html"
  echo "Starting static Pure-2D offline server via Python 3 at $URL ..."
  if command -v xdg-open >/dev/null 2>&1; then
    (sleep 1 && xdg-open "$URL" >/dev/null 2>&1) &
  elif command -v open >/dev/null 2>&1; then
    (sleep 1 && open "$URL" >/dev/null 2>&1) &
  fi
  exec python3 -m http.server 3000 --bind 127.0.0.1
fi

echo "[ERROR] Node.js 20+ or Python 3 is required to serve The Black Warrant ES6 modules."
exit 1
