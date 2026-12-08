import { ItemStack, Player } from "@minecraft/server";
import { CONFIG, STORE_KEYS } from "../config";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, saveWorldJson } from "../kernel/store";
import { regi } from "../kernel/ticker";
import { clmp, shrt } from "../kernel/util";
import { audit, notifyAdmins } from "../security/audit";
import { grantGrace } from "../security/anticheat";
import { burn, getTunables, metaOf, refundBurn, sellPrice } from "../meta/economy";
import { gets } from "./season";
import type { EntityHurtBeforeEvent, EntityHealthComponent } from "@minecraft/server";
import type { tr, TotemResult, TotemRow, TotemTierId, ttv } from "../types/domain";
import "./messages";

const cfg = CONFIG.totems;
const srl = /#([a-z0-9]{4,12})(?:\s|$)/;
const emer = "minecraft:emerald";

const er = (season: number): tr => ({ season, rows: [], day: {}, lastSave: {} });

let state: tr = er(0);
let ldd = false;

const immunity = new Map<string, number>();

const dk = (now = Date.now()): string => new Date(now).toISOString().slice(0, 10);

const result = (ok: boolean, key: string, params?: Record<string, string | number>): TotemResult => ({ ok, key, params });

const save = (): void => {
  try {
    saveWorldJson(STORE_KEYS.totems, state);
  } catch (error) {
    log.error("totems", `не удалось сохранить реестр: ${String(error)}`);
  }
};

const genSerial = (salt: number): string =>
  `${Date.now().toString(36).slice(-5)}${clmp(Math.floor(salt), 0, 4095).toString(36).padStart(3, "0")}`;

const trsp = (tier: TotemTierId) => cfg.tiers[tier];

type PlayerHealth = EntityHealthComponent;

export const tti: TotemTierId[] = ["whisper", "oath", "ash"];

export const TOTEM_CARRIER = cfg.carrier;

export const totemTiers = (): ttv[] =>
  tti.map((id) => {
    const spec = trsp(id);
    return { id, charges: spec.charges, coinCost: spec.coinCost, emeralds: spec.emeralds, effects: spec.effects.map((row) => ({ ...row })) };
  });

export const totemTierCost = (tier: TotemTierId): { coin: number; emeralds: number; emeraldValue: number; total: number } => {
  const spec = trsp(tier);
  const emeraldValue = sellPrice(emer);
  return { coin: spec.coinCost, emeralds: spec.emeralds, emeraldValue, total: spec.coinCost + spec.emeralds * emeraldValue };
};

export const loadTotems = (): number => {
  const sto2 = lwj<Partial<tr>>(STORE_KEYS.totems, {});
  const rows = Array.isArray(sto2.rows) ? sto2.rows : [];
  state = {
    season: typeof sto2.season === "number" ? sto2.season : 0,
    rows: rows.filter((row): row is TotemRow => !!row && typeof row.serial === "string" && typeof row.tier === "string"),
    day: sto2.day && typeof sto2.day === "object" ? sto2.day : {},
    lastSave: sto2.lastSave && typeof sto2.lastSave === "object" ? sto2.lastSave : {},
  };
  ldd = true;
  return state.rows.length;
};

export const ft = (): void => {
  if (ldd) save();
};

const fndr = (serial: string): TotemRow | undefined => state.rows.find((row) => row.serial === serial);

export const isRowLive = (row: TotemRow | undefined): row is TotemRow =>
  !!row && row.charges > 0 && row.spentAt === 0 && row.season === gets().index;

const cont = (player: Player) => {
  try {
    return player.getComponent("minecraft:inventory")?.container;
  } catch (error) {
    log.debug("totems", `инвентарь ${player.name}: ${String(error)}`);
    return undefined;
  }
};

const ia2 = (container: { size: number; getItem: (index: number) => ItemStack | undefined } | undefined, slot: number) => {
  if (!container) return undefined;
  try {
    return container.getItem(clmp(Math.floor(slot), 0, Math.max(0, container.size - 1)));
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
    const hit = srl.exec(line);
    if (hit?.[1]) return hit[1];
  }
  return undefined;
};

interface ht {
  slot: number;
  stack: ItemStack;
  serial: string;
  row: TotemRow;
}

export const findHeldTotem = (player: Player): ht | undefined => {
  const container = cont(player);
  if (!container) return undefined;
  const size = clmp(Math.floor(container.size ?? 0), 0, 36);
  if (size <= 0) return undefined;
  const pref = clmp(Math.floor(player.selectedSlotIndex ?? 0), 0, size - 1);
  const order = [pref, ...Array.from({ length: size }, (unu, index) => index).filter((index) => index !== pref)];
  for (const slot of order) {
    const stack = ia2(container, slot);
    const serial = readSerial(stack);
    if (!serial || !stack) continue;
    const row = fndr(serial);
    if (!isRowLive(row)) continue;
    return { slot, stack, serial, row };
  }
  return undefined;
};

const writ = (player: Player, stack: ItemStack, tier: TotemTierId, serial: string, charges: number): boolean => {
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
      t(player, "totem.lore.charges", { charges, max: trsp(tier).charges }),
      t(player, "totem.lore.note"),
    ]);
  } catch (error) {
    ok = false;
    log.debug("totems", `лор предмета: ${String(error)}`);
  }
  return ok;
};

const cntt = (player: Player, typeId: string, exce: number): number => {
  const container = cont(player);
  if (!container) return 0;
  const size = clmp(Math.floor(container.size ?? 0), 0, 36);
  let total = 0;
  for (let index = 0; index < size; index += 1) {
    if (index === exce) continue;
    const stack = ia2(container, index);
    if (stack && stack.typeId === typeId) total += stack.amount;
  }
  return total;
};

export const forgeTotem = (player: Player, tier: TotemTierId): TotemResult => {
  if (!getTunables().totemsEnabled) return result(false, "totem.err.off");
  if (!tti.includes(tier)) return result(false, "totem.err.tier");
  const spec = trsp(tier);
  const container = cont(player);
  if (!container) return result(false, "totem.err.inventory");
  const size = clmp(Math.floor(container.size ?? 0), 0, 36);
  if (size <= 0) return result(false, "totem.err.inventory");
  const slot = clmp(Math.floor(player.selectedSlotIndex ?? 0), 0, size - 1);
  const held = ia2(container, slot);
  if (!held || held.typeId !== cfg.carrier) return result(false, "totem.err.item");
  if (readSerial(held)) return result(false, "totem.err.charmed");
  const counter = state.day[player.id];
  const day = counter && counter.day === dk() ? counter : { day: dk(), saves: 0, forges: 0 };
  if (day.forges >= cfg.forgesPerDay) return result(false, "totem.err.forge.day", { max: cfg.forgesPerDay });
  if (metaOf(player).coins < spec.coinCost) {
    return result(false, "totem.err.money", { cost: spec.coinCost, have: metaOf(player).coins, symbol: "₡" });
  }
  const have = cntt(player, emer, slot);
  if (have < spec.emeralds) {
    return result(false, "totem.err.emeralds", { need: spec.emeralds, have, price: sellPrice(emer), symbol: "₡" });
  }

  let serial = genSerial(state.rows.length + 1);
  for (let atte = 1; fndr(serial) && atte < 8; atte += 1) {
    serial = genSerial(state.rows.length + 1 + atte);
  }
  if (fndr(serial)) return result(false, "totem.err.busy");
  const paid = burn(player, spec.coinCost, `тотем ${tier} #${serial}`);
  if (!paid.ok) return result(false, "totem.err.money", { cost: spec.coinCost, have: metaOf(player).coins, symbol: "₡" });

  let rmvd = 0;
  for (let index = 0; index < size && rmvd < spec.emeralds; index += 1) {
    if (index === slot) continue;
    const stack = ia2(container, index);
    if (!stack || stack.typeId !== emer) continue;
    const take = Math.min(stack.amount, spec.emeralds - rmvd);
    rmvd += take;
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
  if (rmvd < spec.emeralds) {
        refundBurn(player, spec.coinCost, `тотем ${tier} #${serial}: изумруды не списались`);
    return result(false, "totem.err.emeralds", { need: spec.emeralds, have: rmvd, price: sellPrice(emer), symbol: "₡" });
  }

  const row: TotemRow = {
    serial,
    tier,
    charges: spec.charges,
    forgedAt: Date.now(),
    forgedBy: player.name,
    season: gets().index,
    spentAt: 0,
  };
  state.rows.unshift(row);
  const bare = !writ(player, held, tier, serial, spec.charges);
  try {
    container.setItem(slot, held);
  } catch (error) {
    log.error("totems", `не удалось записать предмет ${player.name}: ${String(error)}`);
  }
  state.day[player.id] = { ...day, forges: day.forges + 1 };
  save();
  audit(player.name, "totems", "forge", `#${serial} ${tier}, −${spec.coinCost} ₡, −${spec.emeralds} изумрудов`);
  notifyAdmins(`[totems] #${shrt(serial)} (${tier}) выдан ${player.name}: зарядов ${spec.charges}${bare ? ", лор не записался" : ""}`);
  return result(
    true,
    bare ? "totem.forged.bare" : "totem.forged",
    { serial, tier: t(player, `totem.tier.${tier}`), charges: spec.charges, cost: spec.coinCost, emeralds: spec.emeralds, symbol: "₡" },
  );
};

const downgrade = (player: Player, slot: number, stack: ItemStack): void => {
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
    cont(player)?.setItem(slot, stack);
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
  let health: PlayerHealth | undefined;
  try {
    health = player.getComponent("minecraft:health");
  } catch {
    health = undefined;
  }
    const current = typeof health?.currentValue === "number" ? health.currentValue : 20;
  if (current <= 0 || event.damage < current) return false;

  const foun = findHeldTotem(player);
  if (!foun) return false;
  if ((state.lastSave[player.id] ?? 0) + cfg.saveCooldownMs > now) return false;
  const counter = state.day[player.id];
  const day = counter && counter.day === dk() ? counter : { day: dk(), saves: 0, forges: 0 };
  if (day.saves >= cfg.savesPerDay) {
    player.sendMessage(t(player, "totem.err.save.day", { max: cfg.savesPerDay }));
    return false;
  }

  event.cancel = true;
  const { row, stack, slot, serial } = foun;
  row.charges = Math.max(0, row.charges - 1);
  const empty = row.charges === 0;
  if (empty) {
    row.spentAt = now;
    downgrade(player, slot, stack);
  } else {
    writ(player, stack, row.tier, row.serial, row.charges);
    try {
      cont(player)?.setItem(slot, stack);
    } catch {
      void 0;
    }
  }
  state.lastSave[player.id] = now;
  state.day[player.id] = { ...day, saves: day.saves + 1 };
  immunity.set(player.id, now + cfg.immunityMs);
  save();

  try {
    health?.setCurrentValue(health.effectiveMax);
  } catch (error) {
    log.debug("totems", `лечение ${player.name}: ${String(error)}`);
  }
  for (const effe of trsp(row.tier).effects) {
    try {
      player.addEffect(effe.id, effe.seconds, { amplifier: effe.amplifier, showParticles: false });
    } catch (error) {
      log.debug("totems", `эффект ${effe.id} ${player.name}: ${String(error)}`);
    }
  }
    grantGrace(player.id, cfg.immunityMs);
  try {
    player.playSound("totem.use", { volume: 1 });
  } catch {
    void 0;
  }
  player.sendMessage(
    t(player, empty ? "totem.spent" : "totem.saved", {
      tier: t(player, `totem.tier.${row.tier}`),
      serial,
      charges: row.charges,
      price: sellPrice(cfg.carrier),
      symbol: "₡",
    }),
  );
  audit(player.name, "totems", "save", `#${serial} ${row.tier}, зарядов осталось ${row.charges}`);
  notifyAdmins(`[totems] ${player.name} спасён тотемом #${shrt(serial)} (зарядов осталось ${row.charges})`);
  return true;
};

export const tl = (player: Player): string[] => {
  const lines: string[] = [t(player, "totem.status.head", { state: getTunables().totemsEnabled ? t(player, "totem.state.on") : t(player, "totem.state.off") })];
  const foun = findHeldTotem(player);
  if (!foun) {
    lines.push(t(player, "totem.status.none"));
  } else {
    const spec = trsp(foun.row.tier);
    lines.push(
      t(player, "totem.status.active", {
        tier: t(player, `totem.tier.${foun.row.tier}`),
        serial: foun.serial,
        charges: foun.row.charges,
        max: spec.charges,
        slot: foun.slot + 1,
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
    const spec = trsp(id);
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
    price: sellPrice(cfg.carrier),
    symbol: "₡",
  }),
];

export const canForgeTotem = (player: Player, tier: TotemTierId): TotemResult => {
  if (!getTunables().totemsEnabled) return result(false, "totem.err.off");
  const container = cont(player);
  const size = clmp(Math.floor(container?.size ?? 0), 0, 36);
  if (!container || size <= 0) return result(false, "totem.err.inventory");
  const slot = clmp(Math.floor(player.selectedSlotIndex ?? 0), 0, size - 1);
  const held = ia2(container, slot);
  if (!held || held.typeId !== cfg.carrier) return result(false, "totem.err.item");
  if (readSerial(held)) return result(false, "totem.err.charmed");
  const spec = trsp(tier);
  if (metaOf(player).coins < spec.coinCost) {
    return result(false, "totem.err.money", { cost: spec.coinCost, have: metaOf(player).coins, symbol: "₡" });
  }
  if (cntt(player, emer, slot) < spec.emeralds) {
    return result(false, "totem.err.emeralds", { need: spec.emeralds, have: cntt(player, emer, slot), price: sellPrice(emer), symbol: "₡" });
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
        max: trsp(row.tier).charges,
        state: isRowLive(row) ? t(player, "totem.state.live") : t(player, "totem.state.spent"),
      }),
  );
};

export const revokeTotem = (actor: string, serial: string): TotemResult => {
  const row = fndr(serial.trim().toLowerCase());
  if (!isRowLive(row)) return result(false, "totem.err.serial", { serial });
  row.charges = 0;
  row.spentAt = Date.now();
  save();
  audit(actor, "totems", "revoke", `#${row.serial}`);
  notifyAdmins(`[totems] ${actor} отозвал #${shrt(row.serial)}`);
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
  const before = state.rows.length;
  const ttl = cfg.spentTtlDays * 24 * 60 * 60 * 1000;
  const keep = state.rows.filter((row) => row.charges > 0 || now - row.spentAt < ttl);
  if (keep.length > cfg.maxActive) {
            log.warn("totems", `реестр переполнен: ${keep.length} записей при лимите ${cfg.maxActive}, ${keep.length - cfg.maxActive} устаревших выкинуто`);
  }
  state.rows = keep.slice(0, cfg.maxActive);
  const dropped = before - state.rows.length;
  if (dropped > 0) save();
  return dropped;
};

export const nttt = (ssnn: number): void => {
  const rows = loadTotems();
  if (state.season !== ssnn) {
        state = er(ssnn);
    save();
    log.info("totems", `реестр обнулён под сезон ${ssnn} (было ${rows} записей)`);
  }
  pruneTotems();
  regi("totem-prune", cfg.pruneEveryTicks, 2, () => {
    pruneTotems();
  });
};

export const totemRows = (): TotemRow[] => state.rows.slice();

export const immunityLeft = (playerId: string, now = Date.now()): number => Math.max(0, (immunity.get(playerId) ?? 0) - now);

export const clearImmunity = (playerId: string): void => {
  immunity.delete(playerId);
};
