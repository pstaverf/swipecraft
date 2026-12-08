import { Player, world } from "@minecraft/server";
import { CONFIG } from "../config";
import { log } from "./logger";

const chunkSize = CONFIG.store.chunkSize;

const cntk = (key: string): string => `${key}:n`;

export const saveWorldJson = (key: string, value: unknown): void => {
  const text = JSON.stringify(value);
  const total = Math.max(1, Math.ceil(text.length / chunkSize));
  const previous = world.getDynamicProperty(cntk(key));
  const pc = typeof previous === "number" ? previous : 0;
  for (let index = 0; index < total; index += 1) {
    world.setDynamicProperty(`${key}:${index}`, text.slice(index * chunkSize, (index + 1) * chunkSize));
  }
  if (pc > total) {
    for (let index = total; index < pc; index += 1) {
      world.setDynamicProperty(`${key}:${index}`, undefined);
    }
  }
  world.setDynamicProperty(cntk(key), total);
};

export const lwj = <T>(key: string, fall: T): T => {
  try {
    const cv = world.getDynamicProperty(cntk(key));
    const count = typeof cv === "number" ? cv : 0;
    if (count <= 0) return fall;
    let text = "";
    for (let index = 0; index < count; index += 1) {
      const part = world.getDynamicProperty(`${key}:${index}`);
      if (typeof part !== "string") return fall;
      text += part;
    }
    return JSON.parse(text) as T;
  } catch (error) {
    log.error("store", `не удалось прочитать ${key}: ${String(error)}`);
    return fall;
  }
};

export const cwj = (key: string): void => {
  const previous = world.getDynamicProperty(cntk(key));
  const pc = typeof previous === "number" ? previous : 0;
  for (let index = 0; index < pc; index += 1) {
    world.setDynamicProperty(`${key}:${index}`, undefined);
  }
  world.setDynamicProperty(cntk(key), undefined);
};

export const spj = (player: Player, key: string, value: unknown): void => {
  try {
    player.setDynamicProperty(key, JSON.stringify(value));
  } catch (error) {
    log.error("store", `профиль ${player.name}: ${String(error)}`);
  }
};

export const lpj = <T>(player: Player, key: string, fall: T): T => {
  try {
    const raw = player.getDynamicProperty(key);
    if (typeof raw !== "string" || raw.length === 0) return fall;
    return JSON.parse(raw) as T;
  } catch {
    return fall;
  }
};

export const dpb = (): number => {
  try {
    return world.getDynamicPropertyTotalByteCount();
  } catch {
    return -1;
  }
};
