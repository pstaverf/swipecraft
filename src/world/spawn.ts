import { Block, BlockPermutation, Dimension, ExplosionBeforeEvent, ItemStack, Player, Vector3, world } from "@minecraft/server";
import { CONFIG } from "../config";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { regi } from "../kernel/ticker";
import { distance2d } from "../kernel/util";
import { getTunables } from "../meta/economy";
import { grantGrace } from "../security/anticheat";
import { revertPlacement } from "./blocks";
import { isBlueprintCell, spawnBlueprintCellAt, spawnBuildBusy } from "./spawnbuild";

const lobby = CONFIG.lobby;
const prot = CONFIG.spawnProtect;
const sftg = "sw:safe";
const btag = "sw:builder";
const nsd = new Set<string>();

export const lsp = (): Vector3 => ({ x: lobby.x + 0.5, y: lobby.y, z: lobby.z + 0.5 });

export const isInsideLobby = (location: Vector3): boolean => distance2d(location, lsp()) <= lobby.radius;

export const iisz = (location: Vector3): boolean =>
  distance2d(location, lsp()) <= lobby.safeRadius;

export const spawnProtectActive = (): boolean => getTunables().spawnProtectEnabled;

export const atOf = (block: { x?: number; y?: number; z?: number } | Block | Vector3): Vector3 | undefined => {
  const spot = ("location" in block && block.location ? block.location : block) as Vector3;
  if (typeof spot?.x !== "number" || typeof spot?.y !== "number" || typeof spot?.z !== "number") return undefined;
  return { x: Math.floor(spot.x), y: Math.floor(spot.y), z: Math.floor(spot.z) };
};

export const isBuilder = (actor: { hasTag?: (tag: string) => boolean } | Player | undefined): boolean => {
  try {
    return actor?.hasTag?.(btag) === true;
  } catch {
    return false;
  }
};

export const builderOnline = (): boolean => {
  try {
    return world.getAllPlayers().some((player) => isBuilder(player));
  } catch (error) {
    log.debug("spawn", `список игроков недоступен: ${String(error)}`);
    return false;
  }
};

export const isProtectedBlock = (
  block: { x?: number; y?: number; z?: number } | Block,
  actor?: Player | { hasTag?: (tag: string) => boolean },
): boolean => {
  const spot = atOf(block);
  if (!spot) return false;
  if (isBlueprintCell(spot)) return !isBuilder(actor);
  if (!spawnProtectActive()) return false;
  return isInsideLobby(spot);
};

const stats = {
  breakDenied: 0,
  placeReverted: 0,
  bucketDenied: 0,
  explosionCells: 0,
  restored: 0,
  mobsRemoved: 0,
  noticesSent: 0,
  lastDenyAt: 0,
};

const lstn = new Map<string, number>();

const notice = (player: Player | undefined, key: string): void => {
  if (!player) return;
  const now = Date.now();
  if (now - (lstn.get(player.id) ?? 0) < prot.noticeEveryMs) return;
  lstn.set(player.id, now);
  stats.noticesSent += 1;
  stats.lastDenyAt = now;
  try {
    player.sendMessage(t(player, key));
  } catch {
      }
};

const impactedOf = (event: ExplosionBeforeEvent): Block[] => {
  try {
    if (typeof event.getImpactedBlocks === "function") return event.getImpactedBlocks() ?? [];
    const lega = (event as unknown as { impactedBlocks?: Block[] }).impactedBlocks;
    return Array.isArray(lega) ? lega : [];
  } catch (error) {
    log.debug("spawn", `список блоков взрыва недоступен: ${String(error)}`);
    return [];
  }
};

const undoPlacement = (player: Player, block: Block): boolean => {
  const plac = block.typeId;
  const cell = spawnBlueprintCellAt(block.x, block.y, block.z);
  if (!cell) return revertPlacement(player, block);
  if (cell.typeId === plac) return false;
  try {
    block.setPermutation(BlockPermutation.resolve(cell.typeId));
  } catch (error) {
    log.debug("spawn", `не удалось вернуть ${cell.typeId} в (${block.x}, ${block.y}, ${block.z}): ${String(error)}`);
    return false;
  }
  try {
    const inve = player.getComponent("minecraft:inventory");
    if (plac !== "minecraft:air") inve?.container?.addItem(new ItemStack(plac, 1));
  } catch {
      }
  return true;
};

const NEIGHBOURS: [number, number, number][] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

const DIRS: Record<string, [number, number, number]> = {
  up: [0, 1, 0],
  down: [0, -1, 0],
  north: [0, 0, -1],
  south: [0, 0, 1],
  west: [-1, 0, 0],
  east: [1, 0, 0],
};

interface statable {
  getState?: (name: string) => unknown;
}

const pushVector = (block: Block): [number, number, number] | undefined => {
  try {
    const perm = block.permutation as unknown as statable;
    const face = perm?.getState?.("facing") ?? perm?.getState?.("direction");
    if (typeof face === "string" && DIRS[face]) return DIRS[face];
    for (const key of ["up", "down", "north", "south", "west", "east"]) {
      if (perm?.getState?.(key) === true) return DIRS[key];
    }
  } catch (error) {
    log.debug("spawn", `направление блока (${block.x}, ${block.y}, ${block.z}) не читается: ${String(error)}`);
  }
  return undefined;
};

const NOT_A_BLOCK = new Set(["minecraft:air", "minecraft:water", "minecraft:lava", "minecraft:piston_arm_collision", "minecraft:sticky_piston_arm_collision"]);

const giveBack = (block: Block, typeId: string): void => {
  if (NOT_A_BLOCK.has(typeId)) return;
  try {
    block.dimension?.spawnItem?.(new ItemStack(typeId, 1), { x: block.x + 0.5, y: block.y + 0.5, z: block.z + 0.5 });
  } catch (error) {
    log.debug("spawn", `не удалось вернуть ${typeId} из (${block.x}, ${block.y}, ${block.z}): ${String(error)}`);
  }
};

const restoreCell = (block: Block | undefined, reason: string): boolean => {
  const spot = block ? atOf(block) : undefined;
  if (!block || !spot) return false;
  const cell = spawnBlueprintCellAt(spot.x, spot.y, spot.z);
  if (!cell) return false;
  if (block.typeId === cell.typeId) return false;
  const was = block.typeId;
  try {
    block.setPermutation(BlockPermutation.resolve(cell.typeId));
    giveBack(block, was);
  } catch (error) {
    log.debug("spawn", `${reason}: не удалось вернуть ${cell.typeId} в (${spot.x}, ${spot.y}, ${spot.z}): ${String(error)}`);
    return false;
  }
  stats.restored += 1;
  log.info("spawn", `${reason}: клетка (${spot.x}, ${spot.y}, ${spot.z}) возвращена в ${cell.typeId}`);
  return true;
};

const GRIEFERS = new Set([
  "minecraft:creeper",
  "minecraft:enderman",
  "minecraft:wither",
  "minecraft:endermite",
  "minecraft:silverfish",
  "minecraft:turtle",
  "minecraft:fox",
  "minecraft:allay",
]);

export const teleportToLobby = (player: Player): void => {
  try {
    player.teleport(lsp(), { dimension: world.getDimension(lobby.dimension) });
    grantGrace(player.id, 3000);
  } catch {
    return;
  }
};

let init = false;

export const ntsp = (): void => {
  if (init) return;
  init = true;

  world.afterEvents.playerSpawn.subscribe((event) => {
    if (!event.initialSpawn) return;
    teleportToLobby(event.player);
    try {
      if (!event.player.hasTag(sftg)) event.player.addTag(sftg);
      nsd.add(event.player.id);
      event.player.sendMessage(t(event.player, "lobby.safe"));
    } catch {
      return;
    }
  });

  world.beforeEvents.entityHurt.subscribe((event) => {
    const hurt = event.hurtEntity;
    const atta = event.damageSource.damagingEntity;
    if (hurt instanceof Player && isInsideLobby(hurt.location)) {
      event.cancel = true;
      return;
    }
    if (atta instanceof Player && isInsideLobby(atta.location)) {
      event.cancel = true;
    }
  });

  world.beforeEvents.playerBreakBlock.subscribe((event) => {
    if (!isProtectedBlock(event.block, event.player)) return;
    event.cancel = true;
    stats.breakDenied += 1;
    notice(event.player, "spawn.protect.break");
  });

  world.afterEvents.playerPlaceBlock.subscribe((event) => {
    if (!prot.denyPlace) return;
    const spot = atOf(event.block);
    if (!spot) return;
    if (!isBlueprintCell(spot) && (!spawnProtectActive() || !isInsideLobby(spot))) return;
    if (isBuilder(event.player)) return;
    if (undoPlacement(event.player, event.block)) {
      stats.placeReverted += 1;
      notice(event.player, "spawn.protect.place");
    }
  });

  if (prot.denyBuckets) {
    world.beforeEvents.itemUse.subscribe((event) => {
      if (!spawnProtectActive()) return;
      const typeId = event.itemStack?.typeId ?? "";
            if (!typeId.endsWith("bucket")) return;
      if (!isInsideLobby(event.source.location)) return;
      event.cancel = true;
      stats.bucketDenied += 1;
      notice(event.source, "spawn.protect.bucket");
    });
  }

  if (prot.denyExplosions) {
    world.beforeEvents.explosion.subscribe((event) => {
      if (!spawnProtectActive()) return;
      const blocks = impactedOf(event);
      if (blocks.length === 0) return;
                  const head = blocks.slice(0, prot.explosionScanCap);
      const kept = head.filter((block) => !isInsideLobby(block.location));
      if (kept.length === head.length) return;
      const rmvd = head.length - kept.length;
      try {
        if (kept.length === 0) {
          event.cancel = true;
        } else {
          event.setImpactedBlocks(kept);
        }
      } catch (error) {
                event.cancel = true;
        log.debug("spawn", `setImpactedBlocks недоступен, отменяю взрыв: ${String(error)}`);
      }
      stats.explosionCells += rmvd;
      log.info("spawn", `взрыв у спавна: снято с повреждений ${rmvd} клеток из ${head.length}`);
    });
  }

  const clearForeign = (dimension: Dimension, spot: Vector3, reason: string): boolean => {
    if (isBlueprintCell(spot)) return false;
    let block: Block | undefined;
    try {
      block = dimension.getBlock(spot);
    } catch {
      return false;
    }
    if (!block || block.isAir) return false;
    const was = block.typeId;
    try {
      block.setPermutation(BlockPermutation.resolve("minecraft:air"));
      giveBack(block, was);
    } catch (error) {
      log.debug("spawn", `${reason}: не удалось убрать чужой ${block.typeId} в (${spot.x}, ${spot.y}, ${spot.z}): ${String(error)}`);
      return false;
    }
    stats.restored += 1;
    log.info("spawn", `${reason}: чужой блок ${block.typeId} в (${spot.x}, ${spot.y}, ${spot.z}) убран`);
    return true;
  };

  world.afterEvents.pistonActivate.subscribe((event) => {
    if (spawnBuildBusy()) return;
    const head = atOf(event.block);
    if (!head) return;
    const stuck: Vector3[] = [];
    try {
      for (const spot of event.piston?.getAttachedBlocksLocations?.() ?? []) {
        const cell = atOf(spot);
        if (cell) stuck.push(cell);
      }
    } catch (error) {
      log.debug("spawn", `поршень: список прижатых блоков недоступен: ${String(error)}`);
    }
    const probe = [head, ...stuck];
    if (!probe.some((spot) => isProtectedBlock(spot))) return;
    const dimension = event.dimension ?? event.block.dimension;
    const face = pushVector(event.block);
    const cells = new Map<string, Vector3>();
    for (const spot of probe) {
      cells.set(`${spot.x}:${spot.y}:${spot.z}`, spot);
      for (const [ox, oy, oz] of NEIGHBOURS) {
        const cell = { x: spot.x + ox, y: spot.y + oy, z: spot.z + oz };
        if (isProtectedBlock(cell)) cells.set(`${cell.x}:${cell.y}:${cell.z}`, cell);
      }
    }
    if (face) {
      const arm = { x: head.x + face[0], y: head.y + face[1], z: head.z + face[2] };
      for (let step = 0; step <= 12; step += 1) {
        const cell = { x: arm.x + face[0] * step, y: arm.y + face[1] * step, z: arm.z + face[2] * step };
        if (!isProtectedBlock(cell)) continue;
        cells.set(`${cell.x}:${cell.y}:${cell.z}`, cell);
      }
    }
    let fixed = 0;
    for (const spot of cells.values()) {
      if (restoreCell(dimension.getBlock(spot), "поршень")) fixed += 1;
      else if (clearForeign(dimension, spot, "поршень")) fixed += 1;
    }
    if (fixed > 0) log.info("spawn", `поршень в (${head.x}, ${head.y}, ${head.z}): приведено в порядок клеток ${fixed}`);
  });

  world.afterEvents.blockExplode.subscribe((event) => {
    if (spawnBuildBusy()) return;
    const spot = atOf(event.block);
    if (!spot || !isProtectedBlock(spot)) return;
    const dimension = event.dimension ?? event.block.dimension;
    const cells: Vector3[] = [spot];
    for (const [ox, oy, oz] of NEIGHBOURS) cells.push({ x: spot.x + ox, y: spot.y + oy, z: spot.z + oz });
    let fixed = 0;
    for (const cell of cells) {
      if (restoreCell(dimension.getBlock(cell), "blockExplode")) fixed += 1;
    }
    if (fixed > 0) stats.explosionCells += fixed;
  });

  world.afterEvents.tripWireTrip.subscribe((event) => {
    const block = event.block;
    const spot = atOf(block);
    if (!spot || !isProtectedBlock(spot)) return;
    if (!event.sources || event.sources.length === 0) return;
    const dimension = event.dimension ?? block.dimension;
    const cells = [spot];
    for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      cells.push({ x: spot.x + ox, y: spot.y, z: spot.z + oz });
    }
    for (const cell of cells) {
      if (!isProtectedBlock(cell)) continue;
      if (restoreCell(dimension.getBlock(cell), "растяжка")) continue;
      clearForeign(dimension, cell, "растяжка");
    }
  });

  for (const signal of ["pressurePlatePush", "pressurePlatePop"] as const) {
    const source = world.afterEvents[signal];
    if (!source) continue;
    source.subscribe((event) => {
      const spot = atOf(event.block);
      if (!spot || !isProtectedBlock(spot)) return;
      if (restoreCell(event.block, signal === "pressurePlatePush" ? "нажатие плиты" : "отпускание плиты")) return;
      clearForeign(event.dimension ?? event.block.dimension, spot, signal === "pressurePlatePush" ? "плита" : "плита");
    });
  }

  world.afterEvents.entitySpawn.subscribe((event) => {
    const entity = event.entity;
    if (!entity || !GRIEFERS.has(entity.typeId)) return;
    if (!isInsideLobby(entity.location)) return;
    try {
      entity.remove();
      stats.mobsRemoved += 1;
      log.debug("spawn", `${entity.typeId} убран с площади спавна`);
    } catch (error) {
      log.debug("spawn", `не удалось убрать ${entity.typeId} с площади: ${String(error)}`);
    }
  });

  world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
    if (nsd.has(event.player.id)) grantGrace(event.player.id, 1500);
  });

  regi("lobby-watch", 20, 3, () => {
    for (const player of world.getAllPlayers()) {
      const inlo = isInsideLobby(player.location);
      const was = nsd.has(player.id);
      if (inlo) {
        nsd.add(player.id);
        grantGrace(player.id, 2000);
        if (!was) {
          try {
            player.sendMessage(t(player, "lobby.safe"));
            if (!player.hasTag(sftg)) player.addTag(sftg);
          } catch {
            continue;
          }
        }
      } else if (was) {
        nsd.delete(player.id);
        try {
          player.removeTag(sftg);
          player.sendMessage(t(player, "lobby.leave"));
        } catch {
          continue;
        }
      }
    }
  });

  log.info(
    "spawn",
    `защита спавна: круг r=${lobby.radius} вокруг (${lobby.x}, ${lobby.z}), откаты установки=${prot.denyPlace ? "вкл" : "выкл"}, вёдра=${prot.denyBuckets ? "вкл" : "выкл"}, взрывы=${prot.denyExplosions ? "вкл" : "выкл"}, возвратов блоков ${stats.restored}, мобов убрано ${stats.mobsRemoved}`,
  );
};

export const spawnProtectStatus = (): typeof stats & { enabled: boolean; radius: number; builder: boolean } => ({
  ...stats,
  enabled: spawnProtectActive(),
  builder: builderOnline(),
  radius: lobby.radius,
});

export const spawnProtectLine = (player: Player): string =>
  t(player, "admin.world.protect.line", {
    state: spawnProtectActive() ? t(player, "admin.world.on") : t(player, "spawn.protect.warn"),
    denied: stats.breakDenied,
    reverted: stats.placeReverted,
    cells: stats.explosionCells + stats.restored,
  });

export const forgetNotice = (playerId: string): void => {
  lstn.delete(playerId);
};
