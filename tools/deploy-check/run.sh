#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO="$(cd "$SCRIPT_DIR/../.." && pwd)"
PASS=0
FAIL=0
fn=()

ok() { PASS=$((PASS + 1)); printf '  OK   %s\n' "$*"; }
bad() { FAIL=$((FAIL + 1)); fn+=("$1"); printf '  FAIL %s — %s\n' "$1" "${2:-}"; }

TMP="$(mktemp -d)"
trap 'chmod -R u+rwX "$TMP" 2>/dev/null || true; rm -rf "$TMP"' EXIT

fr="$TMP/repo"
fake="$TMP/root"
mkdir -p "$fr/packs/behavior_pack/scripts" "$fr/packs/resource_pack/textures"
mkdir -p "$fake/server/bedrock_server_dir" "$fake/packs/behavior_packs" "$fake/packs/resource_packs"
ub="11111111-1111-1111-1111-111111111111"
ur="22222222-2222-2222-2222-222222222222"
printf '{"header":{"uuid":"%s","version":[1,0,0],"min_engine_version":[1,20,0]},"modules":[{"type":"scripts","uuid":"33333333-3333-3333-3333-333333333333","version":[1,0,0]}]}\n' "$ub" > "$fr/packs/behavior_pack/manifest.json"
printf '{"header":{"uuid":"%s","version":[1,0,0],"min_engine_version":[1,20,0]},"modules":[{"type":"resources","uuid":"44444444-4444-4444-4444-444444444444","version":[1,0,0]}]}\n' "$ur" > "$fr/packs/resource_pack/manifest.json"
printf '// собранный бандл\n' > "$fr/packs/behavior_pack/scripts/main.js"
printf 'stub\n' > "$fr/packs/resource_pack/textures/x.txt"
WORLD="$fake/server/worlds/swipecraft"
mkdir -p "$WORLD"
printf 'level-name=swipecraft\nserver-port=19132\n' > "$fake/server/server.properties"
touch "$fake/server/bedrock_server"
chmod 0755 "$fake/server/bedrock_server"

pcks="$REPO/deploy/deploy-packs.sh"
run_packs() {
  (cd "$fr" && env REPO_DIR="$fr" ROOT="$fake" ${1+"$@"} bash "$pcks" 2>&1)
}

name="ни одного жёсткого chown на bedrock в deploy/"
set +e
grep -rnE 'chown[[:space:]].*bedrock' "$REPO/deploy" --include='*.sh' >"$TMP/chown.raw" 2>/dev/null
gr=$?
set -e
grep -vE ':[0-9]+:[[:space:]]*#' "$TMP/chown.raw" >"$TMP/chown.hits" 2>/dev/null || true
if [[ $gr -gt 1 ]]; then
  bad "$name" "grep вернул $gr — шаблон сломан, проверка ничего не видела"
elif [[ -s "$TMP/chown.hits" ]]; then
  bad "$name" "найдено: $(head -1 "$TMP/chown.hits")"
else
  ok "$name"
fi

name="DRY_RUN=1 не трогает диск"
out="$(run_packs DRY_RUN=1 || true)"
name="$name"
if [[ -f "$WORLD/world_behavior_packs.json" || -f "$fake/packs/behavior_packs/swipecraft_bp/scripts/main.js" ]]; then
  bad "$name" "в dry-run появились файлы в установке"
else
  ok "$name"
fi

name="владелец берётся из установки (не из головы)"
wo="$(stat -c '%U:%G' "$fake/server")"
if printf '%s' "$out" | grep -q "владелец файлов: $wo"; then
  ok "$name — $wo"
else
  bad "$name" "ожидал «владелец файлов: $wo», получил: $(printf '%s' "$out" | grep 'владелец' | head -1)"
fi

name="укладка паков и привязка к миру"
out="$(run_packs || true)"
if [[ -s "$fake/packs/behavior_packs/swipecraft_bp/scripts/main.js" \
  && -s "$fake/packs/resource_packs/swipecraft_rp/textures/x.txt" ]]; then
  ok "$name"
else
  bad "$name" "паков нет на месте: $(printf '%s' "$out" | tail -2)"
fi

name="world_*_packs.json содержат нужные uuid"
bp="$( { grep -o "\"pack_id\":\"[^\"]*\"" "$WORLD/world_behavior_packs.json" || true; } | head -1 | cut -d'"' -f4)"
rp="$( { grep -o "\"pack_id\":\"[^\"]*\"" "$WORLD/world_resource_packs.json" || true; } | head -1 | cut -d'"' -f4)"
if [[ "$bp" == "$ub" && "$rp" == "$ur" ]]; then
  ok "$name"
else
  bad "$name" "behavior=$bp resource=$rp"
fi

name="права на паки читаемые (0644/0755)"
mode="$( { stat -c '%a' "$fake/packs/behavior_packs/swipecraft_bp/scripts/main.js" || true; } )"
dirm="$( { stat -c '%a' "$fake/packs/behavior_packs/swipecraft_bp" || true; } )"
if [[ "$mode" == "644" && "$dirm" == "755" ]]; then
  ok "$name"
else
  bad "$name" "файл $mode, каталог $dirm"
fi

name="healthcheck подтверждает привязку паков"
ho="$(ROOT="$fake" bash "$REPO/deploy/healthcheck.sh" 2>&1 || true)"
if printf '%s' "$ho" | grep -q "привязан к миру swipecraft"; then
  ok "$name"
else
  bad "$name" "$(printf '%s' "$ho" | grep -E 'пак|FAIL' | head -2 | tr '\n' ' ')"
fi

name="healthcheck ругается на неположенный пак"
er="$TMP/empty"
mkdir -p "$er/server/worlds/swipecraft"
printf 'level-name=swipecraft\nserver-port=19132\n' > "$er/server/server.properties"
ho="$(ROOT="$er" bash "$REPO/deploy/healthcheck.sh" 2>&1 || true)"
if printf '%s' "$ho" | grep -q "пака нет в"; then
  ok "$name"
else
  bad "$name" "вывод: $(printf '%s' "$ho" | tail -2 | tr '\n' ' ')"
fi

name="healthcheck не умирает молча на несуществующем ROOT"
if ROOT="$TMP/does-not-exist" bash "$REPO/deploy/healthcheck.sh" >"$TMP/hc.txt" 2>&1; then hc_rc=0; else hc_rc=$?; fi
ho="$(cat "$TMP/hc.txt")"
if printf '%s' "$ho" | grep -q "это не установка" && [[ "$hc_rc" -eq 1 ]]; then
  ok "$name"
else
  bad "$name" "exit=$hc_rc, вывод: $(printf '%s' "$ho" | tail -1)"
fi

name="повторный запуск ничего не ломает"
out="$(run_packs || true)"
if [[ -s "$fake/packs/behavior_packs/swipecraft_bp/scripts/main.js" && "$out" != *"[error]"* ]]; then
  ok "$name"
else
  bad "$name" "$(printf '%s' "$out" | tail -1)"
fi

name="кривой ROOT — отказ с инструкцией"
out="$( (cd "$fr" && REPO_DIR="$fr" ROOT="$TMP/nope" bash "$pcks" 2>&1) || true)"
if printf '%s' "$out" | grep -q "не нашёл установку" && [[ ! -d "$TMP/nope" ]]; then
  ok "$name"
else
  bad "$name" "either не отказал или создал $TMP/nope: $(printf '%s' "$out" | tail -1)"
fi

name="BDS_OWNER с несуществующим пользователем"
out="$( (cd "$fr" && REPO_DIR="$fr" ROOT="$fake" BDS_OWNER="ghost-user-42:ghost-user-42" bash "$pcks" 2>&1) || true)"
if printf '%s' "$out" | grep -q "ghost-user-42" && printf '%s' "$out" | grep -q "пользователя"; then
  ok "$name"
else
  bad "$name" "$(printf '%s' "$out" | tail -1)"
fi

name="без сборки — подсказка npm run build"
rm -f "$fr/packs/behavior_pack/scripts/main.js"
out="$(run_packs || true)"
if printf '%s' "$out" | grep -q "npm run build"; then
  ok "$name"
else
  bad "$name" "$(printf '%s' "$out" | tail -1)"
fi

name="restore/update/wipe используют общий резолв владельца"
miss=""
for f in restore.sh update-bds.sh season-wipe.sh; do
  grep -q 'lib/deploy-common.sh' "$REPO/deploy/$f" || miss="$miss $f"
done
if [[ -z "$miss" ]]; then
  ok "$name"
else
  bad "$name" "не подключили библиотеку:$miss"
fi

name="run-bds.sh объясняет отсутствующий/неисполняемый bedrock_server"
nobd="$TMP/nobds"
mkdir -p "$nobd"
out="$(cd "$nobd" && CONSOLE_FIFO="$TMP/fifo/console.fifo" timeout 15 bash "$REPO/deploy/run-bds.sh" 2>&1 || true)"
if ! grep -q "BDS не распакован" <<<"$out"; then
  bad "$name" "нет объяснения: $(printf '%s' "$out" | tail -1)"
else
  touch "$nobd/bedrock_server"
  out2="$(cd "$nobd" && CONSOLE_FIFO="$TMP/fifo/console.fifo" timeout 15 bash "$REPO/deploy/run-bds.sh" 2>&1 || true)"
  if ! grep -q "chmod 0755" <<<"$out2"; then
    bad "$name" "на неисполняемый бинарник отвечает так: $(printf '%s' "$out2" | tail -1)"
  else
    ok "$name"
  fi
fi

name="install-bds.sh укладывает lib и все скрипты"
miss=""
for f in "$REPO"/deploy/*.sh; do
  base="$(basename "$f")"
  [[ "$base" == "install-bds.sh" || "$base" == "firewall.sh" ]] && continue
  grep -qF "\"$base\"" "$REPO/deploy/install-bds.sh" || miss="$miss $base"
done
for f in "$REPO"/deploy/lib/*; do
  [[ -e "$f" ]] || continue
  grep -qF "\"lib/$(basename "$f")\"" "$REPO/deploy/install-bds.sh" || miss="$miss lib/$(basename "$f")"
done
if [[ -z "$miss" ]]; then
  ok "$name"
else
  bad "$name" "на сервере не окажется:$miss"
fi

name="ни одного сломанного \${VAR:-значение} в deploy/"
broken="$(grep -rnE '"\$[A-Za-z_][A-Za-z0-9_]*:-' "$REPO/deploy" || true)"
if [[ -n "$broken" ]]; then
  bad "$name" "пропущена { — параметр окружения перестаёт применяться: $(printf '%s' "$broken" | head -1)"
else
  ok "$name"
fi

name="параметры окружения читаются под своими именами"
lost=""
for v in ROOT BDS_OWNER RESTART DRY_RUN CONSOLE_FIFO REPO_DIR USER_NAME BDS_VERSION BDS_URL SSH_PORT TIMEOUT ASSUME_YES ENGINE CONFIRM BACKUP_REMOTE BACKUP_KEEP_DAILY BACKUP_KEEP_WEEKLY; do
  grep -rqF "\${$v" "$REPO/deploy" || lost="$lost $v"
done
if [[ -z "$lost" ]]; then ok "$name"; else bad "$name" "нигде не читаются:$lost"; fi

echo
echo "всего проверок: $((PASS + FAIL)), провалов: $FAIL"
if [[ $FAIL -gt 0 ]]; then
  printf 'провалено: %s\n' "${fn[*]}"
  exit 1
fi
