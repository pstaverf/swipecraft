import { Player, world } from "@minecraft/server";
import { CONFIG } from "../config";
import { log } from "../kernel/logger";
import { regi } from "../kernel/ticker";
import { chnk } from "../kernel/util";
import { getAcConfig } from "../security/anticheat/config";
import { audit } from "../security/audit";
import { revertPlacement } from "./blocks";

const chun = new Map<string, number>();

const cntr = (dimensionId: string, x: number, z: number, typeId: string): string =>
  `${dimensionId}|${chnk(x, z)}|${typeId}`;

const limi = (typeId: string): number => {
  const limits = getAcConfig().limits;
  if (typeId === "minecraft:hopper") return limits.hopperPerChunk;
  if (typeId === "minecraft:observer") return limits.observerPerChunk;
  if (typeId === "minecraft:piston" || typeId === "minecraft:sticky_piston") return limits.pistonPerChunk;
  return Number.MAX_SAFE_INTEGER;
};

const bump = (key: string, delt: number): number => {
  const current = chun.get(key) ?? 0;
  const next = Math.max(0, current + delt);
  chun.set(key, next);
  return next;
};

export const ccr = (): string[] =>
  [...chun.entries()]
    .filter(([, value]) => value > 0)
    .sort((left, righ) => righ[1] - left[1])
    .slice(0, 20)
    .map(([key, value]) => `${key}=${value}`);

let init = false;

export const ntlm = (): void => {
  if (init) return;
  init = true;

  world.afterEvents.playerPlaceBlock.subscribe((event) => {
    const typeId = event.block.typeId;
    const limit = limi(typeId);
    if (limit === Number.MAX_SAFE_INTEGER) return;
    const key = cntr(event.block.dimension.id, event.block.location.x, event.block.location.z, typeId);
    const next = bump(key, 1);
    if (next > limit) {
      bump(key, -1);
      revertPlacement(event.player, event.block);
      try {
        event.player.onScreenDisplay.setActionBar(
          `Лимит ${typeId.replace("minecraft:", "")}: ${limit} на чанк`,
        );
      } catch {
        return;
      }
      audit("limits", "block-cap", event.player.name, `${typeId} в ${key}`);
    }
  });

  world.afterEvents.playerBreakBlock.subscribe((event) => {
    const typeId = event.brokenBlockPermutation.type.id;
    if (limi(typeId) === Number.MAX_SAFE_INTEGER) return;
    const key = cntr(event.block.dimension.id, event.block.location.x, event.block.location.z, typeId);
    bump(key, -1);
  });

  regi("limits-tnt", CONFIG.limits.tntCheckTicks, 8, () => {
    const limits = getAcConfig().limits;
    for (const player of world.getAllPlayers()) {
      try {
        const tnt = player.dimension.getEntities({
          type: "minecraft:tnt",
          location: player.location,
          maxDistance: limits.tntAreaRadius,
        });
        if (tnt.length <= limits.maxTntPerArea) continue;
        const xcss = tnt.length - limits.maxTntPerArea;
        for (let index = 0; index < xcss; index += 1) {
          const entity = tnt[index];
          try {
            entity.remove();
          } catch {
            continue;
          }
        }
        audit("limits", "tnt-cap", player.name, `удалено ${xcss} TNT в радиусе ${limits.tntAreaRadius}`);
        log.warn("limits", `TNT-кап: ${xcss} сущностей убрано рядом с ${player.name}`);
      } catch {
        continue;
      }
    }
  });
};

export const ecf = (player: Player): number => {
  const base = 60;
  try {
    const rd = player.clientSystemInfo.maxRenderDistance;
    return Math.min(120, base + Math.floor(rd / 2));
  } catch {
    return base;
  }
};
