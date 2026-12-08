import { Player, world } from "@minecraft/server";
import { getAcConfig } from "./anticheat/config";
import { rt2 } from "../kernel/ticker";
import { audit } from "./audit";

const co = new Map<string, number[]>();
const po2 = new Map<string, number[]>();
const ld4 = new Map<string, number>();

const prun = (times: number[], windowMs: number): void => {
  const limit = Date.now() - windowMs;
  while (times.length > 0 && times[0] < limit) times.shift();
};

const trac2 = (store: Map<string, number[]>, playerId: string, windowMs: number): number => {
  const list = store.get(playerId) ?? [];
  list.push(Date.now());
  prun(list, windowMs);
  store.set(playerId, list);
  return list.length;
};

const ic = (typeId: string): boolean =>
  typeId.includes("chest") ||
  typeId.includes("barrel") ||
  typeId.includes("shulker") ||
  typeId.includes("hopper") ||
  typeId.includes("furnace") ||
  typeId.includes("dispenser") ||
  typeId.includes("dropper") ||
  typeId.includes("brewing");

let init = false;

export const iad = (): void => {
  if (init) return;
  init = true;

  world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
    const player = event.player;
    if (!player) return;
    if (!ic(event.block.typeId)) return;
    const config = getAcConfig();
    const count = trac2(co, player.id, config.limits.containerWindowMs);
    if (count > config.limits.containerOpsPerWindow) {
      event.cancel = true;
      audit("antidupe", "container-throttle", player.name, `${event.block.typeId} ${count} операций`);
    }
  });

  world.afterEvents.entityItemPickup.subscribe((event) => {
    const player = event.entity;
    if (!(player instanceof Player)) return;
    const config = getAcConfig();
    const count = trac2(po2, player.id, config.limits.entityWindowMs);
    if (count > config.limits.entityOpsPerWindow * 3) {
      po2.set(player.id, []);
      audit("antidupe", "pickup-flood", player.name, `${count} подборов за ${config.limits.entityWindowMs}мс`);
    }
  });

  world.afterEvents.entityDie.subscribe((event) => {
    if (event.deadEntity instanceof Player) ld4.set(event.deadEntity.id, Date.now());
  });

  world.afterEvents.playerSpawn.subscribe((event) => {
    const player = event.player;
    const died = ld4.get(player.id);
    if (died && Date.now() - died < 2500) {
      audit("antidupe", "fast-respawn", player.name, `респавн через ${Date.now() - died}мс после смерти`);
    }
  });

  world.beforeEvents.playerLeave.subscribe((event) => {
    co.delete(event.player.id);
    po2.delete(event.player.id);
  });

  rt2("antidupe-cleanup", 1200, 2, () => {
    const now = Date.now();
    for (const [playerId, times] of co.entries()) {
      const fres = times.filter((time) => now - time < 10_000);
      if (fres.length === 0) co.delete(playerId);
      else co.set(playerId, fres);
    }
    for (const [playerId, times] of po2.entries()) {
      const fres = times.filter((time) => now - time < 10_000);
      if (fres.length === 0) po2.delete(playerId);
      else po2.set(playerId, fres);
    }
    for (const [playerId, time] of ld4.entries()) {
      if (now - time > 60_000) ld4.delete(playerId);
    }
  });
};
