#!/usr/bin/env bash
set -Eeuo pipefail

FIFO="${CONSOLE_FIFO:-/run/swipecraft/console.fifo}"
fd="$(dirname "$FIFO")"

if [[ ! -x ./bedrock_server ]]; then
  if [[ -f ./bedrock_server ]]; then
    echo "[run] ./bedrock_server есть, но не исполняемый: chmod 0755 $PWD/bedrock_server" >&2
  else
    echo "[run] в $PWD нет bedrock_server — BDS не распакован (или запущено не из каталога сервера)." >&2
    echo "[run] распаковка и укладка описаны в docs/DEPLOY.md, раздел 2b." >&2
  fi
  exit 1
fi

if ! mkdir -p "$fd" 2>/dev/null; then
  echo "[run] не могу создать каталог консоли $fd — задай CONSOLE_FIFO в доступное место," >&2
  echo "[run] например: CONSOLE_FIFO=\"$PWD/../.console.fifo\" bash $0" >&2
  exit 1
fi
if [[ ! -p "$FIFO" ]]; then
  rm -f "$FIFO"
  mkfifo "$FIFO"
  chmod 0660 "$FIFO"
fi

exec 3<>"$FIFO"
tail -f "$FIFO" | ./bedrock_server
