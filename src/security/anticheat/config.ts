import { STORE_KEYS } from "../../config";
import { log } from "../../kernel/logger";
import { lwj, saveWorldJson } from "../../kernel/store";
import type { ccnf, dete, di2 } from "../../types/domain";

export const dac: ccnf = {
  threshold: 60,
  alertCooldownMs: 300_000,
  decayPerMinute: 2,
  detectors: {
    reach: { enabled: true, weight: 12, windowMs: 6000, hits: 3, tolerance: 1.2, mobileToleranceBonus: 1.2 },
    attackRate: { enabled: true, weight: 6, windowMs: 4000, hits: 12, tolerance: 0, mobileToleranceBonus: 0 },
    speed: { enabled: true, weight: 10, windowMs: 5000, hits: 4, tolerance: 1.4, mobileToleranceBonus: 0.6 },
    fly: { enabled: true, weight: 12, windowMs: 8000, hits: 4, tolerance: 0.4, mobileToleranceBonus: 0.3 },
    nuke: { enabled: true, weight: 10, windowMs: 3000, hits: 12, tolerance: 0, mobileToleranceBonus: 0 },
    placeRate: { enabled: true, weight: 6, windowMs: 3000, hits: 14, tolerance: 0, mobileToleranceBonus: 0 },
    containerSpam: { enabled: true, weight: 4, windowMs: 5000, hits: 20, tolerance: 0, mobileToleranceBonus: 0 },
    entitySpam: { enabled: true, weight: 4, windowMs: 5000, hits: 25, tolerance: 0, mobileToleranceBonus: 0 },
    stackAnomaly: { enabled: true, weight: 25, windowMs: 1000, hits: 1, tolerance: 0, mobileToleranceBonus: 0 },
  },
  limits: {
    maxStackAmount: 64,
    containerOpsPerWindow: 20,
    containerWindowMs: 5000,
    entityOpsPerWindow: 25,
    entityWindowMs: 5000,
    maxTntPerArea: 24,
    tntAreaRadius: 40,
    hopperPerChunk: 12,
    observerPerChunk: 16,
    pistonPerChunk: 16,
    breakRatePerWindow: 20,
    breakWindowMs: 4000,
    placeRatePerWindow: 20,
    placeWindowMs: 3000,
  },
};

export const dtct: di2[] = [
  "reach",
  "attackRate",
  "speed",
  "fly",
  "nuke",
  "placeRate",
  "containerSpam",
  "entitySpam",
  "stackAnomaly",
];

export const LIMITS_DRIVEN: Partial<Record<di2, { hits: keyof ccnf["limits"]; windowMs: keyof ccnf["limits"] | null }>> = {
  nuke: { hits: "breakRatePerWindow", windowMs: "breakWindowMs" },
  placeRate: { hits: "placeRatePerWindow", windowMs: "placeWindowMs" },
  containerSpam: { hits: "containerOpsPerWindow", windowMs: "containerWindowMs" },
  entitySpam: { hits: "entityOpsPerWindow", windowMs: "entityWindowMs" },
  stackAnomaly: { hits: "maxStackAmount", windowMs: null },
};

const df: (keyof dete)[] = [
  "enabled",
  "weight",
  "windowMs",
  "hits",
  "tolerance",
  "mobileToleranceBonus",
];

let config: ccnf = clone(dac);

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

const merg = (base: ccnf, sto2: Partial<ccnf>): ccnf => {
  const mrgd = clone(base);
  if (typeof sto2.threshold === "number") mrgd.threshold = sto2.threshold;
  if (typeof sto2.alertCooldownMs === "number") mrgd.alertCooldownMs = sto2.alertCooldownMs;
  if (typeof sto2.decayPerMinute === "number") mrgd.decayPerMinute = sto2.decayPerMinute;
  if (sto2.limits) mrgd.limits = { ...mrgd.limits, ...sto2.limits };
  if (sto2.detectors) {
    for (const id of dtct) {
      const inco = sto2.detectors[id];
      if (!inco) continue;
                  const next = { ...mrgd.detectors[id] } as Record<string, unknown>;
      for (const fiel of df) {
        if (inco[fiel] === undefined) continue;
        next[fiel] = inco[fiel];
      }
      mrgd.detectors[id] = next as unknown as dete;
    }
  }
  return mrgd;
};

export const lac = (): ccnf => {
  const sto2 = lwj<Partial<ccnf> | undefined>(STORE_KEYS.acConfig, undefined);
  config = sto2 ? merg(dac, sto2) : clone(dac);
  log.info("anticheat", `конфиг загружен, порог ${config.threshold}`);
  return config;
};

export const sac = (): void => {
  saveWorldJson(STORE_KEYS.acConfig, config);
};

export const getAcConfig = (): ccnf => config;

export const dc = (id: di2): dete => config.detectors[id];

export const rac = (): ccnf => {
  config = clone(dac);
  sac();
  return config;
};

const pv = (raw: string): number | boolean | undefined => {
  if (raw === "true") return true;
  if (raw === "false") return false;
  const nmrc = Number(raw);
  if (Number.isFinite(nmrc)) return nmrc;
  return undefined;
};

export const setAcParam = (path: string, rv: string): { ok: boolean; message: string } => {
  const value = pv(rv);
  if (value === undefined) return { ok: false, message: `не число и не boolean: ${rv}` };
  const parts = path.split(".");
  if (parts.length === 1) {
    if (parts[0] === "threshold" && typeof value === "number") {
      config.threshold = Math.max(1, Math.round(value));
      sac();
      return { ok: true, message: `threshold=${config.threshold}` };
    }
    if (parts[0] === "alertCooldownMs" && typeof value === "number") {
      config.alertCooldownMs = Math.max(1000, Math.round(value));
      sac();
      return { ok: true, message: `alertCooldownMs=${config.alertCooldownMs}` };
    }
    if (parts[0] === "decayPerMinute" && typeof value === "number") {
      config.decayPerMinute = Math.max(0, value);
      sac();
      return { ok: true, message: `decayPerMinute=${config.decayPerMinute}` };
    }
    return { ok: false, message: `неизвестный параметр ${path}` };
  }

  if (parts[0] === "detectors" && parts.length === 3) {
    const id = parts[1] as di2;
    if (!dtct.includes(id)) return { ok: false, message: `неизвестный детектор ${parts[1]}` };
    const fiel = parts[2] as keyof dete;
    const target = config.detectors[id] as unknown as Record<string, unknown>;
    if (!(fiel in target)) return { ok: false, message: `неизвестное поле ${parts[2]}` };
    const driv = LIMITS_DRIVEN[id];
    if (driv && fiel !== "enabled" && fiel !== "weight") {
      const key = fiel === "windowMs" && driv.windowMs ? driv.windowMs : driv.hits;
      return { ok: false, message: `${id}.${fiel} ни на что не влияет: порог берётся из limits.${key}` };
    }
    if (fiel === "enabled") {
      if (typeof value !== "boolean") return { ok: false, message: "enabled принимает true/false" };
      config.detectors[id].enabled = value;
    } else {
      if (typeof value !== "number") return { ok: false, message: `${fiel} принимает число` };
      (config.detectors[id] as unknown as Record<string, number>)[fiel] = Math.max(0, value);
    }
    sac();
    return { ok: true, message: `${id}.${fiel} обновлён` };
  }

  if (parts[0] === "limits" && parts.length === 2) {
    const key = parts[1] as keyof ccnf["limits"];
    if (!(key in config.limits)) return { ok: false, message: `неизвестный лимит ${parts[1]}` };
    if (typeof value !== "number") return { ok: false, message: "лимит принимает число" };
    config.limits[key] = Math.max(0, Math.round(value));
    sac();
    return { ok: true, message: `limits.${key}=${config.limits[key]}` };
  }

  return { ok: false, message: `неизвестный путь ${path}` };
};
