import { Player, world } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { audit } from "../security/audit";
import { lwj, swj } from "../kernel/store";
import { cosm, cc3, dona, mk2 } from "./config";
import type { pr2 } from "./progress";
import { md3 } from "./balances";
import { burn, getTunables, metaOf, rb3 } from "./economy";
import "./messages";
import type { cd4, ck, rari, rr3 } from "../types/domain";

const kind3: ck[] = ["trail", "prefix", "suffix", "join"];

let rece: rr3[] = [];
let rd2 = false;

const byId = new Map<string, cd4>(cosm.map((row) => [row.id, row]));

const rc5 = (rarity: rari): string =>
  rarity === "legendary" ? "§6" : rarity === "epic" ? "§5" : rarity === "rare" ? "§b" : "§f";

export const cc = (): cd4[] => cosm;

export const cbi = (id: string): cd4 | undefined => byId.get(id);

export const co3 = (player: Player) => {
  const meta = metaOf(player);
  if (!meta.cosmetics || typeof meta.cosmetics !== "object") {
    meta.cosmetics = { owned: [], rolls: 0, equipped: { trail: "", prefix: "", suffix: "", join: "" } };
  }
  const state = meta.cosmetics;
  state.owned = Array.isArray(state.owned) ? state.owned.filter((id: string) => byId.has(id)) : [];
  state.rolls = Number.isFinite(state.rolls) ? Math.max(0, Math.floor(state.rolls)) : 0;
  if (!state.equipped || typeof state.equipped !== "object") state.equipped = { trail: "", prefix: "", suffix: "", join: "" };
  for (const kind of kind3) {
    const value = state.equipped[kind];
    if (typeof value !== "string" || (value.length > 0 && !state.owned.includes(value))) state.equipped[kind] = "";
  }
  return state;
};

export const dp = (player: Player): string => {
  const meta = metaOf(player);
  if (meta.donorTier === "none" || meta.donorUntil <= Date.now()) return "";
  return dona.tiers[meta.donorTier]?.prefix ?? "";
};

export const oc2 = (player: Player, id: string): boolean => co3(player).owned.includes(id);

export const ev = (player: Player, kind: ck): string => {
  const id = co3(player).equipped[kind];
  if (id.length === 0) return "";
  return byId.get(id)?.value ?? "";
};

export const in2 = (player: Player): string => {
        const prefix = `${metaOf(player).rankTag}${dp(player)}${ev(player, "prefix")}`;
  const suffix = ev(player, "suffix");
  if (prefix.length === 0 && suffix.length === 0) return player.name;
  return `${prefix}${player.name}${suffix}§r`;
};

export const ai = (player: Player): void => {
  try {
    const want = in2(player);
    if (player.nameTag !== want) player.nameTag = want;
  } catch (error) {
    log.debug("cosmetics", `nameTag: ${String(error)}`);
  }
};

export const tf2 = (player: Player): string => {
  const cust = ev(player, "trail");
  if (cust.length > 0) return cust;
  const meta = metaOf(player);
  if (meta.donorTier !== "none" && meta.donorUntil > Date.now() && dona.tiers[meta.donorTier]?.particles) {
    return dona.trailParticle;
  }
  return "";
};

export const st7 = (player: Player): boolean => {
  if (!getTunables().donorTrailsEnabled) return false;
  const id = tf2(player);
  if (id.length === 0) return false;
  const spot = { x: player.location.x, y: player.location.y + 0.4, z: player.location.z };
  try {
    player.dimension.spawnParticle(id, spot);
    return true;
  } catch {
    try {
      player.dimension.spawnParticle(dona.trailFallbackParticle, spot);
      return true;
    } catch (error) {
      log.debug("cosmetics", `trail: ${String(error)}`);
      return false;
    }
  }
};

export const aj = (player: Player): void => {
  const temp = ev(player, "join");
  if (temp.length === 0) return;
  try {
    world.sendMessage(temp.replace("{name}", player.name));
  } catch (error) {
    log.debug("cosmetics", `join: ${String(error)}`);
  }
};

export const ar5 = (playerId: string, name: string, item: string, via: rr3["via"], amount: number, by: string): void => {
  rece.push({ t: Date.now(), playerId, name, item, via, amount, by });
  if (rece.length > dona.receiptsMax) rece = rece.slice(-dona.receiptsMax);
  rd2 = true;
  pr();
};

const pr = (): void => {
  if (!rd2) return;
  swj(mk2.donReceipts, rece);
  rd2 = false;
};

export const lc = (): number => {
  const stor = lwj<rr3[] | undefined>(mk2.donReceipts, undefined);
  rece = Array.isArray(stor) ? stor.filter((row) => !!row && typeof row.playerId === "string").slice(-dona.receiptsMax) : [];
  return rece.length;
};

export const fc = (): void => {
  pr();
};

export const stf = (player: Player): boolean => st7(player);

export const rf = (playerId: string): rr3[] => rece.filter((row) => row.playerId === playerId);

export const rc2 = (): number => rece.length;

export const ph = (player: Player): string[] => {
  const rows = rece.filter((row) => row.playerId === player.id).slice(-12).reverse();
  if (rows.length === 0) return [t(player, "cos.history.empty")];
  return rows.map((row) => {
    const date = new Date(row.t).toISOString().slice(0, 16).replace("T", " ");
    return `${date} · ${row.item} · ${t(player, `cos.via.${row.via}`)}${row.amount > 0 ? ` (${row.amount} ₡)` : ""}${row.by.length > 0 ? ` · ${row.by}` : ""}`;
  });
};

export const cl6 = (player: Player): string[] => {
  const state = co3(player);
  const lines: string[] = [t(player, "cos.body", { coins: state.rolls, price: cc3.priceCoins })];
  for (const kind of kind3) {
    const rows = cosm.filter((row) => row.kind === kind);
    lines.push("");
    lines.push(t(player, `cos.kind.${kind}`));
    for (const row of rows) {
      const owned = state.owned.includes(row.id);
      const equipped = state.equipped[kind] === row.id;
      lines.push(
        equipped
          ? `§a✓ ${row.label}§7 (${row.rarity})`
          : owned
            ? `§e• ${row.label}§7 (${row.rarity}) — ${t(player, "cos.owned")}`
            : `§f· ${row.label}§7 (${row.rarity}) — ${row.priceCoins} ₡`,
      );
    }
  }
  return lines;
};

export const bc4 = (player: Player, id: string): pr2 => {
  const def = byId.get(id);
  if (!def) return { ok: false, key: "cos.unknown" };
  const state = co3(player);
  if (state.owned.includes(id)) return { ok: false, key: "cos.alreadyOwned" };
  const paid = burn(player, def.priceCoins, `cosmetic ${id}`);
  if (!paid.ok) return { ok: false, key: paid.key, params: paid.params };
  state.owned.push(id);
  state.equipped[def.kind] = id;
  md3(player.id);
  ar5(player.id, player.name, def.label, "coins", def.priceCoins, "");
  ai(player);
  audit("cosmetics", "buy", player.name, `${id} за ${def.priceCoins} ₡`);
  return { ok: true, key: "cos.bought", params: { label: def.label, price: def.priceCoins } };
};

const ro5 = (): cd4 | undefined => {
  const total = cosm.reduce((sum, row) => sum + row.weight, 0);
  if (total <= 0) return undefined;
  let value = Math.random() * total;
  for (const row of cosm) {
    value -= row.weight;
    if (value <= 0) return row;
  }
  return cosm[cosm.length - 1];
};

export const rc3 = (player: Player, count: number, ur3: boolean): pr2 & { lines?: string[] } => {
  const pulls = Math.max(1, Math.min(Math.floor(count), cc3.maxRollsPerCall));
  const state = co3(player);
  let paid = 0;
  if (ur3) {
    if (state.rolls < pulls) return { ok: false, key: "cos.roll.missing", params: { need: pulls, have: state.rolls } };
  } else {
    paid = cc3.priceCoins * pulls;
    const burned = burn(player, paid, `${cc3.id} x${pulls}`);
    if (!burned.ok) return { ok: false, key: burned.key, params: burned.params };
  }
  const lines: string[] = [];
  let refu = 0;
  for (let index = 0; index < pulls; index += 1) {
    const def = ro5();
    if (!def) continue;
    if (state.owned.includes(def.id)) {
      const refund = Math.round((cc3.priceCoins * cc3.duplicateRefundPercent) / 100);
      refu += refund;
      lines.push(`§7${def.label} — ${t(player, "cos.duplicate")}`);
      continue;
    }
    state.owned.push(def.id);
    if (state.equipped[def.kind].length === 0) state.equipped[def.kind] = def.id;
    lines.push(`${rc5(def.rarity)}${def.label}`);
    ar5(player.id, player.name, def.label, ur3 ? "roll" : "coins", ur3 ? 0 : cc3.priceCoins, "");
  }
  if (ur3) state.rolls -= pulls;
  if (refu > 0) {
    rb3(player, refu, "дубликат косметики");
    lines.push(`§a+${refu} ₡ ${t(player, "cos.refund")}`);
    ar5(player.id, player.name, t(player, "cos.refund"), "refund", refu, "");
  }
  state.rolls = Math.max(0, state.rolls);
  metaOf(player).updatedAt = Date.now();
  md3(player.id);
  ai(player);
  return {
    ok: true,
    key: "cos.roll.result",
    params: { count: pulls, paid: ur3 ? 0 : paid },
    lines,
  };
};

export const gr3 = (player: Player, count: number, reason: string): number => {
  const clea2 = Math.max(0, Math.floor(count));
  if (clea2 === 0) return 0;
  const state = co3(player);
  state.rolls += clea2;
  metaOf(player).updatedAt = Date.now();
  md3(player.id);
  ar5(player.id, player.name, `${t(player, "cos.roll.grant")} x${clea2}`, "gift", 0, reason);
  return clea2;
};

export const grantCosmetic = (actor: string, player: Player, id: string): pr2 => {
  const def = byId.get(id);
  if (!def) return { ok: false, key: "cos.unknown" };
  const state = co3(player);
  if (state.owned.includes(id)) return { ok: false, key: "cos.alreadyOwned" };
  state.owned.push(id);
  state.equipped[def.kind] = id;
  metaOf(player).updatedAt = Date.now();
  md3(player.id);
  ar5(player.id, player.name, def.label, "gift", 0, actor);
  ai(player);
  audit("cosmetics", "grant", player.name, `${id} от ${actor}`);
  return { ok: true, key: "cos.granted", params: { label: def.label } };
};

export const equipCosmetic = (player: Player, kind: ck, id: string): pr2 => {
  if (!kind3.includes(kind)) return { ok: false, key: "cos.unknown" };
  const state = co3(player);
  if (id.length > 0) {
    const def = byId.get(id);
    if (!def || def.kind !== kind) return { ok: false, key: "cos.unknown" };
    if (!state.owned.includes(id)) return { ok: false, key: "cos.notOwned" };
  }
  state.equipped[kind] = id;
  metaOf(player).updatedAt = Date.now();
  md3(player.id);
  ai(player);
  return { ok: true, key: "cos.equipped", params: { kind: t(player, `cos.kind.${kind}`), label: id.length === 0 ? t(player, "cos.none") : byId.get(id)?.label ?? id } };
};

export const cr = (): string[] => [
  `предметов в каталоге: ${cosm.length}, чеков в истории: ${rece.length}/${dona.receiptsMax}`,
  `цена кейса: ${cc3.priceCoins} ₡, возврат за дубликат: ${cc3.duplicateRefundPercent}%`,
  `донатные подарки: ${Object.entries(dona.tiers).filter(([tier]) => tier !== "none").map(([tier, row]) => `${tier}=${row.giftRolls}`).join(" ")}`,
];

