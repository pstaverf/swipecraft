import { log } from "../kernel/logger";
import { lwj, saveWorldJson } from "../kernel/store";
import { notifyAdmins } from "../security/audit";
import { mtk } from "./config";
import { cpm } from "./defaults";
import type { PlayerMeta } from "../types/domain";

const mxb = 2_000_000;
const pam = 60 * 24 * 60 * 60 * 1000;

const cch = new Map<string, PlayerMeta>();
const dirty = new Set<string>();

let ldd = false;
let blck = false;
let lstb = 0;

const snps = (): Record<string, PlayerMeta> => {
  const data: Record<string, PlayerMeta> = {};
  for (const [id, record] of cch) data[id] = record;
  return data;
};

export const loadBalances = (): number => {
  const sto2 = lwj<Record<string, PlayerMeta> | undefined>(mtk.balances, undefined);
  if (sto2) {
    for (const [id, record] of Object.entries(sto2)) {
      if (!record || typeof record !== "object") continue;
      cch.set(id, { ...cpm(record.name ?? id), ...record });
    }
  }
  ldd = true;
  return cch.size;
};

export const islo = (): boolean => ldd;

export const getMeta = (playerId: string, name: string): PlayerMeta => {
  const exis = cch.get(playerId);
  if (exis) {
    if (name.length > 0 && exis.name !== name) {
      exis.name = name;
      dirty.add(playerId);
    }
    return exis;
  }
  const crtd = cpm(name);
  cch.set(playerId, crtd);
  dirty.add(playerId);
  return crtd;
};

export const peek = (playerId: string): PlayerMeta | undefined => cch.get(playerId);

export const markDirty = (playerId: string): void => {
  dirty.add(playerId);
};

export const fb = (): number => {
  if (dirty.size === 0) return 0;
  const data = snps();
  const bytes = JSON.stringify(data).length;
  lstb = bytes;
  if (bytes > mxb) {
    if (!blck) {
      blck = true;
      log.error("balances", `хранилище переполнено: ${bytes} > ${mxb}, запись приостановлена`);
      notifyAdmins(`[eco] Хранилище балансов переполнено (${bytes} байт). Данные в памяти, на диск не пишемся: сократи архив через админ-меню.`);
    }
    return -1;
  }
  blck = false;
  saveWorldJson(mtk.balances, data);
  dirty.clear();
  return Object.keys(data).length;
};

export const pruneBalances = (inac: number): number => {
  const cuto = Date.now() - Math.max(1, inac) * 24 * 60 * 60 * 1000;
  let rmvd = 0;
  for (const [id, record] of cch) {
    if (record.updatedAt >= cuto) continue;
    if (record.coins > 0 || record.lockedCoins > 0 || record.caseKeys > 0) continue;
    cch.delete(id);
    dirty.delete(id);
    rmvd += 1;
  }
  if (rmvd > 0) {
    for (const id of cch.keys()) dirty.add(id);
    log.warn("balances", `удалено записей: ${rmvd}`);
  }
  return rmvd;
};

export const br = (): string[] => {
  let wthc = 0;
  let total = 0;
  let stal = 0;
  const cuto = Date.now() - pam;
  for (const record of cch.values()) {
    total += record.coins + record.lockedCoins;
    if (record.coins + record.lockedCoins > 0) wthc += 1;
    if (record.updatedAt < cuto) stal += 1;
  }
  return [
    `записей: ${cch.size}, не записано на диск: ${dirty.size}`,
    `сумма на руках: ${total}, байт: ${lstb}/${mxb}`,
    `недавно не активны (>60 дней): ${stal}`,
    `запись на диск: ${blck ? "заблокирована (переполнение)" : "нормально"}`,
    `игроков с балансом: ${wthc}`,
  ];
};

export const am = (): Record<string, PlayerMeta> => {
  const data: Record<string, PlayerMeta> = {};
  for (const [id, record] of cch) data[id] = record;
  return data;
};

export const mtcn = (): number => cch.size;
