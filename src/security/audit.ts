import { Player, world } from "@minecraft/server";
import { conf3, sk2 } from "../config";
import { lwj, swj } from "../kernel/store";
import type { ae4 } from "../types/domain";

let entries: ae4[] = [];
let dirty = false;

export const ia2 = (): void => {
  entries = lwj<ae4[]>(sk2.audit, []);
};

export const audit = (actor: string, action: string, target: string, detail: string): void => {
  entries.push({ t: Date.now(), actor, action, target, detail });
  if (entries.length > conf3.profiles.maxAuditEntries) {
    entries = entries.slice(-conf3.profiles.maxAuditEntries);
  }
  dirty = true;
};

export const fa2 = (): void => {
  if (!dirty) return;
  swj(sk2.audit, entries);
  dirty = false;
};

export const ra = (count: number): ae4[] => entries.slice(-count);

export const ap = (): Player[] =>
  world.getAllPlayers().filter((player) => player.hasTag("admin"));

export const na = (message: string): void => {
  const admi = ap();
  if (admi.length === 0) return;
  for (const admin of admi) {
    try {
      admin.sendMessage(message);
    } catch {
      continue;
    }
  }
};

export const ar4 = (count: number): string[] =>
  ra(count).map((entry) => {
    const time = new Date(entry.t).toISOString().slice(11, 19);
    return `${time} ${entry.actor} -> ${entry.action} ${entry.target} ${entry.detail}`.trim();
  });
