#!/bin/bash
# Double-click in Finder or run from Terminal. Only stop services started here.
set -e
cd "$(dirname "$0")"
children=()
cleanup() {
  for pid in "${children[@]}"; do kill "$pid" 2>/dev/null || true; done
  wait || true
}
trap cleanup EXIT
trap 'exit 0' INT TERM HUP
get() { curl -fsS --max-time 3 "http://127.0.0.1:$1$2" 2>/dev/null; }
await_ready() {
  local port=$1 route=$2 pid=$3
  for ((attempt=0; attempt<30; attempt++)); do
    if get "$port" "$route" >/dev/null; then return; fi
    kill -0 "$pid" 2>/dev/null || break
    sleep 1
  done
  echo "Service on port $port failed to start. See the error above." >&2
  exit 1
}
require_free() {
  if lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "Port $1 is in use by another or unresponsive service." >&2
    exit 1
  fi
}

if ! get 8000 /api/voice/decisions >/dev/null; then
  require_free 8000
  python3 -m scripts.run_backend & children+=("$!")
  await_ready 8000 /api/voice/decisions "$!"
fi
if ! get 5173 / | grep -q '<title>Trading bot</title>'; then
  require_free 5173
  (cd frontend && exec ./node_modules/.bin/vite --host 127.0.0.1 --strictPort) & children+=("$!")
  await_ready 5173 /api/health "$!"
fi
get 5173 /api/voice/decisions >/dev/null || { echo 'The dashboard cannot reach the voice API.' >&2; exit 1; }
if ! pgrep -u "$(id -u)" -f '[pP]ython[^ ]* .*[-]m backend[.]live_feed( |$)' >/dev/null; then
  SSL_CERT_FILE="$(python3 -m certifi)" python3 -m backend.live_feed --symbol AAPL & children+=("$!")
fi
echo 'Workstation ready: http://127.0.0.1:5173/'
if (( ${#children[@]} )); then
  echo 'Keep this Terminal window open. Press Ctrl+C to stop the services started here.'
  while :; do
    for pid in "${children[@]}"; do
      kill -0 "$pid" 2>/dev/null || { echo 'A workstation service stopped.' >&2; exit 1; }
    done
    sleep 2
  done
fi
