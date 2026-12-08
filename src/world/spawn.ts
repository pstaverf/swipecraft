import { Block, BlockPermutation, ExplosionBeforeEvent, ItemStack, Player, Vector3, world } from "@minecraft/server";
import { CONFIG } from "../config";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { regi } from "../kernel/ticker";
import { distance2d } from "../kernel/util";
import { getTunables } from "../meta/economy";
import { grantGrace } from "../security/anticheat";
import { revertPlacement } from "./blocks";
import { spawnBlueprintCellAt } from "./spawnbuild";

const lobby = CONFIG.lobby;
const prot = CONFIG.spawnProtect;
const sftg = "sw:safe";
const nsd = new Set<string>();

export const lsp = (): Vector3 => ({ x: lobby.x + 0.5, y: lobby.y, z: lobby.z + 0.5 });

export const isInsideLobby = (location: Vector3): boolean => distance2d(location, lsp()) <= lobby.radius;

export const iisz = (location: Vector3): boolean =>
  distance2d(location, lsp()) <= lobby.safeRadius;

export const spawnProtectActive = (): boolean => getTunables().spawnProtectEnabled;

export const isProtectedBlock = (block: { x?: number; y?: number; z?: number } | Block): boolean => {
  if (!spawnProtectActive()) return false;
  const location = "location" in block && block.location ? block.location : { x: block.x, y: block.y, z: block.z };
  if (typeof location?.x !== "number" || typeof location?.z !== "number") return false;
  return isInsideLobby(location as Vector3);
};

const stats = {
  breakDenied: 0,
  placeReverted: 0,
  bucketDenied: 0,
  explosionCells: 0,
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
    if (!isProtectedBlock(event.block)) return;
    event.cancel = true;
    stats.breakDenied += 1;
    notice(event.player, "spawn.protect.break");
  });

  world.afterEvents.playerPlaceBlock.subscribe((event) => {
    if (!isInsideLobby(event.block.location) || !spawnProtectActive() || !prot.denyPlace) return;
        if (undoPlacement(event.player, event.block)) stats.placeReverted += 1;
    notice(event.player, "spawn.protect.place");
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
    `защита спавна: круг r=${lobby.radius} вокруг (${lobby.x}, ${lobby.z}), откаты установки=${prot.denyPlace ? "вкл" : "выкл"}, вёдра=${prot.denyBuckets ? "вкл" : "выкл"}, взрывы=${prot.denyExplosions ? "вкл" : "выкл"}`,
  );
};

export const spawnProtectStatus = (): typeof stats & { enabled: boolean; radius: number } => ({
  ...stats,
  enabled: spawnProtectActive(),
  radius: lobby.radius,
});

export const spawnProtectLine = (player: Player): string =>
  t(player, "admin.world.protect.line", {
    state: spawnProtectActive() ? t(player, "admin.world.on") : t(player, "spawn.protect.warn"),
    denied: stats.breakDenied,
    reverted: stats.placeReverted,
    cells: stats.explosionCells,
  });

export const forgetNotice = (playerId: string): void => {
  lstn.delete(playerId);
};
