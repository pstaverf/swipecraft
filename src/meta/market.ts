import { ItemStack, Player, world } from "@minecraft/server";
import { EnchantmentType } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, saveWorldJson } from "../kernel/store";
import { clmp, uniqueId } from "../kernel/util";
import { CONFIG } from "../config";
import { audit, notifyAdmins } from "../security/audit";
import { fl, MARKET, mtk } from "./config";
import { getTunables, metaOf, pti, sellPrice } from "./economy";
import { markDirty, peek } from "./balances";
import { rcrd } from "./progress";
import "./messages";
import type { lis4, seri } from "../types/domain";

const mxb = 400_000;

let lis2: lis4[] = [];
let dirty = false;

const idOf = (): string => uniqueId("lp");

export interface mpr {
  slot: number;
  label: string;
  suggest: number;
  forbidden: boolean;
}

const cont = (player: Player) => {
  try {
    return player.getComponent("minecraft:inventory")?.container;
  } catch (error) {
    log.error("market", `инвентарь: ${String(error)}`);
    return undefined;
  }
};

export const ifi = (typeId: string): boolean =>
  fl.some((blck) => typeId === blck || typeId.startsWith("minecraft:shulker_box"));

export const ss = (stack: ItemStack): seri | undefined => {
  if (ifi(stack.typeId)) return undefined;
  const data: seri = { typeId: stack.typeId, amount: clmp(stack.amount, 1, stack.maxAmount) };
  try {
    if (typeof stack.nameTag === "string" && stack.nameTag.length > 0) data.nameTag = stack.nameTag;
  } catch {
    data.nameTag = undefined;
  }
  try {
    const lore = stack.getLore();
    if (lore.length > 0) data.lore = lore.slice(0, 6);
  } catch {
    data.lore = undefined;
  }
  try {
    const ench = stack.getComponent("minecraft:enchantable");
    const list = ench?.getEnchantments() ?? [];
    if (list.length > 0) {
      data.enchant = list.slice(0, 8).map((row) => ({ id: row.type.id, level: row.level }));
    }
  } catch {
    data.enchant = undefined;
  }
  if (JSON.stringify(data).length > 900) return undefined;
  return data;
};

export const di = (data: seri): ItemStack | undefined => {
  if (!data || typeof data.typeId !== "string") return undefined;
  if (ifi(data.typeId)) return undefined;
  let stack: ItemStack;
  try {
    stack = new ItemStack(data.typeId, clmp(Math.floor(data.amount), 1, 99));
  } catch (error) {
    log.error("market", `предмет ${data.typeId}: ${String(error)}`);
    return undefined;
  }
  try {
    if (data.amount > stack.maxAmount) stack.amount = stack.maxAmount;
  } catch {
    return stack;
  }
  try {
    if (data.nameTag) stack.nameTag = data.nameTag;
  } catch {
    void 0;
  }
  try {
    if (data.lore && data.lore.length > 0) stack.setLore(data.lore);
  } catch {
    void 0;
  }
  if (data.enchant && data.enchant.length > 0) {
    try {
      const ench = stack.getComponent("minecraft:enchantable");
      if (ench) {
        for (const row of data.enchant) {
          const type = new EnchantmentType(row.id);
          if (!type.id) continue;
          try {
            ench.addEnchantment({ type, level: clmp(Math.floor(row.level), 1, type.maxLevel || 1) });
          } catch {
            continue;
          }
        }
      }
    } catch (error) {
      log.debug("market", `зачарования ${data.typeId}: ${String(error)}`);
    }
  }
  return stack;
};

const pers = (force = false): void => {
  const bytes = JSON.stringify(lis2).length;
  if (bytes > mxb) {
    notifyAdmins(`[market] хранилище объявлений переполнено (${bytes} байт): новые объявления заблокированы`);
    return;
  }
  if (!dirty && !force) return;
  saveWorldJson(mtk.market, lis2);
  dirty = false;
};

export const loadMarket = (): number => {
  const sto2 = lwj<lis4[] | undefined>(mtk.market, undefined);
  lis2 = Array.isArray(sto2)
    ? sto2.filter(
        (row): row is lis4 =>
          !!row && typeof row.id === "string" && typeof row.price === "number" && !!row.item && typeof row.item.typeId === "string",
      )
    : [];
  return lis2.length;
};

export const msb = (): number => JSON.stringify(lis2).length;

export const ol = (): lis4[] => lis2.filter((row) => !row.expired);

export const lo = (playerId: string): lis4[] => lis2.filter((row) => row.sellerId === playerId);

export const fndl = (id: string): lis4 | undefined => lis2.find((row) => row.id === id);

export const ms3 = (): string[] => {
  const total = lis2.reduce((sum, row) => sum + row.price, 0);
  const ttl = getTunables().marketTtlDays;
  return [
    `объявлений: ${lis2.length}/${MARKET.maxListings}, активных: ${ol().length}`,
    `сумма: ${total}, средний чек: ${lis2.length > 0 ? Math.round(total / lis2.length) : 0}`,
    `комиссия: ${getTunables().marketCommissionPercent}%, срок: ${ttl} дн.`,
    `байт в хранилище: ${msb()}/${mxb}`,
  ];
};

export const ip = (
  player: Player,
  limit: number,
): mpr[] => {
  const container = cont(player);
  if (!container) return [];
  const rows: mpr[] = [];
  const size = Math.min(container.size, 36);
  for (let slot = 0; slot < size; slot += 1) {
    let stack: ItemStack | undefined;
    try {
      stack = container.getItem(slot);
    } catch {
      stack = undefined;
    }
    if (!stack) continue;
    const srlz = ifi(stack.typeId) ? undefined : ss(stack);
    const hint = sellPrice(stack.typeId) * stack.amount;
    rows.push({
      slot,
      label: `${stack.typeId.replace("minecraft:", "")} x${stack.amount}${srlz ? "" : t(player, "mkt.cannot")}`,
      suggest: hint > 0 ? hint : MARKET.minPrice,
      forbidden: srlz === undefined,
    });
    if (rows.length >= limit) break;
  }
  return rows;
};

export interface lr {
  ok: boolean;
  key: string;
  params?: Record<string, string | number>;
}

export const createListing = (player: Player, slot: number, amount: number, price: number): lr => {
  const container = cont(player);
  if (!container) return { ok: false, key: "mkt.noContainer" };
  if (lis2.length >= MARKET.maxListings) return { ok: false, key: "mkt.full" };
  if (lo(player.id).length >= MARKET.maxPerSeller) return { ok: false, key: "mkt.perSeller", params: { max: MARKET.maxPerSeller } };
  const clnp = Math.floor(price);
  if (!Number.isFinite(clnp) || clnp < MARKET.minPrice || clnp > MARKET.maxPrice) {
    return { ok: false, key: "mkt.price.range", params: { min: MARKET.minPrice, max: MARKET.maxPrice } };
  }
  let stack: ItemStack | undefined;
  try {
    stack = container.getItem(slot);
  } catch (error) {
    log.error("market", `чтение слота: ${String(error)}`);
    return { ok: false, key: "mkt.slotError" };
  }
  if (!stack) return { ok: false, key: "mkt.emptySlot" };
  if (ifi(stack.typeId)) return { ok: false, key: "mkt.forbidden" };
  const clea = clmp(Math.floor(amount), 1, stack.amount);
  const srlz = ss(stack);
  if (!srlz) return { ok: false, key: "mkt.forbidden" };
  const data: seri = { ...srlz, amount: clea };
  try {
    if (stack.amount > clea) {
      const rest = stack.clone();
      rest.amount = stack.amount - clea;
      container.setItem(slot, rest);
    } else {
      container.setItem(slot, undefined);
    }
  } catch (error) {
    log.error("market", `списание: ${String(error)}`);
    return { ok: false, key: "mkt.takeFail" };
  }
  const now = Date.now();
  const lis3: lis4 = {
    id: idOf(),
    sellerId: player.id,
    sellerName: player.name,
    item: data,
    price: clnp,
    createdAt: now,
    expiresAt: now + getTunables().marketTtlDays * 86_400_000,
    expired: false,
  };
  lis2.push(lis3);
  dirty = true;
  pers(true);
  audit("market", "list", player.name, `${data.typeId.replace("minecraft:", "")} x${clea} за ${clnp} (${lis3.id})`);
  return { ok: true, key: "mkt.created", params: { id: lis3.id, item: data.typeId.replace("minecraft:", ""), amount: clea, price: clnp } };
};

export const canc = (player: Player, id: string): lr => {
  const index = lis2.findIndex((row) => row.id === id);
  if (index < 0) return { ok: false, key: "mkt.notFound" };
  const lis3 = lis2[index];
  if (lis3.sellerId !== player.id) return { ok: false, key: "mkt.notOwner" };
  const stack = di(lis3.item);
  const container = cont(player);
  if (stack && container) {
    const lef2 = container.addItem(stack);
    if (lef2) {
      try {
        player.dimension.spawnItem(lef2, player.location);
      } catch (error) {
        log.error("market", `возврат: ${String(error)}`);
      }
    }
  }
  lis2.splice(index, 1);
  dirty = true;
  pers(true);
  audit("market", "cancel", player.name, `${lis3.item.typeId.replace("minecraft:", "")} (${lis3.id})`);
  return { ok: true, key: "mkt.cancelled", params: { id: lis3.id } };
};

export const buyListing = (buye: Player, id: string): lr => {
  const index = lis2.findIndex((row) => row.id === id);
  if (index < 0) return { ok: false, key: "mkt.notFound" };
  const lis3 = lis2[index];
  if (lis3.expired) return { ok: false, key: "mkt.expired" };
  if (lis3.sellerId === buye.id) return { ok: false, key: "mkt.selfBuy" };
  const meta = metaOf(buye);
  const commission = Math.max(1, Math.round((lis3.price * getTunables().marketCommissionPercent) / 100));
  if (meta.coins < lis3.price) return { ok: false, key: "eco.balance.low", params: { need: lis3.price, have: meta.coins } };
  const result = pti(buye, lis3.sellerId, lis3.sellerName, lis3.price - commission, commission, "market");
  if (!result.ok) return result;
  const stack = di(lis3.item);
  const container = cont(buye);
  if (stack && container) {
    const lef2 = container.addItem(stack);
    if (lef2) {
      try {
        buye.dimension.spawnItem(lef2, buye.location);
      } catch (error) {
        log.error("market", `выдача: ${String(error)}`);
      }
    }
  } else if (stack) {
    try {
      buye.dimension.spawnItem(stack, buye.location);
    } catch (error) {
      log.error("market", `спавн предмета: ${String(error)}`);
    }
  }
  lis2.splice(index, 1);
  dirty = true;
  pers(true);
  markDirty(buye.id);
  audit("market", "buy", `${buye.name}<=${lis3.sellerName}`, `${lis3.item.typeId.replace("minecraft:", "")} x${lis3.item.amount} за ${lis3.price} (комиссия ${commission})`);
  rcrd(buye);
  nos(lis3.sellerName, lis3.id);
  return { ok: true, key: "mkt.bought", params: { item: lis3.item.typeId.replace("minecraft:", ""), amount: lis3.item.amount, price: lis3.price, commission } };
};

const nos = (sellerName: string, li: string): void => {
  const online = world.getAllPlayers().some((player) => player.name === sellerName);
  if (online) return;
  notifyAdmins(`[market] продано офлайн-продавцу ${sellerName}, деньги на балансе (${li})`);
};

export const swee = (): number => {
  const now = Date.now();
  let changed = 0;
  for (const lis3 of lis2) {
    if (lis3.expired || lis3.expiresAt > now) continue;
    lis3.expired = true;
    changed += 1;
  }
  if (changed > 0) {
    dirty = true;
    pers();
  }
  return changed;
};

export const claimExpiredFor = (player: Player): number => {
  const mine = lis2.filter((row) => row.sellerId === player.id && row.expired);
  if (mine.length === 0) return 0;
  const container = cont(player);
  let retu = 0;
  for (const lis3 of mine) {
    const stack = di(lis3.item);
    if (!stack) {
      lis2 = lis2.filter((row) => row.id !== lis3.id);
      retu += 1;
      continue;
    }
    if (container) {
      const lef2 = container.addItem(stack);
      if (lef2) {
        try {
          player.dimension.spawnItem(lef2, player.location);
        } catch {
          continue;
        }
      }
    } else {
      try {
        player.dimension.spawnItem(stack, player.location);
      } catch {
        continue;
      }
    }
    lis2 = lis2.filter((row) => row.id !== lis3.id);
    retu += 1;
    audit("market", "expired-return", player.name, `${lis3.item.typeId.replace("minecraft:", "")} x${lis3.item.amount} (${lis3.id})`);
  }
  if (retu > 0) {
    dirty = true;
    pers(true);
  }
  return retu;
};

export const mps = 10;

export const ml = (vwr: Player, page: number): string[] => {
  const open = ol().sort((left, righ) => left.price - righ.price);
  const pages = Math.max(1, Math.ceil(open.length / mps));
  const current = clmp(page, 0, pages - 1);
  const slice = open.slice(current * mps, current * mps + mps);
  const lines = [t(vwr, "mkt.header", { page: current + 1, pages, count: open.length })];
  if (slice.length === 0) {
    lines.push(t(vwr, "mkt.none"));
    return lines;
  }
  for (const lis3 of slice) {
    lines.push(
      t(vwr, "mkt.line", {
        id: lis3.id,
        item: lis3.item.typeId.replace("minecraft:", ""),
        amount: lis3.item.amount,
        flags: lis3.item.enchant && lis3.item.enchant.length > 0 ? t(vwr, "mkt.line.flags") : "",
        price: lis3.price,
        seller: lis3.sellerName,
        days: Math.max(0, Math.round((lis3.expiresAt - Date.now()) / 86_400_000)),
      }),
    );
  }
  return lines;
};

export const ms2 = (text: string): lis4[] => {
  const ndl = text.trim().toLowerCase();
  if (ndl.length === 0) return ol();
  return ol().filter(
    (row) => row.item.typeId.toLowerCase().includes(ndl) || row.sellerName.toLowerCase().includes(ndl),
  );
};

export const fm = (): void => {
  pers();
};

export const mrkt = (actor: string, id: string): boolean => {
  const index = lis2.findIndex((row) => row.id === id);
  if (index < 0) return false;
  const lis3 = lis2[index];
  lis2.splice(index, 1);
  dirty = true;
  pers(true);
  const stack = di(lis3.item);
  if (stack) {
    const lobby = world.getDimension("overworld");
    try {
      lobby.spawnItem(stack, { x: CONFIG.lobby.x, y: CONFIG.lobby.y + 1, z: CONFIG.lobby.z });
    } catch (error) {
      log.error("market", `возврат в лобби: ${String(error)}`);
    }
  }
  audit("market", "admin-remove", actor, `${lis3.id} продавца ${lis3.sellerName}: предмет возвращён в лобби`);
  return true;
};
