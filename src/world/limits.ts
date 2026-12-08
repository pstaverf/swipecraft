import { Player, world } from "@minecraft/server";
import { conf3 } from "../config";
import { log } from "../kernel/logger";
import { rt2 } from "../kernel/ticker";
import { ck3 } from "../kernel/util";
import { getAcConfig } from "../security/anticheat/config";
import { audit } from "../security/audit";
import { rp2 } from "./blocks";

const cc2 = new Map<string, number>();

const ck2 = (dimensionId: string, x: number, z: number, typeId: string): string =>
  `${dimensionId}|${ck3(x, z)}|${typeId}`;

const lf2 = (typeId: string): number => {
  const limits = getAcConfig().limits;
  if (typeId === "minecraft:hopper") return limits.hopperPerChunk;
  if (typeId === "minecraft:observer") return limits.observerPerChunk;
  if (typeId === "minecraft:piston" || typeId === "minecraft:sticky_piston") return limits.pistonPerChunk;
  return Number.MAX_SAFE_INTEGER;
};

const bump = (key: string, delt: number): number => {
  const curr2 = cc2.get(key) ?? 0;
  const next = Math.max(0, curr2 + delt);
  cc2.set(key, next);
  return next;
};

export const ccr = (): string[] =>
  [...cc2.entries()]
    .filter(([, value]) => value > 0)
    .sort((left, righ) => righ[1] - left[1])
    .slice(0, 20)
    .map(([key, value]) => `${key}=${value}`);

let init = false;

export const il2 = (): void => {
  if (init) return;
  init = true;

  world.afterEvents.playerPlaceBlock.subscribe((event) => {
    const typeId = event.block.typeId;
    const limit = lf2(typeId);
    if (limit === Number.MAX_SAFE_INTEGER) return;
    const key = ck2(event.block.dimension.id, event.block.location.x, event.block.location.z, typeId);
    const next = bump(key, 1);
    if (next > limit) {
      bump(key, -1);
      rp2(event.player, event.block);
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
    if (lf2(typeId) === Number.MAX_SAFE_INTEGER) return;
    const key = ck2(event.block.dimension.id, event.block.location.x, event.block.location.z, typeId);
    bump(key, -1);
  });

  rt2("limits-tnt", conf3.limits.tntCheckTicks, 8, () => {
    const limits = getAcConfig().limits;
    for (const player of world.getAllPlayers()) {
      try {
        const tnt = player.dimension.getEntities({
          type: "minecraft:tnt",
          location: player.location,
          maxDistance: limits.tntAreaRadius,
        });
        if (tnt.length <= limits.maxTntPerArea) continue;
        const exce = tnt.length - limits.maxTntPerArea;
        for (let index = 0; index < exce; index += 1) {
          const entity = tnt[index];
          try {
            entity.remove();
          } catch {
            continue;
          }
        }
        audit("limits", "tnt-cap", player.name, `удалено ${exce} TNT в радиусе ${limits.tntAreaRadius}`);
        log.warn("limits", `TNT-кап: ${exce} сущностей убрано рядом с ${player.name}`);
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
