import { Player, world } from "@minecraft/server";
import { CONFIG, STORE_KEYS } from "../config";
import { lwj, saveWorldJson } from "../kernel/store";
import type { AuditEntry } from "../types/domain";

let entries: AuditEntry[] = [];
let dirty = false;

export const ntdt = (): void => {
  entries = lwj<AuditEntry[]>(STORE_KEYS.audit, []);
};

export const audit = (actor: string, action: string, target: string, detail: string): void => {
  entries.push({ t: Date.now(), actor, action, target, detail });
  if (entries.length > CONFIG.profiles.maxAuditEntries) {
    entries = entries.slice(-CONFIG.profiles.maxAuditEntries);
  }
  dirty = true;
};

export const flsh = (): void => {
  if (!dirty) return;
  saveWorldJson(STORE_KEYS.audit, entries);
  dirty = false;
};

export const ra = (count: number): AuditEntry[] => entries.slice(-count);

export const ap = (): Player[] =>
  world.getAllPlayers().filter((player) => player.hasTag("admin"));

export const notifyAdmins = (message: string): void => {
  const dmns = ap();
  if (dmns.length === 0) return;
  for (const admin of dmns) {
    try {
      admin.sendMessage(message);
    } catch {
      continue;
    }
  }
};

export const audi = (count: number): string[] =>
  ra(count).map((entry) => {
    const time = new Date(entry.t).toISOString().slice(11, 19);
    return `${time} ${entry.actor} -> ${entry.action} ${entry.target} ${entry.detail}`.trim();
  });
