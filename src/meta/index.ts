import { Entity, Player, world } from "@minecraft/server";
import { log } from "../kernel/logger";
import { regi } from "../kernel/ticker";
import { audit, notifyAdmins } from "../security/audit";
import { grantGrace } from "../security/anticheat";
import { fb, loadBalances, mtcn, br, pruneBalances } from "./balances";
import { css, DONATIONS, lead, MARKET, META_TASKS } from "./config";
import { cep, ecoSummary, fe, initEconomy, rec, txrp, us } from "./economy";
import { claimExpiredFor, fm, loadMarket, ms3, swee } from "./market";
import { csl, fc3, loadCases, rcl } from "./cases";
import { ccs, fc4, loadClans, onPvpKill, prun, sw, stor, sync, clnf } from "./clans";
import { agg, fd, loadDonations, queueOnSpawn, qt, refreshNameTag, trailSweep, unqu } from "./donations";
import { flus, isor, loadProgress, reco, rk, rmk, ro2, sct, sd, utr } from "./progress";
import { fc, announceJoin, loadCosmetics } from "./cosmetics";
import { rankReport, syncRankTags, srtf } from "./ranks";
import { cdf, fr, loadReferrals, rr, rewardSweep } from "./referrals";
import { disputeLines, glrp } from "./donations";
import "./messages";

let init = false;

const safeStep = (scope: string, fn: () => void): void => {
  try {
    fn();
  } catch (error) {
    log.error(scope, String(error));
  }
};

const onsp = (player: Player): void => {
  safeStep("meta:spawn", () => {
    agg(player);
    cdf(player);
        safeStep("meta:ranks", () => srtf(player));
    refreshNameTag(player);
    announceJoin(player);
    utr(player);
    const doc = clnf(player.id);
    if (doc) sct(player.id, doc.name);
    const retu = claimExpiredFor(player);
    if (retu > 0) player.sendMessage(`рынок: вернули просроченные объявления (${retu})`);
  });
  safeStep("meta:queue", () => {
    qt();
  });
};

const onde = (dead: Entity, killer: Player | undefined): void => {
  if (dead instanceof Player) {
    reco(dead);
    if (killer && killer.id !== dead.id) {
      rk(killer, dead);
      safeStep("clans:war", async () => {
        const { onPvpKill } = await import("./clans");
        onPvpKill(killer, dead);
      });
    }
    return;
  }
  if (killer) rmk(killer);
};

const fa2 = (): void => {
  fb();
  fe();
  fm();
  fc3();
  fc4();
  flus();
  fd();
  fc();
  fr();
};

export const im = (): void => {
  if (init) return;
  init = true;
  const rec2 = loadBalances();
  initEconomy();
  const mr2 = loadMarket();
  loadCases();
  loadDonations();
  loadCosmetics();
  const refCodes = loadReferrals();
  const clans = loadClans();
  loadProgress();
  log.info(
    "meta",
    `записей игроков: ${rec2}, объявлений: ${mr2}, кланов: ${clans}, кейсов: ${Object.keys(css).length}, кодов приглашений: ${refCodes}`,
  );

  world.afterEvents.playerSpawn.subscribe((event) => {
    if (!event.initialSpawn) return;
    onsp(event.player);
    safeStep("meta:queue-enter", () => {
      if (queueOnSpawn(event.player)) grantGrace(event.player.id, 15_000);
    });
  });

  world.afterEvents.playerLeave.subscribe((event) => {
    safeStep("meta:leave", () => {
      unqu(event.playerId);
      fb();
    });
  });

  world.afterEvents.entityDie.subscribe((event) => {
    const killer = event.damageSource.damagingEntity;
    onde(event.deadEntity, killer instanceof Player ? killer : undefined);
  });

  world.afterEvents.playerBreakBlock.subscribe((event) => {
    const typeId = event.brokenBlockPermutation.type.id;
    if (!isor(typeId)) return;
    safeStep("meta:break", () => ro2(event.player, typeId, 1));
  });

  regi("meta-unlock", 200, 4, () => {
    us();
    for (const player of world.getAllPlayers()) agg(player);
  });

  regi("meta-flush", META_TASKS.economyFlushTicks, 20, () => {
    fa2();
  });

  regi("meta-market", MARKET.refreshTicks, 6, () => {
    const expired = swee();
    if (expired === 0) return;
    for (const player of world.getAllPlayers()) {
      const retu = claimExpiredFor(player);
      if (retu > 0) player.sendMessage(`рынок: просроченные объявления закрыты, предметы возвращены (${retu})`);
    }
  });

  regi("meta-clans", META_TASKS.warSettleTicks, 14, () => {
    sync();
    sw();
    if (mtcn() > 0 && Math.random() < 0.05) prun();
  });

  regi("meta-prune", META_TASKS.balancesPruneTicks, 6, () => {
    const rmvd = pruneBalances(META_TASKS.balancesPruneInactiveDays);
    if (rmvd > 0) log.info("meta", `кошельков убрано за неактивность: ${rmvd}`);
  });

  regi("meta-donor", DONATIONS.trailEveryTicks, 3, () => {
    trailSweep();
  });

  regi("meta-queue", META_TASKS.queueTicks, 3, () => {
    qt();
  });

  regi("meta-streaks", 600, 3, () => {
    sd();
  });

      regi("meta-ranks", 600, 2, () => {
    const changed = syncRankTags();
    if (changed > 0) log.debug("ranks", `префиксов обновлено: ${changed}`);
  });

  regi("meta-ref", 600, 4, () => {
    rewardSweep();
  });

  regi("meta-leaderboard", lead.flushTicks, 6, () => {
    for (const player of world.getAllPlayers()) {
      const doc = clnf(player.id);
      sct(player.id, doc?.name ?? "");
      utr(player);
    }
    flus();
    const report = br();
    if (report.some((line) => line.includes("заблокирована"))) notifyAdmins(`[eco] ${report[3]}`);
  });
};

export const mf = (): void => {
  fa2();
};

export const msl = (): string[] => [
  ...ecoSummary(),
  ...ms3(),
  ...br(),
  ...stor(),
  ...glrp(),
  ...rr().slice(0, 2),
];

export const mtdm = (): string[] => [
  "эконом:",
  ...ecoSummary().slice(0, 4),
  "рынок:",
  ...ms3(),
  "кейсы:",
  ...csl().slice(0, 4),
  "кланы:",
  ...stor().slice(0, 4),
  `кэш документов: ${ccs().docs}, грязных ${ccs().dirty}`,
  "ранги:",
  ...rankReport(),
  "донат:",
  ...glrp(),
  ...disputeLines().slice(0, 3),
  "приглашения:",
  ...rr().slice(0, 5),
];

export const mtl = (count: number): string[] => txrp(count);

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
