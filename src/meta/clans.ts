import { Player, world } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { cwj, dpb, lwj, swj } from "../kernel/store";
import { clam2, uniqueId } from "../kernel/util";
import { audit, na } from "../security/audit";
import { clan2, mk2 } from "./config";
import { ab, bala, burn, ba, dta, getTunables, tba, wfa } from "./economy";
import "./messages";
import type { cd7, cm2, cr5, cw2, ci2 } from "../types/domain";

export interface cr3 {
  ok: boolean;
  key: string;
  params?: Record<string, string | number>;
}

const nr3 = /^[0-9A-Za-zА-Яа-яЁё_\-]{3,20}$/;
const tr9 = /^[0-9A-Za-zА-Яа-яЁё]{3,6}$/;
const cl7 = 40;
const dm2 = 86_400_000;

let index: ci2 = { clanIds: [], byPlayer: {}, names: {}, totalBytes: 0 };
let id3 = false;

const docs = new Map<string, cd7>();
const dd2 = new Set<string>();

const ko = (clanId: string): string => `${mk2.clanPrefix}${clanId}`;

const aio = (clanId: string): string => `clan:${clanId}`;

const ci3 = (source: ci2): ci2 => JSON.parse(JSON.stringify(source)) as ci2;

const pi = (): void => {
  const copy = ci3(index);
  const bytes = JSON.stringify(copy).length;
  if (bytes > clan2.storage.indexBudgetBytes) {
    na(`[clans] индекс кланов раздут (${bytes} байт): удали неактивные кланы`);
    return;
  }
  index.totalBytes = bytes;
  swj(mk2.clans, index);
  id3 = false;
};

const nd = (raw: Partial<cd7>, clanId: string): cd7 => ({
  id: clanId,
  name: typeof raw.name === "string" ? raw.name : clanId,
  tag: typeof raw.tag === "string" ? raw.tag : "???",
  createdAt: typeof raw.createdAt === "number" ? raw.createdAt : Date.now(),
  updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : Date.now(),
  board: typeof raw.board === "string" ? raw.board.slice(0, clan2.boardChars) : "",
  bank: 0,
  home: raw.home && typeof raw.home.x === "number" ? raw.home : undefined,
  members: Array.isArray(raw.members) ? raw.members.filter((member): member is cm2 => !!member && typeof member.id === "string") : [],
  invites: Array.isArray(raw.invites) ? raw.invites.filter((row) => !!row && typeof row.id === "string") : [],
  wars: Array.isArray(raw.wars) ? raw.wars.filter((row): row is cw2 => !!row && typeof row.clanId === "string") : [],
  score: typeof raw.score === "number" ? raw.score : 0,
  wins: typeof raw.wins === "number" ? raw.wins : 0,
  losses: typeof raw.losses === "number" ? raw.losses : 0,
  cooldownAt: typeof raw.cooldownAt === "number" ? raw.cooldownAt : 0,
  warnedAt: typeof raw.warnedAt === "number" ? raw.warnedAt : 0,
  bankDay: typeof raw.bankDay === "number" ? raw.bankDay : 0,
  bankWithdrawn: typeof raw.bankWithdrawn === "number" ? raw.bankWithdrawn : 0,
  homeReadyAt: raw.homeReadyAt && typeof raw.homeReadyAt === "object" ? raw.homeReadyAt : {},
});

const bo2 = (eb: number): boolean => {
  const used = dpb();
  if (used < 0) return true;
  return used + eb < clan2.storage.totalBudgetBytes;
};

const sd4 = (doc: cd7): boolean => {
  doc.bank = ab(aio(doc.id));
  const bytes = JSON.stringify(doc).length;
  if (bytes > clan2.storage.perClanBudgetBytes) {
    log.error("clans", `${doc.name}: документ ${bytes} байт превышает лимит ${clan2.storage.perClanBudgetBytes}`);
    return false;
  }
  if (!bo2(bytes + 128)) {
    na(`[clans] глобальное хранилище dynamic properties переполнено: ${doc.name} не сохранён, данные в памяти`);
    return false;
  }
  swj(ko(doc.id), doc);
  dd2.delete(doc.id);
  return true;
};

const ld5 = (clanId: string): cd7 | undefined => {
  const cach = docs.get(clanId);
  if (cach) return cach;
  if (docs.size >= cl7) {
    for (const id of docs.keys()) {
      if (dd2.has(id)) continue;
      docs.delete(id);
      break;
    }
  }
  const raw = lwj<Partial<cd7> | undefined>(ko(clanId), undefined);
  if (!raw) return undefined;
  const doc = nd(raw, clanId);
  docs.set(clanId, doc);
  return doc;
};

const td2 = (doc: cd7): void => {
  doc.updatedAt = Date.now();
  dd2.add(doc.id);
};

const comm2 = (doc: cd7): boolean => {
  const ok = sd4(doc);
  if (id3) pi();
  return ok;
};

export const lc4 = (): number => {
  const stor = lwj<ci2 | undefined>(mk2.clans, undefined);
  if (stor && typeof stor === "object") {
    index = {
      clanIds: Array.isArray(stor.clanIds) ? stor.clanIds.filter((id): id is string => typeof id === "string") : [],
      byPlayer: stor.byPlayer && typeof stor.byPlayer === "object" ? stor.byPlayer : {},
      names: stor.names && typeof stor.names === "object" ? stor.names : {},
      totalBytes: typeof stor.totalBytes === "number" ? stor.totalBytes : 0,
    };
  }
  for (const clanId of index.clanIds) ld5(clanId);
  return index.clanIds.length;
};

export const cio = (playerId: string): string | undefined => index.byPlayer[playerId];

export const co8 = (playerId: string): cd7 | undefined => {
  const clanId = index.byPlayer[playerId];
  return clanId ? ld5(clanId) : undefined;
};

export const mo2 = (doc: cd7, playerId: string): cm2 | undefined =>
  doc.members.find((member) => member.id === playerId);

export const ro6 = (doc: cd7, playerId: string): cr5 | undefined => mo2(doc, playerId)?.role;

export const cd8 = (doc: cd7, playerId: string, action: string): boolean => {
  const role = ro6(doc, playerId);
  if (!role) return false;
  return clan2.rolePermissions[role].includes(action);
};

const fbn = (name: string): Player | undefined => {
  const lowe = name.toLowerCase();
  return world.getAllPlayers().find((player) => player.name.toLowerCase() === lowe);
};

const sm5 = (doc: cd7): void => {
  const now = Date.now();
  let chan = false;
  for (const member of doc.members) {
    const player = fbn(member.name);
    if (!player) continue;
    if (player.id !== member.id) continue;
    if (member.lastSeen + 300_000 < now) {
      member.lastSeen = now;
      chan = true;
    }
  }
  if (chan) td2(doc);
};

export const cs8 = (player: Player): string[] => {
  const doc = co8(player.id);
  if (!doc) {
    const invites = if2(player);
    const lines = [t(player, "clan.none")];
    if (invites.length > 0) lines.push(...invites);
    return lines;
  }
  sm5(doc);
  const member = mo2(doc, player.id);
  const bank = ab(aio(doc.id));
  const lines = [t(player, "clan.status.header", { name: doc.name, tag: doc.tag, members: doc.members.length, max: getTunables().clanMaxMembers })];
  lines.push(t(player, "clan.status.role", { role: member?.role ?? "—" }));
  lines.push(t(player, "clan.status.score", { score: doc.score, wins: doc.wins, losses: doc.losses }));
  lines.push(t(player, "clan.status.bank", { bank }));
  lines.push(
    doc.home
      ? t(player, "clan.status.home", {
          coords: `${Math.round(doc.home.x)} ${Math.round(doc.home.y)} ${Math.round(doc.home.z)} (${doc.home.dimensionId})`,
          cost: clan2.homeTeleportCost,
          cooldown: Math.round(clan2.homeCooldownMs / 60000),
        })
      : t(player, "clan.status.homeNone"),
  );
  if (doc.board.length > 0) lines.push(t(player, "clan.status.board", { text: doc.board }));
  for (const war of doc.wars) {
    const enemy = ld5(war.clanId);
    lines.push(
      t(player, "clan.status.war", {
        enemy: enemy?.name ?? war.clanId,
        mine: war.mine,
        theirs: war.theirs,
        ends: new Date(war.endsAt).toISOString().slice(5, 16).replace("T", " "),
        state: war.matched ? "" : t(player, "clan.status.warPending"),
      }),
    );
  }
  return lines;
};

export const cm = (player: Player): string[] => {
  const doc = co8(player.id);
  if (!doc) return [];
  return doc.members
    .slice()
    .sort((left, righ) => righ.points - left.points)
    .map((member) =>
      t(player, "clan.member.line", {
        mark: member.role === "leader" ? "★" : member.role === "officer" ? "☆" : "·",
        name: member.name,
        kills: member.kills,
        points: member.points,
      }),
    );
};

export const cc9 = (player: Player, name: string, tag: string, fee: number): cr3 => {
  const cn2 = name.trim();
  const ct3 = tag.trim().toUpperCase();
  if (!nr3.test(cn2)) return { ok: false, key: "clan.name.invalid" };
  if (!tr9.test(ct3)) return { ok: false, key: "clan.tag.invalid" };
  if (index.byPlayer[player.id]) return { ok: false, key: "clan.already" };
  if (Object.values(index.names).includes(cn2)) return { ok: false, key: "clan.name.taken" };
  if (index.clanIds.length >= clan2.storage.maxClans) return { ok: false, key: "clan.limit" };
  const proj = JSON.stringify({ ...index, clanIds: [...index.clanIds, "x"] }).length + clan2.storage.perClanBudgetBytes;
  if (!bo2(proj)) {
    na("[clans] создание клана заблокировано: хранилище dynamic properties близко к лимиту");
    return { ok: false, key: "clan.storage" };
  }
  const clanId = uniqueId("c");
  if (fee > 0) {
    const burned = burn(player, fee, "clan create");
    if (!burned.ok) return { ok: false, key: burned.key, params: burned.params };
  }
  const doc: cd7 = nd(
    {
      id: clanId,
      name: cn2,
      tag: ct3,
      members: [{ id: player.id, name: player.name, role: "leader", joinedAt: Date.now(), lastSeen: Date.now(), kills: 0, points: 0 }],
    },
    clanId,
  );
  if (!sd4(doc)) {
    if (fee > 0) dta(player, aio(clanId), cn2, fee);
    return { ok: false, key: "clan.storage" };
  }
  docs.set(clanId, doc);
  index.clanIds.push(clanId);
  index.byPlayer[player.id] = clanId;
  index.names[clanId] = cn2;
  id3 = true;
  pi();
  audit("clans", "create", player.name, `${cn2} [${ct3}] ${fee}`);
  return { ok: true, key: "clan.created", params: { name: cn2, tag: ct3, fee } };
};

export const ip2 = (player: Player, targetName: string): cr3 => {
  const doc = co8(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (!cd8(doc, player.id, "invite")) return { ok: false, key: "clan.perm" };
  const target = fbn(targetName);
  if (!target) return { ok: false, key: "clan.offline" };
  if (index.byPlayer[target.id]) return { ok: false, key: "clan.targetBusy" };
  if (doc.members.length >= getTunables().clanMaxMembers) return { ok: false, key: "clan.full", params: { max: getTunables().clanMaxMembers } };
  if (doc.invites.some((row) => row.id === target.id)) return { ok: false, key: "clan.invited" };
  doc.invites = doc.invites.filter((row) => Date.now() - row.at < clan2.inviteTtlMs).slice(-clan2.maxInvites);
  doc.invites.push({ id: target.id, name: target.name, at: Date.now(), by: player.name });
  td2(doc);
  comm2(doc);
  audit("clans", "invite", `${player.name}->${target.name}`, doc.name);
  try {
    target.sendMessage(t(target, "clan.invite.notify", { by: player.name, name: doc.name, tag: doc.tag }));
  } catch {
    return { ok: true, key: "clan.inviteSent", params: { name: target.name } };
  }
  return { ok: true, key: "clan.inviteSent", params: { name: target.name } };
};

export const jc = (player: Player): cr3 => {
  if (index.byPlayer[player.id]) return { ok: false, key: "clan.already" };
  for (const clanId of index.clanIds) {
    const doc = ld5(clanId);
    if (!doc) continue;
    const invi2 = doc.invites.find((row) => row.id === player.id);
    if (!invi2) continue;
    if (Date.now() - invi2.at > clan2.inviteTtlMs) {
      doc.invites = doc.invites.filter((row) => row.id !== player.id);
      td2(doc);
      comm2(doc);
      continue;
    }
    if (doc.members.length >= getTunables().clanMaxMembers) return { ok: false, key: "clan.full", params: { max: getTunables().clanMaxMembers } };
    doc.members.push({ id: player.id, name: player.name, role: "member", joinedAt: Date.now(), lastSeen: Date.now(), kills: 0, points: 0 });
    doc.invites = doc.invites.filter((row) => row.id !== player.id);
    index.byPlayer[player.id] = doc.id;
    id3 = true;
    td2(doc);
    comm2(doc);
    pi();
    nc(doc, "clan.notify.joined", { name: player.name });
    audit("clans", "join", player.name, doc.name);
    return { ok: true, key: "clan.joined", params: { name: doc.name } };
  }
  return { ok: false, key: "clan.noInvite" };
};

export const lc2 = (player: Player): cr3 => {
  const doc = co8(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  const member = mo2(doc, player.id);
  if (!member) return { ok: false, key: "clan.none" };
  if (member.role === "leader") {
    const succ = doc.members.find((row) => row.role === "officer") ?? doc.members.find((row) => row.id !== player.id);
    if (!succ) return dc3(player, false);
    succ.role = "leader";
    doc.members = doc.members.filter((row) => row.id !== player.id);
    delete index.byPlayer[player.id];
    id3 = true;
    td2(doc);
    comm2(doc);
    pi();
    nc(doc, "clan.notify.left", { name: player.name });
    audit("clans", "leave", player.name, `${doc.name} (лидер → ${succ.name})`);
    return { ok: true, key: "clan.left", params: { name: doc.name } };
  }
  doc.members = doc.members.filter((row) => row.id !== player.id);
  delete index.byPlayer[player.id];
  id3 = true;
  td2(doc);
  comm2(doc);
  pi();
  nc(doc, "clan.notify.left", { name: player.name });
  audit("clans", "leave", player.name, doc.name);
  return { ok: true, key: "clan.left", params: { name: doc.name } };
};

export const km = (player: Player, targetName: string): cr3 => {
  const doc = co8(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (!cd8(doc, player.id, "kick")) return { ok: false, key: "clan.perm" };
  const target = doc.members.find((row) => row.name.toLowerCase() === targetName.trim().toLowerCase());
  if (!target) return { ok: false, key: "clan.noTarget" };
  if (target.id === player.id) return { ok: false, key: "clan.selfKick" };
  if (target.role === "leader") return { ok: false, key: "clan.kickLeader" };
  const ar6 = ro6(doc, player.id);
  if (ar6 === "officer" && target.role === "officer") return { ok: false, key: "clan.perm" };
  doc.members = doc.members.filter((row) => row.id !== target.id);
  delete index.byPlayer[target.id];
  id3 = true;
  td2(doc);
  comm2(doc);
  pi();
  nc(doc, "clan.notify.kicked", { name: target.name });
  audit("clans", "kick", `${player.name}->${target.name}`, doc.name);
  return { ok: true, key: "clan.kicked", params: { name: target.name } };
};

export const sr9 = (player: Player, targetName: string, role: cr5): cr3 => {
  const doc = co8(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (ro6(doc, player.id) !== "leader") return { ok: false, key: "clan.needLeader" };
  const target = doc.members.find((row) => row.name.toLowerCase() === targetName.trim().toLowerCase());
  if (!target) return { ok: false, key: "clan.noTarget" };
  if (target.role === "leader") return { ok: false, key: "clan.leadImmune" };
  if (role === "leader") {
    target.role = "leader";
    const old = mo2(doc, player.id);
    if (old) old.role = "officer";
  } else {
    target.role = role;
  }
  td2(doc);
  comm2(doc);
  nc(doc, "clan.notify.role", { name: target.name, role: target.role });
  audit("clans", "role", `${player.name}->${target.name}`, `${doc.name} ${target.role}`);
  return { ok: true, key: "clan.roleSet", params: { name: target.name, role: target.role } };
};

export const sb6 = (player: Player, text: string): cr3 => {
  const doc = co8(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (!cd8(doc, player.id, "board")) return { ok: false, key: "clan.perm" };
  const clea2 = text.replace(/[\n\r]/g, " ").trim().slice(0, clan2.boardChars);
  doc.board = clea2;
  td2(doc);
  if (!comm2(doc)) return { ok: false, key: "clan.storage" };
  nc(doc, "clan.notify.board", { name: player.name });
  audit("clans", "board", player.name, doc.name);
  return { ok: true, key: "clan.boardSet", params: { chars: clea2.length } };
};

export const sh3 = (player: Player, cost: number): cr3 => {
  const doc = co8(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (!cd8(doc, player.id, "home")) return { ok: false, key: "clan.perm" };
      const prev = doc.home;
  doc.home = { x: player.location.x, y: player.location.y, z: player.location.z, dimensionId: player.dimension.id };
  td2(doc);
  if (!comm2(doc)) {
    doc.home = prev;
    td2(doc);
    comm2(doc);
    return { ok: false, key: "clan.storage" };
  }
  if (cost > 0) {
    const burned = burn(player, cost, "clan home");
    if (!burned.ok) {
      doc.home = prev;
      td2(doc);
      comm2(doc);
      return { ok: false, key: burned.key, params: burned.params };
    }
  }
  nc(doc, "clan.notify.home", { name: player.name });
  audit("clans", "home", player.name, `${doc.name} ${Math.round(player.location.x)} ${Math.round(player.location.y)} ${Math.round(player.location.z)}`);
  return { ok: true, key: "clan.homeSet", params: { cost } };
};

export const th = (player: Player, cost: number): cr3 => {
  const doc = co8(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (!doc.home) return { ok: false, key: "clan.noHome" };
  const now = Date.now();
  const ra3 = doc.homeReadyAt[player.id] ?? 0;
  if (ra3 > now) return { ok: false, key: "clan.homeCooldown", params: { seconds: Math.ceil((ra3 - now) / 1000) } };
  if (cost > 0 && bala(player) < cost) {
    return { ok: false, key: "eco.balance.low", params: { need: cost, have: bala(player) } };
  }
  try {
    player.teleport(
      { x: doc.home.x, y: doc.home.y, z: doc.home.z },
      { dimension: world.getDimension(doc.home.dimensionId) },
    );
  } catch (error) {
            log.warn("clans", `телепорт домой: ${String(error)}`);
    return { ok: false, key: "clan.homeFail" };
  }
  doc.homeReadyAt[player.id] = now + clan2.homeCooldownMs;
  td2(doc);
  comm2(doc);
  let char2 = 0;
  if (cost > 0) {
    const burned = burn(player, cost, "clan home tp");
    if (burned.ok) char2 = cost;
  }
  return { ok: true, key: "clan.homeTp", params: { cost: char2 } };
};

export const db2 = (player: Player, amount: number): cr3 => {
  const doc = co8(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (amount <= 0) return { ok: false, key: "clan.amount" };
  const result = dta(player, aio(doc.id), doc.name, amount);
  td2(doc);
  comm2(doc);
  audit("clans", "bank-in", player.name, `${doc.name} ${Math.floor(amount)}`);
  return { ok: result.ok, key: result.ok ? "clan.deposited" : result.key, params: result.params };
};

export const wb2 = (player: Player, amount: number): cr3 => {
  const doc = co8(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (!cd8(doc, player.id, "bank")) return { ok: false, key: "clan.perm" };
  const clea2 = Math.floor(amount);
  if (clea2 <= 0) return { ok: false, key: "clan.amount" };
  const day = Math.floor(Date.now() / dm2);
  if (doc.bankDay !== day) {
    doc.bankDay = day;
    doc.bankWithdrawn = 0;
  }
  if (doc.bankWithdrawn + clea2 > clan2.withdrawMaxPerDay) {
    return { ok: false, key: "clan.withdrawCap", params: { left: Math.max(0, clan2.withdrawMaxPerDay - doc.bankWithdrawn) } };
  }
  const result = wfa(player, aio(doc.id), clea2);
  if (!result.ok) return { ok: false, key: result.key, params: result.params };
  doc.bankWithdrawn += clea2;
  td2(doc);
  comm2(doc);
  audit("clans", "bank-out", player.name, `${doc.name} ${clea2}`);
  return { ok: true, key: "clan.withdrawn", params: { amount: clea2 } };
};

const ei4 = (left: string, righ: string): string => `war:${[left, righ].sort().join("+")}`;

export const wi = (): { id: string; name: string; members: number; bank: number; score: number; wars: number }[] =>
  index.clanIds
    .map((id) => ld5(id))
    .filter((doc): doc is cd7 => !!doc)
    .map((doc) => ({
      id: doc.id,
      name: doc.name,
      members: doc.members.length,
      bank: ab(aio(doc.id)),
      score: doc.score,
      wars: doc.wars.filter((war) => war.endsAt > Date.now()).length,
    }));

export const dw = (player: Player, en3: string, stake: number): cr3 => {
  const doc = co8(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (!cd8(doc, player.id, "war")) return { ok: false, key: "clan.perm" };
  const enemy = wi().find((row) => row.name.toLowerCase() === en3.trim().toLowerCase());
  if (!enemy) return { ok: false, key: "clan.enemyNotFound" };
  if (enemy.id === doc.id) return { ok: false, key: "clan.enemySelf" };
  const ed = ld5(enemy.id);
  if (!ed) return { ok: false, key: "clan.enemyNotFound" };
  if (doc.members.length < clan2.war.minMembers || ed.members.length < clan2.war.minMembers) {
    return { ok: false, key: "clan.enemySmall", params: { min: clan2.war.minMembers } };
  }
  if (doc.cooldownAt > Date.now()) return { ok: false, key: "clan.warCooldown", params: { hours: Math.ceil((doc.cooldownAt - Date.now()) / 3_600_000) } };
  if (doc.wars.some((war) => war.clanId === enemy.id && war.endsAt > Date.now())) return { ok: false, key: "clan.warActive" };
  const clea2 = Math.floor(stake);
  if (clea2 < clan2.war.stakeMin || clea2 > clan2.war.stakeMax) {
    return { ok: false, key: "clan.stakeRange", params: { min: clan2.war.stakeMin, max: clan2.war.stakeMax } };
  }
  const fee = Math.max(1, Math.round((clea2 * clan2.war.feePercent) / 100));
  if (ab(aio(doc.id)) < clea2 + fee) {
    return { ok: false, key: "clan.stakeLow", params: { need: clea2 + fee, have: ab(aio(doc.id)) } };
  }
  ba(aio(doc.id), fee, `war fee ${doc.name}`);
  if (!tba(aio(doc.id), ei4(doc.id, enemy.id), clea2, 0)) {
    return { ok: false, key: "clan.stakeLow", params: { need: clea2, have: ab(aio(doc.id)) } };
  }
  const war: cw2 = {
    clanId: enemy.id,
    startedAt: Date.now(),
    endsAt: Date.now() + clan2.war.durationMs,
    mine: 0,
    theirs: 0,
    stake: clea2,
    matched: false,
    attack: true,
    settled: false,
  };
  doc.wars.push(war);
  ed.wars.push({ ...war, clanId: doc.id, mine: 0, theirs: 0, attack: false });
  td2(doc);
  td2(ed);
  comm2(doc);
  comm2(ed);
  nc(ed, "clan.notify.warDeclare", { enemy: doc.name, stake: clea2 });
  nc(doc, "clan.notify.warAccepted", { enemy: ed.name });
  audit("clans", "war-declare", `${doc.name}->${ed.name}`, `stake ${clea2}, fee ${fee}`);
  return { ok: true, key: "clan.warDeclared", params: { enemy: ed.name, stake: clea2, fee } };
};

export const aw = (player: Player, en3: string): cr3 => {
  const doc = co8(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (!cd8(doc, player.id, "war")) return { ok: false, key: "clan.perm" };
  const war = doc.wars.find((row) => {
    const othe = ld5(row.clanId);
    return !row.matched && row.endsAt > Date.now() && (othe?.name.toLowerCase() === en3.trim().toLowerCase() || row.clanId === en3.trim());
  });
  if (!war) return { ok: false, key: "clan.warNotFound" };
  const stake = war.stake;
  if (ab(aio(doc.id)) < stake) return { ok: false, key: "clan.stakeLow", params: { need: stake, have: ab(aio(doc.id)) } };
  if (!tba(aio(doc.id), ei4(doc.id, war.clanId), stake, 0)) return { ok: false, key: "clan.stakeLow", params: { need: stake, have: 0 } };
  war.matched = true;
  const enemy = ld5(war.clanId);
  if (enemy) {
    const mirr = enemy.wars.find((row) => row.clanId === doc.id);
    if (mirr) mirr.matched = true;
    td2(enemy);
    comm2(enemy);
    nc(enemy, `«${doc.name}» принял вызов, эскроу удвоен`);
  }
  td2(doc);
  comm2(doc);
  audit("clans", "war-accept", `${doc.name}<->${enemy?.name ?? war.clanId}`, `stake ${stake}`);
  return { ok: true, key: "clan.warAccepted", params: { stake } };
};

export const onPvpKill = (killer: Player, victim: Player): void => {
  const kd = co8(killer.id);
  if (!kd) return;
  const vd = co8(victim.id);
  const member = mo2(kd, killer.id);
  if (member) {
    member.kills += 1;
    td2(kd);
  }
  if (!vd || vd.id === kd.id) {
    if (member) member.points += 1;
    comm2(kd);
    return;
  }
  const war = kd.wars.find((row) => row.clanId === vd.id && row.endsAt > Date.now());
  if (!war) {
    comm2(kd);
    return;
  }
  war.mine += clan2.war.pointPerKill;
  if (member) member.points += clan2.war.pointPerKill;
  const mirr = vd.wars.find((row) => row.clanId === kd.id);
  if (mirr) {
    mirr.theirs += clan2.war.pointPerKill;
    td2(vd);
    comm2(vd);
  }
  td2(kd);
  comm2(kd);
  nc(kd, "clan.notify.warPoint", { name: killer.name, points: clan2.war.pointPerKill, mine: war.mine, theirs: war.theirs });
};

export const sw = (): number => {
  const now = Date.now();
  let settled = 0;
  for (const clanId of [...index.clanIds]) {
    const doc = ld5(clanId);
    if (!doc) continue;
    const fini = doc.wars.filter((row) => row.endsAt <= now);
    if (fini.length === 0) continue;
    for (const war of fini) {
      const enemy = ld5(war.clanId);
      const escr = ei4(doc.id, war.clanId);
      const pool = ab(escr);
      const mw = war.mine > war.theirs;
      const draw = war.mine === war.theirs;
      if (pool > 0) {
        if (draw) {
          tba(escr, aio(doc.id), war.stake, 0);
        } else if (mw) {
          tba(escr, aio(doc.id), pool, 0);
        } else if (war.matched && enemy) {
          tba(escr, aio(enemy.id), pool, 0);
        } else {
          ba(escr, pool, "war forfeit");
        }
      }
      if (!war.settled) {
        if (mw) {
          doc.score += clan2.war.pointBonusForWin;
          doc.wins += 1;
          if (enemy) enemy.losses += 1;
        } else if (!draw) {
          doc.losses += 1;
          if (enemy) {
            enemy.score += clan2.war.pointBonusForWin;
            enemy.wins += 1;
          }
        }
        doc.cooldownAt = now + clan2.war.cooldownMs;
        if (enemy) {
          enemy.cooldownAt = Math.max(enemy.cooldownAt, now + clan2.war.cooldownMs);
          td2(enemy);
          comm2(enemy);
        }
        audit("clans", "war-settle", `${doc.name}<->${enemy?.name ?? war.clanId}`, `${war.mine}:${war.theirs}, эскроу ${pool}`);
      }
      settled += 1;
    }
    doc.wars = doc.wars.filter((row) => row.endsAt > now);
    td2(doc);
    comm2(doc);
  }
  return settled;
};

export const pc4 = (): number => {
  const cuto = Date.now() - clan2.inactivityDays * dm2;
  const wc = Date.now() - (clan2.inactivityDays - 3) * dm2;
  let remo = 0;
  for (const clanId of [...index.clanIds]) {
    const doc = ld5(clanId);
    if (!doc) {
      index.clanIds = index.clanIds.filter((row) => row !== clanId);
      id3 = true;
      continue;
    }
    const last = doc.members.reduce((max, member) => Math.max(max, member.lastSeen), doc.createdAt);
    if (last > wc) continue;
    if (doc.wars.some((war) => war.endsAt > Date.now())) continue;
    if (last > cuto) {
      if (doc.warnedAt === 0) {
        doc.warnedAt = Date.now();
        td2(doc);
        comm2(doc);
        na(`[clans] «${doc.name}» неактивен ${clan2.inactivityDays - 3} дней — удаление через 3 дня`);
        nc(doc, "clan.notify.prune");
      }
      continue;
    }
    remo += 1;
    na(`[clans] «${doc.name}» удалён за неактивность, казна ${ab(aio(doc.id))} сожжена`);
    dd(doc, "auto-prune");
  }
  if (id3) pi();
  return remo;
};

const dd = (doc: cd7, reason: string): void => {
  for (const member of doc.members) delete index.byPlayer[member.id];
  for (const invi2 of doc.invites) delete index.byPlayer[invi2.id];
  index.clanIds = index.clanIds.filter((row) => row !== doc.id);
  delete index.names[doc.id];
  id3 = true;
  docs.delete(doc.id);
  dd2.delete(doc.id);
  cwj(ko(doc.id));
  const bank = ab(aio(doc.id));
  if (bank > 0) ba(aio(doc.id), bank, `clan disbanded (${reason})`);
  audit("clans", "disband", doc.name, reason);
};

export const dc3 = (player: Player, al: boolean): cr3 => {
  const doc = co8(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  const role = ro6(doc, player.id);
  if (role !== "leader" && !al) return { ok: false, key: "clan.needLeader" };
  const name = doc.name;
  dd(doc, `роспуск от ${player.name}`);
  pi();
  return { ok: true, key: "clan.disbanded", params: { name } };
};

export const fd3 = (actor: string, clanId: string): cr3 => {
  const doc = ld5(clanId);
  if (!doc) return { ok: false, key: "clan.noClan" };
  const name = doc.name;
  const members = [...doc.members];
  dd(doc, `админ ${actor}`);
  pi();
  for (const member of members) {
    const player = fbn(member.name);
    if (!player) continue;
    try {
      player.sendMessage(`клан «${name}» расформирован админом`);
    } catch {
      continue;
    }
  }
  return { ok: true, key: "clan.disbanded", params: { name } };
};

export const cl = (view2: Player, limit: number): string[] => {
  const rows = wi().sort((left, righ) => righ.score - left.score || righ.members - left.members).slice(0, clam2(limit, 1, 25));
  if (rows.length === 0) return [t(view2, "clan.leader.empty")];
  return rows.map((row, posi) =>
    t(view2, "clan.leader.line", { pos: posi + 1, name: row.name, score: row.score, members: row.members, bank: row.bank }),
  );
};

export const cn = (): string[] => index.clanIds.map((id) => index.names[id] ?? id);

export const sr2 = (): string[] => {
  const size2 = index.clanIds
    .map((id) => ({ id, name: index.names[id] ?? id, bytes: (() => {
      const doc = ld5(id);
      return doc ? JSON.stringify(doc).length : -1;
    })() }))
    .sort((left, righ) => righ.bytes - left.bytes);
  const ob4 = size2.filter((row) => row.bytes > clan2.storage.perClanBudgetBytes).length;
  const used = dpb();
  const percent = used < 0 ? 0 : Math.round((used / clan2.storage.totalBudgetBytes) * 100);
  const lines = [
    `кланов: ${index.clanIds.length}/${clan2.storage.maxClans}, размер индекса: ${JSON.stringify(index).length}/${clan2.storage.indexBudgetBytes} байт`,
    `dynamic properties мира: ${used} байт из ${clan2.storage.totalBudgetBytes} (${percent}%)`,
    `документов сверх бюджета: ${ob4}, кэш: ${docs.size}/${cl7}`,
    `лимит участников: ${getTunables().clanMaxMembers}`,
  ];
  for (const row of size2.slice(0, 8)) {
    lines.push(`  ${row.name}: ${row.bytes < 0 ? "нет файла" : `${row.bytes} байт`}`);
  }
  if (percent > clan2.storage.warnPercent) {
    lines.push(`внимание: хранилище заполнено на ${percent}% — сократи составы или удали кланы`);
  }
  return lines;
};

export const fc6 = (): number => {
  let written = 0;
  for (const clanId of [...dd2]) {
    const doc = docs.get(clanId) ?? ld5(clanId);
    if (!doc) {
      dd2.delete(clanId);
      continue;
    }
    if (sd4(doc)) written += 1;
  }
  if (id3) pi();
  return written;
};

export const sm4 = (): number => {
  const online = world.getAllPlayers();
  const byId = new Map<string, Player>();
  for (const player of online) byId.set(player.id, player);
  let chan = 0;
  for (const clanId of index.clanIds) {
    const doc = ld5(clanId);
    if (!doc) continue;
    let dirty = false;
    for (const member of doc.members) {
      const player = byId.get(member.id);
      if (!player) continue;
      if (member.name !== player.name) {
        member.name = player.name;
        dirty = true;
      }
      if (Date.now() - member.lastSeen > 300_000) {
        member.lastSeen = Date.now();
        dirty = true;
      }
    }
    if (dirty) {
      chan += 1;
      td2(doc);
      if (dd2.size >= cl7) fc6();
    }
  }
  return chan;
};

const nc = (doc: cd7, key: string, params?: Record<string, string | number>): void => {
  for (const member of doc.members) {
    const player = fbn(member.name);
    if (!player) continue;
    try {
      player.sendMessage(t(player, "clan.notify", { tag: doc.tag, text: t(player, key, params) }));
    } catch {
      continue;
    }
  }
};

export const ccs = (): { docs: number; dirty: number; clans: number } => ({
  docs: docs.size,
  dirty: dd2.size,
  clans: index.clanIds.length,
});

export const fcbn = (name: string): cd7 | undefined => {
  const lowe = name.trim().toLowerCase();
  for (const clanId of index.clanIds) {
    if ((index.names[clanId] ?? "").toLowerCase() !== lowe) continue;
    return ld5(clanId);
  }
  return undefined;
};

export const if2 = (player: Player): string[] => {
  const lines: string[] = [];
  for (const clanId of index.clanIds) {
    const doc = ld5(clanId);
    if (!doc) continue;
    const invi2 = doc.invites.find((row) => row.id === player.id);
    if (!invi2) continue;
    const minutes = Math.max(0, Math.round((clan2.inviteTtlMs - (Date.now() - invi2.at)) / 60000));
    lines.push(t(player, "clan.invite.line", { name: doc.name, tag: doc.tag, by: invi2.by, minutes }));
  }
  return lines;
};
