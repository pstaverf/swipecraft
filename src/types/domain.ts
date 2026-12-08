export type Lang = "ru" | "en";

export type di2 =
  | "reach"
  | "attackRate"
  | "speed"
  | "fly"
  | "nuke"
  | "placeRate"
  | "containerSpam"
  | "entitySpam"
  | "stackAnomaly";

export interface pro3 {
  name: string;
  lang: Lang;
  kills: number;
  deaths: number;
  playSeconds: number;
  joinedAt: number;
  lastSeen: number;
  banned: boolean;
  banReason: string;
  banUntil: number;
  acScore: number;
  flags: Partial<Record<di2, number>>;
  rtpReadyAt: number;
  mobile: boolean;
    playToday: number;
  playDay: number;
}

export interface AuditEntry {
  t: number;
  actor: string;
  action: string;
  target: string;
  detail: string;
}

export interface ssns {
  index: number;
  startedAt: number;
  wipeArmed: boolean;
  armedBy: string;
  armedAt: number;
  lastWarnAt: number;
  code: string;
}

export interface brdr {
  radius: number;
  updatedAt: number;
  week: number;
}

export interface dete {
  enabled: boolean;
  weight: number;
  windowMs: number;
  hits: number;
  tolerance: number;
  mobileToleranceBonus: number;
}

export interface ccnf {
  threshold: number;
  alertCooldownMs: number;
  decayPerMinute: number;
  detectors: Record<di2, dete>;
  limits: {
    maxStackAmount: number;
    containerOpsPerWindow: number;
    containerWindowMs: number;
    entityOpsPerWindow: number;
    entityWindowMs: number;
    maxTntPerArea: number;
    tntAreaRadius: number;
    hopperPerChunk: number;
    observerPerChunk: number;
    pistonPerChunk: number;
    breakRatePerWindow: number;
    breakWindowMs: number;
    placeRatePerWindow: number;
    placeWindowMs: number;
  };
}

export type dt2 = "none" | "bronze" | "silver" | "gold";

export type rar2 = "common" | "rare" | "epic" | "legendary";

export type ci2 = "basic" | "elite";

export type cr2 = "leader" | "officer" | "member";

export interface PlayerMeta {
  name: string;
  updatedAt: number;
  joinedAt: number;
  playSeconds: number;
  banned: boolean;
    rank: string;
  rankAt: number;
  rankOwned: string[];
    rankTag: string;
  coins: number;
  lockedCoins: number;
  lockedUntil: number;
  mintDay: number;
  mintToday: number;
  receiveDay: number;
  receiveToday: number;
  pairDay: number;
  pair: Record<string, number>;
  lastTransferAt: number;
  soldDay: number;
  sold: Record<string, number>;
  caseKeys: number;
  casePulls: number;
  pity: number;
  hearts: number;
  streak: number;
  streakBest: number;
  pvpKills: number;
  pvpDeaths: number;
  streakAt: number;
  donorTier: dt2;
  donorUntil: number;
  dailyDay: number;
  dailyStreak: number;
  quests: Record<string, number>;
  claimedQuests: Record<string, number>;
  cosmetics: cs;
  refCode: string;
  refBy: string;
  refBoundAt: number;
  refRewarded: boolean;
  refDay: number;
  refToday: number;
  refMonth: number;
  refMonthCoins: number;
  donBlockUntil: number;
  donBlockReason: string;
}

export interface qd {
  typeId: string;
  amount: number;
}

export interface qr {
  id: string;
  ownerId: string;
  ownerName: string;
  x: number;
  z: number;
  topY: number;
  createdAt: number;
  season: number;
    scan: number;
  mined: number;
  skipped: number;
    full: boolean;
  buffer: qd[];
}

export type TotemTierId = "whisper" | "oath" | "ash";

export interface tes {
  id: string;
  seconds: number;
  amplifier: number;
}

export interface tts {
  coinCost: number;
  emeralds: number;
  charges: number;
  effects: tes[];
}

export interface TotemRow {
  serial: string;
  tier: TotemTierId;
  charges: number;
  forgedAt: number;
  forgedBy: string;
  season: number;
    spentAt: number;
}

export interface TotemDayCounter {
  day: string;
  saves: number;
  forges: number;
}

export interface tr {
  season: number;
  rows: TotemRow[];
  day: Record<string, TotemDayCounter>;
  lastSave: Record<string, number>;
}

export interface TotemResult {
  ok: boolean;
  key: string;
  params?: Record<string, string | number>;
}

export interface ttv {
  id: TotemTierId;
  charges: number;
  coinCost: number;
  emeralds: number;
  effects: tes[];
}

export type sbm = "build" | "repair";

export interface sbs {
  mode: sbm;
    cursor: number;
  total: number;
  written: number;
  running: boolean;
  startedAt: number;
  lastCheckAt: number;
  missing: number;
  season: number;
    sweep: boolean;
    clearCursor: number;
    cleared: number;
    foreign: number;
}

export interface EcoTunables {
  transferFeePercent: number;
  marketCommissionPercent: number;
  mintCapPerDay: number;
  maxTransferPerTx: number;
  maxReceivePerDay: number;
  maxPerPairPerDay: number;
  minPlaySecondsForTransfers: number;
  minAccountAgeHours: number;
  clanMaxMembers: number;
  marketTtlDays: number;
  casePricePercent: number;
  queueEnabled: boolean;
  queueSoftCap: number;
  queueReleaseAt: number;
  donorTrailsEnabled: boolean;
    quarryEnabled: boolean;
    totemsEnabled: boolean;
    spawnProtectEnabled: boolean;
    ranksEnabled: boolean;
    hudBarEnabled: boolean;
    hudSidebarEnabled: boolean;
}

export interface EcoAccount {
  name: string;
  coins: number;
}

export interface EcoLedger {
  accounts: Record<string, EcoAccount>;
  minted: number;
  burned: number;
  fees: number;
  day: number;
  mintToday: number;
  txCount: number;
}

export interface txre {
  t: number;
  from: string;
  to: string;
  amount: number;
  fee: number;
  kind: string;
}

export interface seri {
  typeId: string;
  amount: number;
  nameTag?: string;
  lore?: string[];
  enchant?: { id: string; level: number }[];
}

export interface lis4 {
  id: string;
  sellerId: string;
  sellerName: string;
  item: seri;
  price: number;
  createdAt: number;
  expiresAt: number;
  expired: boolean;
}

export interface clnm {
  id: string;
  name: string;
  role: cr2;
  joinedAt: number;
  lastSeen: number;
  kills: number;
  points: number;
}

export interface clnw {
  clanId: string;
  startedAt: number;
  endsAt: number;
  mine: number;
  theirs: number;
  stake: number;
  matched: boolean;
  attack: boolean;
  settled: boolean;
}

export interface ch {
  x: number;
  y: number;
  z: number;
  dimensionId: string;
}

export interface clnd {
  id: string;
  name: string;
  tag: string;
  createdAt: number;
  updatedAt: number;
  board: string;
  bank: number;
  home?: ch;
  members: clnm[];
  invites: { id: string; name: string; at: number; by: string }[];
  wars: clnw[];
  score: number;
  wins: number;
  losses: number;
  cooldownAt: number;
  warnedAt: number;
  bankDay: number;
  bankWithdrawn: number;
  homeReadyAt: Record<string, number>;
}

export interface clns {
  clanIds: string[];
  byPlayer: Record<string, string>;
  names: Record<string, string>;
  totalBytes: number;
}

export interface csnt {
  item: string;
  min: number;
  max: number;
  weight: number;
  rarity: rar2;
  enchant?: { id: string; level: number }[];
}

export interface csdf {
  label: string;
  priceCoins: number;
  priceKeys: number;
  rolls: number;
  pool: csnt[];
}

export interface cle {
  t: number;
  player: string;
  caseId: ci2;
  item: string;
  amount: number;
  rarity: rar2;
  paid: number;
  pity: boolean;
}

export interface dr {
  id: string;
  playerId: string;
  player: string;
  tier: dt2;
  days: number;
  note: string;
  at: number;
  status: "open" | "approved" | "rejected";
  by: string;
}

export type ck = "trail" | "prefix" | "suffix" | "join";

export interface RankDef {
  id: string;
  order: number;
  label: string;
  tag: string;
  rarity: rar2;
  weight: number;
}

export interface cosm {
  id: string;
  kind: ck;
  label: string;
  priceCoins: number;
  weight: number;
  rarity: rar2;
  value: string;
}

export interface cs {
  owned: string[];
  rolls: number;
  equipped: Record<ck, string>;
}

export interface rr2 {
  code: string;
  playerId: string;
  name: string;
}

export interface rlr {
  t: number;
  kind: "bind" | "reward" | "reject" | "reset";
  referrer: string;
  referee: string;
  detail: string;
}

export interface dg {
  label: string;
  target: number;
  raised: number;
  deadline: number;
  paidAt: number;
}

export interface rr3 {
  t: number;
  playerId: string;
  name: string;
  item: string;
  via: "coins" | "roll" | "gift" | "donate" | "refund";
  amount: number;
  by: string;
}

export interface tprw {
  id: string;
  name: string;
  kills: number;
  deaths: number;
  coins: number;
  points: number;
  streak: number;
  clan: string;
}
