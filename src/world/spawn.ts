import { Block, BlockPermutation, ExplosionBeforeEvent, ItemStack, Player, Vector3, world } from "@minecraft/server";
import { conf3 } from "../config";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { rt2 } from "../kernel/ticker";
import { d2 } from "../kernel/util";
import { getTunables } from "../meta/economy";
import { gg } from "../security/anticheat";
import { rp2 } from "./blocks";
import { sbca } from "./spawnbuild";

const lobby = conf3.lobby;
const prot = conf3.spawnProtect;
const st11 = "sw:safe";
const insi = new Set<string>();

export const lsp = (): Vector3 => ({ x: lobby.x + 0.5, y: lobby.y, z: lobby.z + 0.5 });

export const iil = (location: Vector3): boolean => d2(location, lsp()) <= lobby.radius;

export const iisz = (location: Vector3): boolean =>
  d2(location, lsp()) <= lobby.safeRadius;

export const spawnProtectActive = (): boolean => getTunables().spawnProtectEnabled;

export const ipb = (block: { x?: number; y?: number; z?: number } | Block): boolean => {
  if (!spawnProtectActive()) return false;
  const location = "location" in block && block.location ? block.location : { x: block.x, y: block.y, z: block.z };
  if (typeof location?.x !== "number" || typeof location?.z !== "number") return false;
  return iil(location as Vector3);
};

const stat3 = {
  breakDenied: 0,
  placeReverted: 0,
  bucketDenied: 0,
  explosionCells: 0,
  noticesSent: 0,
  lastDenyAt: 0,
};

const ln = new Map<string, number>();

const noti = (player: Player | undefined, key: string): void => {
  if (!player) return;
  const now = Date.now();
  if (now - (ln.get(player.id) ?? 0) < prot.noticeEveryMs) return;
  ln.set(player.id, now);
  stat3.noticesSent += 1;
  stat3.lastDenyAt = now;
  try {
    player.sendMessage(t(player, key));
  } catch {
      }
};

const io2 = (event: ExplosionBeforeEvent): Block[] => {
  try {
    if (typeof event.getImpactedBlocks === "function") return event.getImpactedBlocks() ?? [];
    const lega = (event as unknown as { impactedBlocks?: Block[] }).impactedBlocks;
    return Array.isArray(lega) ? lega : [];
  } catch (error) {
    log.debug("spawn", `список блоков взрыва недоступен: ${String(error)}`);
    return [];
  }
};

const up2 = (player: Player, block: Block): boolean => {
  const pi4 = block.typeId;
  const cell = sbca(block.x, block.y, block.z);
  if (!cell) return rp2(player, block);
  if (cell.typeId === pi4) return false;
  try {
    block.setPermutation(BlockPermutation.resolve(cell.typeId));
  } catch (error) {
    log.debug("spawn", `не удалось вернуть ${cell.typeId} в (${block.x}, ${block.y}, ${block.z}): ${String(error)}`);
    return false;
  }
  try {
    const inve = player.getComponent("minecraft:inventory");
    if (pi4 !== "minecraft:air") inve?.container?.addItem(new ItemStack(pi4, 1));
  } catch {
      }
  return true;
};

export const ttl2 = (player: Player): void => {
  try {
    player.teleport(lsp(), { dimension: world.getDimension(lobby.dimension) });
    gg(player.id, 3000);
  } catch {
    return;
  }
};

let init = false;

export const is4 = (): void => {
  if (init) return;
  init = true;

  world.afterEvents.playerSpawn.subscribe((event) => {
    if (!event.initialSpawn) return;
    ttl2(event.player);
    try {
      event.player.sendMessage(t(event.player, "lobby.safe"));
    } catch {
      return;
    }
  });

  world.beforeEvents.entityHurt.subscribe((event) => {
    const hurt = event.hurtEntity;
    const atta = event.damageSource.damagingEntity;
    if (hurt instanceof Player && iil(hurt.location)) {
      event.cancel = true;
      return;
    }
    if (atta instanceof Player && iil(atta.location)) {
      event.cancel = true;
    }
  });

  world.beforeEvents.playerBreakBlock.subscribe((event) => {
    if (!ipb(event.block)) return;
    event.cancel = true;
    stat3.breakDenied += 1;
    noti(event.player, "spawn.protect.break");
  });

  world.afterEvents.playerPlaceBlock.subscribe((event) => {
    if (!iil(event.block.location) || !spawnProtectActive() || !prot.denyPlace) return;
        if (up2(event.player, event.block)) stat3.placeReverted += 1;
    noti(event.player, "spawn.protect.place");
  });

  if (prot.denyBuckets) {
    world.beforeEvents.itemUse.subscribe((event) => {
      if (!spawnProtectActive()) return;
      const typeId = event.itemStack?.typeId ?? "";
            if (!typeId.endsWith("bucket")) return;
      if (!iil(event.source.location)) return;
      event.cancel = true;
      stat3.bucketDenied += 1;
      noti(event.source, "spawn.protect.bucket");
    });
  }

  if (prot.denyExplosions) {
    world.beforeEvents.explosion.subscribe((event) => {
      if (!spawnProtectActive()) return;
      const blocks = io2(event);
      if (blocks.length === 0) return;
                  const head = blocks.slice(0, prot.explosionScanCap);
      const kept = head.filter((block) => !iil(block.location));
      if (kept.length === head.length) return;
      const remo = head.length - kept.length;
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
      stat3.explosionCells += remo;
      log.info("spawn", `взрыв у спавна: снято с повреждений ${remo} клеток из ${head.length}`);
    });
  }

    world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
    if (insi.has(event.player.id)) gg(event.player.id, 1500);
  });

  rt2("lobby-watch", 20, 3, () => {
    for (const player of world.getAllPlayers()) {
      const il5 = iil(player.location);
      const was = insi.has(player.id);
      if (il5) {
        insi.add(player.id);
        gg(player.id, 2000);
        if (!was) {
          try {
            player.sendMessage(t(player, "lobby.safe"));
            if (!player.hasTag(st11)) player.addTag(st11);
          } catch {
            continue;
          }
        }
      } else if (was) {
        insi.delete(player.id);
        try {
          player.removeTag(st11);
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

export const spawnProtectStatus = (): typeof stat3 & { enabled: boolean; radius: number } => ({
  ...stat3,
  enabled: spawnProtectActive(),
  radius: lobby.radius,
});

export const spl2 = (player: Player): string =>
  t(player, "admin.world.protect.line", {
    state: spawnProtectActive() ? t(player, "admin.world.on") : t(player, "spawn.protect.warn"),
    denied: stat3.breakDenied,
    reverted: stat3.placeReverted,
    cells: stat3.explosionCells,
  });

export const forgetNotice = (playerId: string): void => {
  ln.delete(playerId);
};
