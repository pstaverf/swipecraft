#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
. "$SCRIPT_DIR/lib/deploy-common.sh"
TAG="wipe"

ROOT="${ROOT:-/srv/swipecraft}"
prop="$ROOT/server/server.properties"
ad="$ROOT/backups/world-archive"

log() { printf '[wipe] %s\n' "$*"; }

[[ $EUID -eq 0 ]] || die "запусти от root"
[[ "${1:-}" == "--confirm" ]] || die "запуск: $0 --confirm (и переменная CONFIRM=WIPE)"
[[ "${CONFIRM:-}" == "WIPE" ]] || die "нет подтверждения: CONFIRM=WIPE $0 --confirm"
ROOT="$(resolve_root)"
prop="$ROOT/server/server.properties"
ad="$ROOT/backups/world-archive"
[[ -f "$prop" ]] || die "нет $prop"
owne="$(resolve_owner)"

ln3="$(grep -E '^level-name=' "$prop" | head -1 | cut -d= -f2- | tr -d '[:space:]')"
[[ -n "$ln3" ]] || die "не смог прочитать level-name"
wd="$ROOT/server/worlds/$ln3"
[[ -d "$wd" ]] || die "мир не найден: $wd"

stam="$(date -u +%Y%m%dT%H%M%SZ)"
SEED="$(head -c 32 /dev/urandom | base64 | tr -dc 'a-zA-Z0-9' | head -c 16)"

require_service
log "остановка сервера"
systemctl stop swipecraft.service

log "бэкап перед вайпом"
ROOT="$ROOT" bash "$ROOT/deploy/backup.sh"

log "архивация мира $ln3"
mkdir -p "$ad"
mv "$wd" "$ad/${ln3}-${stam}"
chown -R root:root "$ad/${ln3}-${stam}"

log "ротация сида: $SEED"
if grep -qE '^level-seed=' "$prop"; then
  sed -i "s/^level-seed=.*/level-seed=$SEED/" "$prop"
else
  printf 'level-seed=%s\n' "$SEED" >> "$prop"
fi
if [[ $EUID -eq 0 ]]; then
  chown "$owne" "$prop" || warn "не смог вернуть $prop владельцу $owne"
fi

log "запуск с новым миром"
systemctl start swipecraft.service
read3=0
for _ in $(seq 1 90); do
  if tail -n 300 "$ROOT/logs/console.log" | grep -qE 'Server started\.'; then read3=1; break; fi
  systemctl is-active --quiet swipecraft.service || break
  sleep 2
done

if [[ $read3 -eq 1 ]]; then
  log "сезон сброшен, новый сид $SEED, старый мир в $ad/${ln3}-${stam}"
  log "не забудь: пересоздать лобби и проверить границу (/sw:admin -> border)"
else
  die "сервер не поднялся после вайпа, лог: $ROOT/logs/console.log"
fi
