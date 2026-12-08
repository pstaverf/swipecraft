import { Container, ItemStack, Player } from "@minecraft/server";
import { log } from "../kernel/logger";
import type { le2, lt2 } from "./types";

const ri = (min: number, max: number): number => min + Math.floor(Math.random() * (max - min + 1));

export const tw = (pool: le2[]): number =>
  pool.reduce((sum, entry) => sum + Math.max(0, entry.weight), 0);

export const rt5 = (tabl2: lt2): ItemStack[] => {
  const stacks: ItemStack[] = [];
  for (const entry of tabl2.guaranteed) {
    try {
      stacks.push(new ItemStack(entry.item, entry.amount));
    } catch (error) {
      log.error("loot", `${entry.item}: ${String(error)}`);
    }
  }
  const total = tw(tabl2.pool);
  if (total <= 0 || tabl2.rolls <= 0) return stacks;
  for (let roll = 0; roll < tabl2.rolls; roll += 1) {
    let tick2 = Math.random() * total;
    for (const entry of tabl2.pool) {
      tick2 -= Math.max(0, entry.weight);
      if (tick2 > 0) continue;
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

export const fc2 = (container: Container, tabl2: lt2): number => {
  const stacks = rt5(tabl2);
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

export const al4 = (player: Player, stacks: ItemStack[]): void => {
  const names = stacks.map((stack) => `${stack.typeId.replace("minecraft:", "")} x${stack.amount}`).join(", ");
  try {
    player.sendMessage(`+ ${names}`);
  } catch {
    return;
  }
};
