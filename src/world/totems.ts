import { ItemStack, Player } from "@minecraft/server";
import { conf3, sk2 } from "../config";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, swj } from "../kernel/store";
import { rt2 } from "../kernel/ticker";
import { clam2, si6 } from "../kernel/util";
import { audit, na } from "../security/audit";
import { gg } from "../security/anticheat";
import { burn, getTunables, metaOf, rb3, sp2 } from "../meta/economy";
import { gs3 } from "./season";
import type { EntityHurtBeforeEvent, EntityHealthComponent } from "@minecraft/server";
import type { tr, tr4, tr6, tti2, ttv } from "../types/domain";
import "./messages";

const cfg = conf3.totems;
const sr7 = /#([a-z0-9]{4,12})(?:\s|$)/;
const emer = "minecraft:emerald";

const er = (season: number): tr => ({ season, rows: [], day: {}, lastSave: {} });

let state: tr = er(0);
let load = false;

const immunity = new Map<string, number>();

const dk = (now = Date.now()): string => new Date(now).toISOString().slice(0, 10);

const result = (ok: boolean, key: string, params?: Record<string, string | number>): tr4 => ({ ok, key, params });

const save = (): void => {
  try {
    swj(sk2.totems, state);
  } catch (error) {
    log.error("totems", `не удалось сохранить реестр: ${String(error)}`);
  }
};

const gs2 = (salt: number): string =>
  `${Date.now().toString(36).slice(-5)}${clam2(Math.floor(salt), 0, 4095).toString(36).padStart(3, "0")}`;

const ts3 = (tier: tti2) => cfg.tiers[tier];

type ph2 = EntityHealthComponent;

export const tti: tti2[] = ["whisper", "oath", "ash"];

export const TOTEM_CARRIER = cfg.carrier;

export const totemTiers = (): ttv[] =>
  tti.map((id) => {
    const spec = ts3(id);
    return { id, charges: spec.charges, coinCost: spec.coinCost, emeralds: spec.emeralds, effects: spec.effects.map((row) => ({ ...row })) };
  });

export const totemTierCost = (tier: tti2): { coin: number; emeralds: number; emeraldValue: number; total: number } => {
  const spec = ts3(tier);
  const emeraldValue = sp2(emer);
  return { coin: spec.coinCost, emeralds: spec.emeralds, emeraldValue, total: spec.coinCost + spec.emeralds * emeraldValue };
};

export const loadTotems = (): number => {
  const stor = lwj<Partial<tr>>(sk2.totems, {});
  const rows = Array.isArray(stor.rows) ? stor.rows : [];
  state = {
    season: typeof stor.season === "number" ? stor.season : 0,
    rows: rows.filter((row): row is tr6 => !!row && typeof row.serial === "string" && typeof row.tier === "string"),
    day: stor.day && typeof stor.day === "object" ? stor.day : {},
    lastSave: stor.lastSave && typeof stor.lastSave === "object" ? stor.lastSave : {},
  };
  load = true;
  return state.rows.length;
};

export const ft = (): void => {
  if (load) save();
};

const fr4 = (serial: string): tr6 | undefined => state.rows.find((row) => row.serial === serial);

export const isRowLive = (row: tr6 | undefined): row is tr6 =>
  !!row && row.charges > 0 && row.spentAt === 0 && row.season === gs3().index;

const co2 = (player: Player) => {
  try {
    return player.getComponent("minecraft:inventory")?.container;
  } catch (error) {
    log.debug("totems", `инвентарь ${player.name}: ${String(error)}`);
    return undefined;
  }
};

const ia4 = (container: { size: number; getItem: (index: number) => ItemStack | undefined } | undefined, slot: number) => {
  if (!container) return undefined;
  try {
    return container.getItem(clam2(Math.floor(slot), 0, Math.max(0, container.size - 1)));
  } catch {
    return undefined;
  }
};

export const readSerial = (stack: ItemStack | undefined): string | undefined => {
  if (!stack || stack.typeId !== cfg.carrier) return undefined;
  let lore: string[] = [];
  try {
    lore = stack.getLore();
  } catch {
    return undefined;
  }
  for (const line of lore) {
    const hit = sr7.exec(line);
    if (hit?.[1]) return hit[1];
  }
  return undefined;
};

interface ht {
  slot: number;
  stack: ItemStack;
  serial: string;
  row: tr6;
}

export const findHeldTotem = (player: Player): ht | undefined => {
  const container = co2(player);
  if (!container) return undefined;
  const size = clam2(Math.floor(container.size ?? 0), 0, 36);
  if (size <= 0) return undefined;
  const pref = clam2(Math.floor(player.selectedSlotIndex ?? 0), 0, size - 1);
  const order = [pref, ...Array.from({ length: size }, (unu, index) => index).filter((index) => index !== pref)];
  for (const slot of order) {
    const stack = ia4(container, slot);
    const serial = readSerial(stack);
    if (!serial || !stack) continue;
    const row = fr4(serial);
    if (!isRowLive(row)) continue;
    return { slot, stack, serial, row };
  }
  return undefined;
};

const wc2 = (player: Player, stack: ItemStack, tier: tti2, serial: string, charges: number): boolean => {
  let ok = true;
  try {
    stack.nameTag = t(player, `totem.name.${tier}`);
  } catch (error) {
    ok = false;
    log.debug("totems", `имя предмета: ${String(error)}`);
  }
  try {
    stack.setLore([
      `#${serial} · ${tier}`,
      t(player, "totem.lore.charges", { charges, max: ts3(tier).charges }),
      t(player, "totem.lore.note"),
    ]);
  } catch (error) {
    ok = false;
    log.debug("totems", `лор предмета: ${String(error)}`);
  }
  return ok;
};

const ci5 = (player: Player, typeId: string, es7: number): number => {
  const container = co2(player);
  if (!container) return 0;
  const size = clam2(Math.floor(container.size ?? 0), 0, 36);
  let total = 0;
  for (let index = 0; index < size; index += 1) {
    if (index === es7) continue;
    const stack = ia4(container, index);
    if (stack && stack.typeId === typeId) total += stack.amount;
  }
  return total;
};

export const ft2 = (player: Player, tier: tti2): tr4 => {
  if (!getTunables().totemsEnabled) return result(false, "totem.err.off");
  if (!tti.includes(tier)) return result(false, "totem.err.tier");
  const spec = ts3(tier);
  const container = co2(player);
  if (!container) return result(false, "totem.err.inventory");
  const size = clam2(Math.floor(container.size ?? 0), 0, 36);
  if (size <= 0) return result(false, "totem.err.inventory");
  const slot = clam2(Math.floor(player.selectedSlotIndex ?? 0), 0, size - 1);
  const held = ia4(container, slot);
  if (!held || held.typeId !== cfg.carrier) return result(false, "totem.err.item");
  if (readSerial(held)) return result(false, "totem.err.charmed");
  const counter = state.day[player.id];
  const day = counter && counter.day === dk() ? counter : { day: dk(), saves: 0, forges: 0 };
  if (day.forges >= cfg.forgesPerDay) return result(false, "totem.err.forge.day", { max: cfg.forgesPerDay });
  if (metaOf(player).coins < spec.coinCost) {
    return result(false, "totem.err.money", { cost: spec.coinCost, have: metaOf(player).coins, symbol: "₡" });
  }
  const have = ci5(player, emer, slot);
  if (have < spec.emeralds) {
    return result(false, "totem.err.emeralds", { need: spec.emeralds, have, price: sp2(emer), symbol: "₡" });
  }

  let serial = gs2(state.rows.length + 1);
  for (let atte = 1; fr4(serial) && atte < 8; atte += 1) {
    serial = gs2(state.rows.length + 1 + atte);
  }
  if (fr4(serial)) return result(false, "totem.err.busy");
  const paid = burn(player, spec.coinCost, `тотем ${tier} #${serial}`);
  if (!paid.ok) return result(false, "totem.err.money", { cost: spec.coinCost, have: metaOf(player).coins, symbol: "₡" });

  let remo = 0;
  for (let index = 0; index < size && remo < spec.emeralds; index += 1) {
    if (index === slot) continue;
    const stack = ia4(container, index);
    if (!stack || stack.typeId !== emer) continue;
    const take = Math.min(stack.amount, spec.emeralds - remo);
    remo += take;
    try {
      if (stack.amount > take) {
        const rest = stack.clone();
        rest.amount = stack.amount - take;
        container.setItem(index, rest);
      } else {
        container.setItem(index, undefined);
      }
    } catch (error) {
      log.error("totems", `списание изумрудов ${player.name}: ${String(error)}`);
      break;
    }
  }
  if (remo < spec.emeralds) {
        rb3(player, spec.coinCost, `тотем ${tier} #${serial}: изумруды не списались`);
    return result(false, "totem.err.emeralds", { need: spec.emeralds, have: remo, price: sp2(emer), symbol: "₡" });
  }

  const row: tr6 = {
    serial,
    tier,
    charges: spec.charges,
    forgedAt: Date.now(),
    forgedBy: player.name,
    season: gs3().index,
    spentAt: 0,
  };
  state.rows.unshift(row);
  const bare = !wc2(player, held, tier, serial, spec.charges);
  try {
    container.setItem(slot, held);
  } catch (error) {
    log.error("totems", `не удалось записать предмет ${player.name}: ${String(error)}`);
  }
  state.day[player.id] = { ...day, forges: day.forges + 1 };
  save();
  audit(player.name, "totems", "forge", `#${serial} ${tier}, −${spec.coinCost} ₡, −${spec.emeralds} изумрудов`);
  na(`[totems] #${si6(serial)} (${tier}) выдан ${player.name}: зарядов ${spec.charges}${bare ? ", лор не записался" : ""}`);
  return result(
    true,
    bare ? "totem.forged.bare" : "totem.forged",
    { serial, tier: t(player, `totem.tier.${tier}`), charges: spec.charges, cost: spec.coinCost, emeralds: spec.emeralds, symbol: "₡" },
  );
};

const down = (player: Player, slot: number, stack: ItemStack): void => {
  try {
    stack.nameTag = "";
  } catch {
    void 0;
  }
  try {
    stack.setLore([]);
  } catch {
    void 0;
  }
  try {
    co2(player)?.setItem(slot, stack);
  } catch (error) {
    log.debug("totems", `возврат ванического тотема ${player.name}: ${String(error)}`);
  }
};

export const savePlayer = (player: Player, event: EntityHurtBeforeEvent): boolean => {
  if (!getTunables().totemsEnabled) return false;
  const now = Date.now();
  if ((immunity.get(player.id) ?? 0) > now) {
        event.cancel = true;
    return true;
  }
  let heal2: ph2 | undefined;
  try {
    heal2 = player.getComponent("minecraft:health");
  } catch {
    heal2 = undefined;
  }
    const curr2 = typeof heal2?.currentValue === "number" ? heal2.currentValue : 20;
  if (curr2 <= 0 || event.damage < curr2) return false;

  const foun2 = findHeldTotem(player);
  if (!foun2) return false;
  if ((state.lastSave[player.id] ?? 0) + cfg.saveCooldownMs > now) return false;
  const counter = state.day[player.id];
  const day = counter && counter.day === dk() ? counter : { day: dk(), saves: 0, forges: 0 };
  if (day.saves >= cfg.savesPerDay) {
    player.sendMessage(t(player, "totem.err.save.day", { max: cfg.savesPerDay }));
    return false;
  }

  event.cancel = true;
  const { row, stack, slot, serial } = foun2;
  row.charges = Math.max(0, row.charges - 1);
  const empt = row.charges === 0;
  if (empt) {
    row.spentAt = now;
    down(player, slot, stack);
  } else {
    wc2(player, stack, row.tier, row.serial, row.charges);
    try {
      co2(player)?.setItem(slot, stack);
    } catch {
      void 0;
    }
  }
  state.lastSave[player.id] = now;
  state.day[player.id] = { ...day, saves: day.saves + 1 };
  immunity.set(player.id, now + cfg.immunityMs);
  save();

  try {
    heal2?.setCurrentValue(heal2.effectiveMax);
  } catch (error) {
    log.debug("totems", `лечение ${player.name}: ${String(error)}`);
  }
  for (const effe of ts3(row.tier).effects) {
    try {
      player.addEffect(effe.id, effe.seconds, { amplifier: effe.amplifier, showParticles: false });
    } catch (error) {
      log.debug("totems", `эффект ${effe.id} ${player.name}: ${String(error)}`);
    }
  }
    gg(player.id, cfg.immunityMs);
  try {
    player.playSound("totem.use", { volume: 1 });
  } catch {
    void 0;
  }
  player.sendMessage(
    t(player, empt ? "totem.spent" : "totem.saved", {
      tier: t(player, `totem.tier.${row.tier}`),
      serial,
      charges: row.charges,
      price: sp2(cfg.carrier),
      symbol: "₡",
    }),
  );
  audit(player.name, "totems", "save", `#${serial} ${row.tier}, зарядов осталось ${row.charges}`);
  na(`[totems] ${player.name} спасён тотемом #${si6(serial)} (зарядов осталось ${row.charges})`);
  return true;
};

export const tl = (player: Player): string[] => {
  const lines: string[] = [t(player, "totem.status.head", { state: getTunables().totemsEnabled ? t(player, "totem.state.on") : t(player, "totem.state.off") })];
  const foun2 = findHeldTotem(player);
  if (!foun2) {
    lines.push(t(player, "totem.status.none"));
  } else {
    const spec = ts3(foun2.row.tier);
    lines.push(
      t(player, "totem.status.active", {
        tier: t(player, `totem.tier.${foun2.row.tier}`),
        serial: foun2.serial,
        charges: foun2.row.charges,
        max: spec.charges,
        slot: foun2.slot + 1,
        effects: spec.effects.map((row) => t(player, `totem.effect.${row.id}`, { level: row.amplifier + 1, seconds: row.seconds })).join(", "),
      }),
    );
  }
  const counter = state.day[player.id];
  const day = counter && counter.day === dk() ? counter : undefined;
  lines.push(
    t(player, "totem.status.quota", {
      saves: day?.saves ?? 0,
      savesMax: cfg.savesPerDay,
      forges: day?.forges ?? 0,
      forgesMax: cfg.forgesPerDay,
    }),
  );
  const left = state.lastSave[player.id] ? Math.max(0, state.lastSave[player.id] + cfg.saveCooldownMs - Date.now()) : 0;
  if (left > 0) lines.push(t(player, "totem.status.cool", { seconds: Math.ceil(left / 1000) }));
  const guar = immunityLeft(player.id);
  if (guar > 0) lines.push(t(player, "totem.status.immunity", { seconds: Math.ceil(guar / 1000) }));
  return lines;
};

export const ttal = (player: Player): string[] =>
  tti.map((id) => {
    const price = totemTierCost(id);
    const spec = ts3(id);
    return t(player, "totem.tier.line", {
      name: t(player, `totem.tier.${id}`),
      charges: spec.charges,
      cost: price.total,
      coin: price.coin,
      emeralds: price.emeralds,
      effects: spec.effects.map((row) => t(player, `totem.effect.${row.id}`, { level: row.amplifier + 1, seconds: row.seconds })).join(", "),
      symbol: "₡",
    });
  });

export const tml = (player: Player): string[] => [...tl(player), "", ...ttal(player)];

export const thl = (player: Player): string[] => [
  t(player, "totem.info", {
    saves: cfg.savesPerDay,
    forges: cfg.forgesPerDay,
    cooldown: Math.round(cfg.saveCooldownMs / 1000),
    immunity: Math.round(cfg.immunityMs / 1000),
    price: sp2(cfg.carrier),
    symbol: "₡",
  }),
];

export const cft = (player: Player, tier: tti2): tr4 => {
  if (!getTunables().totemsEnabled) return result(false, "totem.err.off");
  const container = co2(player);
  const size = clam2(Math.floor(container?.size ?? 0), 0, 36);
  if (!container || size <= 0) return result(false, "totem.err.inventory");
  const slot = clam2(Math.floor(player.selectedSlotIndex ?? 0), 0, size - 1);
  const held = ia4(container, slot);
  if (!held || held.typeId !== cfg.carrier) return result(false, "totem.err.item");
  if (readSerial(held)) return result(false, "totem.err.charmed");
  const spec = ts3(tier);
  if (metaOf(player).coins < spec.coinCost) {
    return result(false, "totem.err.money", { cost: spec.coinCost, have: metaOf(player).coins, symbol: "₡" });
  }
  if (ci5(player, emer, slot) < spec.emeralds) {
    return result(false, "totem.err.emeralds", { need: spec.emeralds, have: ci5(player, emer, slot), price: sp2(emer), symbol: "₡" });
  }
  return result(true, "totem.confirm.body", {
    tier: t(player, `totem.tier.${tier}`),
    charges: spec.charges,
    cost: spec.coinCost,
    emeralds: spec.emeralds,
    symbol: "₡",
  });
};

export const tal = (player: Player): string[] => {
  const rows = state.rows.slice(0, 12);
  if (rows.length === 0) return [t(player, "totem.admin.none")];
  return rows.map(
    (row) =>
      t(player, "totem.admin.row", {
        serial: row.serial,
        tier: t(player, `totem.tier.${row.tier}`),
        owner: row.forgedBy,
        charges: row.charges,
        max: ts3(row.tier).charges,
        state: isRowLive(row) ? t(player, "totem.state.live") : t(player, "totem.state.spent"),
      }),
  );
};

export const revokeTotem = (actor: string, serial: string): tr4 => {
  const row = fr4(serial.trim().toLowerCase());
  if (!isRowLive(row)) return result(false, "totem.err.serial", { serial });
  row.charges = 0;
  row.spentAt = Date.now();
  save();
  audit(actor, "totems", "revoke", `#${row.serial}`);
  na(`[totems] ${actor} отозвал #${si6(row.serial)}`);
  return result(true, "totem.revoked", { serial: row.serial });
};

export const totemSummary = (): { rows: number; live: number; savesToday: number; forgesToday: number; enabled: boolean } => {
  const today = dk();
  let saves = 0;
  let forges = 0;
  for (const row of Object.values(state.day)) {
    if (row.day !== today) continue;
    saves += row.saves;
    forges += row.forges;
  }
  return {
    rows: state.rows.length,
    live: state.rows.filter((row) => isRowLive(row)).length,
    savesToday: saves,
    forgesToday: forges,
    enabled: getTunables().totemsEnabled,
  };
};

export const pruneTotems = (now = Date.now()): number => {
  const befo = state.rows.length;
  const ttl = cfg.spentTtlDays * 24 * 60 * 60 * 1000;
  const keep = state.rows.filter((row) => row.charges > 0 || now - row.spentAt < ttl);
  if (keep.length > cfg.maxActive) {
            log.warn("totems", `реестр переполнен: ${keep.length} записей при лимите ${cfg.maxActive}, ${keep.length - cfg.maxActive} устаревших выкинуто`);
  }
  state.rows = keep.slice(0, cfg.maxActive);
  const drop2 = befo - state.rows.length;
  if (drop2 > 0) save();
  return drop2;
};

export const it2 = (si3: number): void => {
  const rows = loadTotems();
  if (state.season !== si3) {
        state = er(si3);
    save();
    log.info("totems", `реестр обнулён под сезон ${si3} (было ${rows} записей)`);
  }
  pruneTotems();
  rt2("totem-prune", cfg.pruneEveryTicks, 2, () => {
    pruneTotems();
  });
};

export const totemRows = (): tr6[] => state.rows.slice();

export const immunityLeft = (playerId: string, now = Date.now()): number => Math.max(0, (immunity.get(playerId) ?? 0) - now);

export const clearImmunity = (playerId: string): void => {
  immunity.delete(playerId);
};
