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
import { conf3 } from "../config";
import { log } from "../kernel/logger";
import { acRuntimeSummary, cap2, rac } from "../security/anticheat";
import { audit } from "../security/audit";
import { rt } from "../world/rtp";
import {
  cpq,
  cq4,
  cq2,
  cq3,
  lq,
  qal,
  ql,
  quarrySummary,
  rq,
  ttq,
} from "../world/quarry";
import { checkSpawnIntegrity, spawnBlueprint, spl, spawnStatus, ssl, startSpawnBuild, ssp } from "../world/spawnbuild";
import { sendPaged } from "../ui/common";
import { oap } from "../ui/admin";
import { oq, ot } from "../ui/world";
import { tti, ft2, revokeTotem, thl, tl, totemRows, totemSummary } from "../world/totems";
import type { tti2 } from "../types/domain";
import { ia3, om4 } from "../ui/menu";
import { ow } from "../ui/economy";
import { om3 } from "../ui/market";
import { oc5 } from "../ui/cases";
import { oc7 } from "../ui/clans";
import { op2 } from "../ui/progress";
import { od } from "../ui/donations";
import { oc, or2 } from "../ui/referrals";
import { hudProbe, hudSidebarRows, hsl, refreshHudSidebar, setHudBar } from "../ui/hud";
import { grantRank, rl6, rankProbe, rs4, rollRanks } from "../meta/ranks";
import { mal2, mcp, mf, mrc, msl, mtl } from "../meta/index";
import { ei2, en4, es4, iei, ne2, se3, se4 } from "../events/manager";
import { fd2 } from "../kernel/util";

type hand2 = (player: Player, args: string[]) => Promise<string> | string;

const op3 = (orig: CustomCommandOrigin): Player | undefined => {
  const entity = orig.sourceEntity;
  return entity instanceof Player ? entity : undefined;
};

const cl3 = 900;

const clip = (message: string): string => {
  const text = String(message ?? "");
  if (text.length <= cl3) return text;
  const head = text.slice(0, cl3 - 40);
  const cut = head.lastIndexOf("\n");
  const kept = cut > 0 ? head.slice(0, cut) : head;
  const drop2 = text.slice(kept.length + 1).split("\n").filter((line) => line.length > 0).length;
  return `${kept}\n… ещё ${drop2} стр. — полный отчёт в форме`;
};

const ta2 = (rest: unknown[]): string[] =>
  rest
    .filter((value) => value !== undefined && value !== null)
    .map((value) => String(value))
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);

const regi = (
  event: StartupEvent,
  name: string,
  description: string,
  level: CommandPermissionLevel,
  handler: hand2,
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
    (orig, ...rest): CustomCommandResult => {
      const player = op3(orig);
      if (!player) return { status: CustomCommandStatus.Failure, message: "только для игрока" };
      const args = ta2(rest);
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
  regi(event, "sw:menu", "Открыть меню Swipecraft", CommandPermissionLevel.Any, async (player) => {
    await om4(player);
    return "";
  });

  regi(event, "sw:rtp", "Случайная телепортация", CommandPermissionLevel.Any, (player) => {
    const result = rt(player);
    return result.message;
  });

  regi(event, "sw:quarry", "Авто-шахта: ui | status | start | collect | close | go | list | release <id>", CommandPermissionLevel.Any, (player, args) => {
    const sub = args[0] ?? "status";
    if (sub === "ui") {
            void oq(player);
      return t(player, "quarry.title");
    }
    const say = (value: { ok: boolean; key: string; params?: Record<string, string | number> }): string =>
      `${value.ok ? "✓" : "✗"} ${t(player, value.key, value.params)}`;
    if (sub === "start") return say(cq3(player));
    if (sub === "collect") return say(cq2(player));
    if (sub === "close") return say(cq4(player));
    if (sub === "go") return say(ttq(player));
    if (sub === "list" || sub === "release") {
      if (!ia3(player)) return t(player, "admin.noPermission");
      if (sub === "list") return qal().join("\n") || t(player, "admin.quarry.none");
      const id = args[1];
      if (!id) return `${t(player, "quarry.err.id", { id: "—" })}\n${lq().map((clai2) => clai2.id).join(", ")}`;
      return say(rq(player.name, id));
    }
    const lines = ql(player);
    const chec = cpq(player);
    const summ = quarrySummary();
    return [...lines, chec.ok ? t(player, "quarry.ready", chec.params) : `✗ ${t(player, chec.key, chec.params)}`, `карьеров на сервере: ${summ.claims}/${conf3.quarry.maxClaims}, ${summ.enabled ? "копают" : "стоп-кран"}`]
      .join("\n");
  });

  regi(event, "sw:totem", "Зачарованные тотемы: ui | status | forge <tier> | info | revoke <серия>", CommandPermissionLevel.Any, (player, args) => {
    const sub = args[0] ?? "status";
    if (sub === "ui") {
            void ot(player);
      return t(player, "totem.title");
    }
    const say = (value: { ok: boolean; key: string; params?: Record<string, string | number> }): string =>
      `${value.ok ? "✓" : "✗"} ${t(player, value.key, value.params)}`;
    if (sub === "forge") {
      const tier = String(args[1] ?? "whisper") as tti2;
      if (!tti.includes(tier)) return `✗ ${t(player, "totem.err.tier")} (${tti.join(" | ")})`;
      return say(ft2(player, tier));
    }
    if (sub === "info") return thl(player).join("\n");
    if (sub === "revoke") {
      if (!ia3(player)) return t(player, "admin.noPermission");
      const serial = args[1];
      if (!serial) return `${t(player, "totem.err.serial", { serial: "—" })}\n${totemRows().map((row) => row.serial).join(", ")}`;
      return say(revokeTotem(player.name, serial));
    }
    const summ = totemSummary();
    return [...tl(player), `тотемов в реестре: ${summ.rows} (живых ${summ.live}), ${summ.enabled ? "включены" : "стоп-кран"}`]
      .join("\n");
  });

  regi(event, "sw:hud", "Таблица статуса: on | off | status", CommandPermissionLevel.Any, (player, args) => {
    const sub = args[0] ?? "status";
    if (sub === "on" || sub === "off") {
      const state = setHudBar(player, sub === "on");
      return `${state.key === "hud.bar.gated" ? "⚠ " : ""}${t(player, state.key, state.params)}`;
    }
    if (sub === "rows") return hudSidebarRows().map((row) => `${row.label} — ${row.score}`).join("\n");
    if (sub === "sidebar") {
      refreshHudSidebar();
      const prob = hudProbe();
      return `сайдбар: ${prob.sidebarWrites} перерисовок, битость: ${prob.broken.length > 0 ? prob.broken : "нет"}`;
    }
    return [...hsl(player), t(player, "hud.tip")].join("\n");
  });

  regi(event, "sw:rank", "Ранги: info | roll | give <id> (админ)", CommandPermissionLevel.Any, (player, args) => {
    const sub = args[0] ?? "info";
    if (sub === "roll") {
      const count = Number(args[1] ?? "1");
      const result = rollRanks(player, Number.isFinite(count) ? count : 1);
      const lines = [t(player, result.key, result.params), ...(result.lines ?? [])];
      return lines.join("\n");
    }
    if (sub === "give") {
      if (!ia3(player)) return t(player, "admin.noPermission");
      const id = args[1] ?? "";
      const result = grantRank(player, id, { actor: `команда/${player.name}` });
      return `${result.ok ? "✓" : "✗"} ${t(player, result.key, result.params)}`;
    }
    const prob = rankProbe(player);
    return [...rs4(player), ...rl6(player), `id: ${prob.best || "—"}, tag: ${prob.tag.length > 0 ? prob.tag.trim() : "—"}`]
      .join("\n");
  });

  regi(event, "sw:spawn", "Спавн: status | preview | build | repair | check | point", CommandPermissionLevel.GameDirectors, (player, args) => {
    if (!ia3(player)) return t(player, "admin.noPermission");
    const sub = args[0] ?? "status";
    if (sub === "preview") return spl().join("\n");
    if (sub === "build" || sub === "repair") {
      const value = startSpawnBuild(player.name, sub === "build" ? "build" : "repair", { sweep: sub !== "build" });
      return `${value.ok ? "✓" : "✗"} ${t(player, value.key, value.params)}`;
    }
    if (sub === "check") {
      const chec = checkSpawnIntegrity(true);
      return [...ssl(player), `проверено ячеек: ${chec.checked}, расхождений: ${chec.missing}`].join("\n");
    }
    if (sub === "point") {
      ssp();
      return t(player, "spawn.point.set", { x: conf3.lobby.x, y: conf3.lobby.y, z: conf3.lobby.z });
    }
    return [...ssl(player), `ячеек в blueprint: ${spawnBlueprint().length}, за проход ≤ ${conf3.spawn.blocksPerRun}`, t(player, "spawn.altar")].join("\n");
  });

  regi(event, "sw:admin", "Админ-панель", CommandPermissionLevel.GameDirectors, async (player) => {
    if (!ia3(player)) return t(player, "admin.noPermission");
    await oap(player);
    return "";
  });

  regi(event, "sw:eco", "Кошелёк, переводы, квесты", CommandPermissionLevel.Any, async (player) => {
    await ow(player);
    return "";
  });

  regi(event, "sw:market", "Рынок игроков", CommandPermissionLevel.Any, async (player) => {
    await om3(player);
    return "";
  });

  regi(event, "sw:case", "Кейсы и шансы", CommandPermissionLevel.Any, async (player) => {
    await oc5(player);
    return "";
  });

  regi(event, "sw:clan", "Клан: состав, казна, войны", CommandPermissionLevel.Any, async (player) => {
    await oc7(player);
    return "";
  });

  regi(event, "sw:quest", "Ежедневки и квесты", CommandPermissionLevel.Any, async (player) => {
    await op2(player);
    return "";
  });

  regi(event, "sw:don", "Донат: каталог и заявка", CommandPermissionLevel.Any, async (player) => {
    await od(player);
    return "";
  });

  regi(event, "sw:shop", "Косметика: каталог, покупка за ₡, экипировка", CommandPermissionLevel.Any, async (player) => {
    await oc(player);
    return "";
  });

  regi(event, "sw:ref", "Приглашения: мой код и ввод кода", CommandPermissionLevel.Any, async (player) => {
    await or2(player);
    return "";
  });

  regi(event, "sw:meta", "Мета-слой: status | flush | tx | set <параметр> <число> | reset", CommandPermissionLevel.GameDirectors, (player, args) => {
    if (!ia3(player)) return t(player, "admin.noPermission");
    const sub = args[0] ?? "status";
    if (sub === "status") return msl().join("\n");
    if (sub === "flush") {
      mf();
      audit(player.name, "meta-flush", "meta", "принудительное сохранение");
      return "сохранено";
    }
    if (sub === "tx") return mtl(12).join("\n");
    if (sub === "info") return mal2().join("\n");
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

  regi(event, "sw:ac", "Античит: show | set <путь> <значение> | reset", CommandPermissionLevel.GameDirectors, (player, args) => {
    if (!ia3(player)) return t(player, "admin.noPermission");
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
      return cap2(path, value).message;
    }
    return "подкоманды: show, set, reset";
  });

  regi(event, "sw:event", "Ивенты: status | next | list | start <id> | stop", CommandPermissionLevel.GameDirectors, (player, args) => {
    if (!ia3(player)) return t(player, "admin.noPermission");
    const sub = args[0] ?? "status";
    if (sub === "status") return es4().join("\n");
    if (sub === "next") {
      const next = ne2();
      return `Следующий: ${en4(next.id)} через ${fd2(next.at - Date.now())}`;
    }
    if (sub === "list") return ei2.map((id) => `${id} — ${en4(id)}`).join("\n");
    if (sub === "stop") return se4(player.name);
    if (sub === "start") {
      const id = args[1];
      if (!id || !iei(id)) return `укажи id: ${ei2.join(", ")}`;
      return se3(id, true, player.name);
    }
    return "подкоманды: status, next, list, start <id>, stop";
  });

  log.info(
    "commands",
    "зарегистрированы sw:menu, sw:rtp, sw:admin, sw:ac, sw:event, sw:eco, sw:market, sw:case, sw:clan, sw:quest, sw:don, sw:shop, sw:ref, sw:meta",
  );
};
