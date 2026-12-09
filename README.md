# Swipecraft

PvP-анархия для Minecraft Bedrock **26.60+** (iPhone / Android, без модов на клиенте).
Стек: Bedrock Dedicated Server 1.26.60 + TypeScript Script API (`@minecraft/server` 2.11.0, `@minecraft/server-ui` 2.3.0), поведенческий и ресурсный паки раздаются сервером.

## Статус

| Этап | Тема | Статус |
|---|---|---|
| 1 | Архитектура, выбор технологий, хостинг | готово → `docs/ARCHITECTURE.md`, `docs/HOSTING.md` |
| 2 | Установка, запуск, systemd, бэкапы, firewall, анти-лаг | готово → `docs/DEPLOY.md`, `docs/SERVER-PROPERTIES.md`, `deploy/` |
| 3 | Ядро анархии: лобби, rtp, граница, сезон, античит | готово → `docs/ANTICHEAT.md`, `docs/ANTIDUPE.md`, `src/` |
| 4 | Планировщик ивентов и 7 механик | готово → `docs/EVENTS.md`, `src/events/` |
| 5 | Экономика, рынок, кейсы, кланы, квесты, донат, UI | готово → `docs/META.md`, `src/meta/`, `src/ui/` |
| 6 | Монетизация (только косметика), рефералка, продвижение, чек-лист запуска | готово → `docs/MONETIZATION.md`, `docs/PROMOTION.md`, `docs/LAUNCH-CHECKLIST.md`, `docs/LEGAL.md` |
| 7 | Моды мира: авто-шахта (карьер) и сборщик спавна с алтарём меню | готово → `docs/WORLD-MODS.md`, `src/world/quarry.ts`, `src/world/spawnbuild.ts` |
| 8 | Моды мира: зачарованные тотемы (обряд за ₡+изумруды, спасение ценой заряда) | готово → `docs/WORLD-MODS.md` §3, `src/world/totems.ts` |
| 9 | Защита спавна (ломать нельзя никому), нарядный лобби-спавн, ранги из кейсов и таблица статуса | готово → `docs/WORLD-MODS.md` §2, `docs/META.md` §6, `src/world/spawn.ts`, `src/meta/ranks.ts`, `src/ui/hud.ts` |
| 10 | Стресс/фазз-прогон мета-слоя: мок Script API, 136 стаб-проверок, 23 проверки эмуляции игровых сессий, 23 инварианта soak | готово → `docs/QA-SOAK.md`, `tools/stability/`, `tools/sim/`, `tools/soak/` |
| 11 | Код без комментариев: объяснения вынесены в `docs/INTERNALS.md`, имена сокращены | готово → `docs/INTERNALS.md` |

## Установка

```bash
cd /opt/swipecraft-src
BDS_VERSION=1.26.60.6 bash deploy/install-bds.sh
bash deploy/check-ports.sh --remote <ПУБЛИЧНЫЙ_IP>
```

## Сборка и деплой паков

```bash
npm ci
npm run check         # tsc --noEmit по @minecraft/server 2.11.0
npm run stability     # 136 headless-проверок мета-слоя, UI, команд, модов мира и таблицы статуса на моке Script API
npm run sim           # 23 проверки эмуляции реальных игроков: сессии, гриферство, поршни/взрывы/мобы, переподключения, 400 случайных действий
npm run soak          # стресс/фазз: до 60 игроков, 23 инварианта состояния после каждого раунда (docs/QA-SOAK.md)
npm run check:deploy  # 18 проверок скриптов деплоя на временной «установке» в /tmp, без root
npm run build         # esbuild -> packs/behavior_pack/scripts/main.js
npm run pack          # .mcpack + .mcaddon для ручной проверки на клиенте
bash deploy/deploy-packs.sh   # разложить паки, привязать их к миру, при RESTART=1 перезапустить
```

## Команды в игре

```
/sw:menu                    меню (RTP, правила, статистика, язык, админ-панель)
/sw:rtp                     случайная телепортация
/sw:admin                   админ-панель (нужен тег admin)
/sw:ac show|set|reset       конфиг античита без перезапуска
/sw:event status|next|list  состояние планировщика ивентов
/sw:event start <id>        ручной запуск ивента (airdrop, bloodmoon, koth, bossraid, doubleloot, bountyhunt, lifesteal)
/sw:event stop              остановить активный ивент
/sw:eco                     кошелёк, перевод, продажа предмета, топы, квесты
/sw:market                  рынок игроков: купить / выставить / мои лоты / поиск
/sw:case                    кейсы: честные шансы, вскрытие за ₡ и за ключи
/sw:clan                    клан: состав, права, доска, дом, казна, войны, топ
/sw:quest                   ежедневная награда и квесты
/sw:don                     донат: каталог, заявка, «Мои покупки и получения»
/sw:shop                    косметика: каталог, покупка за ₡, экипировка, подарочные прокрутки
/sw:ref                     приглашения: мой код и ввод кода друга
/sw:meta status|info|tx|flush|set <параметр> <число>|reset   мета-слой из консоли
/sw:quarry ui|status|start|collect|close|go|list|release <id>  авто-шахта (карьер)
/sw:totem ui|status|forge <ступень>|info|revoke <серия>    зачарованные тотемы
/sw:spawn status|preview|build|repair|check|point              сборщик спавна (нужен тег admin)
/sw:rank info|roll [n]|give <ранг>                              лестница рангов, кейс, выдача (give — только admin)
/sw:hud on|off|status|rows|sidebar                             персональная строка статуса и общий сайдбар
```

Тег админа выдаётся в консоли сервера: `tag <ник> add admin`.

## Ключевые особенности версии 26.60

- Транспорт — только **NetherNet**: TCP `server-port` (сигналинг) + UDP-диапазон `server-udp-ports` (по порту на игрока).
- Проверка живости сервера: `curl http://IP:19132/v1/join`.
- Первый вход с телефона: Servers → Add Server → IP/19132 → «Доверять» (один раз, пока не сменится ключ `server/keys`).
- Паки подключаются к миру, клиент получает их автоматически при входе.

## Документация

- `docs/ARCHITECTURE.md` — сравнение технологий, дерево модулей, бюджеты производительности.
- `docs/INTERNALS.md` — что стояло за комментариями в коде: архив обоснований по модулям.
- `docs/HOSTING.md` — расчёт ресурсов, варианты хостинга, сетевые требования NetherNet.
- `docs/DEPLOY.md` — установка, проверка портов, бэкапы, мониторинг, диагностика входа.
- `docs/RUN.md` — инструкция по запуску: с нуля, первый старт, повседневные команды, типовые отказы.
- `docs/SERVER-PROPERTIES.md` — каждый ключ конфигурации с обоснованием.
- `docs/ANTICHEAT.md` — детекты, окна допуска, надёжность, горячая правка конфига.
- `docs/ANTIDUPE.md` — таблица векторов дюпа и что из них закрывается скриптом.
- `docs/EVENTS.md` — расписание, 7 ивентов, таблицы лута, восстановление после падения, нагрузка на тики.
- `docs/META.md` — мета-слой: как включается, где хранится, UI и команды, бюджеты задач.
- `docs/ECONOMY.md` — монеты: анти-инфляция, эмиссия, переводы, рынок, кейсы, тюнинги.
- `docs/CLANS.md` — кланы: роли, дом, казна, войны, лимиты хранилища.
- `docs/DONATE.md` — донат: тарифы, заявки, ручная выдача, косметика, споры, цель сбора, приоритетный вход.
- `docs/QA-SOAK.md` — как ищем баги без живого сервера: стаб-прогон, soak по инвариантам, правила анти-вакуума.
- `docs/MONETIZATION.md` — монетизация: что продаётся (только косметика и приоритет входа), процесс выдачи, защита от чарджбэков.
- `docs/PROMOTION.md` — продвижение: форматы коротких видео, структура сообщества, листинги Bedrock, рефералка в игре.
- `docs/WORLD-MODS.md` — моды мира: авто-шахта (что роет, чего не трогает, экономика) и сборщик спавна (blueprint, починка, алтарь меню).
- `docs/LAUNCH-CHECKLIST.md` — чек-лист: неделя до открытия, день открытия, первые 30 дней, мониторинг, бэкапы, читеры, DDoS.
- `docs/LEGAL.md` — юридический блок: правила Mojang по монетизации (с источником), ToS, возраст, что храним об игроках.

## Эксплуатация

```bash
systemctl status swipecraft            # состояние
systemctl restart swipecraft           # перезапуск
bash deploy/healthcheck.sh             # проверка здоровья
bash deploy/backup.sh                  # бэкап вручную
bash deploy/restore.sh <архив>         # восстановление
bash deploy/check-ports.sh --local     # локальная проверка портов
```
