import { Player, world } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, saveWorldJson } from "../kernel/store";
import { clmp } from "../kernel/util";
import { audit } from "../security/audit";
import { eps, getp } from "./profiles";
import { fb, getMeta, markDirty, peek } from "./balances";
import { CURRENCY, det, mtk, TRANSFERS } from "./config";
import "./messages";
import type { EcoLedger, EcoTunables, PlayerMeta, txre } from "../types/domain";

export interface mone {
  ok: boolean;
  key: string;
  params?: Record<string, string | number>;
}

const DAY_MS = 86_400_000;
const txl = 400;
const fwm = 48 * 60 * 60 * 1000;

let tunables: EcoTunables = { ...det };
let ledger: EcoLedger = { accounts: {}, minted: 0, burned: 0, fees: 0, day: 0, mintToday: 0, txCount: 0 };
let txlo: txre[] = [];
let ld = false;
let init = false;

const today = (): number => Math.floor(Date.now() / DAY_MS);

export const getTunables = (): EcoTunables => tunables;

export const circ = (): number => Math.max(0, ledger.minted - ledger.burned);

export const peekWallet = (playerId: string): PlayerMeta | undefined => peek(playerId);

export const metaOf = (player: Player): PlayerMeta => {
  const record = getMeta(player.id, player.name);
  const pro2 = getp(player);
  if (record.joinedAt !== pro2.joinedAt) record.joinedAt = pro2.joinedAt;
  if (record.banned !== pro2.banned) record.banned = pro2.banned;
  const seconds = eps(player);
  if (Math.abs(record.playSeconds - seconds) >= 30) record.playSeconds = seconds;
  return record;
};

const pers = (): void => {
  fb();
  if (ld) {
    saveWorldJson(mtk.ledger, ledger);
    saveWorldJson(mtk.tx, txlo);
    ld = false;
  }
};

export const pm = (): number => {
  const target = CURRENCY.targetCirculation;
  const rati = target <= 0 ? 1 : circ() / target;
  if (rati <= 1) return CURRENCY.multiplierCap;
  return clmp(CURRENCY.multiplierCap - (rati - 1) * 0.6, CURRENCY.multiplierFloor, CURRENCY.multiplierCap);
};

export const sellPrice = (typeId: string): number => {
  const base = CURRENCY.sellPrices[typeId];
  if (base === undefined) return 0;
  return Math.max(1, Math.round(base * pm()));
};

export const bala = (player: Player): number => metaOf(player).coins;

export const lock = (player: Player): number => metaOf(player).lockedCoins;

const rese = (meta: PlayerMeta): void => {
  const day = today();
  if (meta.mintDay !== day) {
    meta.mintDay = day;
    meta.mintToday = 0;
  }
  if (meta.receiveDay !== day) {
    meta.receiveDay = day;
    meta.receiveToday = 0;
    meta.pair = {};
    meta.pairDay = day;
  }
  if (meta.soldDay !== day) {
    meta.soldDay = day;
    meta.sold = {};
  }
};

const rt2 = (from: string, to: string, amount: number, fee: number, kind: string): void => {
  txlo.push({ t: Date.now(), from, to, amount, fee, kind });
  if (txlo.length > txl) txlo = txlo.slice(-txl);
  ledger.txCount += 1;
  ld = true;
};

export const mint = (player: Player, amount: number, reason: string): mone =>
  mintToId(player.id, player.name, amount, reason);

export const mintToId = (playerId: string, playerName: string, amount: number, reason: string): mone => {
  const cln = Math.floor(amount);
  if (!Number.isFinite(cln) || cln <= 0) return { ok: false, key: "eco.amount.invalid" };
  const meta = getMeta(playerId, playerName);
  rese(meta);
  const day = today();
  if (ledger.day !== day) {
    ledger.day = day;
    ledger.mintToday = 0;
  }
  const left = tunables.mintCapPerDay - meta.mintToday;
  if (left <= 0) return { ok: false, key: "eco.mint.capped" };
  const granted = Math.min(cln, left);
  if (meta.coins + granted > CURRENCY.maxBalance) {
    markDirty(playerId);
    pers();
    return { ok: false, key: "eco.balance.max", params: { max: CURRENCY.maxBalance } };
  }
  meta.coins += granted;
  meta.mintToday += granted;
  meta.updatedAt = Date.now();
  ledger.minted += granted;
  ledger.mintToday += granted;
  ld = true;
  markDirty(playerId);
  pers();
  audit("economy", "mint", meta.name, `${granted} ${reason}`);
  if (granted < cln) return { ok: true, key: "eco.mint.partial", params: { granted, asked: cln, cap: tunables.mintCapPerDay } };
  return { ok: true, key: "eco.mint.ok", params: { amount: granted } };
};

export const burn = (player: Player, amount: number, reason: string): mone => {
  const cln = Math.floor(amount);
  if (!Number.isFinite(cln) || cln <= 0) return { ok: false, key: "eco.amount.invalid" };
  const meta = metaOf(player);
  if (meta.coins < cln) return { ok: false, key: "eco.balance.low", params: { need: cln, have: meta.coins } };
  meta.coins -= cln;
  meta.updatedAt = Date.now();
  ledger.burned += cln;
  ld = true;
  markDirty(player.id);
  pers();
  audit("economy", "burn", player.name, `${cln} ${reason}`);
  return { ok: true, key: "eco.burn.ok", params: { amount: cln } };
};

export const spen = (player: Player, amount: number, reason: string): mone => burn(player, amount, reason);

export const refundBurn = (player: Player, amount: number, reason: string): mone => {
  const cln = Math.floor(amount);
  if (!Number.isFinite(cln) || cln <= 0) return { ok: false, key: "eco.amount.invalid" };
  const meta = metaOf(player);
  const target = Math.min(CURRENCY.maxBalance, meta.coins + cln);
  const cred = target - meta.coins;
  if (cred <= 0) return { ok: false, key: "eco.balance.max", params: { max: CURRENCY.maxBalance } };
  meta.coins = target;
  meta.updatedAt = Date.now();
  ledger.burned = Math.max(0, ledger.burned - cred);
  ld = true;
  markDirty(player.id);
  pers();
  audit("economy", "refund", meta.name, `${cred} ${reason}`);
  return { ok: true, key: "eco.refund.ok", params: { amount: cred } };
};

export const ab = (ai: string): number => ledger.accounts[ai]?.coins ?? 0;

export const acco = (ai: string): string => ledger.accounts[ai]?.name ?? ai;

const ea = (ai: string, name: string): void => {
  const exis = ledger.accounts[ai];
  if (exis) {
    if (name.length > 0 && exis.name !== name) exis.name = name;
    return;
  }
  ledger.accounts[ai] = { name: name.length > 0 ? name : ai, coins: 0 };
  ld = true;
};

export const dta = (player: Player, ai: string, an: string, amount: number): mone => {
  const cln = Math.floor(amount);
  if (!Number.isFinite(cln) || cln <= 0) return { ok: false, key: "eco.amount.invalid" };
  const meta = metaOf(player);
  if (meta.coins < cln) return { ok: false, key: "eco.balance.low", params: { need: cln, have: meta.coins } };
  ea(ai, an);
  meta.coins -= cln;
  meta.updatedAt = Date.now();
  ledger.accounts[ai].coins += cln;
  ld = true;
  markDirty(player.id);
  pers();
  rt2(player.name, `счёт:${acco(ai)}`, cln, 0, "deposit");
  audit("economy", "deposit", acco(ai), `${cln} от ${player.name}`);
  return { ok: true, key: "eco.deposit.ok", params: { amount: cln, account: acco(ai) } };
};

export const wfa = (player: Player, ai: string, amount: number): mone => {
  const cln = Math.floor(amount);
  const account = ledger.accounts[ai];
  if (!Number.isFinite(cln) || cln <= 0) return { ok: false, key: "eco.amount.invalid" };
  if (!account || account.coins < cln) return { ok: false, key: "eco.account.low", params: { have: account?.coins ?? 0 } };
  const meta = metaOf(player);
  if (meta.coins + cln > CURRENCY.maxBalance) return { ok: false, key: "eco.balance.max", params: { max: CURRENCY.maxBalance } };
  account.coins -= cln;
  meta.coins += cln;
  meta.updatedAt = Date.now();
  ld = true;
  markDirty(player.id);
  pers();
  rt2(`счёт:${account.name}`, player.name, cln, 0, "withdraw");
  audit("economy", "withdraw", account.name, `${cln} игроку ${player.name}`);
  return { ok: true, key: "eco.withdraw.ok", params: { amount: cln, account: account.name } };
};

export const burnAccount = (ai: string, amount: number, reason: string): boolean => {
  const account = ledger.accounts[ai];
  const cln = Math.floor(amount);
  if (!account || !Number.isFinite(cln) || cln <= 0 || account.coins < cln) return false;
  account.coins -= cln;
  ledger.burned += cln;
  ledger.fees += cln;
  ld = true;
  pers();
  audit("economy", "burn-account", account.name, `${cln} ${reason}`);
  return true;
};

export const tba = (fi: string, toId: string, amount: number, fee: number): boolean => {
  const from = ledger.accounts[fi];
  const cln = Math.floor(amount);
  const burn = Math.max(0, Math.floor(fee));
  if (!from || !Number.isFinite(cln) || cln <= 0 || from.coins < cln + burn) return false;
  ea(toId, "");
  from.coins -= cln + burn;
  ledger.accounts[toId].coins += cln;
  if (burn > 0) {
    ledger.burned += burn;
    ledger.fees += burn;
  }
  ld = true;
  pers();
  audit("economy", "account-move", `${from.name}->${ledger.accounts[toId].name}`, `${cln} (сбор ${burn})`);
  return true;
};

export const ar = (): string[] =>
  Object.entries(ledger.accounts)
    .filter(([, account]) => account.coins > 0)
    .sort((left, righ) => righ[1].coins - left[1].coins)
    .slice(0, 12)
    .map(([id, account]) => `${account.name} (${id}): ${account.coins}`);

export const pti = (from: Player, toId: string, tn: string, amount: number, fee: number, kind: string): mone => {
  const cln = Math.floor(amount);
  const brnf = Math.max(0, Math.floor(fee));
  if (!Number.isFinite(cln) || cln <= 0) return { ok: false, key: "eco.amount.invalid" };
  if (from.id === toId) return { ok: false, key: "eco.transfer.self" };
  const frmm = metaOf(from);
  rese(frmm);
  const tm = getMeta(toId, tn);
  rese(tm);
  if (tm.banned) return { ok: false, key: "eco.transfer.banned" };
  if (frmm.coins < cln + brnf) return { ok: false, key: "eco.balance.low", params: { need: cln + brnf, have: frmm.coins } };
  if (tm.receiveToday + cln > tunables.maxReceivePerDay) {
    return { ok: false, key: "eco.receive.capped", params: { left: Math.max(0, tunables.maxReceivePerDay - tm.receiveToday) } };
  }
  const pu = Math.max(frmm.pair[toId] ?? 0, tm.pair[from.id] ?? 0);
  if (pu + cln > tunables.maxPerPairPerDay) {
    return { ok: false, key: "eco.pair.capped", params: { left: Math.max(0, tunables.maxPerPairPerDay - pu) } };
  }
  if (tm.coins + cln > CURRENCY.maxBalance) return { ok: false, key: "eco.balance.max", params: { max: CURRENCY.maxBalance } };
  const frsh = Date.now() - tm.joinedAt < fwm || tm.playSeconds < tunables.minPlaySecondsForTransfers;
  frmm.coins -= cln + brnf;
  frmm.pair[toId] = (frmm.pair[toId] ?? 0) + cln;
  tm.pair[from.id] = (tm.pair[from.id] ?? 0) + cln;
  tm.receiveToday += cln;
  if (frsh) {
    tm.lockedCoins += cln;
    tm.lockedUntil = Date.now() + TRANSFERS.holdHours * 3_600_000;
  } else {
    tm.coins += cln;
  }
  frmm.updatedAt = Date.now();
  tm.updatedAt = Date.now();
  if (brnf > 0) {
    ledger.burned += brnf;
    ledger.fees += brnf;
  }
  ld = true;
  markDirty(from.id);
  markDirty(toId);
  pers();
  rt2(from.name, tm.name, cln, brnf, kind);
  audit("economy", kind, `${from.name}->${tm.name}`, `${cln}${brnf > 0 ? ` + сбор ${brnf}` : ""}${frsh ? ` (hold ${TRANSFERS.holdHours}ч)` : ""}`);
  return {
    ok: true,
    key: frsh ? "eco.transfer.held" : "eco.transfer.ok",
    params: { amount: cln, fee: brnf, to: tm.name, hours: TRANSFERS.holdHours },
  };
};

export const ct = (from: Player, to: Player, amount: number): mone => {
  const cln = Math.floor(amount);
  if (!Number.isFinite(cln) || cln <= 0) return { ok: false, key: "eco.amount.invalid" };
  if (from.id === to.id) return { ok: false, key: "eco.transfer.self" };
  if (cln < TRANSFERS.minAmount) return { ok: false, key: "eco.transfer.min", params: { min: TRANSFERS.minAmount } };
  if (cln > tunables.maxTransferPerTx) return { ok: false, key: "eco.transfer.max", params: { max: tunables.maxTransferPerTx } };
  const frmm = metaOf(from);
  const now = Date.now();
  if (now - frmm.lastTransferAt < TRANSFERS.cooldownMs) {
    return { ok: false, key: "eco.transfer.cooldown", params: { seconds: Math.ceil((TRANSFERS.cooldownMs - (now - frmm.lastTransferAt)) / 1000) } };
  }
  const pf = getp(from);
  const prfl = getp(to);
  if (pf.banned || prfl.banned) return { ok: false, key: "eco.transfer.banned" };
  if (now - pf.joinedAt < tunables.minAccountAgeHours * 3_600_000) {
    return { ok: false, key: "eco.transfer.age", params: { hours: tunables.minAccountAgeHours } };
  }
  if (eps(from) < tunables.minPlaySecondsForTransfers) {
    return { ok: false, key: "eco.transfer.playtime", params: { minutes: Math.round(tunables.minPlaySecondsForTransfers / 60) } };
  }
  return { ok: true, key: "eco.transfer.ready", params: { amount: cln } };
};

export const transfer = (from: Player, to: Player, amount: number): mone => {
  const check = ct(from, to, amount);
  if (!check.ok) return check;
  const cln = Math.floor(amount);
  const fee = Math.max(1, Math.round((cln * tunables.transferFeePercent) / 100));
  const result = pti(from, to.id, to.name, cln, fee, "transfer");
  if (result.ok) {
    const meta = metaOf(from);
    meta.lastTransferAt = Date.now();
    markDirty(from.id);
    pers();
  }
  return result;
};

export const rl = (player: Player): number => {
  const meta = metaOf(player);
  if (meta.lockedCoins <= 0) return 0;
  if (meta.lockedUntil > Date.now()) return 0;
  const rele = meta.lockedCoins;
  meta.coins = Math.min(CURRENCY.maxBalance, meta.coins + rele);
  meta.lockedCoins = 0;
  meta.lockedUntil = 0;
  meta.updatedAt = Date.now();
  markDirty(player.id);
  pers();
  audit("economy", "unlock", player.name, String(rele));
  return rele;
};

export const grantKeys = (player: Player, count: number, reason: string): void => {
  const meta = metaOf(player);
  meta.caseKeys += Math.max(0, Math.floor(count));
  meta.updatedAt = Date.now();
  markDirty(player.id);
  pers();
  audit("economy", "keys", player.name, `+${Math.floor(count)} ${reason}`);
};

export const pk = (player: Player, count: number): boolean => {
  const meta = metaOf(player);
  if (meta.caseKeys < count) return false;
  meta.caseKeys -= count;
  meta.updatedAt = Date.now();
  markDirty(player.id);
  pers();
  return true;
};

export const hi = (player: Player): { slot: number; containerIndex: number } | undefined => {
  try {
    const inve = player.getComponent("minecraft:inventory");
    const container = inve?.container;
    if (!container) return undefined;
    const slot = clmp(Math.floor(container.size > 0 ? player.selectedSlotIndex : 0), 0, container.size - 1);
    return { slot, containerIndex: slot };
  } catch (error) {
    log.error("eco", `слот инвентаря: ${String(error)}`);
    return undefined;
  }
};

export const sllh = (player: Player, amount: number): mone => {
  const held = hi(player);
  if (!held) return { ok: false, key: "eco.sell.empty" };
  let stack;
  try {
    const container = player.getComponent("minecraft:inventory")?.container;
    stack = container?.getItem(held.slot);
  } catch (error) {
    log.error("eco", `чтение слота: ${String(error)}`);
    return { ok: false, key: "eco.sell.empty" };
  }
  if (!stack) return { ok: false, key: "eco.sell.empty" };
  const typeId = stack.typeId;
  const price = sellPrice(typeId);
  if (price <= 0) return { ok: false, key: "eco.sell.unknown", params: { item: typeId.replace("minecraft:", "") } };
  const meta = metaOf(player);
  rese(meta);
  const sldt = meta.sold[typeId] ?? 0;
  const vc = 640;
  if (sldt >= vc) return { ok: false, key: "eco.sell.volume" };
  const cln = clmp(Math.floor(amount), 1, Math.min(stack.amount, vc - sldt));
  const total = price * cln;
  const before = meta.coins;
  const result = mint(player, total, `продажа ${typeId.replace("minecraft:", "")} x${cln}`);
  if (!result.ok) return result;
  const cred = meta.coins - before;
  const items = cred <= 0 ? 0 : Math.max(1, Math.min(cln, Math.floor(cred / price)));
  meta.sold[typeId] = sldt + items;
  try {
    const container = player.getComponent("minecraft:inventory")?.container;
    if (!container) throw new Error("нет контейнера");
    const current = container.getItem(held.slot);
    if (!current) throw new Error("слот пуст");
    if (current.amount > items) {
      const rest = current.clone();
      rest.amount = current.amount - items;
      container.setItem(held.slot, rest);
    } else {
      container.setItem(held.slot, undefined);
    }
  } catch (error) {
    log.error("eco", `списание при продаже: ${String(error)}`);
    burn(player, cred, "откат продажи");
    return { ok: false, key: "eco.sell.failed" };
  }
  meta.updatedAt = Date.now();
  markDirty(player.id);
  pers();
  return { ok: true, key: "eco.sell.ok", params: { amount: items, item: typeId.replace("minecraft:", ""), total: price * items, left: Math.max(0, vc - items - sldt) } };
};

const bool = [
  "queueEnabled",
  "donorTrailsEnabled",
  "quarryEnabled",
  "totemsEnabled",
  "spawnProtectEnabled",
  "ranksEnabled",
  "hudBarEnabled",
  "hudSidebarEnabled",
] as const;

type bt = (typeof bool)[number];
type nume = Exclude<keyof EcoTunables, bt>;

const np: nume[] = [
  "transferFeePercent",
  "marketCommissionPercent",
  "mintCapPerDay",
  "maxTransferPerTx",
  "maxReceivePerDay",
  "maxPerPairPerDay",
  "minPlaySecondsForTransfers",
  "minAccountAgeHours",
  "clanMaxMembers",
  "marketTtlDays",
  "casePricePercent",
  "queueSoftCap",
  "queueReleaseAt",
];

const nt = (sto2: Partial<EcoTunables> | undefined): EcoTunables => {
  const mrgd: EcoTunables = { ...det };
  if (!sto2) return mrgd;
  for (const key of np) {
    const value = sto2[key];
    if (typeof value === "number" && Number.isFinite(value) && value >= 0) mrgd[key] = value;
  }
  for (const key of bool) {
            if (typeof sto2[key] === "boolean") mrgd[key] = sto2[key] as boolean;
  }
  return mrgd;
};

export const saveTunables = (): void => {
  saveWorldJson(mtk.tunables, tunables);
};

export const cep = (path: string, value: string): { ok: boolean; message: string } => {
  if ((bool as readonly string[]).includes(path)) {
    const key = path as bt;
    tunables[key] = value === "true" || value === "1";
    saveTunables();
    audit("admin", "eco-config", key, String(tunables[key]));
    return { ok: true, message: `${key}=${tunables[key]}` };
  }
  if (!(np as string[]).includes(path)) return { ok: false, message: `неизвестный параметр: ${path}` };
  const pars = Number(value);
  if (!Number.isFinite(pars) || pars < 0) return { ok: false, message: `нужно число >= 0, получено ${value}` };
  const target = tunables as unknown as Record<string, number>;
  target[path] = pars;
  saveTunables();
  audit("admin", "eco-config", path, String(pars));
  return { ok: true, message: `${path}=${pars}` };
};

export const rec = (): void => {
  tunables = { ...det };
  saveTunables();
  audit("admin", "eco-config", "reset", "значения по умолчанию");
};

export const rcnt = (count: number): txre[] => txlo.slice(-count);

export const txrp = (count: number): string[] =>
  rcnt(count).map((row) => {
    const time = new Date(row.t).toISOString().slice(11, 19);
    return `${time} ${row.from} -> ${row.to}: ${row.amount} (сбор ${row.fee}) ${row.kind}`;
  });

export const ecoSummary = (): string[] => [
  `циркуляция: ${circ()} ${CURRENCY.symbol}`,
  `эмитировано: ${ledger.minted}, сожжено: ${ledger.burned} (сборы ${ledger.fees})`,
  `множитель цен продажи: x${pm().toFixed(2)} (цель ${CURRENCY.targetCirculation})`,
  `эмитировано сегодня миром: ${ledger.mintToday}, лимит на игрока: ${tunables.mintCapPerDay}`,
  `комиссии: перевод ${tunables.transferFeePercent}%, рынок ${tunables.marketCommissionPercent}%`,
  `лимиты: перевод ${tunables.maxTransferPerTx}, приём/сутки ${tunables.maxReceivePerDay}, пара/сутки ${tunables.maxPerPairPerDay}`,
  `допуск: игра ${Math.round(tunables.minPlaySecondsForTransfers / 60)} мин, аккаунт ${tunables.minAccountAgeHours} ч`,
  `очередь входа: ${tunables.queueEnabled ? `вкл (кап ${tunables.queueSoftCap}, отпускание ${tunables.queueReleaseAt})` : "выкл"}`,
  `частицы трейлов: ${tunables.donorTrailsEnabled ? "вкл" : "выкл (nameTag и join-сообщения не тронуты)"}`,
  `авто-шахты: ${tunables.quarryEnabled ? "вкл" : "выкл (карьер не копает, буфер и добытое не тронуты)"}`,
  `тотемы: ${tunables.totemsEnabled ? "вкл" : "выкл (обряд недоступен, спасение не срабатывает, реестр цел)"}`,
  `защита спавна: ${tunables.spawnProtectEnabled ? "вкл" : "ВЫКЛ — в лобби можно ломать и строить"}`,
  `ранги: ${tunables.ranksEnabled ? "вкл" : "выкл (префикс снят, из кейса ранг не выпадет)"}`,
  `HUD: строка ${tunables.hudBarEnabled ? "вкл" : "выкл"}, сайдбар ${tunables.hudSidebarEnabled ? "вкл" : "выкл"}`,
  `сделок всего: ${ledger.txCount}, в журнале: ${txlo.length}`,
];

export const wl = (player: Player): string[] => {
  const meta = metaOf(player);
  rese(meta);
  const lines = [
    t(player, "eco.wallet.balance", { coins: meta.coins, symbol: CURRENCY.symbol, locked: meta.lockedCoins }),
    t(player, "eco.wallet.mint", { today: meta.mintToday, cap: tunables.mintCapPerDay }),
    t(player, "eco.wallet.receive", { today: meta.receiveToday, cap: tunables.maxReceivePerDay }),
    t(player, "eco.wallet.keys", { keys: meta.caseKeys, pulls: meta.casePulls, pity: meta.pity }),
    t(player, "eco.wallet.market", { multiplier: pm().toFixed(2) }),
  ];
  return lines;
};

export const initEconomy = (): void => {
  if (init) return;
  init = true;
  tunables = nt(lwj<Partial<EcoTunables> | undefined>(mtk.tunables, undefined));
  const load = lwj<EcoLedger | undefined>(mtk.ledger, undefined);
  if (load) {
    ledger = {
      accounts: load.accounts && typeof load.accounts === "object" ? load.accounts : {},
      minted: Number(load.minted) || 0,
      burned: Number(load.burned) || 0,
      fees: Number(load.fees) || 0,
      day: Number(load.day) || 0,
      mintToday: Number(load.mintToday) || 0,
      txCount: Number(load.txCount) || 0,
    };
  }
  const st2 = lwj<txre[] | undefined>(mtk.tx, undefined);
  txlo = Array.isArray(st2) ? st2.filter((row) => row && typeof row.amount === "number") : [];
  log.info("economy", `загружено: ${Object.keys(ledger.accounts).length} счетов, циркуляция ${circ()}`);
};

export const fe = (): void => {
  pers();
};

export const us = (): void => {
  for (const player of world.getAllPlayers()) {
    const meta = metaOf(player);
    if (meta.lockedCoins <= 0 || meta.lockedUntil > Date.now()) continue;
    const rele = rl(player);
    if (rele <= 0) continue;
    try {
      player.sendMessage(t(player, "eco.unlock", { coins: rele }));
    } catch {
      continue;
    }
  }
};

export const sab = (): void => {
  for (const player of world.getAllPlayers()) metaOf(player);
};
