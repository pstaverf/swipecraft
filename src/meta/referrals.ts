import { Player, world } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, saveWorldJson } from "../kernel/store";
import { audit, notifyAdmins } from "../security/audit";
import { mtk, REFERRALS } from "./config";
import { am, getMeta, markDirty, peek } from "./balances";
import { grantKeys, metaOf, mintToId } from "./economy";
import "./messages";
import type { rlr, rr2 } from "../types/domain";

const alph = "abcdefghjkmnpqrstuvwxyz23456789";
const hour = 3_600_000;
const DAY_MS = 86_400_000;

let cds: Record<string, rr2> = {};
let logr: rlr[] = [];
let dirty = false;

const dayi = (): number => Math.floor(Date.now() / DAY_MS);
const mi = (): number => {
  const now = new Date();
  return now.getFullYear() * 12 + now.getMonth();
};

const hash = (value: string): number => {
  let acc = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    acc ^= value.charCodeAt(index);
    acc = Math.imul(acc, 16777619);
  }
  return acc >>> 0;
};

const ncd = (seed: number, length: number): string => {
  let value = seed;
  let out = "";
  for (let index = 0; index < length; index += 1) {
    value = Math.imul(value, 1103515245) + 12345;
    out += alph[(value >>> 13) % alph.length];
  }
  return out;
};

const pshr = (kind: rlr["kind"], referrer: string, referee: string, detail: string): void => {
  logr.push({ t: Date.now(), kind, referrer, referee, detail });
  if (logr.length > REFERRALS.logMax) logr = logr.slice(-REFERRALS.logMax);
  dirty = true;
};

const pers = (force = false): void => {
  if (!dirty && !force) return;
  saveWorldJson(mtk.refCodes, cds);
  saveWorldJson(mtk.refLog, logr);
  dirty = false;
};

export const loadReferrals = (): number => {
  const sc = lwj<Record<string, rr2> | undefined>(mtk.refCodes, undefined);
  if (sc && typeof sc === "object") {
    cds = {};
    for (const [code, row] of Object.entries(sc)) {
      if (!row || typeof row !== "object" || typeof row.playerId !== "string") continue;
      cds[code] = { code, playerId: row.playerId, name: String(row.name ?? "") };
    }
  }
  const sl = lwj<rlr[] | undefined>(mtk.refLog, undefined);
  logr = Array.isArray(sl) ? sl.filter((row) => !!row && typeof row.t === "number").slice(-REFERRALS.logMax) : [];
  return Object.keys(cds).length;
};

export const fr = (): void => {
  pers();
};

const norm = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .split("")
    .filter((char) => alph.includes(char))
    .join("")
    .slice(0, 12);

const fbp = (playerId: string): rr2 | undefined => {
  for (const row of Object.values(cds)) {
    if (row.playerId === playerId) return row;
  }
  return undefined;
};

export const cdf = (player: Player): string => {
  const meta = metaOf(player);
  const exis = fbp(player.id);
  if (exis) {
    if (meta.refCode !== exis.code) {
      meta.refCode = exis.code;
      markDirty(player.id);
    }
    return exis.code;
  }
  let cndd = ncd(hash(player.id), REFERRALS.codeLength);
  let guar = 0;
  while (cds[cndd] !== undefined && cds[cndd].playerId !== player.id && guar < 40) {
    guar += 1;
    cndd = `${ncd(hash(`${player.id}:${guar}`), REFERRALS.codeLength)}`;
  }
  if (Object.keys(cds).length >= REFERRALS.codesMax) {
    log.warn("ref", "лист кодов переполнен, новые коды не регистрируются");
    return "";
  }
  cds[cndd] = { code: cndd, playerId: player.id, name: player.name };
  dirty = true;
  pers(true);
  meta.refCode = cndd;
  meta.updatedAt = Date.now();
  markDirty(player.id);
  return cndd;
};

export const reso = (value: string): rr2 | undefined => cds[norm(value)];

const rfrr = (row: rr2) => peek(row.playerId);

export const bndc = (player: Player, value: string): { ok: boolean; key: string; params?: Record<string, string | number> } => {
  const meta = metaOf(player);
  const cln = norm(value);
  if (meta.refBy.length > 0) return { ok: false, key: "ref.exists" };
  if (Date.now() - meta.joinedAt > REFERRALS.bindWindowHours * hour) {
    return { ok: false, key: "ref.tooLate", params: { hours: Math.max(1, Math.round(REFERRALS.bindWindowHours)) } };
  }
  const row = cds[cln];
  if (!row) return { ok: false, key: "ref.unknownCode" };
  if (row.playerId === player.id) return { ok: false, key: "ref.self" };
  const nvtr = rfrr(row);
  if (!nvtr) return { ok: false, key: "ref.unknownCode" };
  if (nvtr.banned) {
    pshr("reject", nvtr.name, player.name, "приглашающий под ограничениями");
    return { ok: false, key: "ref.referrerBanned" };
  }
  if (nvtr.playSeconds < REFERRALS.minReferrerPlaySeconds || Date.now() - nvtr.joinedAt < REFERRALS.minReferrerAgeDays * DAY_MS) {
    pshr("reject", nvtr.name, player.name, "приглашающий слишком молодой");
    return { ok: false, key: "ref.referrerYoung" };
  }
  meta.refBy = row.playerId;
  meta.refBoundAt = Date.now();
  meta.updatedAt = Date.now();
  markDirty(player.id);
  pshr("bind", nvtr.name, player.name, `код ${cln}`);
  pers(true);
  audit("ref", "bind", player.name, `${nvtr.name} (${cln})`);
  const online = fo(row.playerId);
  if (online) {
    try {
      online.sendMessage(
        t(online, "ref.waiting", {
          name: player.name,
          left: Math.max(0, Math.ceil((REFERRALS.rewardAfterSeconds - metaOf(player).playSeconds) / 3600)),
        }),
      );
    } catch (error) {
      log.debug("ref", `notify: ${String(error)}`);
    }
  }
  return { ok: true, key: "ref.boundOk", params: { name: nvtr.name } };
};

const fo = (playerId: string): Player | undefined => {
  for (const player of world.getAllPlayers()) {
    if (player.id === playerId) return player;
  }
  return undefined;
};

export const refe = (player: Player): string[] => {
  const meta = metaOf(player);
  const invited = Object.values(am()).filter((row) => row.refBy === player.id);
  const rewarded = invited.filter((row) => row.refRewarded).length;
  const code = meta.refCode.length > 0 ? meta.refCode : "";
  const hours = Math.round(REFERRALS.rewardAfterSeconds / 3600);
  const lines = [
    code.length > 0 ? t(player, "ref.my", { code }) : t(player, "ref.noCode"),
    t(player, "ref.body", { hours }),
    t(player, "ref.invited", { count: invited.length, rewarded }),
    t(player, "ref.rewardToday", { today: meta.refDay === dayi() ? meta.refToday : 0, max: REFERRALS.maxRewardedPerDay }),
    t(player, "ref.monthCoins", { coins: meta.refMonth === mi() ? meta.refMonthCoins : 0, cap: REFERRALS.maxCoinsPerMonth }),
  ];
  lines.push(
    meta.refBy.length === 0
      ? t(player, "ref.notBound", { hours: Math.max(1, Math.round(REFERRALS.bindWindowHours)) })
      : t(player, "ref.bound", { name: peek(meta.refBy)?.name ?? meta.refBy.slice(0, 8), hours }),
  );
  return lines;
};

export const rewardSweep = (): number => {
  for (const player of world.getAllPlayers()) metaOf(player);
  let paid = 0;
  for (const [playerId, meta] of Object.entries(am())) {
    if (meta.refBy.length === 0 || meta.refRewarded) continue;
    if (meta.playSeconds < REFERRALS.rewardAfterSeconds) continue;
    if (meta.banned) continue;
    const nvtr = peek(meta.refBy);
    if (!nvtr) continue;
    if (nvtr.refDay !== dayi()) {
      nvtr.refDay = dayi();
      nvtr.refToday = 0;
    }
    if (nvtr.refToday >= REFERRALS.maxRewardedPerDay) continue;
    if (nvtr.refMonth !== mi()) {
      nvtr.refMonth = mi();
      nvtr.refMonthCoins = 0;
    }
    if (nvtr.refMonthCoins + REFERRALS.rewardCoinsReferrer > REFERRALS.maxCoinsPerMonth) continue;
    const referee = mintToId(playerId, meta.name, REFERRALS.rewardCoinsReferee, "реферальная награда новичку");
    const referrer = mintToId(meta.refBy, nvtr.name, REFERRALS.rewardCoinsReferrer, "реферальная награда за приглашение");
    meta.refRewarded = true;
    meta.updatedAt = Date.now();
    markDirty(playerId);
    if (referrer.ok) {
      nvtr.refToday += 1;
      nvtr.refMonthCoins += REFERRALS.rewardCoinsReferrer;
      nvtr.updatedAt = Date.now();
      markDirty(meta.refBy);
    }
    gkt(meta.refBy, nvtr.name, 1, "привёл друга");
    pshr("reward", nvtr.name, meta.name, `${REFERRALS.rewardCoinsReferrer}+${REFERRALS.rewardCoinsReferee} ₡, реферер ${referrer.ok ? "выплачен" : referrer.key}, новичок ${referee.ok ? "выплачен" : referee.key}`);
    paid += 1;
    const oi = fo(meta.refBy);
    if (oi) {
      try {
        oi.sendMessage(t(oi, "ref.rewardReferrer", { name: meta.name, hours: Math.round(REFERRALS.rewardAfterSeconds / 3600), coins: REFERRALS.rewardCoinsReferrer }));
      } catch (error) {
        log.debug("ref", `notify: ${String(error)}`);
      }
    }
    const or = fo(playerId);
    if (or && referee.ok) {
      try {
        or.sendMessage(t(or, "ref.rewardReferee", { coins: REFERRALS.rewardCoinsReferee, hours: Math.round(REFERRALS.rewardAfterSeconds / 3600) }));
      } catch (error) {
        log.debug("ref", `notify: ${String(error)}`);
      }
    }
  }
  if (paid > 0) {
    pers(true);
    notifyAdmins(`[ref] наград выдано: ${paid}`);
  }
  return paid;
};

const gkt = (playerId: string, name: string, count: number, reason: string): void => {
  const online = fo(playerId);
  if (online) {
    grantKeys(online, count, reason);
    return;
  }
  const meta = getMeta(playerId, name);
  meta.caseKeys += count;
  meta.updatedAt = Date.now();
  markDirty(playerId);
};

export const rr = (): string[] => {
  const rows = [...logr].reverse().slice(0, 10);
  const lines = [`кодов выдано: ${Object.keys(cds).length}, записей в журнале: ${logr.length}`];
  if (rows.length === 0) lines.push("журнал приглашений пуст");
  for (const row of rows) {
    const time = new Date(row.t).toISOString().slice(5, 16).replace("T", " ");
    lines.push(`${time} ${row.kind}: ${row.referrer} → ${row.referee} ${row.detail}`);
  }
  return lines;
};

export const topr = (): string[] => {
  const cntd = new Map<string, { name: string; invited: number; rewarded: number }>();
  for (const meta of Object.values(am())) {
    if (meta.refBy.length === 0) continue;
    const row = cntd.get(meta.refBy) ?? { name: peek(meta.refBy)?.name ?? meta.refBy.slice(0, 8), invited: 0, rewarded: 0 };
    row.invited += 1;
    if (meta.refRewarded) row.rewarded += 1;
    cntd.set(meta.refBy, row);
  }
  const rows = [...cntd.values()].sort((left, righ) => righ.rewarded - left.rewarded || righ.invited - left.invited).slice(0, 10);
  if (rows.length === 0) return ["приглашений пока не было"];
  return rows.map((row, index) => `${index + 1}. ${row.name}: наград ${row.rewarded}, приведено ${row.invited}`);
};

export const resetBinding = (actor: string, target: Player, reason: string): string => {
  const meta = metaOf(target);
  const previous = meta.refBy;
  meta.refBy = "";
  meta.refBoundAt = 0;
  meta.refRewarded = false;
  meta.updatedAt = Date.now();
  markDirty(target.id);
  pshr("reset", previous.slice(0, 8), target.name, `${reason} от ${actor}`);
  pers(true);
  audit("ref", "reset", target.name, reason);
  return t(target, "ref.reset");
};
