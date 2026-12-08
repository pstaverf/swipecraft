import { Player, Vector3 } from "@minecraft/server";

export const clmp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

export const distance2d = (a: Vector3, b: Vector3): number => Math.hypot(a.x - b.x, a.z - b.z);

export const dstn = (a: Vector3, b: Vector3): number =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

let idse = 0;

export const uniqueId = (prefix: string): string => {
  idse += 1;
  return `${prefix}${Date.now().toString(36)}${idse.toString(36)}`;
};

export const ri = (min: number, max: number): number => min + Math.floor(Math.random() * (max - min + 1));

export const rpir = (minRadius: number, maxRadius: number): { x: number; z: number } => {
  const angl = Math.random() * Math.PI * 2;
  const radius = Math.sqrt(Math.random()) * (maxRadius - minRadius) + minRadius;
  return { x: Math.round(Math.cos(angl) * radius), z: Math.round(Math.sin(angl) * radius) };
};

export const frmt = (ms: number): string => {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (days > 0) return `${days}д ${hours}ч`;
  if (hours > 0) return `${hours}ч ${minutes}м`;
  if (minutes > 0) return `${minutes}м ${seconds}с`;
  return `${seconds}с`;
};

export const fc2 = (ms: number): string => {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (value: number): string => value.toString().padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
};

export const shrt = (id: string): string => id.slice(0, 8);

export const DAY_MS = 86_400_000;

export const dayi = (now: number = Date.now()): number => Math.floor(now / DAY_MS);

export const ismo = (player: Player): boolean => {
  try {
    return player.clientSystemInfo.platformType === "Mobile";
  } catch {
    return false;
  }
};

export const chnk = (x: number, z: number): string => `${Math.floor(x / 16)}:${Math.floor(z / 16)}`;

export const medi = (values: number[]): number => {
  if (values.length === 0) return 0;
  const srtd = [...values].sort((a, b) => a - b);
  const midd = Math.floor(srtd.length / 2);
  return srtd.length % 2 === 0 ? (srtd[midd - 1] + srtd[midd]) / 2 : srtd[midd];
};

export const stdd = (values: number[]): number => {
  if (values.length < 2) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const vari = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return Math.sqrt(vari);
};

export const hs = (from: Vector3, to: Vector3, ticks: number): number => {
  if (ticks <= 0) return 0;
  return (Math.hypot(to.x - from.x, to.z - from.z) * 20) / ticks;
};
