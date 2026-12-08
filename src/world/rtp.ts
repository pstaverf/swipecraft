import { Player, Vector3, world } from "@minecraft/server";
import { conf3 } from "../config";
import { t } from "../kernel/i18n";
import { fd2, rpir } from "../kernel/util";
import { gp2, sp } from "../meta/profiles";
import { gg } from "../security/anticheat";
import { br3 } from "./border";
import { lsp } from "./spawn";

const lb3 = new Set([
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
  for (let y = conf3.rtp.maxY; y >= conf3.rtp.minY; y -= 4) {
    try {
      const block = dimension.getBlock({ x, y, z });
      if (!block) continue;
      if (block.typeId === "minecraft:air") continue;
      if (lb3.has(block.typeId) || db.has(block.typeId)) return undefined;
      const above = dimension.getBlock({ x, y: y + 1, z });
      const a2 = dimension.getBlock({ x, y: y + 2, z });
      if (!above || !a2) return undefined;
      if (above.typeId !== "minecraft:air" || a2.typeId !== "minecraft:air") return undefined;
      return { x: x + 0.5, y: y + 1, z: z + 0.5 };
    } catch {
      continue;
    }
  }
  return undefined;
};

export const rt = (player: Player): { ok: boolean; message: string } => {
  const prof = gp2(player);
  const now = Date.now();
  if (prof.rtpReadyAt > now) {
    return { ok: false, message: t(player, "rtp.cooldown", { time: fd2(prof.rtpReadyAt - now) }) };
  }

  const border = br3() - conf3.rtp.marginFromBorder;
  const maxRadius = Math.min(conf3.rtp.maxRadius, Math.max(conf3.rtp.minRadius + 50, border));
  if (maxRadius <= conf3.rtp.minRadius) {
    return { ok: false, message: t(player, "rtp.outside") };
  }

  try {
    player.onScreenDisplay.setActionBar(t(player, "rtp.ready"));
  } catch {
    return { ok: false, message: t(player, "rtp.failed") };
  }

  for (let atte = 0; atte < conf3.rtp.attempts; atte += 1) {
    const poin = rpir(conf3.rtp.minRadius, maxRadius);
    const location = iss(player, poin.x, poin.z);
    if (!location) continue;
    try {
      player.teleport(location, { dimension: world.getDimension(conf3.lobby.dimension) });
      gg(player.id, 4000);
      prof.rtpReadyAt = now + conf3.rtp.cooldownMs;
      sp(player);
      const distance = Math.hypot(location.x, location.z);
      return {
        ok: true,
        message: t(player, "rtp.done", {
          x: Math.round(location.x),
          y: Math.round(location.y),
          z: Math.round(location.z),
          border: Math.round(br3() - distance),
        }),
      };
    } catch {
      continue;
    }
  }

  try {
    player.teleport(lsp(), { dimension: world.getDimension(conf3.lobby.dimension) });
  } catch {
    return { ok: false, message: t(player, "rtp.failed") };
  }
  return { ok: false, message: t(player, "rtp.failed") };
};
