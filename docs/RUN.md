# Инструкция по запуску Swipecraft

Короткий путь «от нуля до игрока в онлайне» и всё, что нужно делать потом. Вариант «ставлю
не Ubuntu-установщиком» (EC2, Amazon Linux, контейнер, распаковка руками) разобран в
`docs/DEPLOY.md` §2b — здесь он свёрнут в три команды.

Переменные везде одни и те же:

| Переменная | Что значит | По умолчанию |
|---|---|---|
| `ROOT` | каталог установки: `ROOT/server`, `ROOT/packs`, `ROOT/logs`, `ROOT/backups` | `/srv/swipecraft`, иначе каталог запущенного `bedrock_server` |
| `BDS_OWNER` | кому `chown`ить файлы | фактический владелец `ROOT/server` |
| `DRY_RUN=1` | показать команды, ничего не меняя | выключено |
| `RESTART=1` | перезапустить службу после укладки (нужен systemd-юнит) | выключено |
| `CONSOLE_FIFO` | канал консоли, через который скрипты шлют команды серверу | `/run/swipecraft/console.fifo` |

`sudo` нужен, только если сервер работает от другого пользователя; тогда **`sudo -E`**,
иначе `ROOT` и остальные переменные не доедут до скрипта.

## 1. Быстрый старт с нуля

```bash
git clone https://github.com/pstaverf/swipecraft.git ~/swipecraft && cd ~/swipecraft
npm ci && npm run build                 # packs/behavior_pack/scripts/main.js — в git его нет
```

Дальше — один из двух путей.

**Ubuntu 22.04/24.04, всё сразу:**

```bash
sudo bash deploy/install-bds.sh         # пакеты, пользователь bedrock, BDS, systemd, firewall
```

**Всё остальное (EC2 / Amazon Linux / без root):** распакуй BDS в `ROOT/server`, положи
`config/server.properties` и сделай два линка:

```bash
export ROOT=$HOME/bds
mkdir -p "$ROOT"/{server,logs,packs,backups,keys}
curl -fL --http1.1 -o /tmp/bds.zip https://www.minecraft.net/bedrockdedicatedserver/bin-linux/bedrock-server-1.26.60.6.zip
unzip -q -o /tmp/bds.zip -d "$ROOT/server" && chmod 0755 "$ROOT/server/bedrock_server"
cp config/server.properties "$ROOT/server/server.properties"
ln -sfn "$ROOT/packs/behavior_packs" "$ROOT/server/behavior_packs"
ln -sfn "$ROOT/packs/resource_packs" "$ROOT/server/resource_packs"
```

`--http1.1` обязателен: `www.minecraft.net` на HTTP/2 рвёт отдачу архива с `curl: (92) …
INTERNAL_ERROR`, и без флага получаешь пустой каталог и `./bedrock_server: No such file`.

## 2. Укладка паков и первый запуск

```bash
bash deploy/deploy-packs.sh             # скопирует паки и скажет «мир ещё не создан»
```

Первый запуск создаёт мир — из каталога сервера, в `tmux` или `screen`:

```bash
cd "$ROOT/server" && CONSOLE_FIFO="$ROOT/.console.fifo" bash ~/swipecraft/deploy/run-bds.sh \
  2>&1 | tee -a "$ROOT/logs/console.log"
```

Дождись `Server started.` и выполни инициализацию + повторную укладку:

```bash
cd ~/swipecraft
ROOT="$ROOT" CONSOLE_FIFO="$ROOT/.console.fifo" bash deploy/init-server.sh   # идентичность + геймрулы
RESTART=0 bash deploy/deploy-packs.sh                                        # привяжет паки к миру
bash deploy/healthcheck.sh                                                   # «пак … привязан к миру» = PASS
```

Сервер перечитывает `world_*_packs.json` только на старте: после первой привязки — рестарт
(см. §4).

## 3. Проверка, что игрока пустит

| Шаг | Команда | OK, если |
|---|---|---|
| Процесс жив | `bash deploy/healthcheck.sh` | `процесс pid=…, RSS=…` |
| Скрипты работают | там же | `Server started.` и нет `script` в ошибках |
| Порт снаружи | `bash deploy/check-ports.sh --remote <публичный_IP>` с **другой** машины | отвечено по TCP 19132 и UDP |
| Игрок | Bedrock Edition → Add Server → адрес машины | список серверов показывает мир |

На EC2 порт надо ещё впустить в security group: **TCP 19132** и **UDP 19132–19250** —
`deploy/firewall.sh` открывает их только внутри машины.

Логи: `$ROOT/logs/console.log` — stdout сервера и скриптов (сюда же пишет `script-watchdog`),
`$ROOT/logs/deploy.log` — что делали скрипты деплоя, `$ROOT/server/log.txt` — собственный лог
BDS, `$ROOT/backups/` — архивы миров. Ротация — `deploy/logrotate-swipecraft` (14 файлов,
`copytruncate`). Если клиент подключается и сразу вылетает — смотри §6.

## 4. Повседневные операции

```bash
# обновить паки после изменения кода (root не нужен, если файлы твои)
cd ~/swipecraft && git pull && npm run build && RESTART=1 bash deploy/deploy-packs.sh

# только перезапустить
bash deploy/stop-bds.sh && (cd "$ROOT/server" && CONSOLE_FIFO="$ROOT/.console.fifo" bash ~/swipecraft/deploy/run-bds.sh)
# либо systemctl restart swipecraft.service

# бэкап мира (тот же, что крутится по таймеру)
bash deploy/backup.sh                    # в $ROOT/backups/daily, глубина — BACKUP_KEEP_DAILY / BACKUP_KEEP_WEEKLY

# откат на бэкап: сначала посмотри, что есть, затем — архив полным путём
ls -1t "$ROOT"/backups/daily/*.tar.gz | head
sudo ASSUME_YES=1 bash deploy/restore.sh "$(ls -1t "$ROOT"/backups/daily/*.tar.gz | head -1)"

# обновить сам BDS (server.properties и мир сохраняются)
sudo BDS_VERSION=1.26.61.1 bash deploy/update-bds.sh

# вайп сезона: мир в архив, чистый мир, мета-состояние обнулено
sudo CONFIRM=WIPE bash deploy/season-wipe.sh --confirm
```

Кто требует root, а кто нет — чтобы не гадать:

| Скрипт | root | systemd |
|---|---|---|
| `deploy-packs.sh` | нет (без root пропустит `chown` с подсказкой) | нет (`RESTART=1` сработает только при юните) |
| `healthcheck.sh`, `check-ports.sh`, `run-bds.sh`, `stop-bds.sh`, `init-server.sh`, `backup.sh` | нет | нет |
| `install-bds.sh`, `firewall.sh`, `restore.sh`, `update-bds.sh`, `season-wipe.sh` | **да** | `restore`/`update`/`wipe` — да |

Последние три требуют юнит намеренно: остановка и запуск должны быть атомарными, а не
«скопировали файлы на живой мир». При ручном запуске скрипт об этом скажет прямо — останови
сервер сам (`stop-bds.sh`), выполни скрипт, запусти снова.

## 5. Горячие тумблеры (без рестарта)

Все механики завязаны на `EcoTunables` и `MOD_TOGGLES` — стоп-кран каждого мода и тумблер
настраиваются на лету, `npm run build` для этого не нужен: правь `src/config/index.ts` и
укладывай паки (`RESTART=1 bash deploy/deploy-packs.sh`) либо меняй значения через
админ-команды. Порядок, если что-то «лагает»: выключить мод → посмотреть `script.log` →
включить обратно.

## 6. Типовые отказы

| Симптом | Причина | Что делать |
|---|---|---|
| `chown: invalid user: 'bedrock:bedrock'` | скрипты старой версии | `git pull`: теперь владелец берётся из установки |
| `[packs] нет собранного …/main.js` | не собран бандл | `npm ci && npm run build` |
| `./bedrock_server: No such file or directory` | BDS не распакован (или упало скачивание) | §1, с `--http1.1`; `ls -lh /tmp/bds.zip` |
| `не нашёл установку сервера: ни в ROOT=…` | сервер не запущен и `ROOT` не указан | `ROOT=/путь bash deploy/deploy-packs.sh` |
| `[packs][warn] я не root — права не меняю` | запуск от своего пользователя | не ошибка, если сервер работает от того же пользователя |
| паки лежат в `ROOT/packs`, но в игре их нет | мир не привязан | повтори `deploy/deploy-packs.sh` после первого старта, потом рестарт |
| мир создан, а паков в `world_*_packs.json` нет | `ROOT`/путь к миру неверный | проверь `level-name` в `ROOT/server/server.properties` и `ls "$ROOT/server/worlds"` |
| игрок коннектится и вылетает | порты сессий | UDP 19132–19250, `server-udp-ports` в `server.properties` |
| лаги при онлайне | `sysctl` не применён | `sudo cp deploy/sysctl-nethernet.conf /etc/sysctl.d/ && sudo sysctl --system` |
| `curl: (92)` | HTTP/2 к minecraft.net | флаг `--http1.1` |
| `dnf` ругается на conflict | `curl`/`libcurl` против `-minimal` в AL2023 | не ставь их: `sudo dnf -y install unzip rsync procps-ng iproute logrotate nftables` |

## 7. Куда смотреть дальше

- `docs/DEPLOY.md` — установка, порты, systemd, firewall, диагностика входа.
- `docs/HOSTING.md` — сколько нужно железа на 50–70 онлайна.
- `docs/SERVER-PROPERTIES.md` — каждый ключ `server.properties` с обоснованием.
- `docs/ARCHITECTURE.md`, `docs/META.md`, `docs/WORLD-MODS.md`, `docs/EVENTS.md` — как что работает.
- `docs/QA-SOAK.md` — как гонять стаб/soak перед выкаткой.
- `docs/INTERNALS.md` — что стояло за комментариями в коде.
