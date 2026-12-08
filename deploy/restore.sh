#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
. "$SCRIPT_DIR/lib/deploy-common.sh"
TAG="restore"

ROOT="${ROOT:-/srv/swipecraft}"
arch="${1:-}"
ASSUME_YES="${ASSUME_YES:-0}"

[[ $EUID -eq 0 ]] || die "запусти от root"
[[ -n "$arch" ]] || die "использование: restore.sh /srv/swipecraft/backups/daily/swipecraft-XXXX.tar.gz"
[[ -f "$arch" ]] || die "нет файла $arch"

if [[ -f "$arch.sha256" ]]; then
  expe="$(cat "$arch.sha256")"
  actu="$(sha256sum "$arch" | awk '{print $1}')"
  [[ "$expe" == "$actu" ]] || die "контрольная сумма не совпадает: $arch повреждён"
  echo "[restore] контрольная сумма ок"
fi

tar -tzf "$arch" >/dev/null || die "архив не читается"

if [[ "$ASSUME_YES" != "1" ]]; then
  printf 'Восстановить %s в %s? Текущий мир будет перезаписан [yes/N]: ' "$arch" "$ROOT"
  read -r answ
  [[ "$answ" == "yes" ]] || die "отменено"
fi

echo "[restore] остановка сервера"
require_service
systemctl stop swipecraft.service

mkdir -p "$ROOT/backups/pre-restore"
tar -czf "$ROOT/backups/pre-restore/pre-restore-$(date -u +%Y%m%dT%H%M%SZ).tar.gz" \
  -C "$ROOT" server/worlds server/keys packs 2>/dev/null || true

echo "[restore] распаковка"
rm -rf "$ROOT/server/worlds"
tar -xzf "$arch" -C "$ROOT"
for target in "$ROOT/server/worlds" "$ROOT/packs" "$ROOT/server/keys"; do
  chown_or_warn "$target" || true
done

echo "[restore] запуск"
systemctl start swipecraft.service
sleep 5
systemctl is-active --quiet swipecraft.service || die "сервер не поднялся, смотри $ROOT/logs/console.log"
echo "[restore] готово"
