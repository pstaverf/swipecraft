import { log } from "../kernel/logger";
import { lwj, swj } from "../kernel/store";
import { na } from "../security/audit";
import { mk2 } from "./config";
import { cpm } from "./defaults";
import type { pm2 } from "../types/domain";

const mb3 = 2_000_000;
const pam = 60 * 24 * 60 * 60 * 1000;

const cach2 = new Map<string, pm2>();
const dirty = new Set<string>();

let load = false;
let bloc = false;
let lb5 = 0;

const snap = (): Record<string, pm2> => {
  const data: Record<string, pm2> = {};
  for (const [id, record] of cach2) data[id] = record;
  return data;
};

export const lb4 = (): number => {
  const stor = lwj<Record<string, pm2> | undefined>(mk2.balances, undefined);
  if (stor) {
    for (const [id, record] of Object.entries(stor)) {
      if (!record || typeof record !== "object") continue;
      cach2.set(id, { ...cpm(record.name ?? id), ...record });
    }
  }
  load = true;
  return cach2.size;
};

export const il3 = (): boolean => load;

export const gm2 = (playerId: string, name: string): pm2 => {
  const exis = cach2.get(playerId);
  if (exis) {
    if (name.length > 0 && exis.name !== name) {
      exis.name = name;
      dirty.add(playerId);
    }
    return exis;
  }
  const crea = cpm(name);
  cach2.set(playerId, crea);
  dirty.add(playerId);
  return crea;
};

export const pm3 = (playerId: string): pm2 | undefined => cach2.get(playerId);

export const md3 = (playerId: string): void => {
  dirty.add(playerId);
};

export const fb = (): number => {
  if (dirty.size === 0) return 0;
  const data = snap();
  const bytes = JSON.stringify(data).length;
  lb5 = bytes;
  if (bytes > mb3) {
    if (!bloc) {
      bloc = true;
      log.error("balances", `хранилище переполнено: ${bytes} > ${mb3}, запись приостановлена`);
      na(`[eco] Хранилище балансов переполнено (${bytes} байт). Данные в памяти, на диск не пишемся: сократи архив через админ-меню.`);
    }
    return -1;
  }
  bloc = false;
  swj(mk2.balances, data);
  dirty.clear();
  return Object.keys(data).length;
};

export const pb = (id2: number): number => {
  const cuto = Date.now() - Math.max(1, id2) * 24 * 60 * 60 * 1000;
  let remo = 0;
  for (const [id, record] of cach2) {
    if (record.updatedAt >= cuto) continue;
    if (record.coins > 0 || record.lockedCoins > 0 || record.caseKeys > 0) continue;
    cach2.delete(id);
    dirty.delete(id);
    remo += 1;
  }
  if (remo > 0) {
    for (const id of cach2.keys()) dirty.add(id);
    log.warn("balances", `удалено записей: ${remo}`);
  }
  return remo;
};

export const br = (): string[] => {
  let wc3 = 0;
  let total = 0;
  let stal = 0;
  const cuto = Date.now() - pam;
  for (const record of cach2.values()) {
    total += record.coins + record.lockedCoins;
    if (record.coins + record.lockedCoins > 0) wc3 += 1;
    if (record.updatedAt < cuto) stal += 1;
  }
  return [
    `записей: ${cach2.size}, не записано на диск: ${dirty.size}`,
    `сумма на руках: ${total}, байт: ${lb5}/${mb3}`,
    `недавно не активны (>60 дней): ${stal}`,
    `запись на диск: ${bloc ? "заблокирована (переполнение)" : "нормально"}`,
    `игроков с балансом: ${wc3}`,
  ];
};

export const am = (): Record<string, pm2> => {
  const data: Record<string, pm2> = {};
  for (const [id, record] of cach2) data[id] = record;
  return data;
};

export const mc4 = (): number => cach2.size;
