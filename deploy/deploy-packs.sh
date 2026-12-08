#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
. "$SCRIPT_DIR/lib/deploy-common.sh"
TAG="packs"

REPO_DIR="${REPO_DIR:-$(cd "$SCRIPT_DIR/.." && pwd)}"
ROOT="${ROOT:-/srv/swipecraft}"
RESTART="${RESTART:-0}"

sb="$REPO_DIR/packs/behavior_pack"
sr="$REPO_DIR/packs/resource_pack"
db="$ROOT/packs/behavior_packs/swipecraft_bp"
dr="$ROOT/packs/resource_packs/swipecraft_rp"

[[ -f "$sb/manifest.json" ]] || die "нет $sb/manifest.json — репозиторий выглядит неполным"
[[ -f "$sr/manifest.json" ]] || die "нет $sr/manifest.json — репозиторий выглядит неполным"
[[ -s "$sb/scripts/main.js" ]] || die "нет собранного $sb/scripts/main.js — выполни npm ci && npm run build (main.js в git нет, это норма)"

ROOT="$(resolve_root)"
db="$ROOT/packs/behavior_packs/swipecraft_bp"
dr="$ROOT/packs/resource_packs/swipecraft_rp"
prop="$ROOT/server/server.properties"
[[ -f "$prop" ]] || die "нет $prop"

owne="$(resolve_owner)"
ou="${owne%%:*}"
log "установка: $ROOT, владелец файлов: $owne$([[ $EUID -eq 0 ]] || echo ' (я не root — chown пропущу)')"
[[ "$DRY_RUN" == "1" ]] && log "DRY_RUN=1: команды только показываются"

run mkdir -p "$ROOT/packs/behavior_packs" "$ROOT/packs/resource_packs" "$db" "$dr"
if command -v rsync >/dev/null 2>&1; then
  run rsync -a --delete --exclude 'scripts/main.js.map' "$sb/" "$db/"
  run rsync -a --delete "$sr/" "$dr/"
else
  warn "rsync не найден — заменяю очисткой каталога и cp -a"
  run rm -rf "$db" "$dr"
  run mkdir -p "$db" "$dr"
  run cp -a "$sb/." "$db/"
  run cp -a "$sr/." "$dr/"
  run rm -f "$db/scripts/main.js.map"
fi
chown_or_warn "$ROOT/packs"
run find "$ROOT/packs" -type d -exec chmod 0755 {} +
run find "$ROOT/packs" -type f -exec chmod 0644 {} +

mb="$db/manifest.json"; mr="$dr/manifest.json"
if [[ "$DRY_RUN" == "1" ]]; then
  mb="$sb/manifest.json"; mr="$sr/manifest.json"
fi
ub="$(manifest_field "$mb" uuid)"
ur="$(manifest_field "$mr" uuid)"
vb="$(manifest_field "$mb" version)"
vr="$(manifest_field "$mr" version)"
log "behavior pack:  $ub $vb"
log "resource pack:  $ur $vr"

leve="$(grep -E '^level-name=' "$prop" | head -1 | cut -d= -f2- | tr -d '[:space:]')"
wd="$ROOT/server/worlds/$leve"
if [[ -z "$leve" ]]; then
  warn "в $prop нет level-name — привязку паков пропускаю"
elif [[ ! -d "$wd" ]]; then
  log "мир $leve ещё не создан (первый запускает его сам): после старта выполни $0 повторно"
else
  [[ -w "$wd" ]] || die "нет прав на запись в $wd — запусти через sudo -E (обычный sudo выбрасывает ROOT/BDS_OWNER из окружения)"
  if [[ "$DRY_RUN" == "1" ]]; then
    log "dry-run: записал бы $wd/world_behavior_packs.json ($ub) и world_resource_packs.json ($ur)"
    exit 0
  fi
  for pair in "world_behavior_packs.json:$ub" "world_resource_packs.json:$ur"; do
    file="$wd/${pair%%:*}"
    want="${pair##*:}"
    printf '[{"pack_id":"%s","version":[1,0,0]}]' "$want" > "$file"
    chown_or_warn "$file"
    grep -q "$want" "$file" || die "записал $file, а uuid в нём не вижу"
  done
  log "паки подключены к миру $leve"
fi

if [[ "$DRY_RUN" == "1" ]]; then
  log "DRY_RUN=1 — проверка результата пропускаю"
  exit 0
fi
[[ -s "$db/scripts/main.js" ]] || die "после копирования $db/scripts/main.js пуст"
for file in "$db/manifest.json" "$dr/manifest.json"; do
  readable_by "$ou" "$file" || die "$file не читается пользователем $ou — сервер его не увидит (права 0644, владелец $owne)"
done
log "файлы на месте: $(du -sh "$db" "$dr" 2>/dev/null | awk '{printf "%s ", $1}'; echo)"

if [[ "$RESTART" == "1" ]]; then
  if has_service; then
    log "перезапуск службы"
    run systemctl restart swipecraft.service
  else
    warn "службы swipecraft.service нет — перезапусти bedrock_server вручную (deploy/stop-bds.sh && deploy/run-bds.sh)"
  fi
fi
