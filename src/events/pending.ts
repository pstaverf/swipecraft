import { Player } from "@minecraft/server";
import { audit } from "../security/audit";
import { at2, efr } from "./api";
import { even } from "./config";
import { gs, rt5 } from "./loot";
import type { ei5, lt2, pr3 } from "./types";

export type { pr3 };

const mam = 7 * 24 * 60 * 60_000;
const queue: pr3[] = [];

const tabl: Partial<Record<ei5, lt2>> = {
  koth: even.koth.loot,
  bossraid: even.bossraid.loot,
  bountyhunt: even.bountyhunt.loot,
};

export const pq = (): pr3[] => queue;

export const lp2 = (items: pr3[]): void => {
  queue.length = 0;
  const cuto = Date.now() - mam;
  for (const item of items) {
    if (!item || typeof item.playerId !== "string") continue;
    if (!tabl[item.event]) continue;
    if (typeof item.at !== "number" || item.at < cuto) continue;
    queue.push(item);
  }
};

export const qp = (player: Player, event: ei5, reason: string): void => {
  if (!tabl[event]) return;
  if (queue.some((item) => item.playerId === player.id && item.event === event)) return;
  queue.push({ playerId: player.id, playerName: player.name, event, reason, at: Date.now() });
  audit("events", "reward-pending", player.name, `${event}: ${reason}`);
};

export const qpbi = (playerId: string, playerName: string, event: ei5, reason: string): void => {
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
    const tabl2 = tabl[item.event];
    if (!tabl2) continue;
    const stacks = rt5(tabl2);
    gs(player, stacks);
    const index = queue.indexOf(item);
    if (index >= 0) queue.splice(index, 1);
    granted += 1;
    at2(player, "ev.pending", { count: stacks.length });
    audit("events", "reward-pending-paid", player.name, `${item.event}: ${item.reason}`);
  }
  return granted;
};

export const pc2 = (): number => queue.length;
