import { Player, world } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, swj } from "../kernel/store";
import { d3, uniqueId } from "../kernel/util";
import { audit, na } from "../security/audit";
import { dona, mk2, queu } from "./config";
import { getTunables, gk, metaOf, mti } from "./economy";
import { am, gm2, md3, pm3 } from "./balances";
import { ar5, ai, gr3, rc2, stf } from "./cosmetics";
import "./messages";
import type { dg, dr, dt4 } from "../types/domain";

interface gr5 {
  t: number;
  actor: string;
  player: string;
  playerId: string;
  tier: dt4;
  days: number;
  note: string;
}

interface ur2 {
  month: number;
  gifts: number;
  noticeAt: number;
}

const tier2: dt4[] = ["none", "bronze", "silver", "gold"];
const dm2 = 86_400_000;

let requ: dr[] = [];
let gran: gr5[] = [];
let usag: Record<string, ur2> = {};
let dirty = false;

const wait = new Map<string, { name: string; at: number }>();

const eg = (): dg => ({ label: "", target: 0, raised: 0, deadline: 0, paidAt: 0 });

let goal: dg = eg();

export const dt3 = (): dt4[] => tier2;

export const idt = (value: string): value is dt4 => (tier2 as string[]).includes(value);

const mk3 = (): number => {
  const now = new Date();
  return now.getFullYear() * 12 + now.getMonth();
};

const fo = (playerId: string): Player | undefined => {
  for (const player of world.getAllPlayers()) {
    if (player.id === playerId) return player;
  }
  return undefined;
};

export const tbi = (playerId: string): dt4 => {
  const record = pm3(playerId);
  if (!record || record.donorTier === "none") return "none";
  return record.donorUntil > Date.now() ? record.donorTier : "none";
};

export const to2 = (player: Player): dt4 => {
  const tier = tbi(player.id);
  const meta = metaOf(player);
  if (meta.donorTier !== tier) {
    meta.donorTier = tier;
    if (tier === "none") {
      meta.donorUntil = 0;
            rnt(player);
    }
    md3(player.id);
  }
  return tier;
};

export const ddl = (player: Player): number => {
  const meta = metaOf(player);
  if (meta.donorTier === "none" || meta.donorUntil <= Date.now()) return 0;
  return Math.max(0, Math.ceil((meta.donorUntil - Date.now()) / dm2));
};

export const ti = (tier: dt4): { price: number; days: number; prefix: string; queuePriority: boolean; particles: boolean; rolls: number } => ({
  price: dona.tiers[tier].price * dona.priceMultiplierRub,
  days: dona.tiers[tier].days,
  prefix: dona.tiers[tier].prefix,
  queuePriority: dona.tiers[tier].queuePriority,
  particles: dona.tiers[tier].particles,
  rolls: dona.tiers[tier].giftRolls,
});

export const ipp = (player: Player): boolean => {
  const tier = to2(player);
  if (tier === "none") return false;
  return dona.tiers[tier].queuePriority;
};

const pers = (force = false): void => {
  if (!dirty && !force) return;
  swj(mk2.donRequests, requ);
  swj(mk2.donGrants, gran);
  swj(mk2.donUsage, usag);
  swj(mk2.donGoal, goal);
  dirty = false;
};

export const ld2 = (): void => {
  const sr = lwj<dr[] | undefined>(mk2.donRequests, undefined);
  if (Array.isArray(sr)) {
    requ = sr.filter((row): row is dr => !!row && typeof row.playerId === "string" && idt(String(row.tier)));
  }
  const sg = lwj<gr5[] | undefined>(mk2.donGrants, undefined);
  if (Array.isArray(sg)) {
    gran = sg.filter((row): row is gr5 => !!row && typeof row.t === "number" && idt(String(row.tier)));
  }
  const su = lwj<Record<string, ur2> | undefined>(mk2.donUsage, undefined);
  if (su && typeof su === "object") {
    usag = {};
    for (const [id, row] of Object.entries(su)) {
      if (!row || typeof row !== "object") continue;
      usag[id] = { month: Number(row.month) || 0, gifts: Number((row as unknown as { gifts: number }).gifts ?? (row as unknown as { keys: number }).keys) || 0, noticeAt: Number(row.noticeAt) || 0 };
    }
  }
  const sg2 = lwj<dg | undefined>(mk2.donGoal, undefined);
  if (sg2 && typeof sg2 === "object") goal = { ...eg(), ...sg2 };
};

export const at4 = (actor: string, playerId: string, playerName: string, tier: dt4, days: number, note: string): string => {
  const know = pm3(playerId) !== undefined || fo(playerId) !== undefined;
  const meta = gm2(playerId, playerName);
  if (tier !== "none" && meta.donBlockUntil > Date.now()) {
    audit("donate", "blocked", playerName, `${tier} ${days}д от ${actor}: спорный платёж`);
    na(`[donate] выдача ${playerName} заблокирована: ${meta.donBlockReason || "спорный платёж"} до ${new Date(meta.donBlockUntil).toISOString().slice(0, 10)}`);
    return `выдача заблокирована: спорный платёж до ${new Date(meta.donBlockUntil).toISOString().slice(0, 10)} (причина: ${meta.donBlockReason || "—"})`;
  }
  meta.donorTier = tier;
  meta.donorUntil = tier === "none" ? 0 : Math.max(Date.now(), meta.donorUntil) + Math.max(1, days) * dm2;
  meta.updatedAt = Date.now();
  md3(playerId);
  gran.push({ t: Date.now(), actor, player: playerName, playerId, tier, days, note });
  if (gran.length > dona.grantsMax) gran = gran.slice(-dona.grantsMax);
  dirty = true;
  pers(true);
  audit("donate", tier === "none" ? "revoke" : "grant", playerName, `${tier} ${days}д от ${actor}${note ? ` (${note})` : ""}`);
  const online = fo(playerId);
  if (online) rnt(online);
  if (tier !== "none") {
    ar7(Math.round((ti(tier).price * days) / dona.tiers[tier].days), actor, `заявка/выдача ${playerName}`);
    ar5(playerId, meta.name, `${tier} ${days} дн.`, "donate", Math.round((ti(tier).price * days) / dona.tiers[tier].days), actor);
  }
  if (tier !== "none") aggb(playerId, playerName);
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
  if (note.trim().length === 0 && tier !== "none" && dona.requireNote) {
    return `выдача проведена, но без комментария: укажи ID платежа в заметке (${playerName} → ${tier})`;
  }
  return know ? `готово: ${playerName} → ${tier}` : `готово: ${playerName} → ${tier} (новая запись)`;
};

export const rt4 = (actor: string, target: Player): string => at4(actor, target.id, target.name, "none", 0, "отозвано админом");

export const rnt = (player: Player): void => {
  to2(player);
  ai(player);
};

const aggb = (playerId: string, playerName: string): number => {
  const tier = tbi(playerId);
  if (tier === "none") return 0;
  const rolls = dona.tiers[tier].giftRolls;
  if (rolls <= 0) return 0;
  const month = mk3();
  const row = usag[playerId];
  if (row && row.month === month) return 0;
  usag[playerId] = { month, gifts: (row?.gifts ?? 0) + rolls, noticeAt: Date.now() };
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
  if (online) return gr3(online, rolls, reason);
  const meta = gm2(playerId, playerName.length > 0 ? playerName : playerId);
  if (!meta.cosmetics || typeof meta.cosmetics !== "object") return 0;
  meta.cosmetics.rolls += rolls;
  meta.updatedAt = Date.now();
  md3(playerId);
  return rolls;
};

export const agg = (player: Player): number => aggb(player.id, player.name);

export const sr3 = (player: Player, tier: dt4, days: number, note: string): string => {
  if (tier === "none") return t(player, "don.tierNone");
  const open = requ.find((row) => row.playerId === player.id && row.status === "open");
  if (open) return t(player, "don.requestExists", { id: open.id });
  const id = uniqueId("d");
  requ.push({ id, playerId: player.id, player: player.name, tier, days, note, at: Date.now(), status: "open", by: "" });
  if (requ.length > dona.requestsMax) requ = requ.slice(-dona.requestsMax);
  dirty = true;
  pers(true);
  audit("donate", "request", player.name, `${tier} ${days}д: ${note}`);
  na(`[donate] заявка #${id}: ${player.name} → ${tier} на ${days} дн. (${note})`);
  return t(player, "don.requestSubmitted", { id });
};

export const dr2 = (actor: string, ri2: string, appr: boolean): string => {
  const requ2 = requ.find((row) => row.id === ri2);
  if (!requ2) return "заявка не найдена";
  if (requ2.status !== "open") return "заявка уже обработана";
  requ2.status = appr ? "approved" : "rejected";
  requ2.by = actor;
  dirty = true;
  pers(true);
  if (appr) at4(actor, requ2.playerId, requ2.player, requ2.tier, requ2.days, `заявка #${requ2.id}`);
  audit("donate", appr ? "approve" : "reject", requ2.player, `#${requ2.id} ${requ2.tier}`);
  const online = fo(requ2.playerId);
  if (online) {
    try {
      online.sendMessage(
        appr
          ? t(online, "don.approved", { id: requ2.id, tier: requ2.tier })
          : t(online, "don.rejected", { id: requ2.id }),
      );
    } catch (error) {
      log.debug("donate", `decide: ${String(error)}`);
    }
  }
  return appr ? "одобрено" : "отклонено";
};

export const or3 = (): dr[] => requ.filter((row) => row.status === "open");

export const rl4 = (): string[] => {
  const rows = requ.slice(-12).reverse();
  if (rows.length === 0) return ["заявок нет"];
  return rows.map((row) => {
    const time = new Date(row.at).toISOString().slice(5, 16).replace("T", " ");
    return `${row.id} ${time} ${row.player} → ${row.tier} ${row.days}д [${row.status}]${row.by ? ` ${row.by}` : ""}`;
  });
};

export const gl = (count: number): string[] => {
  const rows = gran.slice(-count).reverse();
  if (rows.length === 0) return ["выдач не было"];
  return rows.map((row) => {
    const time = new Date(row.t).toISOString().slice(5, 16).replace("T", " ");
    return `${time} ${row.actor} → ${row.player}: ${row.tier} ${row.days}д ${row.note}`;
  });
};

export const cl6 = (player: Player): string[] => {
  const lines = [t(player, "don.catalog.1"), t(player, "don.catalog.2"), t(player, "don.catalog.3"), t(player, "don.rules.1"), ""];
  for (const tier of tier2) {
    if (tier === "none") continue;
    const info = ti(tier);
    lines.push(
      t(player, "don.tier.line", {
        tier,
        price: info.price,
        cur: dona.currency,
        days: info.days,
        rolls: info.rolls,
        queue: t(player, info.queuePriority ? "don.queue.yes" : "don.queue.no"),
        fx: t(player, info.particles ? "don.fx.yes" : "don.fx.no"),
        prefix: info.prefix.replace(/§./g, ""),
      }),
    );
  }
  const tier = to2(player);
  lines.push("");
  lines.push(
    tier === "none"
      ? t(player, "don.you.none")
      : t(player, "don.you", { tier, days: ddl(player), rolls: metaOf(player).cosmetics.rolls }),
  );
  return lines;
};

export const ts2 = (): void => {
  for (const player of world.getAllPlayers()) {
    to2(player);
    stf(player);
  }
};

export const qr = (): string[] => {
  const tun = getTunables();
  const online = world.getAllPlayers().length;
  return [
    `онлайн: ${online}, мягкий кап: ${tun.queueSoftCap}, отпускание: ${tun.queueReleaseAt}, включено: ${tun.queueEnabled}`,
    `в ожидании: ${wait.size}${wait.size > 0 ? ` (${[...wait.values()].map((row) => row.name).join(", ")})` : ""}`,
  ];
};

const wp = () => ({ x: queu.waitSpot.x, y: queu.waitSpot.y, z: queu.waitSpot.z });

export const qos = (player: Player): boolean => {
  const tun = getTunables();
  if (!tun.queueEnabled) return false;
  if (ipp(player)) return false;
  const online = world.getAllPlayers().length;
  if (online <= tun.queueSoftCap) return false;
  wait.set(player.id, { name: player.name, at: Date.now() });
  try {
    player.addTag("sw:queued");
    player.teleport(wp(), { dimension: world.getDimension(queu.dimensionId) });
    player.sendMessage(t(player, "queue.enter", { online }));
  } catch (error) {
    log.error("donate", `queue: ${String(error)}`);
  }
  na(`[queue] ${player.name} в ожидании: онлайн ${online}, кап ${tun.queueSoftCap}`);
  return true;
};

export const qt2 = (): void => {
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
    if (!tun.queueEnabled || online <= tun.queueReleaseAt || ipp(player)) {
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
      if (d3(player.location, wp()) > 40) {
        player.teleport(wp(), { dimension: world.getDimension(queu.dimensionId) });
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

export const ra2 = (): number => {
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

export const gs4 = (): dg => ({ ...goal });

export const gl2 = (player: Player): string[] => {
  if (goal.target <= 0) return [t(player, "don.goal.none")];
  if (goal.paidAt > 0) return [t(player, "don.goal.done", { label: goal.label })];
  return [
    t(player, "don.goal.line", {
      label: goal.label,
      raised: goal.raised,
      target: goal.target,
      cur: dona.currency,
      date: goal.deadline > 0 ? new Date(goal.deadline).toISOString().slice(0, 10) : "—",
      coins: dona.goal.rewardCoins,
      keys: dona.goal.rewardKeys,
    }),
  ];
};

const gp3 = (): number => {
  if (goal.target <= 0 || goal.paidAt > 0 || goal.raised < goal.target) return 0;
  goal.paidAt = Date.now();
  dirty = true;
  pers(true);
  let paid = 0;
  for (const [playerId, meta] of Object.entries(am())) {
    const result = mti(playerId, meta.name, dona.goal.rewardCoins, "цель доната");
    if (result.ok) paid += 1;
    const online = fo(playerId);
    if (online && dona.goal.rewardKeys > 0) {
      gk(online, dona.goal.rewardKeys, "цель доната");
    } else if (dona.goal.rewardKeys > 0) {
      meta.caseKeys += dona.goal.rewardKeys;
      meta.updatedAt = Date.now();
      md3(playerId);
    }
    ar5(playerId, meta.name, `цель «${goal.label}»`, "gift", dona.goal.rewardCoins, "system");
  }
  na(`[donate] цель «${goal.label}» достигнута: ${goal.raised}/${goal.target} ${dona.currency}`);
  try {
    world.sendMessage(`§6[донат]§r цель «${goal.label}» собрана — награда выдана всем: ${dona.goal.rewardCoins} ₡ и ${dona.goal.rewardKeys} ключ(а)`);
  } catch (error) {
    log.debug("donate", `goal broadcast: ${String(error)}`);
  }
  audit("donate", "goal-payout", goal.label, `собрано ${goal.raised}/${goal.target}, выплат на ${paid}`);
  na(`[donate] цель «${goal.label}» собрана: ${goal.raised}/${goal.target} ${dona.currency}, награда выдана всем (${paid})`);
  return paid;
};

export const ar7 = (amount: number, actor: string, note: string): void => {
  const clea2 = Math.max(0, Math.floor(amount));
  if (clea2 === 0) return;
  if (goal.paidAt > 0) return;
  goal.raised += clea2;
  dirty = true;
  pers(true);
  audit("donate", "goal-raise", actor, `+${clea2} ${note}`);
  if (goal.target > 0 && goal.raised >= goal.target) gp3();
};

export const sg3 = (actor: string, label: string, target: number, days: number): string => {
  const clea2 = Math.max(0, Math.floor(target));
  if (clea2 === 0) {
    goal = eg();
    dirty = true;
    pers(true);
    audit("donate", "goal-close", actor, "цель снята");
    return "цель сбора снята";
  }
  goal = {
    label: label.slice(0, 60),
    target: clea2,
    raised: 0,
    deadline: Date.now() + Math.max(1, Math.min(120, days)) * dm2,
    paidAt: 0,
  };
  dirty = true;
  pers(true);
  audit("donate", "goal-set", actor, `«${goal.label}» ${clea2} ${dona.currency}`);
  return `цель «${goal.label}»: ${clea2} ${dona.currency} до ${new Date(goal.deadline).toISOString().slice(0, 10)}`;
};

export const md2 = (actor: string, target: Player, reason: string): string => {
  const meta = gm2(target.id, target.name);
  meta.donBlockUntil = Date.now() + dona.disputeBlockDays * dm2;
  meta.donBlockReason = reason.slice(0, 80) || "без указания причины";
  meta.updatedAt = Date.now();
  md3(target.id);
  at4(actor, target.id, target.name, "none", 0, `спорный платёж: ${reason}`.slice(0, 90));
  audit("donate", "dispute", target.name, `${reason} от ${actor}`);
  na(`[donate] спорный платёж у ${target.name}: тариф снят, блокировка выдач на ${dona.disputeBlockDays} дн. (${reason})`);
  try {
    target.sendMessage(t(target, "don.dispute.marked", { days: dona.disputeBlockDays }));
  } catch (error) {
    log.debug("donate", `dispute: ${String(error)}`);
  }
  return t(target, "don.dispute.marked", { days: dona.disputeBlockDays });
};

export const cd3 = (actor: string, target: Player): string => {
  const meta = gm2(target.id, target.name);
  meta.donBlockUntil = 0;
  meta.donBlockReason = "";
  meta.updatedAt = Date.now();
  md3(target.id);
  audit("donate", "dispute-clear", target.name, `от ${actor}`);
  return t(target, "don.dispute.cleared");
};

export const dl2 = (): string[] => {
  const now = Date.now();
  const rows = Object.entries(am())
    .filter(([, meta]) => meta.donBlockUntil > now)
    .map(([id, meta]) => `${meta.name} (${id.slice(0, 8)}): до ${new Date(meta.donBlockUntil).toISOString().slice(0, 10)} — ${meta.donBlockReason || "—"}`);
  if (rows.length === 0) return ["спорных платежей нет"];
  return rows.slice(0, 12);
};

export const gr2 = (): string[] => {
  const lines = [`цель: ${goal.target > 0 ? `«${goal.label}» ${goal.raised}/${goal.target} ${dona.currency}` : "не назначена"}`];
  if (goal.paidAt > 0) lines.push(`выплата: ${new Date(goal.paidAt).toISOString().slice(0, 16).replace("T", " ")}`);
  lines.push(`чеков: ${rc2()}`);
  return lines;
};

export const dr3 = (): string[] => {
  const lines: string[] = [];
  for (const player of world.getAllPlayers()) {
    const tier = to2(player);
    if (tier === "none") continue;
    lines.push(`${player.name}: ${tier}, ${ddl(player)} дн., ключей ${metaOf(player).caseKeys}`);
  }
  if (lines.length === 0) lines.push("донатеров онлайн нет");
  lines.push(`заявок в ожидании: ${or3().length}`);
  lines.push(`выдач в журнале: ${gran.length}`);
  return lines;
};
