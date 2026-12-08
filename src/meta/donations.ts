import { Player, world } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, saveWorldJson } from "../kernel/store";
import { dstn, uniqueId } from "../kernel/util";
import { audit, notifyAdmins } from "../security/audit";
import { DONATIONS, mtk, QUEUE } from "./config";
import { getTunables, grantKeys, metaOf, mintToId } from "./economy";
import { am, getMeta, markDirty, peek } from "./balances";
import { addr, applyIdentity, grantRolls, rece, stf } from "./cosmetics";
import "./messages";
import type { dg, dr, dt2 } from "../types/domain";

interface gr2 {
  t: number;
  actor: string;
  player: string;
  playerId: string;
  tier: dt2;
  days: number;
  note: string;
}

interface usag {
  month: number;
  gifts: number;
  noticeAt: number;
}

const trs: dt2[] = ["none", "bronze", "silver", "gold"];
const DAY_MS = 86_400_000;

let req2: dr[] = [];
let grants: gr2[] = [];
let usage: Record<string, usag> = {};
let dirty = false;

const wait = new Map<string, { name: string; at: number }>();

const eg = (): dg => ({ label: "", target: 0, raised: 0, deadline: 0, paidAt: 0 });

let goal: dg = eg();

export const dnrt = (): dt2[] => trs;

export const idt = (value: string): value is dt2 => (trs as string[]).includes(value);

const mont = (): number => {
  const now = new Date();
  return now.getFullYear() * 12 + now.getMonth();
};

const fo = (playerId: string): Player | undefined => {
  for (const player of world.getAllPlayers()) {
    if (player.id === playerId) return player;
  }
  return undefined;
};

export const tbi = (playerId: string): dt2 => {
  const record = peek(playerId);
  if (!record || record.donorTier === "none") return "none";
  return record.donorUntil > Date.now() ? record.donorTier : "none";
};

export const tierOf = (player: Player): dt2 => {
  const tier = tbi(player.id);
  const meta = metaOf(player);
  if (meta.donorTier !== tier) {
    meta.donorTier = tier;
    if (tier === "none") {
      meta.donorUntil = 0;
            refreshNameTag(player);
    }
    markDirty(player.id);
  }
  return tier;
};

export const ddl = (player: Player): number => {
  const meta = metaOf(player);
  if (meta.donorTier === "none" || meta.donorUntil <= Date.now()) return 0;
  return Math.max(0, Math.ceil((meta.donorUntil - Date.now()) / DAY_MS));
};

export const ti = (tier: dt2): { price: number; days: number; prefix: string; queuePriority: boolean; particles: boolean; rolls: number } => ({
  price: DONATIONS.tiers[tier].price * DONATIONS.priceMultiplierRub,
  days: DONATIONS.tiers[tier].days,
  prefix: DONATIONS.tiers[tier].prefix,
  queuePriority: DONATIONS.tiers[tier].queuePriority,
  particles: DONATIONS.tiers[tier].particles,
  rolls: DONATIONS.tiers[tier].giftRolls,
});

export const isPriorityPlayer = (player: Player): boolean => {
  const tier = tierOf(player);
  if (tier === "none") return false;
  return DONATIONS.tiers[tier].queuePriority;
};

const pers = (force = false): void => {
  if (!dirty && !force) return;
  saveWorldJson(mtk.donRequests, req2);
  saveWorldJson(mtk.donGrants, grants);
  saveWorldJson(mtk.donUsage, usage);
  saveWorldJson(mtk.donGoal, goal);
  dirty = false;
};

export const loadDonations = (): void => {
  const sr = lwj<dr[] | undefined>(mtk.donRequests, undefined);
  if (Array.isArray(sr)) {
    req2 = sr.filter((row): row is dr => !!row && typeof row.playerId === "string" && idt(String(row.tier)));
  }
  const sg = lwj<gr2[] | undefined>(mtk.donGrants, undefined);
  if (Array.isArray(sg)) {
    grants = sg.filter((row): row is gr2 => !!row && typeof row.t === "number" && idt(String(row.tier)));
  }
  const su = lwj<Record<string, usag> | undefined>(mtk.donUsage, undefined);
  if (su && typeof su === "object") {
    usage = {};
    for (const [id, row] of Object.entries(su)) {
      if (!row || typeof row !== "object") continue;
      usage[id] = { month: Number(row.month) || 0, gifts: Number((row as unknown as { gifts: number }).gifts ?? (row as unknown as { keys: number }).keys) || 0, noticeAt: Number(row.noticeAt) || 0 };
    }
  }
  const sg2 = lwj<dg | undefined>(mtk.donGoal, undefined);
  if (sg2 && typeof sg2 === "object") goal = { ...eg(), ...sg2 };
};

export const applyTier = (actor: string, playerId: string, playerName: string, tier: dt2, days: number, note: string): string => {
  const known = peek(playerId) !== undefined || fo(playerId) !== undefined;
  const meta = getMeta(playerId, playerName);
  if (tier !== "none" && meta.donBlockUntil > Date.now()) {
    audit("donate", "blocked", playerName, `${tier} ${days}д от ${actor}: спорный платёж`);
    notifyAdmins(`[donate] выдача ${playerName} заблокирована: ${meta.donBlockReason || "спорный платёж"} до ${new Date(meta.donBlockUntil).toISOString().slice(0, 10)}`);
    return `выдача заблокирована: спорный платёж до ${new Date(meta.donBlockUntil).toISOString().slice(0, 10)} (причина: ${meta.donBlockReason || "—"})`;
  }
  meta.donorTier = tier;
  meta.donorUntil = tier === "none" ? 0 : Math.max(Date.now(), meta.donorUntil) + Math.max(1, days) * DAY_MS;
  meta.updatedAt = Date.now();
  markDirty(playerId);
  grants.push({ t: Date.now(), actor, player: playerName, playerId, tier, days, note });
  if (grants.length > DONATIONS.grantsMax) grants = grants.slice(-DONATIONS.grantsMax);
  dirty = true;
  pers(true);
  audit("donate", tier === "none" ? "revoke" : "grant", playerName, `${tier} ${days}д от ${actor}${note ? ` (${note})` : ""}`);
  const online = fo(playerId);
  if (online) refreshNameTag(online);
  if (tier !== "none") {
    addRaised(Math.round((ti(tier).price * days) / DONATIONS.tiers[tier].days), actor, `заявка/выдача ${playerName}`);
    addr(playerId, meta.name, `${tier} ${days} дн.`, "donate", Math.round((ti(tier).price * days) / DONATIONS.tiers[tier].days), actor);
  }
  if (tier !== "none") autoGrantGiftById(playerId, playerName);
  if (online) {
    try {
      online.sendMessage(
        tier === "none"
          ? t(online, "don.revoked")
          : t(online, "don.thanks", { tier, until: new Date(meta.donorUntil).toISOString().slice(0, 10) }),
      );
    } catch (error) {
      log.debug("donate", `notify: ${String(error)}`);
    }
  }
  if (note.trim().length === 0 && tier !== "none" && DONATIONS.requireNote) {
    return `выдача проведена, но без комментария: укажи ID платежа в заметке (${playerName} → ${tier})`;
  }
  return known ? `готово: ${playerName} → ${tier}` : `готово: ${playerName} → ${tier} (новая запись)`;
};

export const revokeTier = (actor: string, target: Player): string => applyTier(actor, target.id, target.name, "none", 0, "отозвано админом");

export const refreshNameTag = (player: Player): void => {
  tierOf(player);
  applyIdentity(player);
};

const autoGrantGiftById = (playerId: string, playerName: string): number => {
  const tier = tbi(playerId);
  if (tier === "none") return 0;
  const rolls = DONATIONS.tiers[tier].giftRolls;
  if (rolls <= 0) return 0;
  const month = mont();
  const row = usage[playerId];
  if (row && row.month === month) return 0;
  usage[playerId] = { month, gifts: (row?.gifts ?? 0) + rolls, noticeAt: Date.now() };
  dirty = true;
  pers(true);
  const online = fo(playerId);
  const granted = grf(online, playerId, playerName, rolls, `донат ${tier} за ${new Date().toISOString().slice(0, 7)}`);
  if (online) {
    try {
      online.sendMessage(t(online, "don.gift", { rolls: granted, month: new Date().toISOString().slice(0, 7) }));
    } catch (error) {
      log.debug("donate", `gift: ${String(error)}`);
    }
  }
  audit("donate", "gift", online?.name ?? playerName, `+${granted} прокруток косметики (${tier})`);
  return granted;
};

const grf = (online: Player | undefined, playerId: string, playerName: string, rolls: number, reason: string): number => {
  if (online) return grantRolls(online, rolls, reason);
  const meta = getMeta(playerId, playerName.length > 0 ? playerName : playerId);
  if (!meta.cosmetics || typeof meta.cosmetics !== "object") return 0;
  meta.cosmetics.rolls += rolls;
  meta.updatedAt = Date.now();
  markDirty(playerId);
  return rolls;
};

export const agg = (player: Player): number => autoGrantGiftById(player.id, player.name);

export const submitRequest = (player: Player, tier: dt2, days: number, note: string): string => {
  if (tier === "none") return t(player, "don.tierNone");
  const open = req2.find((row) => row.playerId === player.id && row.status === "open");
  if (open) return t(player, "don.requestExists", { id: open.id });
  const id = uniqueId("d");
  req2.push({ id, playerId: player.id, player: player.name, tier, days, note, at: Date.now(), status: "open", by: "" });
  if (req2.length > DONATIONS.requestsMax) req2 = req2.slice(-DONATIONS.requestsMax);
  dirty = true;
  pers(true);
  audit("donate", "request", player.name, `${tier} ${days}д: ${note}`);
  notifyAdmins(`[donate] заявка #${id}: ${player.name} → ${tier} на ${days} дн. (${note})`);
  return t(player, "don.requestSubmitted", { id });
};

export const deci = (actor: string, rqst: string, appr: boolean): string => {
  const req3 = req2.find((row) => row.id === rqst);
  if (!req3) return "заявка не найдена";
  if (req3.status !== "open") return "заявка уже обработана";
  req3.status = appr ? "approved" : "rejected";
  req3.by = actor;
  dirty = true;
  pers(true);
  if (appr) applyTier(actor, req3.playerId, req3.player, req3.tier, req3.days, `заявка #${req3.id}`);
  audit("donate", appr ? "approve" : "reject", req3.player, `#${req3.id} ${req3.tier}`);
  const online = fo(req3.playerId);
  if (online) {
    try {
      online.sendMessage(
        appr
          ? t(online, "don.approved", { id: req3.id, tier: req3.tier })
          : t(online, "don.rejected", { id: req3.id }),
      );
    } catch (error) {
      log.debug("donate", `decide: ${String(error)}`);
    }
  }
  return appr ? "одобрено" : "отклонено";
};

export const pnrq = (): dr[] => req2.filter((row) => row.status === "open");

export const requ = (): string[] => {
  const rows = req2.slice(-12).reverse();
  if (rows.length === 0) return ["заявок нет"];
  return rows.map((row) => {
    const time = new Date(row.at).toISOString().slice(5, 16).replace("T", " ");
    return `${row.id} ${time} ${row.player} → ${row.tier} ${row.days}д [${row.status}]${row.by ? ` ${row.by}` : ""}`;
  });
};

export const gl = (count: number): string[] => {
  const rows = grants.slice(-count).reverse();
  if (rows.length === 0) return ["выдач не было"];
  return rows.map((row) => {
    const time = new Date(row.t).toISOString().slice(5, 16).replace("T", " ");
    return `${time} ${row.actor} → ${row.player}: ${row.tier} ${row.days}д ${row.note}`;
  });
};

export const cata = (player: Player): string[] => {
  const lines = [t(player, "don.catalog.1"), t(player, "don.catalog.2"), t(player, "don.catalog.3"), t(player, "don.rules.1"), ""];
  for (const tier of trs) {
    if (tier === "none") continue;
    const info = ti(tier);
    lines.push(
      t(player, "don.tier.line", {
        tier,
        price: info.price,
        cur: DONATIONS.currency,
        days: info.days,
        rolls: info.rolls,
        queue: t(player, info.queuePriority ? "don.queue.yes" : "don.queue.no"),
        fx: t(player, info.particles ? "don.fx.yes" : "don.fx.no"),
        prefix: info.prefix.replace(/§./g, ""),
      }),
    );
  }
  const tier = tierOf(player);
  lines.push("");
  lines.push(
    tier === "none"
      ? t(player, "don.you.none")
      : t(player, "don.you", { tier, days: ddl(player), rolls: metaOf(player).cosmetics.rolls }),
  );
  return lines;
};

export const trailSweep = (): void => {
  for (const player of world.getAllPlayers()) {
    tierOf(player);
    stf(player);
  }
};

export const queueReport = (): string[] => {
  const tun = getTunables();
  const online = world.getAllPlayers().length;
  return [
    `онлайн: ${online}, мягкий кап: ${tun.queueSoftCap}, отпускание: ${tun.queueReleaseAt}, включено: ${tun.queueEnabled}`,
    `в ожидании: ${wait.size}${wait.size > 0 ? ` (${[...wait.values()].map((row) => row.name).join(", ")})` : ""}`,
  ];
};

const wp = () => ({ x: QUEUE.waitSpot.x, y: QUEUE.waitSpot.y, z: QUEUE.waitSpot.z });

export const queueOnSpawn = (player: Player): boolean => {
  const tun = getTunables();
  if (!tun.queueEnabled) return false;
  if (isPriorityPlayer(player)) return false;
  const online = world.getAllPlayers().length;
  if (online <= tun.queueSoftCap) return false;
  wait.set(player.id, { name: player.name, at: Date.now() });
  try {
    player.addTag("sw:queued");
    player.teleport(wp(), { dimension: world.getDimension(QUEUE.dimensionId) });
    player.sendMessage(t(player, "queue.enter", { online }));
  } catch (error) {
    log.error("donate", `queue: ${String(error)}`);
  }
  notifyAdmins(`[queue] ${player.name} в ожидании: онлайн ${online}, кап ${tun.queueSoftCap}`);
  return true;
};

export const qt = (): void => {
  if (wait.size === 0) return;
  const tun = getTunables();
  const online = world.getAllPlayers().length;
  const now = Date.now();
  for (const [playerId, row] of wait) {
    const player = fo(playerId);
    if (!player) {
      wait.delete(playerId);
      continue;
    }
    if (!tun.queueEnabled || online <= tun.queueReleaseAt || isPriorityPlayer(player)) {
      wait.delete(playerId);
      try {
        player.removeTag("sw:queued");
        player.sendMessage(t(player, "queue.release"));
      } catch (error) {
        log.debug("donate", `release: ${String(error)}`);
      }
      continue;
    }
    try {
      if (dstn(player.location, wp()) > 40) {
        player.teleport(wp(), { dimension: world.getDimension(QUEUE.dimensionId) });
      }
      player.onScreenDisplay.setActionBar(t(player, "queue.bar", { seconds: Math.round((now - row.at) / 1000), online, cap: tun.queueSoftCap }));
    } catch (error) {
      log.debug("donate", `notice: ${String(error)}`);
    }
  }
};

export const fd = (): void => {
  pers();
};

export const unqu = (playerId: string): void => {
  wait.delete(playerId);
};

export const releaseAll = (): number => {
  const count = wait.size;
  for (const playerId of [...wait.keys()]) {
    const player = fo(playerId);
    if (player) {
      try {
        player.removeTag("sw:queued");
      } catch {
        continue;
      }
    }
    wait.delete(playerId);
  }
  return count;
};

export const glst = (): dg => ({ ...goal });

export const glln = (player: Player): string[] => {
  if (goal.target <= 0) return [t(player, "don.goal.none")];
  if (goal.paidAt > 0) return [t(player, "don.goal.done", { label: goal.label })];
  return [
    t(player, "don.goal.line", {
      label: goal.label,
      raised: goal.raised,
      target: goal.target,
      cur: DONATIONS.currency,
      date: goal.deadline > 0 ? new Date(goal.deadline).toISOString().slice(0, 10) : "—",
      coins: DONATIONS.goal.rewardCoins,
      keys: DONATIONS.goal.rewardKeys,
    }),
  ];
};

const goalPayout = (): number => {
  if (goal.target <= 0 || goal.paidAt > 0 || goal.raised < goal.target) return 0;
  goal.paidAt = Date.now();
  dirty = true;
  pers(true);
  let paid = 0;
  for (const [playerId, meta] of Object.entries(am())) {
    const result = mintToId(playerId, meta.name, DONATIONS.goal.rewardCoins, "цель доната");
    if (result.ok) paid += 1;
    const online = fo(playerId);
    if (online && DONATIONS.goal.rewardKeys > 0) {
      grantKeys(online, DONATIONS.goal.rewardKeys, "цель доната");
    } else if (DONATIONS.goal.rewardKeys > 0) {
      meta.caseKeys += DONATIONS.goal.rewardKeys;
      meta.updatedAt = Date.now();
      markDirty(playerId);
    }
    addr(playerId, meta.name, `цель «${goal.label}»`, "gift", DONATIONS.goal.rewardCoins, "system");
  }
  notifyAdmins(`[donate] цель «${goal.label}» достигнута: ${goal.raised}/${goal.target} ${DONATIONS.currency}`);
  try {
    world.sendMessage(`§6[донат]§r цель «${goal.label}» собрана — награда выдана всем: ${DONATIONS.goal.rewardCoins} ₡ и ${DONATIONS.goal.rewardKeys} ключ(а)`);
  } catch (error) {
    log.debug("donate", `goal broadcast: ${String(error)}`);
  }
  audit("donate", "goal-payout", goal.label, `собрано ${goal.raised}/${goal.target}, выплат на ${paid}`);
  notifyAdmins(`[donate] цель «${goal.label}» собрана: ${goal.raised}/${goal.target} ${DONATIONS.currency}, награда выдана всем (${paid})`);
  return paid;
};

export const addRaised = (amount: number, actor: string, note: string): void => {
  const cln = Math.max(0, Math.floor(amount));
  if (cln === 0) return;
  if (goal.paidAt > 0) return;
  goal.raised += cln;
  dirty = true;
  pers(true);
  audit("donate", "goal-raise", actor, `+${cln} ${note}`);
  if (goal.target > 0 && goal.raised >= goal.target) goalPayout();
};

export const setGoal = (actor: string, label: string, target: number, days: number): string => {
  const cln = Math.max(0, Math.floor(target));
  if (cln === 0) {
    goal = eg();
    dirty = true;
    pers(true);
    audit("donate", "goal-close", actor, "цель снята");
    return "цель сбора снята";
  }
  goal = {
    label: label.slice(0, 60),
    target: cln,
    raised: 0,
    deadline: Date.now() + Math.max(1, Math.min(120, days)) * DAY_MS,
    paidAt: 0,
  };
  dirty = true;
  pers(true);
  audit("donate", "goal-set", actor, `«${goal.label}» ${cln} ${DONATIONS.currency}`);
  return `цель «${goal.label}»: ${cln} ${DONATIONS.currency} до ${new Date(goal.deadline).toISOString().slice(0, 10)}`;
};

export const markDispute = (actor: string, target: Player, reason: string): string => {
  const meta = getMeta(target.id, target.name);
  meta.donBlockUntil = Date.now() + DONATIONS.disputeBlockDays * DAY_MS;
  meta.donBlockReason = reason.slice(0, 80) || "без указания причины";
  meta.updatedAt = Date.now();
  markDirty(target.id);
  applyTier(actor, target.id, target.name, "none", 0, `спорный платёж: ${reason}`.slice(0, 90));
  audit("donate", "dispute", target.name, `${reason} от ${actor}`);
  notifyAdmins(`[donate] спорный платёж у ${target.name}: тариф снят, блокировка выдач на ${DONATIONS.disputeBlockDays} дн. (${reason})`);
  try {
    target.sendMessage(t(target, "don.dispute.marked", { days: DONATIONS.disputeBlockDays }));
  } catch (error) {
    log.debug("donate", `dispute: ${String(error)}`);
  }
  return t(target, "don.dispute.marked", { days: DONATIONS.disputeBlockDays });
};

export const clearDispute = (actor: string, target: Player): string => {
  const meta = getMeta(target.id, target.name);
  meta.donBlockUntil = 0;
  meta.donBlockReason = "";
  meta.updatedAt = Date.now();
  markDirty(target.id);
  audit("donate", "dispute-clear", target.name, `от ${actor}`);
  return t(target, "don.dispute.cleared");
};

export const disputeLines = (): string[] => {
  const now = Date.now();
  const rows = Object.entries(am())
    .filter(([, meta]) => meta.donBlockUntil > now)
    .map(([id, meta]) => `${meta.name} (${id.slice(0, 8)}): до ${new Date(meta.donBlockUntil).toISOString().slice(0, 10)} — ${meta.donBlockReason || "—"}`);
  if (rows.length === 0) return ["спорных платежей нет"];
  return rows.slice(0, 12);
};

export const glrp = (): string[] => {
  const lines = [`цель: ${goal.target > 0 ? `«${goal.label}» ${goal.raised}/${goal.target} ${DONATIONS.currency}` : "не назначена"}`];
  if (goal.paidAt > 0) lines.push(`выплата: ${new Date(goal.paidAt).toISOString().slice(0, 16).replace("T", " ")}`);
  lines.push(`чеков: ${rece()}`);
  return lines;
};

export const dono = (): string[] => {
  const lines: string[] = [];
  for (const player of world.getAllPlayers()) {
    const tier = tierOf(player);
    if (tier === "none") continue;
    lines.push(`${player.name}: ${tier}, ${ddl(player)} дн., ключей ${metaOf(player).caseKeys}`);
  }
  if (lines.length === 0) lines.push("донатеров онлайн нет");
  lines.push(`заявок в ожидании: ${pnrq().length}`);
  lines.push(`выдач в журнале: ${grants.length}`);
  return lines;
};
