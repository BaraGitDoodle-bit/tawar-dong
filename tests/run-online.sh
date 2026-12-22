#!/bin/bash
# Menjalankan tests/online.mjs: build, 4x `wrangler pages dev` (D1 lokal) + server palsu Megaseek.
# Butuh: wrangler (npx wrangler), playwright. Key di sini cuma dummy; tidak ada panggilan ke Megaseek asli.
set -u
cd "$(dirname "$0")/.."
WR=${WRANGLER:-npx wrangler}
STATE=${STATE_DIR:-.wrangler/test}
rm -rf "$STATE"; mkdir -p "$STATE"
node tools/build.mjs >/dev/null || exit 1
PIDS=()
node tests/mock-megaseek.mjs 8799 > "$STATE/mock.log" 2>&1 & PIDS+=($!)
AI=(--binding MEGASEEK_API_KEY=test-dummy-key --binding MEGASEEK_BASE_URL=http://127.0.0.1:8799/v1)
start() { local port=$1; shift; $WR pages dev dist --port "$port" --ip 127.0.0.1 --persist-to "$STATE/$port" --inspector-port $((port + 1000)) --compatibility-date 2025-01-01 "$@" > "$STATE/wr-$port.log" 2>&1 & PIDS+=($!); }
start 8790 --d1 DB "${AI[@]}"
start 8791
start 8792 --d1 DB
start 8793 "${AI[@]}"
for port in 8790 8791 8792 8793; do
  for i in $(seq 1 60); do curl -s "http://127.0.0.1:$port/api/status" >/dev/null && break; sleep 1; done
done
node tests/online.mjs; RC=$?
for p in "${PIDS[@]}"; do kill "$p" 2>/dev/null; done
sleep 1; pkill -P $$ 2>/dev/null
exit $RC
