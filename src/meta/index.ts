import { Entity, Player, world } from "@minecraft/server";
import { log } from "../kernel/logger";
import { rt2 } from "../kernel/ticker";
import { audit, na } from "../security/audit";
import { gg } from "../security/anticheat";
import { fb, lb4, mc4, br, pb } from "./balances";
import { case2, dona, lead, mark2, mt3 } from "./config";
import { cep, es6, fe, ie, rec, tr8, us } from "./economy";
import { cef, fm, lm, ms3, sm3 } from "./market";
import { csl, fc5, lc3, rcl } from "./cases";
import { ccs, fc6, lc4, onPvpKill, pc4, sw, sr2, sm4, co8 } from "./clans";
import { agg, fd, ld2, qos, qt2, rnt, ts2, unqu } from "./donations";
import { fp2, io3, lp, rd3, rk, rmk, ro2, sct, sd, utr } from "./progress";
import { fc, aj, lc } from "./cosmetics";
import { rankReport, syncRankTags, srtf } from "./ranks";
import { co9, fr, lr2, rr, rs3 } from "./referrals";
import { dl2, gr2 } from "./donations";
import "./messages";

let init = false;

const ss11 = (scope: string, fn: () => void): void => {
  try {
    fn();
  } catch (error) {
    log.error(scope, String(error));
  }
};

const os6 = (player: Player): void => {
  ss11("meta:spawn", () => {
    agg(player);
    co9(player);
        ss11("meta:ranks", () => srtf(player));
    rnt(player);
    aj(player);
    utr(player);
    const doc = co8(player.id);
    if (doc) sct(player.id, doc.name);
    const retu = cef(player);
    if (retu > 0) player.sendMessage(`рынок: вернули просроченные объявления (${retu})`);
  });
  ss11("meta:queue", () => {
    qt2();
  });
};

const od2 = (dead: Entity, killer: Player | undefined): void => {
  if (dead instanceof Player) {
    rd3(dead);
    if (killer && killer.id !== dead.id) {
      rk(killer, dead);
      ss11("clans:war", async () => {
        const { onPvpKill } = await import("./clans");
        onPvpKill(killer, dead);
      });
    }
    return;
  }
  if (killer) rmk(killer);
};

const fa3 = (): void => {
  fb();
  fe();
  fm();
  fc5();
  fc6();
  fp2();
  fd();
  fc();
  fr();
};

export const im = (): void => {
  if (init) return;
  init = true;
  const reco = lb4();
  ie();
  const mr4 = lm();
  lc3();
  ld2();
  lc();
  const refCodes = lr2();
  const clans = lc4();
  lp();
  log.info(
    "meta",
    `записей игроков: ${reco}, объявлений: ${mr4}, кланов: ${clans}, кейсов: ${Object.keys(case2).length}, кодов приглашений: ${refCodes}`,
  );

  world.afterEvents.playerSpawn.subscribe((event) => {
    if (!event.initialSpawn) return;
    os6(event.player);
    ss11("meta:queue-enter", () => {
      if (qos(event.player)) gg(event.player.id, 15_000);
    });
  });

  world.afterEvents.playerLeave.subscribe((event) => {
    ss11("meta:leave", () => {
      unqu(event.playerId);
      fb();
    });
  });

  world.afterEvents.entityDie.subscribe((event) => {
    const killer = event.damageSource.damagingEntity;
    od2(event.deadEntity, killer instanceof Player ? killer : undefined);
  });

  world.afterEvents.playerBreakBlock.subscribe((event) => {
    const typeId = event.brokenBlockPermutation.type.id;
    if (!io3(typeId)) return;
    ss11("meta:break", () => ro2(event.player, typeId, 1));
  });

  rt2("meta-unlock", 200, 4, () => {
    us();
    for (const player of world.getAllPlayers()) agg(player);
  });

  rt2("meta-flush", mt3.economyFlushTicks, 20, () => {
    fa3();
  });

  rt2("meta-market", mark2.refreshTicks, 6, () => {
    const expired = sm3();
    if (expired === 0) return;
    for (const player of world.getAllPlayers()) {
      const retu = cef(player);
      if (retu > 0) player.sendMessage(`рынок: просроченные объявления закрыты, предметы возвращены (${retu})`);
    }
  });

  rt2("meta-clans", mt3.warSettleTicks, 14, () => {
    sm4();
    sw();
    if (mc4() > 0 && Math.random() < 0.05) pc4();
  });

  rt2("meta-prune", mt3.balancesPruneTicks, 6, () => {
    const remo = pb(mt3.balancesPruneInactiveDays);
    if (remo > 0) log.info("meta", `кошельков убрано за неактивность: ${remo}`);
  });

  rt2("meta-donor", dona.trailEveryTicks, 3, () => {
    ts2();
  });

  rt2("meta-queue", mt3.queueTicks, 3, () => {
    qt2();
  });

  rt2("meta-streaks", 600, 3, () => {
    sd();
  });

      rt2("meta-ranks", 600, 2, () => {
    const chan = syncRankTags();
    if (chan > 0) log.debug("ranks", `префиксов обновлено: ${chan}`);
  });

  rt2("meta-ref", 600, 4, () => {
    rs3();
  });

  rt2("meta-leaderboard", lead.flushTicks, 6, () => {
    for (const player of world.getAllPlayers()) {
      const doc = co8(player.id);
      sct(player.id, doc?.name ?? "");
      utr(player);
    }
    fp2();
    const repo = br();
    if (repo.some((line) => line.includes("заблокирована"))) na(`[eco] ${repo[3]}`);
  });
};

export const mf = (): void => {
  fa3();
};

export const msl = (): string[] => [
  ...es6(),
  ...ms3(),
  ...br(),
  ...sr2(),
  ...gr2(),
  ...rr().slice(0, 2),
];

export const mal2 = (): string[] => [
  "эконом:",
  ...es6().slice(0, 4),
  "рынок:",
  ...ms3(),
  "кейсы:",
  ...csl().slice(0, 4),
  "кланы:",
  ...sr2().slice(0, 4),
  `кэш документов: ${ccs().docs}, грязных ${ccs().dirty}`,
  "ранги:",
  ...rankReport(),
  "донат:",
  ...gr2(),
  ...dl2().slice(0, 3),
  "приглашения:",
  ...rr().slice(0, 5),
];

export const mtl = (count: number): string[] => tr8(count);

export const mcl = (count: number): string[] => rcl(count);

export const mcp = (path: string, value: string): { ok: boolean; message: string } => {
  const result = cep(path, value);
  audit("admin", "eco-set", path, result.message);
  return result;
};

export const mrc = (): string => {
  rec();
  audit("admin", "eco-reset", "config", "значения по умолчанию");
  return "конфиг экономики сброшен";
};
