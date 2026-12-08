import { Container, ItemStack, Player } from "@minecraft/server";
import { log } from "../kernel/logger";
import type { ltnt, lttb } from "./types";

const ri = (min: number, max: number): number => min + Math.floor(Math.random() * (max - min + 1));

export const tw = (pool: ltnt[]): number =>
  pool.reduce((sum, entry) => sum + Math.max(0, entry.weight), 0);

export const rllt = (tbl: lttb): ItemStack[] => {
  const stacks: ItemStack[] = [];
  for (const entry of tbl.guaranteed) {
    try {
      stacks.push(new ItemStack(entry.item, entry.amount));
    } catch (error) {
      log.error("loot", `${entry.item}: ${String(error)}`);
    }
  }
  const total = tw(tbl.pool);
  if (total <= 0 || tbl.rolls <= 0) return stacks;
  for (let roll = 0; roll < tbl.rolls; roll += 1) {
    let tckt = Math.random() * total;
    for (const entry of tbl.pool) {
      tckt -= Math.max(0, entry.weight);
      if (tckt > 0) continue;
      try {
        stacks.push(new ItemStack(entry.item, ri(entry.min, entry.max)));
      } catch (error) {
        log.error("loot", `${entry.item}: ${String(error)}`);
      }
      break;
    }
  }
  return stacks;
};

export const gs = (player: Player, stacks: ItemStack[]): void => {
  const inve = player.getComponent("minecraft:inventory");
  const container: Container | undefined = inve?.container;
  for (const stack of stacks) {
    try {
      if (container) {
        container.addItem(stack);
      } else {
        player.dimension.spawnItem(stack, player.location);
      }
    } catch {
      try {
        player.dimension.spawnItem(stack, player.location);
      } catch (error) {
        log.error("loot", `не удалось выдать ${stack.typeId}: ${String(error)}`);
      }
    }
  }
};

export const fllc = (container: Container, tbl: lttb): number => {
  const stacks = rllt(tbl);
  let slot = 0;
  for (const stack of stacks) {
    if (slot >= container.size) break;
    try {
      container.setItem(slot, stack);
      slot += 1;
    } catch {
      continue;
    }
  }
  return slot;
};

export const anno = (player: Player, stacks: ItemStack[]): void => {
  const names = stacks.map((stack) => `${stack.typeId.replace("minecraft:", "")} x${stack.amount}`).join(", ");
  try {
    player.sendMessage(`+ ${names}`);
  } catch {
    return;
  }
};
