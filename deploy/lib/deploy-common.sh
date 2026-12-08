#!/usr/bin/env bash

TAG="${TAG:-deploy}"
DRY_RUN="${DRY_RUN:-0}"

log() { printf '[%s] %s\n' "$TAG" "$*"; }
warn() { printf '[%s][warn] %s\n' "$TAG" "$*" >&2; }
die() { printf '[%s][error] %s\n' "$TAG" "$*" >&2; exit 1; }

run() {
  printf '[%s]$ %s\n' "$TAG" "$*"
  [[ "$DRY_RUN" == "1" ]] && return 0
  "$@"
}

has_service() {
  command -v systemctl >/dev/null 2>&1 || return 1
  if [[ -n "$(command -v systemctl)" ]]; then
    systemctl list-unit-files 2>/dev/null | grep -q '^swipecraft\.service' && return 0
  fi
  [[ -f /etc/systemd/system/swipecraft.service ]] || [[ -f /lib/systemd/system/swipecraft.service ]]
}

require_service() {
  has_service && return 0
  die "нет службы swipecraft.service — этот скрипт рассчитан на systemd-установку. Если запускаешь bedrock_server вручную (deploy/run-bds.sh), останови и запусти его сам, а этот скрипт пропусти"
}

resolve_root() {
  local gues=""
  if [[ -f "${ROOT:-}/server/server.properties" ]]; then
    printf '%s' "$ROOT"
    return 0
  fi
  if command -v pgrep >/dev/null 2>&1; then
    local pid
    pid="$(pgrep -f '[b]edrock_server' | head -1 || true)"
    if [[ -n "$pid" && -r "/proc/$pid/cwd" ]]; then
      local cwd
      cwd="$(readlink "/proc/$pid/cwd" 2>/dev/null || true)"
      [[ -n "$cwd" ]] && gues="$(dirname "$cwd")"
    fi
  fi
  if [[ -z "$gues" && -f "$HOME/swipecraft/server/server.properties" ]]; then
    gues="$HOME/swipecraft"
  fi
  if [[ -n "$gues" && -f "$gues/server/server.properties" ]]; then
    if [[ -n "${ROOT:-}" && "$ROOT" != "$gues" ]]; then
      warn "ROOT=$ROOT не похож на установку (нет $ROOT/server/server.properties), беру каталог запущенного bedrock_server: $gues"
    fi
    printf '%s' "$gues"
    return 0
  fi
  die "не нашёл установку сервера: ни в ROOT=$ROOT, ни у запущенного bedrock_server нет server/server.properties. Укажи явно: ROOT=/путь/до/установки $0 (где лежит сервер — подскажет pgrep -af bedrock_server). Пустой pgrep и отсутствующая установка = BDS ещё не распакован, это не путь деплоя: см. docs/DEPLOY.md, раздел 2b"
}

resolve_owner() {
  local owne3=""
  if [[ -n "${BDS_OWNER:-}" ]]; then
    local user="${BDS_OWNER%%:*}"
    if ! id -u "$user" >/dev/null 2>&1; then
      die "BDS_OWNER=$BDS_OWNER: пользователя '$user' нет в системе. Посмотри фактического владельца: stat -c '%U' '${ROOT:-.}/server' — либо заведи пользователя: useradd --system --home-dir '${ROOT:-/srv/swipecraft}' --shell /usr/sbin/nologin $user"
    fi
    printf '%s' "$BDS_OWNER"
    return 0
  fi
  local probe=""
  for probe in "${ROOT:-}/server/bedrock_server" "${ROOT:-}/server" "${ROOT:-}"; do
    [[ -e "$probe" ]] || continue
    owne3="$(stat -c '%U:%G' "$probe" 2>/dev/null || true)"
    [[ -n "$owne3" ]] && break
  done
  if [[ -z "$owne3" ]]; then
    local fall="${SUDO_USER:-$(id -un)}"
    owne3="$fall:$(id -gn "$fall" 2>/dev/null || echo "$fall")"
    warn "не смог вычислить владельца установки, беру $owne3 (переопредели явно: BDS_OWNER=user:group)"
  fi
  local user="${owne3%%:*}"
  if ! id -u "$user" >/dev/null 2>&1; then
    die "владелец '$user' из stat не найден в passwd (удалённый пользователь?). Передай BDS_OWNER=user:group"
  fi
  printf '%s' "$owne3"
}

chown_or_warn() {
  local target="$1"; shift
  [[ "$EUID" -eq 0 ]] || { warn "я не root — права на $target не меняю; если сервер работает от другого пользователя: chown -R $owne $target"; return 0; }
  if ! run chown -R "$owne" "$target"; then
    warn "chown -R $owne $target не удался — права остались как были, серверу должно хватить 0644/0755"
  fi
}

manifest_field() {
  local file="$1" field="$2"
  [[ -f "$file" ]] || die "нет $file"
  if command -v python3 >/dev/null 2>&1; then
    python3 -c "import json,sys;m=json.load(open(sys.argv[1]));print(m['header'][sys.argv[2]])" "$file" "$field"
    return $?
  fi
  if command -v jq >/dev/null 2>&1; then
    jq -r ".header.$field | if type==\"array\" then join(\",\") else tostring end" "$file"
    return $?
  fi
  if command -v node >/dev/null 2>&1; then
    node -e 'const fs=require("fs");const m=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));const v=m.header[process.argv[2]];console.log(Array.isArray(v)?v.join(","):String(v));' "$file" "$field"
    return $?
  fi
  local value
  value="$(sed -n '/"header"[[:space:]]*:/,/[[:space:]]*}/p' "$file" | tr -d '[:space:]' | sed -n "s/.*\"$field\":\[\\?\([^],\"]*\\)\].*/\1/p" | head -1)"
  [[ -n "$value" ]] || die "не смог прочитать '$field' из $file — нет python3, jq или node"
  printf '%s\n' "$value"
}

readable_by() {
  local user="$1" file="$2"
  [[ "$EUID" -eq 0 ]] || return 0
  [[ "$DRY_RUN" == "1" ]] && return 0
  [[ "$user" == "root" ]] && return 0
  command -v su >/dev/null 2>&1 || return 0
  su -s /bin/sh "$user" -c "test -r '$file'" 2>/dev/null
}
