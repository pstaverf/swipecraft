import { Player, world } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, swj } from "../kernel/store";
import { audit, na } from "../security/audit";
import { mk2, refe } from "./config";
import { am, gm2, md3, pm3 } from "./balances";
import { gk, metaOf, mti } from "./economy";
import "./messages";
import type { rlr, rr2 } from "../types/domain";

const alph = "abcdefghjkmnpqrstuvwxyz23456789";
const hm2 = 3_600_000;
const dm2 = 86_400_000;

let code2: Record<string, rr2> = {};
let lr4: rlr[] = [];
let dirty = false;

const di4 = (): number => Math.floor(Date.now() / dm2);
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

const enco = (seed: number, length: number): string => {
  let value = seed;
  let out = "";
  for (let index = 0; index < length; index += 1) {
    value = Math.imul(value, 1103515245) + 12345;
    out += alph[(value >>> 13) % alph.length];
  }
  return out;
};

const pr8 = (kind: rlr["kind"], referrer: string, referee: string, detail: string): void => {
  lr4.push({ t: Date.now(), kind, referrer, referee, detail });
  if (lr4.length > refe.logMax) lr4 = lr4.slice(-refe.logMax);
  dirty = true;
};

const pers = (force = false): void => {
  if (!dirty && !force) return;
  swj(mk2.refCodes, code2);
  swj(mk2.refLog, lr4);
  dirty = false;
};

export const lr2 = (): number => {
  const sc = lwj<Record<string, rr2> | undefined>(mk2.refCodes, undefined);
  if (sc && typeof sc === "object") {
    code2 = {};
    for (const [code, row] of Object.entries(sc)) {
      if (!row || typeof row !== "object" || typeof row.playerId !== "string") continue;
      code2[code] = { code, playerId: row.playerId, name: String(row.name ?? "") };
    }
  }
  const sl = lwj<rlr[] | undefined>(mk2.refLog, undefined);
  lr4 = Array.isArray(sl) ? sl.filter((row) => !!row && typeof row.t === "number").slice(-refe.logMax) : [];
  return Object.keys(code2).length;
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
  for (const row of Object.values(code2)) {
    if (row.playerId === playerId) return row;
  }
  return undefined;
};

export const co9 = (player: Player): string => {
  const meta = metaOf(player);
  const exis = fbp(player.id);
  if (exis) {
    if (meta.refCode !== exis.code) {
      meta.refCode = exis.code;
      md3(player.id);
    }
    return exis.code;
  }
  let cand3 = enco(hash(player.id), refe.codeLength);
  let guar = 0;
  while (code2[cand3] !== undefined && code2[cand3].playerId !== player.id && guar < 40) {
    guar += 1;
    cand3 = `${enco(hash(`${player.id}:${guar}`), refe.codeLength)}`;
  }
  if (Object.keys(code2).length >= refe.codesMax) {
    log.warn("ref", "лист кодов переполнен, новые коды не регистрируются");
    return "";
  }
  code2[cand3] = { code: cand3, playerId: player.id, name: player.name };
  dirty = true;
  pers(true);
  meta.refCode = cand3;
  meta.updatedAt = Date.now();
  md3(player.id);
  return cand3;
};

export const rc6 = (value: string): rr2 | undefined => code2[norm(value)];

const rm2 = (row: rr2) => pm3(row.playerId);

export const bc6 = (player: Player, value: string): { ok: boolean; key: string; params?: Record<string, string | number> } => {
  const meta = metaOf(player);
  const clea2 = norm(value);
  if (meta.refBy.length > 0) return { ok: false, key: "ref.exists" };
  if (Date.now() - meta.joinedAt > refe.bindWindowHours * hm2) {
    return { ok: false, key: "ref.tooLate", params: { hours: Math.max(1, Math.round(refe.bindWindowHours)) } };
  }
  const row = code2[clea2];
  if (!row) return { ok: false, key: "ref.unknownCode" };
  if (row.playerId === player.id) return { ok: false, key: "ref.self" };
  const invi = rm2(row);
  if (!invi) return { ok: false, key: "ref.unknownCode" };
  if (invi.banned) {
    pr8("reject", invi.name, player.name, "приглашающий под ограничениями");
    return { ok: false, key: "ref.referrerBanned" };
  }
  if (invi.playSeconds < refe.minReferrerPlaySeconds || Date.now() - invi.joinedAt < refe.minReferrerAgeDays * dm2) {
    pr8("reject", invi.name, player.name, "приглашающий слишком молодой");
    return { ok: false, key: "ref.referrerYoung" };
  }
  meta.refBy = row.playerId;
  meta.refBoundAt = Date.now();
  meta.updatedAt = Date.now();
  md3(player.id);
  pr8("bind", invi.name, player.name, `код ${clea2}`);
  pers(true);
  audit("ref", "bind", player.name, `${invi.name} (${clea2})`);
  const online = fo(row.playerId);
  if (online) {
    try {
      online.sendMessage(
        t(online, "ref.waiting", {
          name: player.name,
          left: Math.max(0, Math.ceil((refe.rewardAfterSeconds - metaOf(player).playSeconds) / 3600)),
        }),
      );
    } catch (error) {
      log.debug("ref", `notify: ${String(error)}`);
    }
  }
  return { ok: true, key: "ref.boundOk", params: { name: invi.name } };
};

const fo = (playerId: string): Player | undefined => {
  for (const player of world.getAllPlayers()) {
    if (player.id === playerId) return player;
  }
  return undefined;
};

export const rs2 = (player: Player): string[] => {
  const meta = metaOf(player);
  const invited = Object.values(am()).filter((row) => row.refBy === player.id);
  const rewarded = invited.filter((row) => row.refRewarded).length;
  const code = meta.refCode.length > 0 ? meta.refCode : "";
  const hours = Math.round(refe.rewardAfterSeconds / 3600);
  const lines = [
    code.length > 0 ? t(player, "ref.my", { code }) : t(player, "ref.noCode"),
    t(player, "ref.body", { hours }),
    t(player, "ref.invited", { count: invited.length, rewarded }),
    t(player, "ref.rewardToday", { today: meta.refDay === di4() ? meta.refToday : 0, max: refe.maxRewardedPerDay }),
    t(player, "ref.monthCoins", { coins: meta.refMonth === mi() ? meta.refMonthCoins : 0, cap: refe.maxCoinsPerMonth }),
  ];
  lines.push(
    meta.refBy.length === 0
      ? t(player, "ref.notBound", { hours: Math.max(1, Math.round(refe.bindWindowHours)) })
      : t(player, "ref.bound", { name: pm3(meta.refBy)?.name ?? meta.refBy.slice(0, 8), hours }),
  );
  return lines;
};

export const rs3 = (): number => {
  for (const player of world.getAllPlayers()) metaOf(player);
  let paid = 0;
  for (const [playerId, meta] of Object.entries(am())) {
    if (meta.refBy.length === 0 || meta.refRewarded) continue;
    if (meta.playSeconds < refe.rewardAfterSeconds) continue;
    if (meta.banned) continue;
    const invi = pm3(meta.refBy);
    if (!invi) continue;
    if (invi.refDay !== di4()) {
      invi.refDay = di4();
      invi.refToday = 0;
    }
    if (invi.refToday >= refe.maxRewardedPerDay) continue;
    if (invi.refMonth !== mi()) {
      invi.refMonth = mi();
      invi.refMonthCoins = 0;
    }
    if (invi.refMonthCoins + refe.rewardCoinsReferrer > refe.maxCoinsPerMonth) continue;
    const referee = mti(playerId, meta.name, refe.rewardCoinsReferee, "реферальная награда новичку");
    const referrer = mti(meta.refBy, invi.name, refe.rewardCoinsReferrer, "реферальная награда за приглашение");
    meta.refRewarded = true;
    meta.updatedAt = Date.now();
    md3(playerId);
    if (referrer.ok) {
      invi.refToday += 1;
      invi.refMonthCoins += refe.rewardCoinsReferrer;
      invi.updatedAt = Date.now();
      md3(meta.refBy);
    }
    gkt(meta.refBy, invi.name, 1, "привёл друга");
    pr8("reward", invi.name, meta.name, `${refe.rewardCoinsReferrer}+${refe.rewardCoinsReferee} ₡, реферер ${referrer.ok ? "выплачен" : referrer.key}, новичок ${referee.ok ? "выплачен" : referee.key}`);
    paid += 1;
    const oi = fo(meta.refBy);
    if (oi) {
      try {
        oi.sendMessage(t(oi, "ref.rewardReferrer", { name: meta.name, hours: Math.round(refe.rewardAfterSeconds / 3600), coins: refe.rewardCoinsReferrer }));
      } catch (error) {
        log.debug("ref", `notify: ${String(error)}`);
      }
    }
    const or = fo(playerId);
    if (or && referee.ok) {
      try {
        or.sendMessage(t(or, "ref.rewardReferee", { coins: refe.rewardCoinsReferee, hours: Math.round(refe.rewardAfterSeconds / 3600) }));
      } catch (error) {
        log.debug("ref", `notify: ${String(error)}`);
      }
    }
  }
  if (paid > 0) {
    pers(true);
    na(`[ref] наград выдано: ${paid}`);
  }
  return paid;
};

const gkt = (playerId: string, name: string, count: number, reason: string): void => {
  const online = fo(playerId);
  if (online) {
    gk(online, count, reason);
    return;
  }
  const meta = gm2(playerId, name);
  meta.caseKeys += count;
  meta.updatedAt = Date.now();
  md3(playerId);
};

export const rr = (): string[] => {
  const rows = [...lr4].reverse().slice(0, 10);
  const lines = [`кодов выдано: ${Object.keys(code2).length}, записей в журнале: ${lr4.length}`];
  if (rows.length === 0) lines.push("журнал приглашений пуст");
  for (const row of rows) {
    const time = new Date(row.t).toISOString().slice(5, 16).replace("T", " ");
    lines.push(`${time} ${row.kind}: ${row.referrer} → ${row.referee} ${row.detail}`);
  }
  return lines;
};

export const tr3 = (): string[] => {
  const coun = new Map<string, { name: string; invited: number; rewarded: number }>();
  for (const meta of Object.values(am())) {
    if (meta.refBy.length === 0) continue;
    const row = coun.get(meta.refBy) ?? { name: pm3(meta.refBy)?.name ?? meta.refBy.slice(0, 8), invited: 0, rewarded: 0 };
    row.invited += 1;
    if (meta.refRewarded) row.rewarded += 1;
    coun.set(meta.refBy, row);
  }
  const rows = [...coun.values()].sort((left, righ) => righ.rewarded - left.rewarded || righ.invited - left.invited).slice(0, 10);
  if (rows.length === 0) return ["приглашений пока не было"];
  return rows.map((row, index) => `${index + 1}. ${row.name}: наград ${row.rewarded}, приведено ${row.invited}`);
};

export const rb2 = (actor: string, target: Player, reason: string): string => {
  const meta = metaOf(target);
  const prev = meta.refBy;
  meta.refBy = "";
  meta.refBoundAt = 0;
  meta.refRewarded = false;
  meta.updatedAt = Date.now();
  md3(target.id);
  pr8("reset", prev.slice(0, 8), target.name, `${reason} от ${actor}`);
  pers(true);
  audit("ref", "reset", target.name, reason);
  return t(target, "ref.reset");
};
