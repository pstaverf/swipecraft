#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
. "$SCRIPT_DIR/lib/deploy-common.sh"
TAG="health"

ROOT="${ROOT:-/srv/swipecraft}"
if [[ ! -f "$ROOT/server/server.properties" ]]; then
  ph="$(pgrep -f '[b]edrock_server' 2>/dev/null | head -1 || true)"
  if [[ -n "$ph" ]]; then
    gues="$(dirname "$(readlink "/proc/$ph/cwd" 2>/dev/null || echo '')")"
    [[ -f "$gues/server/server.properties" ]] && ROOT="$gues"
  fi
fi
prop="$ROOT/server/server.properties"
LOG="$ROOT/logs/console.log"
QUIET=0
hard_stop() {
  printf '%s' "$OUT"
  echo "итог: PASS=$PASS FAIL=$FAIL"
  exit 1
}

[[ "${1:-}" == "--quiet" ]] && QUIET=1

PASS=0
FAIL=0
OUT=""

ok() { PASS=$((PASS + 1)); [[ $QUIET -eq 1 ]] || OUT+="$(printf '  PASS  %s\n' "$*")"$'\n'; }
bad() { FAIL=$((FAIL + 1)); OUT+="$(printf '  FAIL  %s\n' "$*")"$'\n'; }

if [[ ! -f "$prop" ]]; then
  bad "нет $prop: это не установка (или ROOT указан неверно). Запусти так: ROOT=/путь/до/установки $0; где лежит сервер — подскажет pgrep -af bedrock_server (пусто = сервер не запущен; нет $ROOT/server/bedrock_server = BDS вообще не распакован, см. docs/DEPLOY.md §2b)"
  hard_stop
fi

tp="$( { grep -E '^server-port=' "$prop" || true; } 2>/dev/null | head -1 | cut -d= -f2 | tr -d '[:space:]')"

if systemctl is-active --quiet swipecraft.service; then ok "служба swipecraft активна"; else bad "служба swipecraft не активна"; fi

pid="$(systemctl show -p MainPID --value swipecraft.service 2>/dev/null || echo 0)"
if [[ "$pid" != "0" ]] && [[ -d "/proc/$pid" ]]; then
  rss=$(( $(awk '/VmRSS/{print $2}' "/proc/$pid/status" 2>/dev/null || echo 0) / 1024 ))
  etim="$(ps -o etim= -p "$pid" | tr -d ' ')"
  ok "процесс pid=$pid, RSS=${rss}MB, uptime=$etim"
  (( rss < 6144 )) || bad "RSS ${rss}MB близко к MemoryMax=7G"
else
  bad "процесс bedrock_server не найден"
fi

if curl -fsS --max-time 5 "http://127.0.0.1:${tp}/v1/join" >/dev/null 2>&1; then
  ok "NetherNet-сигналинг отвечает локально"
else
  bad "NetherNet-сигналинг не отвечает на 127.0.0.1:${tp}"
fi

conn="$( { ss -ntH state established "( sport = :$tp )" || true; } 2>/dev/null | wc -l)"
ok "активных TCP-сессий сигналинга: $conn"

uc="$( { ss -nuH || true; } 2>/dev/null | wc -l)"
ok "UDP-сокетов в системе: $uc"

if [[ -f "$LOG" ]]; then
  age=$(( $(date +%s) - $(stat -c %Y "$LOG" 2>/dev/null || echo 0) ))
  if (( age < 3600 )); then ok "лог обновлялся $age сек назад"; else bad "лог не обновлялся $age сек"; fi
  erro="$( { tail -n 2000 "$LOG" || true; } | grep -ciE '\[error\]|crash|assert' || true)"
  (( erro == 0 )) && ok "в последних 2000 строках лога нет ошибок" || bad "в логе найдено $erro строк с ошибками"
else
  bad "лог $LOG отсутствует"
fi

disk="$( { df --output=pcent "$ROOT" || true; } | tail -1 | tr -dc '0-9')"
(( disk < 85 )) && ok "диск занят на ${disk}%" || bad "диск занят на ${disk}%"

core="$(nproc)"
load1="$(cut -d' ' -f1 /proc/loadavg)"
awk -v l="$load1" -v c="$core" 'BEGIN{exit !(l < c * 1.2)}' \
  && ok "load1=$load1 при ${core} vCPU" \
  || bad "load1=$load1 при ${core} vCPU — сервер перегружен"

lb="$(ls -1t "$ROOT"/backups/daily/swipecraft-*.tar.gz 2>/dev/null | head -1 || true)"
if [[ -n "$lb" ]]; then
  bage=$(( ( $(date +%s) - $(stat -c %Y "$lb") ) / 3600 ))
  (( bage < 36 )) && ok "свежий бэкап: $(basename "$lb"), ${bage}ч назад" || bad "последний бэкап старше 36 часов"
else
  bad "бэкапов не найдено"
fi

bd="$ROOT/packs/behavior_packs/swipecraft_bp"
leve="$( { grep -E '^level-name=' "$prop" || true; } 2>/dev/null | head -1 | cut -d= -f2- | tr -d '[:space:]')"
wd="$ROOT/server/worlds/$leve"
if [[ ! -f "$bd/manifest.json" ]]; then
  bad "пака нет в $bd — выполни deploy/deploy-packs.sh"
elif [[ -f "$wd/world_behavior_packs.json" ]]; then
  pu="$(manifest_field "$bd/manifest.json" uuid 2>/dev/null || true)"
  if [[ -z "$pu" ]]; then
    ok "пак уложен (uuid не прочитал: нет python3/jq/node — сверку пропускаю)"
  elif grep -q "$pu" "$wd/world_behavior_packs.json"; then
    ok "пак $pu привязан к миру $leve"
  else
    bad "мир $leve не знает про пак $pu — выполни deploy/deploy-packs.sh"
  fi
else
  bad "нет $wd/world_behavior_packs.json: паки лежат на диске, но в мир не подключены"
fi

if [[ -d "$ROOT/packs" ]]; then
  fo="$(stat -c '%U' "$ROOT/packs" 2>/dev/null || echo '?')"
  serv="$(systemctl show -p User --value swipecraft.service 2>/dev/null || true)"
  if [[ -z "$serv" || "$serv" == "$fo" ]]; then
    ok "файлы паков принадлежат $fo (службы с другим пользователем нет или совпадает)"
  else
    bad "файлы в $ROOT/packs принадлежат $fo, а служба работает от $serv — проверь права (0644/0755) или chown -R $serv $ROOT/packs"
  fi
fi

printf '%s' "$OUT"
echo "итог: PASS=$PASS FAIL=$FAIL"
[[ $FAIL -eq 0 ]] || exit 1
