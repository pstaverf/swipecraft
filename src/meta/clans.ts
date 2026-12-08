import { Player, world } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { cwj, dpb, lwj, saveWorldJson } from "../kernel/store";
import { clmp, uniqueId } from "../kernel/util";
import { audit, notifyAdmins } from "../security/audit";
import { CLANS, mtk } from "./config";
import { ab, bala, burn, burnAccount, dta, getTunables, tba, wfa } from "./economy";
import "./messages";
import type { clnd, clnm, cr2, clnw, clns } from "../types/domain";

export interface clnr {
  ok: boolean;
  key: string;
  params?: Record<string, string | number>;
}

const nmr = /^[0-9A-Za-zА-Яа-яЁё_\-]{3,20}$/;
const tgr = /^[0-9A-Za-zА-Яа-яЁё]{3,6}$/;
const cach = 40;
const DAY_MS = 86_400_000;

let index: clns = { clanIds: [], byPlayer: {}, names: {}, totalBytes: 0 };
let inde = false;

const docs = new Map<string, clnd>();
const dd = new Set<string>();

const ko = (clanId: string): string => `${mtk.clanPrefix}${clanId}`;

const aio = (clanId: string): string => `clan:${clanId}`;

const clon = (source: clns): clns => JSON.parse(JSON.stringify(source)) as clns;

const pi = (): void => {
  const copy = clon(index);
  const bytes = JSON.stringify(copy).length;
  if (bytes > CLANS.storage.indexBudgetBytes) {
    notifyAdmins(`[clans] индекс кланов раздут (${bytes} байт): удали неактивные кланы`);
    return;
  }
  index.totalBytes = bytes;
  saveWorldJson(mtk.clans, index);
  inde = false;
};

const nd = (raw: Partial<clnd>, clanId: string): clnd => ({
  id: clanId,
  name: typeof raw.name === "string" ? raw.name : clanId,
  tag: typeof raw.tag === "string" ? raw.tag : "???",
  createdAt: typeof raw.createdAt === "number" ? raw.createdAt : Date.now(),
  updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : Date.now(),
  board: typeof raw.board === "string" ? raw.board.slice(0, CLANS.boardChars) : "",
  bank: 0,
  home: raw.home && typeof raw.home.x === "number" ? raw.home : undefined,
  members: Array.isArray(raw.members) ? raw.members.filter((member): member is clnm => !!member && typeof member.id === "string") : [],
  invites: Array.isArray(raw.invites) ? raw.invites.filter((row) => !!row && typeof row.id === "string") : [],
  wars: Array.isArray(raw.wars) ? raw.wars.filter((row): row is clnw => !!row && typeof row.clanId === "string") : [],
  score: typeof raw.score === "number" ? raw.score : 0,
  wins: typeof raw.wins === "number" ? raw.wins : 0,
  losses: typeof raw.losses === "number" ? raw.losses : 0,
  cooldownAt: typeof raw.cooldownAt === "number" ? raw.cooldownAt : 0,
  warnedAt: typeof raw.warnedAt === "number" ? raw.warnedAt : 0,
  bankDay: typeof raw.bankDay === "number" ? raw.bankDay : 0,
  bankWithdrawn: typeof raw.bankWithdrawn === "number" ? raw.bankWithdrawn : 0,
  homeReadyAt: raw.homeReadyAt && typeof raw.homeReadyAt === "object" ? raw.homeReadyAt : {},
});

const budgetOk = (eb: number): boolean => {
  const used = dpb();
  if (used < 0) return true;
  return used + eb < CLANS.storage.totalBudgetBytes;
};

const svdc = (doc: clnd): boolean => {
  doc.bank = ab(aio(doc.id));
  const bytes = JSON.stringify(doc).length;
  if (bytes > CLANS.storage.perClanBudgetBytes) {
    log.error("clans", `${doc.name}: документ ${bytes} байт превышает лимит ${CLANS.storage.perClanBudgetBytes}`);
    return false;
  }
  if (!budgetOk(bytes + 128)) {
    notifyAdmins(`[clans] глобальное хранилище dynamic properties переполнено: ${doc.name} не сохранён, данные в памяти`);
    return false;
  }
  saveWorldJson(ko(doc.id), doc);
  dd.delete(doc.id);
  return true;
};

const lddc = (clanId: string): clnd | undefined => {
  const cchd = docs.get(clanId);
  if (cchd) return cchd;
  if (docs.size >= cach) {
    for (const id of docs.keys()) {
      if (dd.has(id)) continue;
      docs.delete(id);
      break;
    }
  }
  const raw = lwj<Partial<clnd> | undefined>(ko(clanId), undefined);
  if (!raw) return undefined;
  const doc = nd(raw, clanId);
  docs.set(clanId, doc);
  return doc;
};

const touc = (doc: clnd): void => {
  doc.updatedAt = Date.now();
  dd.add(doc.id);
};

const comm = (doc: clnd): boolean => {
  const ok = svdc(doc);
  if (inde) pi();
  return ok;
};

export const loadClans = (): number => {
  const sto2 = lwj<clns | undefined>(mtk.clans, undefined);
  if (sto2 && typeof sto2 === "object") {
    index = {
      clanIds: Array.isArray(sto2.clanIds) ? sto2.clanIds.filter((id): id is string => typeof id === "string") : [],
      byPlayer: sto2.byPlayer && typeof sto2.byPlayer === "object" ? sto2.byPlayer : {},
      names: sto2.names && typeof sto2.names === "object" ? sto2.names : {},
      totalBytes: typeof sto2.totalBytes === "number" ? sto2.totalBytes : 0,
    };
  }
  for (const clanId of index.clanIds) lddc(clanId);
  return index.clanIds.length;
};

export const cio = (playerId: string): string | undefined => index.byPlayer[playerId];

export const clnf = (playerId: string): clnd | undefined => {
  const clanId = index.byPlayer[playerId];
  return clanId ? lddc(clanId) : undefined;
};

export const memb = (doc: clnd, playerId: string): clnm | undefined =>
  doc.members.find((member) => member.id === playerId);

export const rlf = (doc: clnd, playerId: string): cr2 | undefined => memb(doc, playerId)?.role;

export const cnd = (doc: clnd, playerId: string, action: string): boolean => {
  const role = rlf(doc, playerId);
  if (!role) return false;
  return CLANS.rolePermissions[role].includes(action);
};

const fbn = (name: string): Player | undefined => {
  const lowe = name.toLowerCase();
  return world.getAllPlayers().find((player) => player.name.toLowerCase() === lowe);
};

const sncm = (doc: clnd): void => {
  const now = Date.now();
  let changed = false;
  for (const member of doc.members) {
    const player = fbn(member.name);
    if (!player) continue;
    if (player.id !== member.id) continue;
    if (member.lastSeen + 300_000 < now) {
      member.lastSeen = now;
      changed = true;
    }
  }
  if (changed) touc(doc);
};

export const cs2 = (player: Player): string[] => {
  const doc = clnf(player.id);
  if (!doc) {
    const invites = nvts(player);
    const lines = [t(player, "clan.none")];
    if (invites.length > 0) lines.push(...invites);
    return lines;
  }
  sncm(doc);
  const member = memb(doc, player.id);
  const bank = ab(aio(doc.id));
  const lines = [t(player, "clan.status.header", { name: doc.name, tag: doc.tag, members: doc.members.length, max: getTunables().clanMaxMembers })];
  lines.push(t(player, "clan.status.role", { role: member?.role ?? "—" }));
  lines.push(t(player, "clan.status.score", { score: doc.score, wins: doc.wins, losses: doc.losses }));
  lines.push(t(player, "clan.status.bank", { bank }));
  lines.push(
    doc.home
      ? t(player, "clan.status.home", {
          coords: `${Math.round(doc.home.x)} ${Math.round(doc.home.y)} ${Math.round(doc.home.z)} (${doc.home.dimensionId})`,
          cost: CLANS.homeTeleportCost,
          cooldown: Math.round(CLANS.homeCooldownMs / 60000),
        })
      : t(player, "clan.status.homeNone"),
  );
  if (doc.board.length > 0) lines.push(t(player, "clan.status.board", { text: doc.board }));
  for (const war of doc.wars) {
    const enemy = lddc(war.clanId);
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
  const doc = clnf(player.id);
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

export const crtc = (player: Player, name: string, tag: string, fee: number): clnr => {
  const clnn = name.trim();
  const clnt = tag.trim().toUpperCase();
  if (!nmr.test(clnn)) return { ok: false, key: "clan.name.invalid" };
  if (!tgr.test(clnt)) return { ok: false, key: "clan.tag.invalid" };
  if (index.byPlayer[player.id]) return { ok: false, key: "clan.already" };
  if (Object.values(index.names).includes(clnn)) return { ok: false, key: "clan.name.taken" };
  if (index.clanIds.length >= CLANS.storage.maxClans) return { ok: false, key: "clan.limit" };
  const proj = JSON.stringify({ ...index, clanIds: [...index.clanIds, "x"] }).length + CLANS.storage.perClanBudgetBytes;
  if (!budgetOk(proj)) {
    notifyAdmins("[clans] создание клана заблокировано: хранилище dynamic properties близко к лимиту");
    return { ok: false, key: "clan.storage" };
  }
  const clanId = uniqueId("c");
  if (fee > 0) {
    const burned = burn(player, fee, "clan create");
    if (!burned.ok) return { ok: false, key: burned.key, params: burned.params };
  }
  const doc: clnd = nd(
    {
      id: clanId,
      name: clnn,
      tag: clnt,
      members: [{ id: player.id, name: player.name, role: "leader", joinedAt: Date.now(), lastSeen: Date.now(), kills: 0, points: 0 }],
    },
    clanId,
  );
  if (!svdc(doc)) {
    if (fee > 0) dta(player, aio(clanId), clnn, fee);
    return { ok: false, key: "clan.storage" };
  }
  docs.set(clanId, doc);
  index.clanIds.push(clanId);
  index.byPlayer[player.id] = clanId;
  index.names[clanId] = clnn;
  inde = true;
  pi();
  audit("clans", "create", player.name, `${clnn} [${clnt}] ${fee}`);
  return { ok: true, key: "clan.created", params: { name: clnn, tag: clnt, fee } };
};

export const invi = (player: Player, targetName: string): clnr => {
  const doc = clnf(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (!cnd(doc, player.id, "invite")) return { ok: false, key: "clan.perm" };
  const target = fbn(targetName);
  if (!target) return { ok: false, key: "clan.offline" };
  if (index.byPlayer[target.id]) return { ok: false, key: "clan.targetBusy" };
  if (doc.members.length >= getTunables().clanMaxMembers) return { ok: false, key: "clan.full", params: { max: getTunables().clanMaxMembers } };
  if (doc.invites.some((row) => row.id === target.id)) return { ok: false, key: "clan.invited" };
  doc.invites = doc.invites.filter((row) => Date.now() - row.at < CLANS.inviteTtlMs).slice(-CLANS.maxInvites);
  doc.invites.push({ id: target.id, name: target.name, at: Date.now(), by: player.name });
  touc(doc);
  comm(doc);
  audit("clans", "invite", `${player.name}->${target.name}`, doc.name);
  try {
    target.sendMessage(t(target, "clan.invite.notify", { by: player.name, name: doc.name, tag: doc.tag }));
  } catch {
    return { ok: true, key: "clan.inviteSent", params: { name: target.name } };
  }
  return { ok: true, key: "clan.inviteSent", params: { name: target.name } };
};

export const jc = (player: Player): clnr => {
  if (index.byPlayer[player.id]) return { ok: false, key: "clan.already" };
  for (const clanId of index.clanIds) {
    const doc = lddc(clanId);
    if (!doc) continue;
    const nvt = doc.invites.find((row) => row.id === player.id);
    if (!nvt) continue;
    if (Date.now() - nvt.at > CLANS.inviteTtlMs) {
      doc.invites = doc.invites.filter((row) => row.id !== player.id);
      touc(doc);
      comm(doc);
      continue;
    }
    if (doc.members.length >= getTunables().clanMaxMembers) return { ok: false, key: "clan.full", params: { max: getTunables().clanMaxMembers } };
    doc.members.push({ id: player.id, name: player.name, role: "member", joinedAt: Date.now(), lastSeen: Date.now(), kills: 0, points: 0 });
    doc.invites = doc.invites.filter((row) => row.id !== player.id);
    index.byPlayer[player.id] = doc.id;
    inde = true;
    touc(doc);
    comm(doc);
    pi();
    nc(doc, "clan.notify.joined", { name: player.name });
    audit("clans", "join", player.name, doc.name);
    return { ok: true, key: "clan.joined", params: { name: doc.name } };
  }
  return { ok: false, key: "clan.noInvite" };
};

export const lc = (player: Player): clnr => {
  const doc = clnf(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  const member = memb(doc, player.id);
  if (!member) return { ok: false, key: "clan.none" };
  if (member.role === "leader") {
    const succ = doc.members.find((row) => row.role === "officer") ?? doc.members.find((row) => row.id !== player.id);
    if (!succ) return disb(player, false);
    succ.role = "leader";
    doc.members = doc.members.filter((row) => row.id !== player.id);
    delete index.byPlayer[player.id];
    inde = true;
    touc(doc);
    comm(doc);
    pi();
    nc(doc, "clan.notify.left", { name: player.name });
    audit("clans", "leave", player.name, `${doc.name} (лидер → ${succ.name})`);
    return { ok: true, key: "clan.left", params: { name: doc.name } };
  }
  doc.members = doc.members.filter((row) => row.id !== player.id);
  delete index.byPlayer[player.id];
  inde = true;
  touc(doc);
  comm(doc);
  pi();
  nc(doc, "clan.notify.left", { name: player.name });
  audit("clans", "leave", player.name, doc.name);
  return { ok: true, key: "clan.left", params: { name: doc.name } };
};

export const km = (player: Player, targetName: string): clnr => {
  const doc = clnf(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (!cnd(doc, player.id, "kick")) return { ok: false, key: "clan.perm" };
  const target = doc.members.find((row) => row.name.toLowerCase() === targetName.trim().toLowerCase());
  if (!target) return { ok: false, key: "clan.noTarget" };
  if (target.id === player.id) return { ok: false, key: "clan.selfKick" };
  if (target.role === "leader") return { ok: false, key: "clan.kickLeader" };
  const acto = rlf(doc, player.id);
  if (acto === "officer" && target.role === "officer") return { ok: false, key: "clan.perm" };
  doc.members = doc.members.filter((row) => row.id !== target.id);
  delete index.byPlayer[target.id];
  inde = true;
  touc(doc);
  comm(doc);
  pi();
  nc(doc, "clan.notify.kicked", { name: target.name });
  audit("clans", "kick", `${player.name}->${target.name}`, doc.name);
  return { ok: true, key: "clan.kicked", params: { name: target.name } };
};

export const setr = (player: Player, targetName: string, role: cr2): clnr => {
  const doc = clnf(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (rlf(doc, player.id) !== "leader") return { ok: false, key: "clan.needLeader" };
  const target = doc.members.find((row) => row.name.toLowerCase() === targetName.trim().toLowerCase());
  if (!target) return { ok: false, key: "clan.noTarget" };
  if (target.role === "leader") return { ok: false, key: "clan.leadImmune" };
  if (role === "leader") {
    target.role = "leader";
    const old = memb(doc, player.id);
    if (old) old.role = "officer";
  } else {
    target.role = role;
  }
  touc(doc);
  comm(doc);
  nc(doc, "clan.notify.role", { name: target.name, role: target.role });
  audit("clans", "role", `${player.name}->${target.name}`, `${doc.name} ${target.role}`);
  return { ok: true, key: "clan.roleSet", params: { name: target.name, role: target.role } };
};

export const stbr = (player: Player, text: string): clnr => {
  const doc = clnf(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (!cnd(doc, player.id, "board")) return { ok: false, key: "clan.perm" };
  const cln = text.replace(/[\n\r]/g, " ").trim().slice(0, CLANS.boardChars);
  doc.board = cln;
  touc(doc);
  if (!comm(doc)) return { ok: false, key: "clan.storage" };
  nc(doc, "clan.notify.board", { name: player.name });
  audit("clans", "board", player.name, doc.name);
  return { ok: true, key: "clan.boardSet", params: { chars: cln.length } };
};

export const setHome = (player: Player, cost: number): clnr => {
  const doc = clnf(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (!cnd(doc, player.id, "home")) return { ok: false, key: "clan.perm" };
      const previous = doc.home;
  doc.home = { x: player.location.x, y: player.location.y, z: player.location.z, dimensionId: player.dimension.id };
  touc(doc);
  if (!comm(doc)) {
    doc.home = previous;
    touc(doc);
    comm(doc);
    return { ok: false, key: "clan.storage" };
  }
  if (cost > 0) {
    const burned = burn(player, cost, "clan home");
    if (!burned.ok) {
      doc.home = previous;
      touc(doc);
      comm(doc);
      return { ok: false, key: burned.key, params: burned.params };
    }
  }
  nc(doc, "clan.notify.home", { name: player.name });
  audit("clans", "home", player.name, `${doc.name} ${Math.round(player.location.x)} ${Math.round(player.location.y)} ${Math.round(player.location.z)}`);
  return { ok: true, key: "clan.homeSet", params: { cost } };
};

export const teleportHome = (player: Player, cost: number): clnr => {
  const doc = clnf(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (!doc.home) return { ok: false, key: "clan.noHome" };
  const now = Date.now();
  const read = doc.homeReadyAt[player.id] ?? 0;
  if (read > now) return { ok: false, key: "clan.homeCooldown", params: { seconds: Math.ceil((read - now) / 1000) } };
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
  doc.homeReadyAt[player.id] = now + CLANS.homeCooldownMs;
  touc(doc);
  comm(doc);
  let charged = 0;
  if (cost > 0) {
    const burned = burn(player, cost, "clan home tp");
    if (burned.ok) charged = cost;
  }
  return { ok: true, key: "clan.homeTp", params: { cost: charged } };
};

export const depo = (player: Player, amount: number): clnr => {
  const doc = clnf(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (amount <= 0) return { ok: false, key: "clan.amount" };
  const result = dta(player, aio(doc.id), doc.name, amount);
  touc(doc);
  comm(doc);
  audit("clans", "bank-in", player.name, `${doc.name} ${Math.floor(amount)}`);
  return { ok: result.ok, key: result.ok ? "clan.deposited" : result.key, params: result.params };
};

export const wthd = (player: Player, amount: number): clnr => {
  const doc = clnf(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (!cnd(doc, player.id, "bank")) return { ok: false, key: "clan.perm" };
  const cln = Math.floor(amount);
  if (cln <= 0) return { ok: false, key: "clan.amount" };
  const day = Math.floor(Date.now() / DAY_MS);
  if (doc.bankDay !== day) {
    doc.bankDay = day;
    doc.bankWithdrawn = 0;
  }
  if (doc.bankWithdrawn + cln > CLANS.withdrawMaxPerDay) {
    return { ok: false, key: "clan.withdrawCap", params: { left: Math.max(0, CLANS.withdrawMaxPerDay - doc.bankWithdrawn) } };
  }
  const result = wfa(player, aio(doc.id), cln);
  if (!result.ok) return { ok: false, key: result.key, params: result.params };
  doc.bankWithdrawn += cln;
  touc(doc);
  comm(doc);
  audit("clans", "bank-out", player.name, `${doc.name} ${cln}`);
  return { ok: true, key: "clan.withdrawn", params: { amount: cln } };
};

const escr = (left: string, righ: string): string => `war:${[left, righ].sort().join("+")}`;

export const wi = (): { id: string; name: string; members: number; bank: number; score: number; wars: number }[] =>
  index.clanIds
    .map((id) => lddc(id))
    .filter((doc): doc is clnd => !!doc)
    .map((doc) => ({
      id: doc.id,
      name: doc.name,
      members: doc.members.length,
      bank: ab(aio(doc.id)),
      score: doc.score,
      wars: doc.wars.filter((war) => war.endsAt > Date.now()).length,
    }));

export const dw = (player: Player, nmnm: string, stake: number): clnr => {
  const doc = clnf(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (!cnd(doc, player.id, "war")) return { ok: false, key: "clan.perm" };
  const enemy = wi().find((row) => row.name.toLowerCase() === nmnm.trim().toLowerCase());
  if (!enemy) return { ok: false, key: "clan.enemyNotFound" };
  if (enemy.id === doc.id) return { ok: false, key: "clan.enemySelf" };
  const ed = lddc(enemy.id);
  if (!ed) return { ok: false, key: "clan.enemyNotFound" };
  if (doc.members.length < CLANS.war.minMembers || ed.members.length < CLANS.war.minMembers) {
    return { ok: false, key: "clan.enemySmall", params: { min: CLANS.war.minMembers } };
  }
  if (doc.cooldownAt > Date.now()) return { ok: false, key: "clan.warCooldown", params: { hours: Math.ceil((doc.cooldownAt - Date.now()) / 3_600_000) } };
  if (doc.wars.some((war) => war.clanId === enemy.id && war.endsAt > Date.now())) return { ok: false, key: "clan.warActive" };
  const cln = Math.floor(stake);
  if (cln < CLANS.war.stakeMin || cln > CLANS.war.stakeMax) {
    return { ok: false, key: "clan.stakeRange", params: { min: CLANS.war.stakeMin, max: CLANS.war.stakeMax } };
  }
  const fee = Math.max(1, Math.round((cln * CLANS.war.feePercent) / 100));
  if (ab(aio(doc.id)) < cln + fee) {
    return { ok: false, key: "clan.stakeLow", params: { need: cln + fee, have: ab(aio(doc.id)) } };
  }
  burnAccount(aio(doc.id), fee, `war fee ${doc.name}`);
  if (!tba(aio(doc.id), escr(doc.id, enemy.id), cln, 0)) {
    return { ok: false, key: "clan.stakeLow", params: { need: cln, have: ab(aio(doc.id)) } };
  }
  const war: clnw = {
    clanId: enemy.id,
    startedAt: Date.now(),
    endsAt: Date.now() + CLANS.war.durationMs,
    mine: 0,
    theirs: 0,
    stake: cln,
    matched: false,
    attack: true,
    settled: false,
  };
  doc.wars.push(war);
  ed.wars.push({ ...war, clanId: doc.id, mine: 0, theirs: 0, attack: false });
  touc(doc);
  touc(ed);
  comm(doc);
  comm(ed);
  nc(ed, "clan.notify.warDeclare", { enemy: doc.name, stake: cln });
  nc(doc, "clan.notify.warAccepted", { enemy: ed.name });
  audit("clans", "war-declare", `${doc.name}->${ed.name}`, `stake ${cln}, fee ${fee}`);
  return { ok: true, key: "clan.warDeclared", params: { enemy: ed.name, stake: cln, fee } };
};

export const aw = (player: Player, nmnm: string): clnr => {
  const doc = clnf(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  if (!cnd(doc, player.id, "war")) return { ok: false, key: "clan.perm" };
  const war = doc.wars.find((row) => {
    const othe = lddc(row.clanId);
    return !row.matched && row.endsAt > Date.now() && (othe?.name.toLowerCase() === nmnm.trim().toLowerCase() || row.clanId === nmnm.trim());
  });
  if (!war) return { ok: false, key: "clan.warNotFound" };
  const stake = war.stake;
  if (ab(aio(doc.id)) < stake) return { ok: false, key: "clan.stakeLow", params: { need: stake, have: ab(aio(doc.id)) } };
  if (!tba(aio(doc.id), escr(doc.id, war.clanId), stake, 0)) return { ok: false, key: "clan.stakeLow", params: { need: stake, have: 0 } };
  war.matched = true;
  const enemy = lddc(war.clanId);
  if (enemy) {
    const mirr = enemy.wars.find((row) => row.clanId === doc.id);
    if (mirr) mirr.matched = true;
    touc(enemy);
    comm(enemy);
    nc(enemy, `«${doc.name}» принял вызов, эскроу удвоен`);
  }
  touc(doc);
  comm(doc);
  audit("clans", "war-accept", `${doc.name}<->${enemy?.name ?? war.clanId}`, `stake ${stake}`);
  return { ok: true, key: "clan.warAccepted", params: { stake } };
};

export const onPvpKill = (killer: Player, victim: Player): void => {
  const kd = clnf(killer.id);
  if (!kd) return;
  const vd = clnf(victim.id);
  const member = memb(kd, killer.id);
  if (member) {
    member.kills += 1;
    touc(kd);
  }
  if (!vd || vd.id === kd.id) {
    if (member) member.points += 1;
    comm(kd);
    return;
  }
  const war = kd.wars.find((row) => row.clanId === vd.id && row.endsAt > Date.now());
  if (!war) {
    comm(kd);
    return;
  }
  war.mine += CLANS.war.pointPerKill;
  if (member) member.points += CLANS.war.pointPerKill;
  const mirr = vd.wars.find((row) => row.clanId === kd.id);
  if (mirr) {
    mirr.theirs += CLANS.war.pointPerKill;
    touc(vd);
    comm(vd);
  }
  touc(kd);
  comm(kd);
  nc(kd, "clan.notify.warPoint", { name: killer.name, points: CLANS.war.pointPerKill, mine: war.mine, theirs: war.theirs });
};

export const sw = (): number => {
  const now = Date.now();
  let settled = 0;
  for (const clanId of [...index.clanIds]) {
    const doc = lddc(clanId);
    if (!doc) continue;
    const fnsh = doc.wars.filter((row) => row.endsAt <= now);
    if (fnsh.length === 0) continue;
    for (const war of fnsh) {
      const enemy = lddc(war.clanId);
      const scrw = escr(doc.id, war.clanId);
      const pool = ab(scrw);
      const mw = war.mine > war.theirs;
      const draw = war.mine === war.theirs;
      if (pool > 0) {
        if (draw) {
          tba(scrw, aio(doc.id), war.stake, 0);
        } else if (mw) {
          tba(scrw, aio(doc.id), pool, 0);
        } else if (war.matched && enemy) {
          tba(scrw, aio(enemy.id), pool, 0);
        } else {
          burnAccount(scrw, pool, "war forfeit");
        }
      }
      if (!war.settled) {
        if (mw) {
          doc.score += CLANS.war.pointBonusForWin;
          doc.wins += 1;
          if (enemy) enemy.losses += 1;
        } else if (!draw) {
          doc.losses += 1;
          if (enemy) {
            enemy.score += CLANS.war.pointBonusForWin;
            enemy.wins += 1;
          }
        }
        doc.cooldownAt = now + CLANS.war.cooldownMs;
        if (enemy) {
          enemy.cooldownAt = Math.max(enemy.cooldownAt, now + CLANS.war.cooldownMs);
          touc(enemy);
          comm(enemy);
        }
        audit("clans", "war-settle", `${doc.name}<->${enemy?.name ?? war.clanId}`, `${war.mine}:${war.theirs}, эскроу ${pool}`);
      }
      settled += 1;
    }
    doc.wars = doc.wars.filter((row) => row.endsAt > now);
    touc(doc);
    comm(doc);
  }
  return settled;
};

export const prun = (): number => {
  const cuto = Date.now() - CLANS.inactivityDays * DAY_MS;
  const wc = Date.now() - (CLANS.inactivityDays - 3) * DAY_MS;
  let rmvd = 0;
  for (const clanId of [...index.clanIds]) {
    const doc = lddc(clanId);
    if (!doc) {
      index.clanIds = index.clanIds.filter((row) => row !== clanId);
      inde = true;
      continue;
    }
    const last = doc.members.reduce((max, member) => Math.max(max, member.lastSeen), doc.createdAt);
    if (last > wc) continue;
    if (doc.wars.some((war) => war.endsAt > Date.now())) continue;
    if (last > cuto) {
      if (doc.warnedAt === 0) {
        doc.warnedAt = Date.now();
        touc(doc);
        comm(doc);
        notifyAdmins(`[clans] «${doc.name}» неактивен ${CLANS.inactivityDays - 3} дней — удаление через 3 дня`);
        nc(doc, "clan.notify.prune");
      }
      continue;
    }
    rmvd += 1;
    notifyAdmins(`[clans] «${doc.name}» удалён за неактивность, казна ${ab(aio(doc.id))} сожжена`);
    destroyDoc(doc, "auto-prune");
  }
  if (inde) pi();
  return rmvd;
};

const destroyDoc = (doc: clnd, reason: string): void => {
  for (const member of doc.members) delete index.byPlayer[member.id];
  for (const nvt of doc.invites) delete index.byPlayer[nvt.id];
  index.clanIds = index.clanIds.filter((row) => row !== doc.id);
  delete index.names[doc.id];
  inde = true;
  docs.delete(doc.id);
  dd.delete(doc.id);
  cwj(ko(doc.id));
  const bank = ab(aio(doc.id));
  if (bank > 0) burnAccount(aio(doc.id), bank, `clan disbanded (${reason})`);
  audit("clans", "disband", doc.name, reason);
};

export const disb = (player: Player, al: boolean): clnr => {
  const doc = clnf(player.id);
  if (!doc) return { ok: false, key: "clan.none" };
  const role = rlf(doc, player.id);
  if (role !== "leader" && !al) return { ok: false, key: "clan.needLeader" };
  const name = doc.name;
  destroyDoc(doc, `роспуск от ${player.name}`);
  pi();
  return { ok: true, key: "clan.disbanded", params: { name } };
};

export const forc = (actor: string, clanId: string): clnr => {
  const doc = lddc(clanId);
  if (!doc) return { ok: false, key: "clan.noClan" };
  const name = doc.name;
  const members = [...doc.members];
  destroyDoc(doc, `админ ${actor}`);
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

export const cl = (vwr: Player, limit: number): string[] => {
  const rows = wi().sort((left, righ) => righ.score - left.score || righ.members - left.members).slice(0, clmp(limit, 1, 25));
  if (rows.length === 0) return [t(vwr, "clan.leader.empty")];
  return rows.map((row, posi) =>
    t(vwr, "clan.leader.line", { pos: posi + 1, name: row.name, score: row.score, members: row.members, bank: row.bank }),
  );
};

export const cn = (): string[] => index.clanIds.map((id) => index.names[id] ?? id);

export const stor = (): string[] => {
  const szs = index.clanIds
    .map((id) => ({ id, name: index.names[id] ?? id, bytes: (() => {
      const doc = lddc(id);
      return doc ? JSON.stringify(doc).length : -1;
    })() }))
    .sort((left, righ) => righ.bytes - left.bytes);
  const over = szs.filter((row) => row.bytes > CLANS.storage.perClanBudgetBytes).length;
  const used = dpb();
  const percent = used < 0 ? 0 : Math.round((used / CLANS.storage.totalBudgetBytes) * 100);
  const lines = [
    `кланов: ${index.clanIds.length}/${CLANS.storage.maxClans}, размер индекса: ${JSON.stringify(index).length}/${CLANS.storage.indexBudgetBytes} байт`,
    `dynamic properties мира: ${used} байт из ${CLANS.storage.totalBudgetBytes} (${percent}%)`,
    `документов сверх бюджета: ${over}, кэш: ${docs.size}/${cach}`,
    `лимит участников: ${getTunables().clanMaxMembers}`,
  ];
  for (const row of szs.slice(0, 8)) {
    lines.push(`  ${row.name}: ${row.bytes < 0 ? "нет файла" : `${row.bytes} байт`}`);
  }
  if (percent > CLANS.storage.warnPercent) {
    lines.push(`внимание: хранилище заполнено на ${percent}% — сократи составы или удали кланы`);
  }
  return lines;
};

export const fc4 = (): number => {
  let written = 0;
  for (const clanId of [...dd]) {
    const doc = docs.get(clanId) ?? lddc(clanId);
    if (!doc) {
      dd.delete(clanId);
      continue;
    }
    if (svdc(doc)) written += 1;
  }
  if (inde) pi();
  return written;
};

export const sync = (): number => {
  const online = world.getAllPlayers();
  const byId = new Map<string, Player>();
  for (const player of online) byId.set(player.id, player);
  let changed = 0;
  for (const clanId of index.clanIds) {
    const doc = lddc(clanId);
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
      changed += 1;
      touc(doc);
      if (dd.size >= cach) fc4();
    }
  }
  return changed;
};

const nc = (doc: clnd, key: string, params?: Record<string, string | number>): void => {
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
  dirty: dd.size,
  clans: index.clanIds.length,
});

export const fcbn = (name: string): clnd | undefined => {
  const lowe = name.trim().toLowerCase();
  for (const clanId of index.clanIds) {
    if ((index.names[clanId] ?? "").toLowerCase() !== lowe) continue;
    return lddc(clanId);
  }
  return undefined;
};

export const nvts = (player: Player): string[] => {
  const lines: string[] = [];
  for (const clanId of index.clanIds) {
    const doc = lddc(clanId);
    if (!doc) continue;
    const nvt = doc.invites.find((row) => row.id === player.id);
    if (!nvt) continue;
    const minutes = Math.max(0, Math.round((CLANS.inviteTtlMs - (Date.now() - nvt.at)) / 60000));
    lines.push(t(player, "clan.invite.line", { name: doc.name, tag: doc.tag, by: nvt.by, minutes }));
  }
  return lines;
};
