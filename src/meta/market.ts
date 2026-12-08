import { ItemStack, Player, world } from "@minecraft/server";
import { EnchantmentType } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, swj } from "../kernel/store";
import { clam2, uniqueId } from "../kernel/util";
import { conf3 } from "../config";
import { audit, na } from "../security/audit";
import { fl, mark2, mk2 } from "./config";
import { getTunables, metaOf, pti, sp2 } from "./economy";
import { md3, pm3 } from "./balances";
import { rt3 } from "./progress";
import "./messages";
import type { list4, si2 } from "../types/domain";

const mb3 = 400_000;

let list2: list4[] = [];
let dirty = false;

const idOf = (): string => uniqueId("lp");

export interface mpr {
  slot: number;
  label: string;
  suggest: number;
  forbidden: boolean;
}

const co2 = (player: Player) => {
  try {
    return player.getComponent("minecraft:inventory")?.container;
  } catch (error) {
    log.error("market", `инвентарь: ${String(error)}`);
    return undefined;
  }
};

export const ifi = (typeId: string): boolean =>
  fl.some((bloc) => typeId === bloc || typeId.startsWith("minecraft:shulker_box"));

export const ss = (stack: ItemStack): si2 | undefined => {
  if (ifi(stack.typeId)) return undefined;
  const data: si2 = { typeId: stack.typeId, amount: clam2(stack.amount, 1, stack.maxAmount) };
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

export const di = (data: si2): ItemStack | undefined => {
  if (!data || typeof data.typeId !== "string") return undefined;
  if (ifi(data.typeId)) return undefined;
  let stack: ItemStack;
  try {
    stack = new ItemStack(data.typeId, clam2(Math.floor(data.amount), 1, 99));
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
            ench.addEnchantment({ type, level: clam2(Math.floor(row.level), 1, type.maxLevel || 1) });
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
  const bytes = JSON.stringify(list2).length;
  if (bytes > mb3) {
    na(`[market] хранилище объявлений переполнено (${bytes} байт): новые объявления заблокированы`);
    return;
  }
  if (!dirty && !force) return;
  swj(mk2.market, list2);
  dirty = false;
};

export const lm = (): number => {
  const stor = lwj<list4[] | undefined>(mk2.market, undefined);
  list2 = Array.isArray(stor)
    ? stor.filter(
        (row): row is list4 =>
          !!row && typeof row.id === "string" && typeof row.price === "number" && !!row.item && typeof row.item.typeId === "string",
      )
    : [];
  return list2.length;
};

export const msb = (): number => JSON.stringify(list2).length;

export const ol = (): list4[] => list2.filter((row) => !row.expired);

export const lo = (playerId: string): list4[] => list2.filter((row) => row.sellerId === playerId);

export const fl3 = (id: string): list4 | undefined => list2.find((row) => row.id === id);

export const ms3 = (): string[] => {
  const total = list2.reduce((sum, row) => sum + row.price, 0);
  const ttl = getTunables().marketTtlDays;
  return [
    `объявлений: ${list2.length}/${mark2.maxListings}, активных: ${ol().length}`,
    `сумма: ${total}, средний чек: ${list2.length > 0 ? Math.round(total / list2.length) : 0}`,
    `комиссия: ${getTunables().marketCommissionPercent}%, срок: ${ttl} дн.`,
    `байт в хранилище: ${msb()}/${mb3}`,
  ];
};

export const ip = (
  player: Player,
  limit: number,
): mpr[] => {
  const container = co2(player);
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
    const seri = ifi(stack.typeId) ? undefined : ss(stack);
    const hint = sp2(stack.typeId) * stack.amount;
    rows.push({
      slot,
      label: `${stack.typeId.replace("minecraft:", "")} x${stack.amount}${seri ? "" : t(player, "mkt.cannot")}`,
      suggest: hint > 0 ? hint : mark2.minPrice,
      forbidden: seri === undefined,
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

export const cl5 = (player: Player, slot: number, amount: number, price: number): lr => {
  const container = co2(player);
  if (!container) return { ok: false, key: "mkt.noContainer" };
  if (list2.length >= mark2.maxListings) return { ok: false, key: "mkt.full" };
  if (lo(player.id).length >= mark2.maxPerSeller) return { ok: false, key: "mkt.perSeller", params: { max: mark2.maxPerSeller } };
  const cp3 = Math.floor(price);
  if (!Number.isFinite(cp3) || cp3 < mark2.minPrice || cp3 > mark2.maxPrice) {
    return { ok: false, key: "mkt.price.range", params: { min: mark2.minPrice, max: mark2.maxPrice } };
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
  const ca2 = clam2(Math.floor(amount), 1, stack.amount);
  const seri = ss(stack);
  if (!seri) return { ok: false, key: "mkt.forbidden" };
  const data: si2 = { ...seri, amount: ca2 };
  try {
    if (stack.amount > ca2) {
      const rest = stack.clone();
      rest.amount = stack.amount - ca2;
      container.setItem(slot, rest);
    } else {
      container.setItem(slot, undefined);
    }
  } catch (error) {
    log.error("market", `списание: ${String(error)}`);
    return { ok: false, key: "mkt.takeFail" };
  }
  const now = Date.now();
  const list3: list4 = {
    id: idOf(),
    sellerId: player.id,
    sellerName: player.name,
    item: data,
    price: cp3,
    createdAt: now,
    expiresAt: now + getTunables().marketTtlDays * 86_400_000,
    expired: false,
  };
  list2.push(list3);
  dirty = true;
  pers(true);
  audit("market", "list", player.name, `${data.typeId.replace("minecraft:", "")} x${ca2} за ${cp3} (${list3.id})`);
  return { ok: true, key: "mkt.created", params: { id: list3.id, item: data.typeId.replace("minecraft:", ""), amount: ca2, price: cp3 } };
};

export const cl2 = (player: Player, id: string): lr => {
  const index = list2.findIndex((row) => row.id === id);
  if (index < 0) return { ok: false, key: "mkt.notFound" };
  const list3 = list2[index];
  if (list3.sellerId !== player.id) return { ok: false, key: "mkt.notOwner" };
  const stack = di(list3.item);
  const container = co2(player);
  if (stack && container) {
    const left3 = container.addItem(stack);
    if (left3) {
      try {
        player.dimension.spawnItem(left3, player.location);
      } catch (error) {
        log.error("market", `возврат: ${String(error)}`);
      }
    }
  }
  list2.splice(index, 1);
  dirty = true;
  pers(true);
  audit("market", "cancel", player.name, `${list3.item.typeId.replace("minecraft:", "")} (${list3.id})`);
  return { ok: true, key: "mkt.cancelled", params: { id: list3.id } };
};

export const bl2 = (buye: Player, id: string): lr => {
  const index = list2.findIndex((row) => row.id === id);
  if (index < 0) return { ok: false, key: "mkt.notFound" };
  const list3 = list2[index];
  if (list3.expired) return { ok: false, key: "mkt.expired" };
  if (list3.sellerId === buye.id) return { ok: false, key: "mkt.selfBuy" };
  const meta = metaOf(buye);
  const commission = Math.max(1, Math.round((list3.price * getTunables().marketCommissionPercent) / 100));
  if (meta.coins < list3.price) return { ok: false, key: "eco.balance.low", params: { need: list3.price, have: meta.coins } };
  const result = pti(buye, list3.sellerId, list3.sellerName, list3.price - commission, commission, "market");
  if (!result.ok) return result;
  const stack = di(list3.item);
  const container = co2(buye);
  if (stack && container) {
    const left3 = container.addItem(stack);
    if (left3) {
      try {
        buye.dimension.spawnItem(left3, buye.location);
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
  list2.splice(index, 1);
  dirty = true;
  pers(true);
  md3(buye.id);
  audit("market", "buy", `${buye.name}<=${list3.sellerName}`, `${list3.item.typeId.replace("minecraft:", "")} x${list3.item.amount} за ${list3.price} (комиссия ${commission})`);
  rt3(buye);
  nos(list3.sellerName, list3.id);
  return { ok: true, key: "mkt.bought", params: { item: list3.item.typeId.replace("minecraft:", ""), amount: list3.item.amount, price: list3.price, commission } };
};

const nos = (sellerName: string, li2: string): void => {
  const online = world.getAllPlayers().some((player) => player.name === sellerName);
  if (online) return;
  na(`[market] продано офлайн-продавцу ${sellerName}, деньги на балансе (${li2})`);
};

export const sm3 = (): number => {
  const now = Date.now();
  let chan = 0;
  for (const list3 of list2) {
    if (list3.expired || list3.expiresAt > now) continue;
    list3.expired = true;
    chan += 1;
  }
  if (chan > 0) {
    dirty = true;
    pers();
  }
  return chan;
};

export const cef = (player: Player): number => {
  const mine = list2.filter((row) => row.sellerId === player.id && row.expired);
  if (mine.length === 0) return 0;
  const container = co2(player);
  let retu = 0;
  for (const list3 of mine) {
    const stack = di(list3.item);
    if (!stack) {
      list2 = list2.filter((row) => row.id !== list3.id);
      retu += 1;
      continue;
    }
    if (container) {
      const left3 = container.addItem(stack);
      if (left3) {
        try {
          player.dimension.spawnItem(left3, player.location);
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
    list2 = list2.filter((row) => row.id !== list3.id);
    retu += 1;
    audit("market", "expired-return", player.name, `${list3.item.typeId.replace("minecraft:", "")} x${list3.item.amount} (${list3.id})`);
  }
  if (retu > 0) {
    dirty = true;
    pers(true);
  }
  return retu;
};

export const mps = 10;

export const ml = (view2: Player, page: number): string[] => {
  const open = ol().sort((left, righ) => left.price - righ.price);
  const pages = Math.max(1, Math.ceil(open.length / mps));
  const curr2 = clam2(page, 0, pages - 1);
  const slice = open.slice(curr2 * mps, curr2 * mps + mps);
  const lines = [t(view2, "mkt.header", { page: curr2 + 1, pages, count: open.length })];
  if (slice.length === 0) {
    lines.push(t(view2, "mkt.none"));
    return lines;
  }
  for (const list3 of slice) {
    lines.push(
      t(view2, "mkt.line", {
        id: list3.id,
        item: list3.item.typeId.replace("minecraft:", ""),
        amount: list3.item.amount,
        flags: list3.item.enchant && list3.item.enchant.length > 0 ? t(view2, "mkt.line.flags") : "",
        price: list3.price,
        seller: list3.sellerName,
        days: Math.max(0, Math.round((list3.expiresAt - Date.now()) / 86_400_000)),
      }),
    );
  }
  return lines;
};

export const ms2 = (text: string): list4[] => {
  const need2 = text.trim().toLowerCase();
  if (need2.length === 0) return ol();
  return ol().filter(
    (row) => row.item.typeId.toLowerCase().includes(need2) || row.sellerName.toLowerCase().includes(need2),
  );
};

export const fm = (): void => {
  pers();
};

export const mr2 = (actor: string, id: string): boolean => {
  const index = list2.findIndex((row) => row.id === id);
  if (index < 0) return false;
  const list3 = list2[index];
  list2.splice(index, 1);
  dirty = true;
  pers(true);
  const stack = di(list3.item);
  if (stack) {
    const lobby = world.getDimension("overworld");
    try {
      lobby.spawnItem(stack, { x: conf3.lobby.x, y: conf3.lobby.y + 1, z: conf3.lobby.z });
    } catch (error) {
      log.error("market", `возврат в лобби: ${String(error)}`);
    }
  }
  audit("market", "admin-remove", actor, `${list3.id} продавца ${list3.sellerName}: предмет возвращён в лобби`);
  return true;
};
