import { Player, Vector3, world } from "@minecraft/server";
import { CONFIG } from "../config";
import { t } from "../kernel/i18n";
import { frmt, rpir } from "../kernel/util";
import { getp, saveProfile } from "../meta/profiles";
import { grantGrace } from "../security/anticheat";
import { bord } from "./border";
import { lsp } from "./spawn";

const liqu = new Set([
  "minecraft:water",
  "minecraft:flowing_water",
  "minecraft:lava",
  "minecraft:flowing_lava",
]);

const db = new Set([
  "minecraft:cactus",
  "minecraft:magma",
  "minecraft:campfire",
  "minecraft:fire",
  "minecraft:soul_fire",
  "minecraft:powder_snow",
]);

const iss = (player: Player, x: number, z: number): Vector3 | undefined => {
  const dimension = player.dimension;
  for (let y = CONFIG.rtp.maxY; y >= CONFIG.rtp.minY; y -= 4) {
    try {
      const block = dimension.getBlock({ x, y, z });
      if (!block) continue;
      if (block.typeId === "minecraft:air") continue;
      if (liqu.has(block.typeId) || db.has(block.typeId)) return undefined;
      const above = dimension.getBlock({ x, y: y + 1, z });
      const abov = dimension.getBlock({ x, y: y + 2, z });
      if (!above || !abov) return undefined;
      if (above.typeId !== "minecraft:air" || abov.typeId !== "minecraft:air") return undefined;
      return { x: x + 0.5, y: y + 1, z: z + 0.5 };
    } catch {
      continue;
    }
  }
  return undefined;
};

export const rt = (player: Player): { ok: boolean; message: string } => {
  const pro2 = getp(player);
  const now = Date.now();
  if (pro2.rtpReadyAt > now) {
    return { ok: false, message: t(player, "rtp.cooldown", { time: frmt(pro2.rtpReadyAt - now) }) };
  }

  const border = bord() - CONFIG.rtp.marginFromBorder;
  const maxRadius = Math.min(CONFIG.rtp.maxRadius, Math.max(CONFIG.rtp.minRadius + 50, border));
  if (maxRadius <= CONFIG.rtp.minRadius) {
    return { ok: false, message: t(player, "rtp.outside") };
  }

  try {
    player.onScreenDisplay.setActionBar(t(player, "rtp.ready"));
  } catch {
    return { ok: false, message: t(player, "rtp.failed") };
  }

  for (let atte = 0; atte < CONFIG.rtp.attempts; atte += 1) {
    const poin = rpir(CONFIG.rtp.minRadius, maxRadius);
    const location = iss(player, poin.x, poin.z);
    if (!location) continue;
    try {
      player.teleport(location, { dimension: world.getDimension(CONFIG.lobby.dimension) });
      grantGrace(player.id, 4000);
      pro2.rtpReadyAt = now + CONFIG.rtp.cooldownMs;
      saveProfile(player);
      const distance = Math.hypot(location.x, location.z);
      return {
        ok: true,
        message: t(player, "rtp.done", {
          x: Math.round(location.x),
          y: Math.round(location.y),
          z: Math.round(location.z),
          border: Math.round(bord() - distance),
        }),
      };
    } catch {
      continue;
    }
  }

  try {
    player.teleport(lsp(), { dimension: world.getDimension(CONFIG.lobby.dimension) });
  } catch {
    return { ok: false, message: t(player, "rtp.failed") };
  }
  return { ok: false, message: t(player, "rtp.failed") };
};
