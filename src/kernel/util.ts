import { Player, Vector3 } from "@minecraft/server";

export const clam2 = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

export const d2 = (a: Vector3, b: Vector3): number => Math.hypot(a.x - b.x, a.z - b.z);

export const d3 = (a: Vector3, b: Vector3): number =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

let is6 = 0;

export const uniqueId = (prefix: string): string => {
  is6 += 1;
  return `${prefix}${Date.now().toString(36)}${is6.toString(36)}`;
};

export const ri = (min: number, max: number): number => min + Math.floor(Math.random() * (max - min + 1));

export const rpir = (minRadius: number, maxRadius: number): { x: number; z: number } => {
  const angl = Math.random() * Math.PI * 2;
  const radius = Math.sqrt(Math.random()) * (maxRadius - minRadius) + minRadius;
  return { x: Math.round(Math.cos(angl) * radius), z: Math.round(Math.sin(angl) * radius) };
};

export const fd2 = (ms: number): string => {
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

export const fc3 = (ms: number): string => {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (value: number): string => value.toString().padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
};

export const si6 = (id: string): string => id.slice(0, 8);

export const dm2 = 86_400_000;

export const di4 = (now: number = Date.now()): number => Math.floor(now / dm2);

export const im2 = (player: Player): boolean => {
  try {
    return player.clientSystemInfo.platformType === "Mobile";
  } catch {
    return false;
  }
};

export const ck3 = (x: number, z: number): string => `${Math.floor(x / 16)}:${Math.floor(z / 16)}`;

export const medi = (values: number[]): number => {
  if (values.length === 0) return 0;
  const sort2 = [...values].sort((a, b) => a - b);
  const midd = Math.floor(sort2.length / 2);
  return sort2.length % 2 === 0 ? (sort2[midd - 1] + sort2[midd]) / 2 : sort2[midd];
};

export const sd6 = (values: number[]): number => {
  if (values.length < 2) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const vari = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return Math.sqrt(vari);
};

export const hs = (from: Vector3, to: Vector3, ticks: number): number => {
  if (ticks <= 0) return 0;
  return (Math.hypot(to.x - from.x, to.z - from.z) * 20) / ticks;
};
