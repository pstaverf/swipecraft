import { Player } from "@minecraft/server";
import { audit } from "../security/audit";
import { nnnc, efr } from "./api";
import { EVENTS } from "./config";
import { gs, rllt } from "./loot";
import type { vntd, lttb, pend } from "./types";

export type { pend };

const mam = 7 * 24 * 60 * 60_000;
const queue: pend[] = [];

const tabl: Partial<Record<vntd, lttb>> = {
  koth: EVENTS.koth.loot,
  bossraid: EVENTS.bossraid.loot,
  bountyhunt: EVENTS.bountyhunt.loot,
};

export const pq = (): pend[] => queue;

export const lp = (items: pend[]): void => {
  queue.length = 0;
  const cuto = Date.now() - mam;
  for (const item of items) {
    if (!item || typeof item.playerId !== "string") continue;
    if (!tabl[item.event]) continue;
    if (typeof item.at !== "number" || item.at < cuto) continue;
    queue.push(item);
  }
};

export const qp = (player: Player, event: vntd, reason: string): void => {
  if (!tabl[event]) return;
  if (queue.some((item) => item.playerId === player.id && item.event === event)) return;
  queue.push({ playerId: player.id, playerName: player.name, event, reason, at: Date.now() });
  audit("events", "reward-pending", player.name, `${event}: ${reason}`);
};

export const qpbi = (playerId: string, playerName: string, event: vntd, reason: string): void => {
  if (!tabl[event]) return;
  if (queue.some((item) => item.playerId === playerId && item.event === event)) return;
  queue.push({ playerId, playerName, event, reason, at: Date.now() });
  audit("events", "reward-pending", playerName, `${event}: ${reason}`);
};

export const fpf = (player: Player): number => {
  const due = queue.filter((item) => item.playerId === player.id);
  if (due.length === 0) return 0;
  if (!efr(player)) return -due.length;
  let granted = 0;
  for (const item of due) {
    const tbl = tabl[item.event];
    if (!tbl) continue;
    const stacks = rllt(tbl);
    gs(player, stacks);
    const index = queue.indexOf(item);
    if (index >= 0) queue.splice(index, 1);
    granted += 1;
    nnnc(player, "ev.pending", { count: stacks.length });
    audit("events", "reward-pending-paid", player.name, `${item.event}: ${item.reason}`);
  }
  return granted;
};

export const pc2 = (): number => queue.length;
