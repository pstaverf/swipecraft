import { Player, world } from "@minecraft/server";
import { t } from "../kernel/i18n";
import { log } from "../kernel/logger";
import { lwj, swj } from "../kernel/store";
import { clam2 } from "../kernel/util";
import { audit } from "../security/audit";
import { eps, gp2 } from "./profiles";
import { fb, gm2, md3, pm3 } from "./balances";
import { curr, det, mk2, tran } from "./config";
import "./messages";
import type { el2, et, pm2, tr7 } from "../types/domain";

export interface mr3 {
  ok: boolean;
  key: string;
  params?: Record<string, string | number>;
}

const dm2 = 86_400_000;
const tl2 = 400;
const fwm = 48 * 60 * 60 * 1000;

let tunables: et = { ...det };
let ledger: el2 = { accounts: {}, minted: 0, burned: 0, fees: 0, day: 0, mintToday: 0, txCount: 0 };
let tl3: tr7[] = [];
let ld3 = false;
let init = false;

const today = (): number => Math.floor(Date.now() / dm2);

export const getTunables = (): et => tunables;

export const circ = (): number => Math.max(0, ledger.minted - ledger.burned);

export const peekWallet = (playerId: string): pm2 | undefined => pm3(playerId);

export const metaOf = (player: Player): pm2 => {
  const record = gm2(player.id, player.name);
  const prof = gp2(player);
  if (record.joinedAt !== prof.joinedAt) record.joinedAt = prof.joinedAt;
  if (record.banned !== prof.banned) record.banned = prof.banned;
  const seconds = eps(player);
  if (Math.abs(record.playSeconds - seconds) >= 30) record.playSeconds = seconds;
  return record;
};

const pers = (): void => {
  fb();
  if (ld3) {
    swj(mk2.ledger, ledger);
    swj(mk2.tx, tl3);
    ld3 = false;
  }
};

export const pm = (): number => {
  const target = curr.targetCirculation;
  const rati = target <= 0 ? 1 : circ() / target;
  if (rati <= 1) return curr.multiplierCap;
  return clam2(curr.multiplierCap - (rati - 1) * 0.6, curr.multiplierFloor, curr.multiplierCap);
};

export const sp2 = (typeId: string): number => {
  const base = curr.sellPrices[typeId];
  if (base === undefined) return 0;
  return Math.max(1, Math.round(base * pm()));
};

export const bala = (player: Player): number => metaOf(player).coins;

export const lb2 = (player: Player): number => metaOf(player).lockedCoins;

const rd4 = (meta: pm2): void => {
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

const rt7 = (from: string, to: string, amount: number, fee: number, kind: string): void => {
  tl3.push({ t: Date.now(), from, to, amount, fee, kind });
  if (tl3.length > tl2) tl3 = tl3.slice(-tl2);
  ledger.txCount += 1;
  ld3 = true;
};

export const mint = (player: Player, amount: number, reason: string): mr3 =>
  mti(player.id, player.name, amount, reason);

export const mti = (playerId: string, playerName: string, amount: number, reason: string): mr3 => {
  const clea2 = Math.floor(amount);
  if (!Number.isFinite(clea2) || clea2 <= 0) return { ok: false, key: "eco.amount.invalid" };
  const meta = gm2(playerId, playerName);
  rd4(meta);
  const day = today();
  if (ledger.day !== day) {
    ledger.day = day;
    ledger.mintToday = 0;
  }
  const left = tunables.mintCapPerDay - meta.mintToday;
  if (left <= 0) return { ok: false, key: "eco.mint.capped" };
  const granted = Math.min(clea2, left);
  if (meta.coins + granted > curr.maxBalance) {
    md3(playerId);
    pers();
    return { ok: false, key: "eco.balance.max", params: { max: curr.maxBalance } };
  }
  meta.coins += granted;
  meta.mintToday += granted;
  meta.updatedAt = Date.now();
  ledger.minted += granted;
  ledger.mintToday += granted;
  ld3 = true;
  md3(playerId);
  pers();
  audit("economy", "mint", meta.name, `${granted} ${reason}`);
  if (granted < clea2) return { ok: true, key: "eco.mint.partial", params: { granted, asked: clea2, cap: tunables.mintCapPerDay } };
  return { ok: true, key: "eco.mint.ok", params: { amount: granted } };
};

export const burn = (player: Player, amount: number, reason: string): mr3 => {
  const clea2 = Math.floor(amount);
  if (!Number.isFinite(clea2) || clea2 <= 0) return { ok: false, key: "eco.amount.invalid" };
  const meta = metaOf(player);
  if (meta.coins < clea2) return { ok: false, key: "eco.balance.low", params: { need: clea2, have: meta.coins } };
  meta.coins -= clea2;
  meta.updatedAt = Date.now();
  ledger.burned += clea2;
  ld3 = true;
  md3(player.id);
  pers();
  audit("economy", "burn", player.name, `${clea2} ${reason}`);
  return { ok: true, key: "eco.burn.ok", params: { amount: clea2 } };
};

export const spen = (player: Player, amount: number, reason: string): mr3 => burn(player, amount, reason);

export const rb3 = (player: Player, amount: number, reason: string): mr3 => {
  const clea2 = Math.floor(amount);
  if (!Number.isFinite(clea2) || clea2 <= 0) return { ok: false, key: "eco.amount.invalid" };
  const meta = metaOf(player);
  const target = Math.min(curr.maxBalance, meta.coins + clea2);
  const cred = target - meta.coins;
  if (cred <= 0) return { ok: false, key: "eco.balance.max", params: { max: curr.maxBalance } };
  meta.coins = target;
  meta.updatedAt = Date.now();
  ledger.burned = Math.max(0, ledger.burned - cred);
  ld3 = true;
  md3(player.id);
  pers();
  audit("economy", "refund", meta.name, `${cred} ${reason}`);
  return { ok: true, key: "eco.refund.ok", params: { amount: cred } };
};

export const ab = (ai2: string): number => ledger.accounts[ai2]?.coins ?? 0;

export const al2 = (ai2: string): string => ledger.accounts[ai2]?.name ?? ai2;

const ea = (ai2: string, name: string): void => {
  const exis = ledger.accounts[ai2];
  if (exis) {
    if (name.length > 0 && exis.name !== name) exis.name = name;
    return;
  }
  ledger.accounts[ai2] = { name: name.length > 0 ? name : ai2, coins: 0 };
  ld3 = true;
};

export const dta = (player: Player, ai2: string, an: string, amount: number): mr3 => {
  const clea2 = Math.floor(amount);
  if (!Number.isFinite(clea2) || clea2 <= 0) return { ok: false, key: "eco.amount.invalid" };
  const meta = metaOf(player);
  if (meta.coins < clea2) return { ok: false, key: "eco.balance.low", params: { need: clea2, have: meta.coins } };
  ea(ai2, an);
  meta.coins -= clea2;
  meta.updatedAt = Date.now();
  ledger.accounts[ai2].coins += clea2;
  ld3 = true;
  md3(player.id);
  pers();
  rt7(player.name, `счёт:${al2(ai2)}`, clea2, 0, "deposit");
  audit("economy", "deposit", al2(ai2), `${clea2} от ${player.name}`);
  return { ok: true, key: "eco.deposit.ok", params: { amount: clea2, account: al2(ai2) } };
};

export const wfa = (player: Player, ai2: string, amount: number): mr3 => {
  const clea2 = Math.floor(amount);
  const account = ledger.accounts[ai2];
  if (!Number.isFinite(clea2) || clea2 <= 0) return { ok: false, key: "eco.amount.invalid" };
  if (!account || account.coins < clea2) return { ok: false, key: "eco.account.low", params: { have: account?.coins ?? 0 } };
  const meta = metaOf(player);
  if (meta.coins + clea2 > curr.maxBalance) return { ok: false, key: "eco.balance.max", params: { max: curr.maxBalance } };
  account.coins -= clea2;
  meta.coins += clea2;
  meta.updatedAt = Date.now();
  ld3 = true;
  md3(player.id);
  pers();
  rt7(`счёт:${account.name}`, player.name, clea2, 0, "withdraw");
  audit("economy", "withdraw", account.name, `${clea2} игроку ${player.name}`);
  return { ok: true, key: "eco.withdraw.ok", params: { amount: clea2, account: account.name } };
};

export const ba = (ai2: string, amount: number, reason: string): boolean => {
  const account = ledger.accounts[ai2];
  const clea2 = Math.floor(amount);
  if (!account || !Number.isFinite(clea2) || clea2 <= 0 || account.coins < clea2) return false;
  account.coins -= clea2;
  ledger.burned += clea2;
  ledger.fees += clea2;
  ld3 = true;
  pers();
  audit("economy", "burn-account", account.name, `${clea2} ${reason}`);
  return true;
};

export const tba = (fi: string, toId: string, amount: number, fee: number): boolean => {
  const from = ledger.accounts[fi];
  const clea2 = Math.floor(amount);
  const burn = Math.max(0, Math.floor(fee));
  if (!from || !Number.isFinite(clea2) || clea2 <= 0 || from.coins < clea2 + burn) return false;
  ea(toId, "");
  from.coins -= clea2 + burn;
  ledger.accounts[toId].coins += clea2;
  if (burn > 0) {
    ledger.burned += burn;
    ledger.fees += burn;
  }
  ld3 = true;
  pers();
  audit("economy", "account-move", `${from.name}->${ledger.accounts[toId].name}`, `${clea2} (сбор ${burn})`);
  return true;
};

export const ar = (): string[] =>
  Object.entries(ledger.accounts)
    .filter(([, account]) => account.coins > 0)
    .sort((left, righ) => righ[1].coins - left[1].coins)
    .slice(0, 12)
    .map(([id, account]) => `${account.name} (${id}): ${account.coins}`);

export const pti = (from: Player, toId: string, tn: string, amount: number, fee: number, kind: string): mr3 => {
  const clea2 = Math.floor(amount);
  const bf2 = Math.max(0, Math.floor(fee));
  if (!Number.isFinite(clea2) || clea2 <= 0) return { ok: false, key: "eco.amount.invalid" };
  if (from.id === toId) return { ok: false, key: "eco.transfer.self" };
  const fm3 = metaOf(from);
  rd4(fm3);
  const tm = gm2(toId, tn);
  rd4(tm);
  if (tm.banned) return { ok: false, key: "eco.transfer.banned" };
  if (fm3.coins < clea2 + bf2) return { ok: false, key: "eco.balance.low", params: { need: clea2 + bf2, have: fm3.coins } };
  if (tm.receiveToday + clea2 > tunables.maxReceivePerDay) {
    return { ok: false, key: "eco.receive.capped", params: { left: Math.max(0, tunables.maxReceivePerDay - tm.receiveToday) } };
  }
  const pu = Math.max(fm3.pair[toId] ?? 0, tm.pair[from.id] ?? 0);
  if (pu + clea2 > tunables.maxPerPairPerDay) {
    return { ok: false, key: "eco.pair.capped", params: { left: Math.max(0, tunables.maxPerPairPerDay - pu) } };
  }
  if (tm.coins + clea2 > curr.maxBalance) return { ok: false, key: "eco.balance.max", params: { max: curr.maxBalance } };
  const fres = Date.now() - tm.joinedAt < fwm || tm.playSeconds < tunables.minPlaySecondsForTransfers;
  fm3.coins -= clea2 + bf2;
  fm3.pair[toId] = (fm3.pair[toId] ?? 0) + clea2;
  tm.pair[from.id] = (tm.pair[from.id] ?? 0) + clea2;
  tm.receiveToday += clea2;
  if (fres) {
    tm.lockedCoins += clea2;
    tm.lockedUntil = Date.now() + tran.holdHours * 3_600_000;
  } else {
    tm.coins += clea2;
  }
  fm3.updatedAt = Date.now();
  tm.updatedAt = Date.now();
  if (bf2 > 0) {
    ledger.burned += bf2;
    ledger.fees += bf2;
  }
  ld3 = true;
  md3(from.id);
  md3(toId);
  pers();
  rt7(from.name, tm.name, clea2, bf2, kind);
  audit("economy", kind, `${from.name}->${tm.name}`, `${clea2}${bf2 > 0 ? ` + сбор ${bf2}` : ""}${fres ? ` (hold ${tran.holdHours}ч)` : ""}`);
  return {
    ok: true,
    key: fres ? "eco.transfer.held" : "eco.transfer.ok",
    params: { amount: clea2, fee: bf2, to: tm.name, hours: tran.holdHours },
  };
};

export const ct = (from: Player, to: Player, amount: number): mr3 => {
  const clea2 = Math.floor(amount);
  if (!Number.isFinite(clea2) || clea2 <= 0) return { ok: false, key: "eco.amount.invalid" };
  if (from.id === to.id) return { ok: false, key: "eco.transfer.self" };
  if (clea2 < tran.minAmount) return { ok: false, key: "eco.transfer.min", params: { min: tran.minAmount } };
  if (clea2 > tunables.maxTransferPerTx) return { ok: false, key: "eco.transfer.max", params: { max: tunables.maxTransferPerTx } };
  const fm3 = metaOf(from);
  const now = Date.now();
  if (now - fm3.lastTransferAt < tran.cooldownMs) {
    return { ok: false, key: "eco.transfer.cooldown", params: { seconds: Math.ceil((tran.cooldownMs - (now - fm3.lastTransferAt)) / 1000) } };
  }
  const pf = gp2(from);
  const pt3 = gp2(to);
  if (pf.banned || pt3.banned) return { ok: false, key: "eco.transfer.banned" };
  if (now - pf.joinedAt < tunables.minAccountAgeHours * 3_600_000) {
    return { ok: false, key: "eco.transfer.age", params: { hours: tunables.minAccountAgeHours } };
  }
  if (eps(from) < tunables.minPlaySecondsForTransfers) {
    return { ok: false, key: "eco.transfer.playtime", params: { minutes: Math.round(tunables.minPlaySecondsForTransfers / 60) } };
  }
  return { ok: true, key: "eco.transfer.ready", params: { amount: clea2 } };
};

export const tran3 = (from: Player, to: Player, amount: number): mr3 => {
  const chec = ct(from, to, amount);
  if (!chec.ok) return chec;
  const clea2 = Math.floor(amount);
  const fee = Math.max(1, Math.round((clea2 * tunables.transferFeePercent) / 100));
  const result = pti(from, to.id, to.name, clea2, fee, "transfer");
  if (result.ok) {
    const meta = metaOf(from);
    meta.lastTransferAt = Date.now();
    md3(from.id);
    pers();
  }
  return result;
};

export const rl = (player: Player): number => {
  const meta = metaOf(player);
  if (meta.lockedCoins <= 0) return 0;
  if (meta.lockedUntil > Date.now()) return 0;
  const rele = meta.lockedCoins;
  meta.coins = Math.min(curr.maxBalance, meta.coins + rele);
  meta.lockedCoins = 0;
  meta.lockedUntil = 0;
  meta.updatedAt = Date.now();
  md3(player.id);
  pers();
  audit("economy", "unlock", player.name, String(rele));
  return rele;
};

export const gk = (player: Player, count: number, reason: string): void => {
  const meta = metaOf(player);
  meta.caseKeys += Math.max(0, Math.floor(count));
  meta.updatedAt = Date.now();
  md3(player.id);
  pers();
  audit("economy", "keys", player.name, `+${Math.floor(count)} ${reason}`);
};

export const pk = (player: Player, count: number): boolean => {
  const meta = metaOf(player);
  if (meta.caseKeys < count) return false;
  meta.caseKeys -= count;
  meta.updatedAt = Date.now();
  md3(player.id);
  pers();
  return true;
};

export const hi = (player: Player): { slot: number; containerIndex: number } | undefined => {
  try {
    const inve = player.getComponent("minecraft:inventory");
    const container = inve?.container;
    if (!container) return undefined;
    const slot = clam2(Math.floor(container.size > 0 ? player.selectedSlotIndex : 0), 0, container.size - 1);
    return { slot, containerIndex: slot };
  } catch (error) {
    log.error("eco", `слот инвентаря: ${String(error)}`);
    return undefined;
  }
};

export const sh2 = (player: Player, amount: number): mr3 => {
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
  const price = sp2(typeId);
  if (price <= 0) return { ok: false, key: "eco.sell.unknown", params: { item: typeId.replace("minecraft:", "") } };
  const meta = metaOf(player);
  rd4(meta);
  const st9 = meta.sold[typeId] ?? 0;
  const vc = 640;
  if (st9 >= vc) return { ok: false, key: "eco.sell.volume" };
  const clea2 = clam2(Math.floor(amount), 1, Math.min(stack.amount, vc - st9));
  const total = price * clea2;
  const befo = meta.coins;
  const result = mint(player, total, `продажа ${typeId.replace("minecraft:", "")} x${clea2}`);
  if (!result.ok) return result;
  const cred = meta.coins - befo;
  const items = cred <= 0 ? 0 : Math.max(1, Math.min(clea2, Math.floor(cred / price)));
  meta.sold[typeId] = st9 + items;
  try {
    const container = player.getComponent("minecraft:inventory")?.container;
    if (!container) throw new Error("нет контейнера");
    const curr2 = container.getItem(held.slot);
    if (!curr2) throw new Error("слот пуст");
    if (curr2.amount > items) {
      const rest = curr2.clone();
      rest.amount = curr2.amount - items;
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
  md3(player.id);
  pers();
  return { ok: true, key: "eco.sell.ok", params: { amount: items, item: typeId.replace("minecraft:", ""), total: price * items, left: Math.max(0, vc - items - st9) } };
};

const bp2 = [
  "queueEnabled",
  "donorTrailsEnabled",
  "quarryEnabled",
  "totemsEnabled",
  "spawnProtectEnabled",
  "ranksEnabled",
  "hudBarEnabled",
  "hudSidebarEnabled",
] as const;

type bt = (typeof bp2)[number];
type nt2 = Exclude<keyof et, bt>;

const np: nt2[] = [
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

const nt = (stor: Partial<et> | undefined): et => {
  const merg: et = { ...det };
  if (!stor) return merg;
  for (const key of np) {
    const value = stor[key];
    if (typeof value === "number" && Number.isFinite(value) && value >= 0) merg[key] = value;
  }
  for (const key of bp2) {
            if (typeof stor[key] === "boolean") merg[key] = stor[key] as boolean;
  }
  return merg;
};

export const st2 = (): void => {
  swj(mk2.tunables, tunables);
};

export const cep = (path: string, value: string): { ok: boolean; message: string } => {
  if ((bp2 as readonly string[]).includes(path)) {
    const key = path as bt;
    tunables[key] = value === "true" || value === "1";
    st2();
    audit("admin", "eco-config", key, String(tunables[key]));
    return { ok: true, message: `${key}=${tunables[key]}` };
  }
  if (!(np as string[]).includes(path)) return { ok: false, message: `неизвестный параметр: ${path}` };
  const pars = Number(value);
  if (!Number.isFinite(pars) || pars < 0) return { ok: false, message: `нужно число >= 0, получено ${value}` };
  const target = tunables as unknown as Record<string, number>;
  target[path] = pars;
  st2();
  audit("admin", "eco-config", path, String(pars));
  return { ok: true, message: `${path}=${pars}` };
};

export const rec = (): void => {
  tunables = { ...det };
  st2();
  audit("admin", "eco-config", "reset", "значения по умолчанию");
};

export const rt6 = (count: number): tr7[] => tl3.slice(-count);

export const tr8 = (count: number): string[] =>
  rt6(count).map((row) => {
    const time = new Date(row.t).toISOString().slice(11, 19);
    return `${time} ${row.from} -> ${row.to}: ${row.amount} (сбор ${row.fee}) ${row.kind}`;
  });

export const es6 = (): string[] => [
  `циркуляция: ${circ()} ${curr.symbol}`,
  `эмитировано: ${ledger.minted}, сожжено: ${ledger.burned} (сборы ${ledger.fees})`,
  `множитель цен продажи: x${pm().toFixed(2)} (цель ${curr.targetCirculation})`,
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
  `сделок всего: ${ledger.txCount}, в журнале: ${tl3.length}`,
];

export const wl = (player: Player): string[] => {
  const meta = metaOf(player);
  rd4(meta);
  const lines = [
    t(player, "eco.wallet.balance", { coins: meta.coins, symbol: curr.symbol, locked: meta.lockedCoins }),
    t(player, "eco.wallet.mint", { today: meta.mintToday, cap: tunables.mintCapPerDay }),
    t(player, "eco.wallet.receive", { today: meta.receiveToday, cap: tunables.maxReceivePerDay }),
    t(player, "eco.wallet.keys", { keys: meta.caseKeys, pulls: meta.casePulls, pity: meta.pity }),
    t(player, "eco.wallet.market", { multiplier: pm().toFixed(2) }),
  ];
  return lines;
};

export const ie = (): void => {
  if (init) return;
  init = true;
  tunables = nt(lwj<Partial<et> | undefined>(mk2.tunables, undefined));
  const ll2 = lwj<el2 | undefined>(mk2.ledger, undefined);
  if (ll2) {
    ledger = {
      accounts: ll2.accounts && typeof ll2.accounts === "object" ? ll2.accounts : {},
      minted: Number(ll2.minted) || 0,
      burned: Number(ll2.burned) || 0,
      fees: Number(ll2.fees) || 0,
      day: Number(ll2.day) || 0,
      mintToday: Number(ll2.mintToday) || 0,
      txCount: Number(ll2.txCount) || 0,
    };
  }
  const st10 = lwj<tr7[] | undefined>(mk2.tx, undefined);
  tl3 = Array.isArray(st10) ? st10.filter((row) => row && typeof row.amount === "number") : [];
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
