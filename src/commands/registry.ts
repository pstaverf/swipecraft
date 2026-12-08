import {
  CommandPermissionLevel,
  CustomCommandOrigin,
  CustomCommandParamType,
  CustomCommandResult,
  CustomCommandStatus,
  Player,
  StartupEvent,
} from "@minecraft/server";
import { t } from "../kernel/i18n";
import { CONFIG } from "../config";
import { log } from "../kernel/logger";
import { acRuntimeSummary, chan, rac } from "../security/anticheat";
import { audit } from "../security/audit";
import { rt } from "../world/rtp";
import {
  cpq,
  clsq,
  collectQuarry,
  crtq,
  lq,
  quarryAdminLines,
  ql,
  quarrySummary,
  rq,
  teleportToQuarry,
} from "../world/quarry";
import { checkSpawnIntegrity, spawnBlueprint, spl, spawnStatus, ssl, startSpawnBuild, ssp } from "../world/spawnbuild";
import { sendPaged } from "../ui/common";
import { oap } from "../ui/admin";
import { oq, ot } from "../ui/world";
import { tti, forgeTotem, revokeTotem, thl, tl, totemRows, totemSummary } from "../world/totems";
import type { TotemTierId } from "../types/domain";
import { isAdmin, openMenu } from "../ui/menu";
import { ow } from "../ui/economy";
import { om2 } from "../ui/market";
import { pncs } from "../ui/cases";
import { oc3 } from "../ui/clans";
import { pnpr } from "../ui/progress";
import { od } from "../ui/donations";
import { oc, pnrf } from "../ui/referrals";
import { hudProbe, hudSidebarRows, hsl, refreshHudSidebar, setHudBar } from "../ui/hud";
import { grantRank, rnkl, rankProbe, rs2, rollRanks } from "../meta/ranks";
import { mtdm, mcp, mf, mrc, msl, mtl } from "../meta/index";
import { vnt, vntn, even, iei, nxtv, strt, stpv } from "../events/manager";
import { frmt } from "../kernel/util";

type hndl = (player: Player, args: string[]) => Promise<string> | string;

const orig = (rgn: CustomCommandOrigin): Player | undefined => {
  const entity = rgn.sourceEntity;
  return entity instanceof Player ? entity : undefined;
};

const COMMAND_LIMIT = 900;

const clip = (message: string): string => {
  const text = String(message ?? "");
  if (text.length <= COMMAND_LIMIT) return text;
  const head = text.slice(0, COMMAND_LIMIT - 40);
  const cut = head.lastIndexOf("\n");
  const kept = cut > 0 ? head.slice(0, cut) : head;
  const dropped = text.slice(kept.length + 1).split("\n").filter((line) => line.length > 0).length;
  return `${kept}\n… ещё ${dropped} стр. — полный отчёт в форме`;
};

const toar = (rest: unknown[]): string[] =>
  rest
    .filter((value) => value !== undefined && value !== null)
    .map((value) => String(value))
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);

const register = (
  event: StartupEvent,
  name: string,
  description: string,
  level: CommandPermissionLevel,
  handler: hndl,
): void => {
  event.customCommandRegistry.registerCommand(
    {
      name,
      description,
      permissionLevel: level,
      cheatsRequired: false,
      optionalParameters: [
        { name: "first", type: CustomCommandParamType.String },
        { name: "second", type: CustomCommandParamType.String },
        { name: "third", type: CustomCommandParamType.String },
      ],
    },
    (rgn, ...rest): CustomCommandResult => {
      const player = orig(rgn);
      if (!player) return { status: CustomCommandStatus.Failure, message: "только для игрока" };
      const args = toar(rest);
      try {
        const result = handler(player, args);
        if (typeof result === "string") {
          return { status: CustomCommandStatus.Success, message: clip(result) };
        }
                                void result
          .then((message: string) => {
                                    if (message.length > 0) sendPaged(player, message.split("\n"));
          })
          .catch((error: unknown) => log.error(`command:${name}`, String(error)));
        return { status: CustomCommandStatus.Success, message: "" };
      } catch (error) {
        log.error(`command:${name}`, String(error));
        return { status: CustomCommandStatus.Failure, message: "ошибка выполнения" };
      }
    },
  );
};

export const rc = (event: StartupEvent): void => {
  register(event, "sw:menu", "Открыть меню Swipecraft", CommandPermissionLevel.Any, async (player) => {
    await openMenu(player);
    return "";
  });

  register(event, "sw:rtp", "Случайная телепортация", CommandPermissionLevel.Any, (player) => {
    const result = rt(player);
    return result.message;
  });

  register(event, "sw:quarry", "Авто-шахта: ui | status | start | collect | close | go | list | release <id>", CommandPermissionLevel.Any, (player, args) => {
    const sub = args[0] ?? "status";
    if (sub === "ui") {
            void oq(player);
      return t(player, "quarry.title");
    }
    const say = (value: { ok: boolean; key: string; params?: Record<string, string | number> }): string =>
      `${value.ok ? "✓" : "✗"} ${t(player, value.key, value.params)}`;
    if (sub === "start") return say(crtq(player));
    if (sub === "collect") return say(collectQuarry(player));
    if (sub === "close") return say(clsq(player));
    if (sub === "go") return say(teleportToQuarry(player));
    if (sub === "list" || sub === "release") {
      if (!isAdmin(player)) return t(player, "admin.noPermission");
      if (sub === "list") return quarryAdminLines().join("\n") || t(player, "admin.quarry.none");
      const id = args[1];
      if (!id) return `${t(player, "quarry.err.id", { id: "—" })}\n${lq().map((clm) => clm.id).join(", ")}`;
      return say(rq(player.name, id));
    }
    const lines = ql(player);
    const check = cpq(player);
    const summ = quarrySummary();
    return [...lines, check.ok ? t(player, "quarry.ready", check.params) : `✗ ${t(player, check.key, check.params)}`, `карьеров на сервере: ${summ.claims}/${CONFIG.quarry.maxClaims}, ${summ.enabled ? "копают" : "стоп-кран"}`]
      .join("\n");
  });

  register(event, "sw:totem", "Зачарованные тотемы: ui | status | forge <tier> | info | revoke <серия>", CommandPermissionLevel.Any, (player, args) => {
    const sub = args[0] ?? "status";
    if (sub === "ui") {
            void ot(player);
      return t(player, "totem.title");
    }
    const say = (value: { ok: boolean; key: string; params?: Record<string, string | number> }): string =>
      `${value.ok ? "✓" : "✗"} ${t(player, value.key, value.params)}`;
    if (sub === "forge") {
      const tier = String(args[1] ?? "whisper") as TotemTierId;
      if (!tti.includes(tier)) return `✗ ${t(player, "totem.err.tier")} (${tti.join(" | ")})`;
      return say(forgeTotem(player, tier));
    }
    if (sub === "info") return thl(player).join("\n");
    if (sub === "revoke") {
      if (!isAdmin(player)) return t(player, "admin.noPermission");
      const serial = args[1];
      if (!serial) return `${t(player, "totem.err.serial", { serial: "—" })}\n${totemRows().map((row) => row.serial).join(", ")}`;
      return say(revokeTotem(player.name, serial));
    }
    const summ = totemSummary();
    return [...tl(player), `тотемов в реестре: ${summ.rows} (живых ${summ.live}), ${summ.enabled ? "включены" : "стоп-кран"}`]
      .join("\n");
  });

  register(event, "sw:hud", "Таблица статуса: on | off | status", CommandPermissionLevel.Any, (player, args) => {
    const sub = args[0] ?? "status";
    if (sub === "on" || sub === "off") {
      const state = setHudBar(player, sub === "on");
      return `${state.key === "hud.bar.gated" ? "⚠ " : ""}${t(player, state.key, state.params)}`;
    }
    if (sub === "rows") return hudSidebarRows().map((row) => `${row.label} — ${row.score}`).join("\n");
    if (sub === "sidebar") {
      refreshHudSidebar();
      const probe = hudProbe();
      return `сайдбар: ${probe.sidebarWrites} перерисовок, битость: ${probe.broken.length > 0 ? probe.broken : "нет"}`;
    }
    return [...hsl(player), t(player, "hud.tip")].join("\n");
  });

  register(event, "sw:rank", "Ранги: info | roll | give <id> (админ)", CommandPermissionLevel.Any, (player, args) => {
    const sub = args[0] ?? "info";
    if (sub === "roll") {
      const count = Number(args[1] ?? "1");
      const result = rollRanks(player, Number.isFinite(count) ? count : 1);
      const lines = [t(player, result.key, result.params), ...(result.lines ?? [])];
      return lines.join("\n");
    }
    if (sub === "give") {
      if (!isAdmin(player)) return t(player, "admin.noPermission");
      const id = args[1] ?? "";
      const result = grantRank(player, id, { actor: `команда/${player.name}` });
      return `${result.ok ? "✓" : "✗"} ${t(player, result.key, result.params)}`;
    }
    const probe = rankProbe(player);
    return [...rs2(player), ...rnkl(player), `id: ${probe.best || "—"}, tag: ${probe.tag.length > 0 ? probe.tag.trim() : "—"}`]
      .join("\n");
  });

  register(event, "sw:spawn", "Спавн: status | preview | build | repair | check | point", CommandPermissionLevel.GameDirectors, (player, args) => {
    if (!isAdmin(player)) return t(player, "admin.noPermission");
    const sub = args[0] ?? "status";
    if (sub === "preview") return spl().join("\n");
    if (sub === "build" || sub === "repair") {
      const value = startSpawnBuild(player.name, sub === "build" ? "build" : "repair", { sweep: sub !== "build" });
      return `${value.ok ? "✓" : "✗"} ${t(player, value.key, value.params)}`;
    }
    if (sub === "check") {
      const check = checkSpawnIntegrity(true);
      return [...ssl(player), `проверено ячеек: ${check.checked}, расхождений: ${check.missing}`].join("\n");
    }
    if (sub === "point") {
      ssp();
      return t(player, "spawn.point.set", { x: CONFIG.lobby.x, y: CONFIG.lobby.y, z: CONFIG.lobby.z });
    }
    return [...ssl(player), `ячеек в blueprint: ${spawnBlueprint().length}, за проход ≤ ${CONFIG.spawn.blocksPerRun}`, t(player, "spawn.altar")].join("\n");
  });

  register(event, "sw:admin", "Админ-панель", CommandPermissionLevel.GameDirectors, async (player) => {
    if (!isAdmin(player)) return t(player, "admin.noPermission");
    await oap(player);
    return "";
  });

  register(event, "sw:eco", "Кошелёк, переводы, квесты", CommandPermissionLevel.Any, async (player) => {
    await ow(player);
    return "";
  });

  register(event, "sw:market", "Рынок игроков", CommandPermissionLevel.Any, async (player) => {
    await om2(player);
    return "";
  });

  register(event, "sw:case", "Кейсы и шансы", CommandPermissionLevel.Any, async (player) => {
    await pncs(player);
    return "";
  });

  register(event, "sw:clan", "Клан: состав, казна, войны", CommandPermissionLevel.Any, async (player) => {
    await oc3(player);
    return "";
  });

  register(event, "sw:quest", "Ежедневки и квесты", CommandPermissionLevel.Any, async (player) => {
    await pnpr(player);
    return "";
  });

  register(event, "sw:don", "Донат: каталог и заявка", CommandPermissionLevel.Any, async (player) => {
    await od(player);
    return "";
  });

  register(event, "sw:shop", "Косметика: каталог, покупка за ₡, экипировка", CommandPermissionLevel.Any, async (player) => {
    await oc(player);
    return "";
  });

  register(event, "sw:ref", "Приглашения: мой код и ввод кода", CommandPermissionLevel.Any, async (player) => {
    await pnrf(player);
    return "";
  });

  register(event, "sw:meta", "Мета-слой: status | flush | tx | set <параметр> <число> | reset", CommandPermissionLevel.GameDirectors, (player, args) => {
    if (!isAdmin(player)) return t(player, "admin.noPermission");
    const sub = args[0] ?? "status";
    if (sub === "status") return msl().join("\n");
    if (sub === "flush") {
      mf();
      audit(player.name, "meta-flush", "meta", "принудительное сохранение");
      return "сохранено";
    }
    if (sub === "tx") return mtl(12).join("\n");
    if (sub === "info") return mtdm().join("\n");
    if (sub === "reset") {
      audit(player.name, "meta-reset", "eco", "сброс конфига экономики");
      return mrc();
    }
    if (sub === "set") {
      const path = args[1];
      const value = args[2];
      if (!path || value === undefined) return "использование: /sw:meta set transferFeePercent 5";
      const result = mcp(path, value);
      return result.message;
    }
    return "подкоманды: status, info, tx, flush, set, reset";
  });

  register(event, "sw:ac", "Античит: show | set <путь> <значение> | reset", CommandPermissionLevel.GameDirectors, (player, args) => {
    if (!isAdmin(player)) return t(player, "admin.noPermission");
    const sub = args[0] ?? "show";
    if (sub === "show") return acRuntimeSummary().join("\n");
    if (sub === "reset") {
      rac();
      audit(player.name, "ac-reset", "config", "сброс к дефолту");
      return "конфиг античита сброшен";
    }
    if (sub === "set") {
      const path = args[1];
      const value = args[2];
      if (!path || value === undefined) return "использование: /sw:ac set detectors.reach.weight 15";
      return chan(path, value).message;
    }
    return "подкоманды: show, set, reset";
  });

  register(event, "sw:event", "Ивенты: status | next | list | start <id> | stop", CommandPermissionLevel.GameDirectors, (player, args) => {
    if (!isAdmin(player)) return t(player, "admin.noPermission");
    const sub = args[0] ?? "status";
    if (sub === "status") return even().join("\n");
    if (sub === "next") {
      const next = nxtv();
      return `Следующий: ${vntn(next.id)} через ${frmt(next.at - Date.now())}`;
    }
    if (sub === "list") return vnt.map((id) => `${id} — ${vntn(id)}`).join("\n");
    if (sub === "stop") return stpv(player.name);
    if (sub === "start") {
      const id = args[1];
      if (!id || !iei(id)) return `укажи id: ${vnt.join(", ")}`;
      return strt(id, true, player.name);
    }
    return "подкоманды: status, next, list, start <id>, stop";
  });

  log.info(
    "commands",
    "зарегистрированы sw:menu, sw:rtp, sw:admin, sw:ac, sw:event, sw:eco, sw:market, sw:case, sw:clan, sw:quest, sw:don, sw:shop, sw:ref, sw:meta",
  );
};
