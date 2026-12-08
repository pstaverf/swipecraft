import { Player, world } from "@minecraft/server";
import { conf3 } from "../config";
import { log } from "./logger";

const chunkSize = conf3.store.chunkSize;

const ck4 = (key: string): string => `${key}:n`;

export const swj = (key: string, value: unknown): void => {
  const text = JSON.stringify(value);
  const total = Math.max(1, Math.ceil(text.length / chunkSize));
  const prev = world.getDynamicProperty(ck4(key));
  const pc = typeof prev === "number" ? prev : 0;
  for (let index = 0; index < total; index += 1) {
    world.setDynamicProperty(`${key}:${index}`, text.slice(index * chunkSize, (index + 1) * chunkSize));
  }
  if (pc > total) {
    for (let index = total; index < pc; index += 1) {
      world.setDynamicProperty(`${key}:${index}`, undefined);
    }
  }
  world.setDynamicProperty(ck4(key), total);
};

export const lwj = <T>(key: string, fall: T): T => {
  try {
    const cv = world.getDynamicProperty(ck4(key));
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
  const prev = world.getDynamicProperty(ck4(key));
  const pc = typeof prev === "number" ? prev : 0;
  for (let index = 0; index < pc; index += 1) {
    world.setDynamicProperty(`${key}:${index}`, undefined);
  }
  world.setDynamicProperty(ck4(key), undefined);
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
