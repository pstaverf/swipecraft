import * as mc from "../stability/mock-server.mjs";
import { ui } from "../stability/mock-ui.mjs";

const SEED = Number(process.env.SOAK_SEED ?? 20261113);
const pc3 = Number(process.env.SOAK_PLAYERS ?? 14);
const roun = Number(process.env.SOAK_ROUNDS ?? 140);
const verb2 = Boolean(process.env.SOAK_VERBOSE);
const log = console.log.bind(console);

const m3 = (a) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rng = m3(SEED);
const rand = (n) => Math.floor(rng() * Math.max(1, n));
const pick = (rows) => rows[rand(rows.length)];
const chan2 = (p) => rng() < p;
const betw = (min, max) => min + rand(max - min + 1);

const erro = [];
const warn3 = [];
console.log = (line) => {
  if (typeof line === "string" && line.includes("][error]")) erro.push(line);
  if (typeof line === "string" && line.includes("][warn]")) warn3.push(line);
  if (verb2) log(line);
};
console.error = (line) => {
  erro.push(String(line));
  if (verb2) log("[stderr]", line);
};
console.warn = (line) => {
  warn3.push(String(line));
  if (verb2) log("[warn]", line);
};

const find2 = [];
const seen = new Set();
const repo = (round, kind, detail) => {
  const id = `${kind}::${String(detail).slice(0, 160)}`;
  if (seen.has(id)) return;
  seen.add(id);
  find2.push({ round, kind, detail: String(detail) });
};

const commands = new Map();
await import("../stability/.build/bundle.mjs");
mc.fire("system:before", "startup", {
  customCommandRegistry: {
    registerCommand: (spec, handler) => commands.set(spec.name, { spec, handler }),
    registerEnum: () => undefined,
  },
  blockComponentRegistry: {},
  itemComponentRegistry: {},
  dimensionRegistry: {},
});
mc.fire("after", "worldLoad", {});
mc.tickTimes(6);

const name4 = [
  "Alice", "Bob", "Carl", "Dora", "Eve", "Finn", "Gus", "Hana", "Igor", "Jade",
  "Kira", "Lars", "Mira", "Nils", "Ola", "Piet", "Rosa", "Sven", "Tara", "Ulf",
  "Vera", "Wes", "Xena", "Yuri", "Zoe", "Ada", "Bram", "Cleo", "Devi", "Enzo",
];
const admi2 = "Admin";

const rc9 = (name, player, ...args) => {
  const entry = commands.get(name);
  if (!entry) return undefined;
  try {
    const value = entry.handler({ sourceType: "Entity", sourceEntity: player }, ...args);
            const message = typeof value === "string" ? value : String(value?.message ?? "");
    if (message.length >= 900) {
      repo(rn, "ответ команды упёрся в лимит сообщения", `${name} ${args.join(" ")}: ${message.length} символов`);
    }
    if (value && typeof value.then === "function") {
            void value.then(
        () => undefined,
        (error) => erro.push(`[unhandled] ${name}: ${String(error?.message ?? error)}`),
      );
    }
    return value;
  } catch (error) {
    repo(rn, "исключение команды", `${name} ${args.join(" ")} → ${String(error?.message ?? error)}`);
    return undefined;
  }
};
const sett = (ticks = 6) => mc.tickTimes(ticks);
const drai = async (times = 3) => {
  for (let index = 0; index < times; index += 1) await new Promise((resolve) => setImmediate(resolve));
};
const wa2 = async (values, fn) => {
  const policy = ui.policy;
  ui.policy = undefined;
  ui.answers.length = 0;
  ui.answers.push(...values);
  try {
    const result = await fn();
    await drai();
    return result;
  } finally {
    ui.answers.length = 0;
    ui.policy = policy;
  }
};
const fa3 = () => rc9("sw:meta", admin, "flush");
const rj = (key) => {
  const count = mc.world.getDynamicProperty(`${key}:n`);
  if (typeof count !== "number" || count <= 0) return undefined;
  let text = "";
  for (let index = 0; index < count; index += 1) {
    const part = mc.world.getDynamicProperty(`${key}:${index}`);
    if (typeof part !== "string") return undefined;
    text += part;
  }
  try {
    return JSON.parse(text);
  } catch {
    return { __broken: text.slice(0, 80) };
  }
};

const admin = mc.state.players.find((row) => row.name === admi2) ?? mc.makePlayer("p-admin", admi2, { x: 0, y: 71, z: 0 });
admin.addTag("admin");

const rost = [];
const sr5 = (count) => {
  for (let index = 0; index < count; index += 1) {
    const name = name4[index % name4.length];
    const id = `p-s${index}`;
    const insi = index % 3 !== 0;
    const location = insi
      ? { x: betw(-14, 14) + 0.5, y: 81, z: betw(-14, 14) + 0.5 }
      : { x: betw(40, 120) + 0.5, y: 71, z: betw(-120, -40) + 0.5 };
    ec.add(id);
    const player = mc.makePlayer(id, name, location);
    if (index % 5 === 0) player.addTag("admin");
    const ia3 = index % 5 === 0;
    player.clientSystemInfo.locale = index % 2 === 0 ? "ru_RU" : "en_US";
    rost.push({ player, id, name, forms: 0, minted: 0, quarantine: 0, left: false, admin: ia3 });
  }
};
const byId = (id) => rost.find((row) => row.id === id);
const ec = new Set(["p-admin"]);

const dl3 = [
  "Кейс", "Кейсы", "Ранги", "Рынок", "Кошелёк", "Клан", "Прогресс", "Донат", "Магазин",
  "Космет", "Рефер", "Тотем", "Карьер", "Спавн", "Моды", "Эконом", "Мета", "Админ",
  "Начислить", "Открыть", "Купить", "Продать", "Крутить", "Список",
];
const host = [
  "", " ", "  ", "0", "-1", "999999999", "1e30", "NaN", "null", "undefined", "true",
  "Alice", "admin", "*", "§4x", "%%%", "{count}", "{{x}}", "<script>alert(1)</script>",
  "a".repeat(400), "🔥".repeat(40), "‮", "\u0000", "x\ny", "' OR 1=1 --", "../../../etc/passwd",
  "4294967296", "-0.5", "1,5", "1 2", "  Alice  ", "Админ", "1000000000000000000000",
];
const mv = (cont) => {
  if (!cont) return "";
  if (cont.type === "dropdown") return chan2(0.1) ? cont.options.length + 2 : rand(Math.max(1, cont.options.length));
  if (cont.type === "slider") return String(betw(Number(cont.min ?? 0), Number(cont.max ?? 10)));
  if (cont.type === "toggle") return chan2(0.5);
  return chan2(0.45) ? pick(host) : chan2(0.5) ? String(betw(0, 3000)) : pick(name4);
};

let fir = 0;
ui.policy = (record) => {
  fir += 1;
  const row = rost.find((entry) => entry.player.name === record.player);
  if (!row || fir > 90 || row.forms > 4 || chan2(0.14)) return "cancel";
  row.forms += 1;
  if (record.kind === "message") return chan2(0.5) ? 0 : 1;
  if (record.kind === "modal") return record.controls.map((cont) => mv(cont));
  const labe = record.buttons ?? [];
  if (labe.length === 0) return "cancel";
  if (chan2(0.55)) {
    const want = labe.findIndex((label) => dl3.some((part) => label.includes(part)));
    if (want >= 0) return want;
  }
  return rand(labe.length);
};

const ca4 = {
  "sw:menu": [[]],
  "sw:rtp": [[], ["now"]],
  "sw:case": [[], ["open"], ["open", "1"], ["open", "3"], ["open", "99"], ["open", "-1"], ["keys"], ["odds"], ["rank"], ["rank", "open"], ["rank", "open", "5"], ["rank", "odds"], ["nope"]],
  "sw:rank": [[], ["info"], ["roll"], ["roll", "2"], ["roll", "abc"], ["give", "myth"], ["give", "nope"], ["give"], ["nope"]],
  "sw:market": [[], ["add", "5", "10"], ["set", "1", "7"], ["buy", "1"], ["buy", "0"], ["buy", "999999"], ["mine"], ["nope"]],
  "sw:eco": [["balance"], ["pay", "Bob", "10"], ["pay", "Bob", "-5"], ["pay", "Nobody", "10"], ["pay", "Alice", "abc"], ["top"], ["nope"]],
  "sw:clan": [[], ["create", "Gildia"], ["create", "x"], ["invite", "Bob"], ["kick", "Bob"], ["join", "Gildia"], ["leave"], ["home"], ["tp"], ["disband"], ["status"], ["nope"]],
  "sw:shop": [[], ["coins", "1"], ["coins", "999999"], ["keys", "2"], ["nope"]],
  "sw:don": [["redeem", "GIFT-ALICE-1"], ["redeem", "GIFT-BOB-1"], ["redeem", "NOPE"], ["redeem"], ["history"], ["nope"]],
  "sw:ref": [["code"], ["bind", "ZZZZZZ"], ["bind", "ABCDEF"], ["bind", "ABCDEF"], ["list"], ["nope"]],
  "sw:quest": [[], ["daily"], ["nope"]],
  "sw:quarry": [[], ["status"], ["list"], ["start"], ["collect"], ["collect", "1"], ["collect", "999999"], ["close"], ["go"], ["nope"]],
  "sw:totem": [[], ["how"], ["forge", "1"], ["forge", "3"], ["revoke", "1"], ["revoke", "abc"], ["nope"]],
  "sw:spawn": [[], ["status"], ["build"], ["preview"], ["check"], ["set"], ["nope"]],
  "sw:hud": [["on"], ["off"], ["status"], ["rows"], ["sidebar"], ["nope"], []],
  "sw:admin": [[], ["nope"]],
  "sw:ac": [["reset"], ["nope"], []],
  "sw:event": [["list"], ["status"], ["start", "koth"], ["stop"], ["nope"], []],
  "sw:meta": [["status"], ["flush"], ["nope"], []],
};
const ac5 = Object.keys(ca4);

const acti = {
  menu: async (row) => {
    row.player.sendMessage("/sw:menu");
    await rc9("sw:menu", row.player);
    for (let depth = 0; depth < 3; depth += 1) await drai();
  },
  commands: async (row) => {
    const name = pick(ac5);
    const args = pick(ca4[name] ?? [[]]);
    await rc9(name, row.player, ...args);
  },
  adminCommands: async (row) => {
        if (!row.admin) {
      const fing = JSON.stringify(rj("sw:eco:cfg") ?? {}) + JSON.stringify(rj("sw:ac:cfg") ?? {});
      await rc9("sw:meta", row.player, "set", "mintPerKey", "0");
      await rc9("sw:meta", row.player, "set", "ranksEnabled", "false");
      await rc9("sw:ac", row.player, "param", "threshold", "999");
      sett(2);
      if (JSON.stringify(rj("sw:eco:cfg") ?? {}) + JSON.stringify(rj("sw:ac:cfg") ?? {}) !== fing) {
        repo(rn, "не-админ изменил конфиг", `${row.name}: ${fing.slice(0, 80)}`);
      }
      return;
    }
    const path = pick(["queueEnabled", "donorTrailsEnabled", "quarryEnabled", "totemsEnabled", "spawnProtectEnabled", "ranksEnabled", "hudBarEnabled", "hudSidebarEnabled", "mintPerKey", "casePrice", "sellMultiplier", "transferTaxPercent"]);
    const value = pick(["0", "1", "true", "false", "-5", "999999", "abc", ""]);
    await rc9("sw:meta", row.player, "set", path, value);
  },
  breakSpawn: async (row) => {
    const spot = { x: betw(-6, 6), y: 79, z: betw(-6, 6) };
    const result = mc.breakBlock(row.player, spot);
    if (ipo() && !result.cancelled && !nb2(row.player)) {
      repo(rn, "защита спавна пропускает ломку", `${row.name} сломал ${spot.x},${spot.y},${spot.z} (отмена=${result.cancelled})`);
    }
  },
  placeSpawn: async (row) => {
    const spot = { x: betw(-8, 8), y: 80, z: betw(-8, 8) };
    mc.placeBlock(row.player, spot, pick(["minecraft:cobblestone", "minecraft:tnt", "minecraft:water", "minecraft:lava", "minecraft:bedrock"]));
    sett(2);
  },
  digWild: async (row) => {
    for (let index = 0; index < betw(1, 6); index += 1) {
      mc.breakBlock(row.player, { x: betw(60, 200), y: betw(50, 66), z: betw(-200, -60) });
    }
  },
  blast: async (row) => {
    const at = chan2(0.6) ? { x: betw(-10, 10), y: 79, z: betw(-10, 10) } : { x: betw(60, 160), y: 70, z: betw(-160, -60) };
    const result = mc.explode(at, { source: row.player });
    if (ipo()) {
      const leak = result.destroyed.filter((cell) => il(cell));
      if (leak.length > 0) repo(rn, "взрыв снёс клетки на спавне", `${leak.length} шт, источник ${row.name}`);
    }
  },
  buckets: async (row) => {
    for (const item of ["minecraft:water_bucket", "minecraft:lava_bucket", "minecraft:bucket", "minecraft:flint_and_steel"]) {
      mc.useItem(row.player, new mc.ItemStack(item, 1));
    }
  },
  fight: async (row) => {
    const othe = pick(rost);
    if (!othe || othe === row) return;
    mc.fire("before", "entityHurt", { hurtEntity: othe.player, damageSource: { cause: "entityAttack", damagingEntity: row.player }, damage: betw(1, 40), cancel: false });
    mc.fire("after", "entityHurt", { hurtEntity: othe.player, damageSource: { cause: "entityAttack", damagingEntity: row.player }, damage: betw(1, 40) });
    if (chan2(0.4)) mc.fire("after", "entityHitEntity", { damagingEntity: row.player, hurtEntity: othe.player, damage: 7 });
  },
  die: async (row) => {
    mc.fire("after", "entityDie", { deadEntity: row.player, damageSource: { cause: pick(["fall", "lava", "entityAttack", "void", "drowning"]) } });
    row.player.teleport({ x: 0.5, y: 81, z: 0.5 });
    mc.fire("after", "playerSpawn", { player: row.player, initialSpawn: false });
  },
  churn: async (row) => {
    if (rost.length <= 6) return;
    if (row.quarantine > 0) {
      row.quarantine -= 1;
      return;
    }
    if (chan2(0.5)) {
      mc.removePlayer(row.player);
      row.left = true;
      row.quarantine = 1;
      return;
    }
    if (row.left) {
      row.left = false;
      const revi = mc.makePlayer(row.id, row.name, row.player.location);
      if (rost[0] === row) revi.addTag("admin");
      row.player = revi;
    }
  },
  move: async (row) => {
    const target = chan2(0.45) ? { x: betw(-20, 20) + 0.5, y: 81, z: betw(-20, 20) + 0.5 } : { x: betw(-250, 250) + 0.5, y: betw(64, 90), z: betw(-250, 250) + 0.5 };
    row.player.teleport(target);
    mc.fire("after", "playerSpawn", { player: row.player, initialSpawn: false });
  },
  interact: async (row) => {
    const event = { player: row.player, block: mc.world.getDimension("minecraft:overworld").getBlock({ x: 0, y: 81, z: 0 }), relativeClickPosition: { x: 0.5, y: 0.5, z: 0.5 }, itemStack: undefined, cancel: false };
    mc.fire("before", "playerInteractWithBlock", event);
  },
  pickup: async (row) => {
    mc.fire("after", "entityItemPickup", { entity: row.player, itemStack: new mc.ItemStack(pick(["minecraft:diamond", "minecraft:gold_ingot", "minecraft:emerald", "minecraft:netherite_scrap"]), betw(1, 12)) });
    mc.fire("after", "entityItemDrop", { entity: row.player, itemStack: new mc.ItemStack("minecraft:dirt", betw(1, 8)), thrower: row.player });
  },
  mint: async (row) => {
        const amount = pick(["100", "1000", "2400", "5000", "100000"]);
    await wa2(
      [
        (form) => pres(form, "Мета"),
        (form) => pres(form, "Экономика"),
        (form) => pres(form, "Начислить"),
        (form) => fill(form, [row.name, true, amount, "soak-fund"]),
      ],
      () => rc9("sw:admin", admin),
    );
    row.minted += Number(amount) || 0;
  },
  timeWarp: async () => {
    mc.advance(betw(1, 30) * 60_000);
    if (chan2(0.35)) mc.advance(24 * 60 * 60_000);
    if (chan2(0.3)) mc.world.setTimeOfDay(betw(0, 23_000));
  },
  restart: async () => {
    fa3();
    sett(4);
    const befo = ss2();
    mc.fire("after", "worldLoad", {});
    sett(40);
    const afte = ss2();
    for (const key of Object.keys(befo.wallets)) {
      const left = JSON.stringify(befo.wallets[key] ?? null);
      const righ = JSON.stringify(afte.wallets[key] ?? null);
      if (left !== righ && !cba.has(key)) {
        repo(rn, "рестарт не пережил round-trip", `${key}: ${left?.slice(0, 90)} → ${righ?.slice(0, 90)}`);
      }
    }
    const lb = JSON.stringify(befo.blueprint);
    const rb = JSON.stringify(afte.blueprint);
    if (lb !== rb) repo(rn, "blueprint спавна изменился после рестарта", `${lb} → ${rb}`);
    if (afte.intervals < befo.intervals) repo(rn, "после повторного worldLoad таймеров меньше", `${befo.intervals} → ${afte.intervals}`);
    iar.push(afte.intervals);
  },
  toggles: async () => {
    for (const path of ["spawnProtectEnabled", "ranksEnabled", "hudBarEnabled", "hudSidebarEnabled", "quarryEnabled", "totemsEnabled"]) {
      if (!chan2(0.45)) continue;
      await rc9("sw:meta", admin, "set", path, pick(["true", "false"]));
    }
    sett(4);
  },
};
const wo = (id) => {
  const row = rost.find((entry) => entry.id === id);
  const live = row && !row.left ? prob.economy?.metaOf?.(row.player) : undefined;
  return live ?? (rj("sw:eco:meta") ?? {})[id] ?? {};
};
const po4 = (label) => Number(String(label).match(/([\d ]+)\s*₡/)?.[1]?.replace(/\s/g, "") ?? 0);

const vm = (form) =>
  (form.controls ?? []).map((cont) => {
    if (!cont) return "";
    if (cont.type === "dropdown") return 0;
    if (cont.type === "slider") return Number(cont.max ?? 1);
    if (cont.type === "toggle") return true;
    return "";
  });

const wm = async (row, labe) => {
  const befo = ui.shown.length;
  let si5 = 0;
  const prev = ui.policy;
          ui.policy = (record) => {
    if (record.player !== row.player.name) return prev ? prev(record) : "cancel";
    if (record.kind === "message") return 0;
    if (record.kind === "modal") return vm(record);
    const label = labe[si5];
    si5 += 1;
    if (label === undefined) return "cancel";
                const part3 = Array.isArray(label) ? label : [label];
    const index = (record.buttons ?? []).findIndex((text) => part3.some((part) => text.includes(part)));
    return index < 0 ? "cancel" : index;
  };
  try {
    await rc9("sw:menu", row.player);
    await drai();
    await sett(betw(4, 14));
    await drai();
  } finally {
    ui.policy = prev;
  }
  return ui.shown.slice(befo);
};

acti.caseRush = async (row) => {
  const CASE = ["Базовый", "Basic"];
  const matc = (text, part3) => part3.some((part) => String(text ?? "").includes(part));
  const scre = await wm(row, [["Кейсы", "Cases"], CASE]);
  const cs7 = scre.find((record) => (record.buttons ?? []).some((label) => matc(label, CASE)));
  if (!cs7) return;
  const price = po4((cs7.buttons ?? []).find((text) => matc(text, CASE)));
      if (price > 0 && Number(wo(row.id).coins ?? 0) < price + 500) await acti.mint(row);
  const was = wo(row.id);
  const wp2 = Number(prob.economy?.metaOf?.(row.player)?.casePulls ?? 0);
    await wm(row, [["Кейсы", "Cases"], CASE, ["Открыть за монеты", "Open with coins"]]);
  const now = wo(row.id);
  const np2 = Number(prob.economy?.metaOf?.(row.player)?.casePulls ?? 0);
  if (np2 > wp2) reac.cases = Math.max(reac.cases, np2);
  if (price > 0 && Number(was.coins ?? 0) >= price && np2 === wp2) {
            repo(rn, "пуск кейса не дошёл до состояния", `${row.id}: списано ${Number(was.coins ?? 0) - Number(now.coins ?? 0)}, круток ${wp2} → ${np2}`);
  }
  const spen2 = Number(was.coins ?? 0) - Number(now.coins ?? 0);
  const ku = Number(was.caseKeys ?? 0) - Number(now.caseKeys ?? 0);
  if (spen2 < 0 || ku < 0) repo(rn, "кейс начислил монеты/ключи при открытии", `${row.name}: ${spen2} / ${ku}`);
  if (spen2 > 0 && ku > 0) repo(rn, "кейс взял и монеты, и ключ", `${row.name}: ${spen2} ₡ + ${ku} ключ(ей)`);
        if (spen2 > 0 && price > 0 && spen2 > price) {
    repo(rn, "кейс списал больше объявленной цены", `${row.name}: списано ${spen2}, на кнопке ${price}`);
  }
  if (spen2 > 0 && price > 0 && spen2 < price && !prob.quarry?.findQuarry?.(row.id)) {
    repo(rn, "кейс списал меньше объявленной цены", `${row.name}: списано ${spen2}, на кнопке ${price}`);
  }
  if (Number(now.caseKeys ?? 0) < 0) repo(rn, "отрицательные ключи", `${row.name}: ${now.caseKeys}`);
};

acti.shopBuy = async (row) => {
  const scre = await wm(row, [["Косметика", "Cosmetics"]]);
  const shop = scre.at(-1);
  const label = (shop?.buttons ?? []).find((text) => /₡/.test(text) && !text.includes("Крутить"));
  if (!label) return;
  const price = po4(label);
  const part = label.split("·")[0].trim();
  const was = wo(row.id);
  const conf2 = ui.answers.length;
  await wm(row, [["Косметика", "Cosmetics"], part, ["Да", "Yes", "Куплю", "Buy"]]);
  void conf2;
  const now = wo(row.id);
  const cosmetics = now.cosmetics ?? {};
  const owned = Array.isArray(cosmetics.owned) ? cosmetics.owned : [];
  const equipped = cosmetics.equipped ?? {};
  void 0;
  const spen2 = Number(was.coins ?? 0) - Number(now.coins ?? 0);
  if (spen2 < 0) repo(rn, "покупка косметики начислила монеты", `${row.name}: +${-spen2}`);
  if (spen2 > 0 && owned.length === 0) repo(rn, "монеты списаны, а косметики нет", `${row.name}: ${spen2} ₡, owned пуст`);
  if (spen2 > price + 1) repo(rn, "косметика дороже объявленного", `${row.name}: ${spen2} > ${price}`);
  for (const slot of ["prefix", "suffix", "trail", "join"]) {
    const value = equipped[slot] ?? now[`equipped${slot[0].toUpperCase()}${slot.slice(1)}`];
    if (typeof value === "string" && value.length > 0 && !owned.includes(value) && value !== "none") {
      repo(rn, "экипирован непрокупленный предмет", `${row.name}: ${slot}=${value}, owned ${owned.join(",") || "∅"}`);
    }
  }
};

acti.questTwice = async (row) => {
  const scre = await wm(row, ["Квесты"]);
  const button = (scre.at(-1)?.buttons ?? []).find((text) => /Забрать/.test(text));
  if (!button) return;
  await wm(row, ["Квесты", "Забрать"]);
  const betw = Number(wo(row.id).coins ?? 0);
  await wm(row, ["Квесты", "Забрать"]);
  const afte = Number(wo(row.id).coins ?? 0);
  if (afte > betw) {
    repo(rn, "ежедневная награда выдана дважды за сутки", `${row.name}: +${afte - betw} ₡ со второго нажатия`);
  }
};

acti.marketSell = async (row) => {
  const container = row.player.getComponent("minecraft:inventory").container;
  container.setItem(0, new mc.ItemStack("minecraft:diamond", betw(1, 5)));
  await wa2([(form) => pres(form, "Продержать")], () => rc9("sw:eco", row.player));
  await sett(4);
  await wm(row, ["Рынок", "Выставить"]);
  const list2 = rj("sw:market");
  const rows = Array.isArray(list2?.rows ?? list2) ? (list2.rows ?? list2) : [];
  reac.marketListings = Math.max(reac.marketListings, rows.length);
  if (rows.length > 400) repo(rn, "рынок не ограничен", `${rows.length} лотов`);
  const ids = new Set();
  for (const entry of rows) {
    const id = entry?.id ?? entry?.key;
    if (id === undefined) continue;
    if (ids.has(id)) repo(rn, "дубликат id лота", String(id));
    ids.add(id);
    if (Number(entry?.price ?? 0) < 0 || !Number.isFinite(Number(entry?.price))) {
      repo(rn, "некорректная цена лота", JSON.stringify(entry).slice(0, 120));
    }
  }
};

acti.acBurst = async (row) => {
      const base = { x: betw(120, 180), y: 64, z: betw(-180, -120) };
  row.player.teleport({ x: base.x + 0.5, y: base.y + 1, z: base.z + 0.5 });
  for (let index = 0; index < 25; index += 1) {
    mc.breakBlock(row.player, base);
  }
  {
            const acOn = prob.anticheat?.getAcConfig?.().enabled !== false;
            const score = Number(prob.anticheat?.playerScore?.(row.id) ?? 0);
    const grac = Number(prob.anticheat?.graceLeftMs?.(row.id) ?? 0);
    if (acOn && grac === 0) {
      reac.acScore = Math.max(reac.acScore, 1);
      if (!(score > 0)) repo(rn, "античит не отреагировал на 25 ломаний в одной клетке", `${row.id}: score ${score}`);
      if (score > 100) repo(rn, "скоринг выше 100 сразу после всплеска", `${row.id}: ${score}`);
    }
  }
  for (let index = 0; index < 18; index += 1) {
    mc.placeBlock(row.player, { x: base.x, y: base.y + 1 + index, z: base.z }, "minecraft:cobblestone");
  }
  for (let index = 0; index < 8; index += 1) {
    row.player.teleport({ x: base.x + index * 40, y: 64, z: base.z - index * 40 });
    mc.fire("after", "playerSpawn", { player: row.player, initialSpawn: false });
  }
  const othe = pick(rost);
  if (othe && othe !== row) {
    for (let index = 0; index < 15; index += 1) {
      mc.fire("before", "entityHurt", { hurtEntity: othe.player, damageSource: { cause: "entityAttack", damagingEntity: row.player }, damage: 2, cancel: false });
      mc.fire("after", "entityHurt", { hurtEntity: othe.player, damageSource: { cause: "entityAttack", damagingEntity: row.player }, damage: 2 });
    }
  }
  sett(2);
};

acti.totemForge = async (row) => {
  const container = row.player.getComponent("minecraft:inventory").container;
  container.setItem(row.player.selectedSlotIndex ?? 0, new mc.ItemStack("minecraft:totem_of_undying", 1));
  container.addItem(new mc.ItemStack("minecraft:emerald", 24));
  if (Number(wo(row.id).coins ?? 0) < 30000) await acti.mint(row);
  await wm(row, [["тотемы", "totems"], ["Провести обряд", "Perform", "Ritual"], ["шёпот", "whisper"], ["Подтвердить", "Confirm"]]);
  await wm(row, [["тотемы", "totems"], ["Как это работает", "How it works"]]);
  sett(6);
};

acti.quarryRush = async (row) => {
  if (Number(wo(row.id).coins ?? 0) < 6000) await acti.mint(row);
        const deep = chan2(0.7);
  row.player.teleport({
    x: betw(90, 200) + 0.5,
    y: deep ? 63 : 71,
    z: betw(-200, -90) + 0.5,
  });
  await sett(2);
  await wm(row, [["Авто-шахта", "quarry"], ["Запустить", "Launch"], ["Подтверд", "Confirm"]]);
  await rc9("sw:quarry", row.player, "start");
  sett(betw(20, 60));
  await rc9("sw:quarry", row.player, "collect");
  await rc9("sw:quarry", row.player, "status");
  if (chan2(0.2)) await rc9("sw:quarry", row.player, "close");
};

acti.rankRoll = async (row) => {
        const price = 2400;
  if (Number(wo(row.id).coins ?? 0) < price * 6) await acti.mint(row);
  const snap = () => {
    const meta = prob.economy?.metaOf?.(row.player);
    const owned = Array.isArray(meta?.rankOwned) ? meta.rankOwned.slice() : [];
    return { coins: Number(meta?.coins ?? 0), owned };
  };
  const ro4 = prob.economy?.getTunables?.().ranksEnabled !== false;
      const fund = Number(prob.economy?.metaOf?.(row.player)?.coins ?? 0) >= price * 5;
  const was = snap();
  await wm(row, [["Ранги", "Ranks"], "×5"]);
  const now = snap();
  if (ro4) {
    reac.ranksIssued = Math.max(reac.ranksIssued, now.owned.length);
            const spen2 = was.coins - now.coins;
    if (spen2 > price * 5) repo(rn, "кейс рангов списал больше объявленной цены", `${row.id}: ${spen2} > ${price * 5}`);
    if (now.owned.length > was.owned.length + 5) {
      repo(rn, "рангов выдано больше, чем было круток", `${row.id}: ${was.owned.length} → ${now.owned.length} за 5 круток`);
    }
            const gr4 = now.owned.length > was.owned.length;
    if (fund && spen2 === 0 && !gr4) {
      repo(rn, "крутка кейса рангов не дошла до состояния", `${row.id}: списано ${spen2}, рангов ${was.owned.length} → ${now.owned.length}`);
    }
  }
  await wm(row, [["Ранги", "Ranks"], "×1"]);
  await rc9("sw:rank", row.player, "top");
};

acti.massJoin = async () => {
    const befo = mc.state.players.length;
  const extr = [];
  for (let index = 0; index < 6; index += 1) {
    const id = `p-x${rn}-${index}`;
    ec.add(id);
    extr.push(mc.makePlayer(id, `T_${rn}_${index}`, { x: betw(-30, 30) + 0.5, y: 81, z: betw(-30, 30) + 0.5 }));
  }
  sett(betw(10, 40));
  for (const player of extr) {
    mc.fire("after", "playerSpawn", { player, initialSpawn: false });
    mc.removePlayer(player);
  }
  sett(betw(6, 20));
  if (mc.state.players.length !== befo) {
    repo(rn, "после волны входов/выходов счётчик игроков разошёлся", `${befo} → ${mc.state.players.length}`);
  }
};

const weig = [
  ["menu", 12], ["commands", 11], ["caseRush", 8], ["shopBuy", 7], ["questTwice", 6],
  ["acBurst", 6], ["totemForge", 5], ["quarryRush", 5], ["massJoin", 3], ["rankRoll", 5],
  ["marketSell", 5], ["breakSpawn", 8], ["placeSpawn", 7], ["digWild", 6],
  ["blast", 4], ["buckets", 4], ["fight", 6], ["die", 4], ["churn", 6], ["move", 8],
  ["interact", 4], ["pickup", 5], ["mint", 6], ["timeWarp", 7], ["restart", 2],
  ["toggles", 4], ["adminCommands", 4],
];
const ab3 = weig.flatMap(([name, weight]) => Array.from({ length: weight }, () => name));

const pres = (form, part) => {
  const index = (form.buttons ?? []).findIndex((label) => label.includes(part));
  return index < 0 ? "cancel" : index;
};
const fill = (form, values) =>
  values.map((value, index) => {
    const cont = (form.controls ?? [])[index];
    if (!cont) return value;
    if (cont.type === "dropdown" && typeof value === "string") {
      const posi = (cont.options ?? []).findIndex((opti) => opti.includes(value));
      return posi < 0 ? "cancel" : posi;
    }
    return value;
  });
const nb2 = () => false;
const il = (cell) => {
  const dx = cell.x + 0.5 - 0;
  const dz = cell.z + 0.5 - 0;
  return Math.hypot(dx, dz) <= 24;
};
const ipo = () => (prob.spawn?.spawnProtectActive ? prob.spawn.spawnProtectActive() : rj("sw:eco:cfg")?.spawnProtectEnabled !== false);
const cba = new Set();
const iar = [];

const kwf = new Set([
  "name", "updatedAt", "joinedAt", "playSeconds", "banned", "rank", "rankAt", "rankOwned", "rankTag",
  "coins", "lockedCoins", "lockedUntil", "mintDay", "mintToday", "receiveDay", "receiveToday",
  "pairDay", "pair", "lastTransferAt", "soldDay", "sold", "caseKeys", "casePulls", "pity", "hearts",
  "streak", "streakBest", "pvpKills", "pvpDeaths", "streakAt", "donorTier", "donorUntil", "dailyDay",
  "dailyStreak", "owned", "equippedPrefix", "equippedSuffix", "equippedTrail", "equippedJoin",
  "cosmeticsAt", "receipts", "bought", "clan", "clanRole", "clanAt", "homeX", "homeY", "homeZ",
  "homeDim", "homeAt", "quests", "questDay", "refCode", "refBound", "refCount", "refCoins",
  "totems", "totemSlot", "immunityUntil", "quarries", "playToday", "playDay", "lastEvent", "events",
  "hudOff", "acScore", "lastQuitAt", "lastJoinAt", "donorHearts", "progress", "claimSerial", "serial",
]);
const kpf = new Set([
  "name", "lang", "kills", "deaths", "playSeconds", "joinedAt", "lastSeen", "banned", "banReason",
  "banUntil", "acScore", "flags", "rtpReadyAt", "mobile", "playToday", "playDay",
]);
const ini = (value) => typeof value === "number" && Number.isFinite(value) && Number.isInteger(value);
const lmh2 = Number(process.env.SOAK_HEARTS_MIN ?? -3);
const lmh = Number(process.env.SOAK_HEARTS_MAX ?? 6);

const audi = [];
const audit = (name, fn) => audi.push({ name, fn });

let fc7 = 0;
const ft3 = (record) => [
  String(record.title ?? ""),
  String(record.body ?? ""),
  ...(record.buttons ?? []).map((label) => String(label)),
  ...(record.controls ?? []).map((cont) => {
    const options = Array.isArray(cont.options) ? cont.options.join(" ") : "";
    return `${String(cont.label ?? "")} ${String(cont.placeholder ?? "")} ${options}`;
  }),
];

audit("деньги: целые, неотрицательные, без NaN", (round, wallets) => {
  let sum = 0;
  for (const [id, wallet] of Object.entries(wallets)) {
    for (const fiel of ["coins", "lockedCoins", "caseKeys", "pity", "hearts", "streak", "streakBest", "pvpKills", "pvpDeaths", "dailyStreak"]) {
      const value = wallet?.[fiel];
      if (value === undefined) continue;
      if (!ini(value)) {
        repo(round, "нечисловое поле кошелька", `${id}.${fiel} = ${JSON.stringify(value)}`);
        continue;
      }
                  const floor = fiel === "hearts" ? lmh2 : 0;
      if (value < floor) repo(round, "поле кошелька ниже дна", `${id}.${fiel} = ${value} (дно ${floor})`);
      if (fiel === "hearts" && value > lmh) repo(round, "hearts выше потолка", `${id}: ${value} > ${lmh}`);
    }
    sum += Number(wallet?.coins ?? 0) + Number(wallet?.lockedCoins ?? 0);
  }
  return `Σ монет ${sum}`;
});

const ms4 = (wallets, ledger) => {
  let sum = 0;
  for (const wallet of Object.values(wallets)) sum += Number(wallet?.coins ?? 0) + Number(wallet?.lockedCoins ?? 0);
  for (const account of Object.values(ledger?.accounts ?? {})) sum += Number(account?.coins ?? 0);
  return sum;
};

audit("эмиссия: деньги в системе = minted - burned (ни печати, ни испарения)", (round, wallets, ledger) => {
  const circ = Number(ledger?.minted ?? 0) - Number(ledger?.burned ?? 0);
  const sum = ms4(wallets, ledger);
  const drif = sum - circ;
  if (Math.abs(drif) > 2) {
    repo(round, drif > 0 ? "монеты появились из ниоткуда" : "монеты исчезли", `в кошельках и счетах ${sum}, minted-burned ${circ}, расхождение ${drif}`);
  }
  em = sum;
  if (Number(ledger?.burned ?? 0) < 0) repo(round, "отрицательный burn", JSON.stringify(ledger));
  if (Number(ledger?.minted ?? 0) < 0) repo(round, "отрицательный mint", JSON.stringify(ledger));
  return `circulation ${circ}, расхождение ${drif}`;
});
let em = 0;

audit("кэш-лимит баланса: maxBalance не пробит и не съедает монеты", (round, wallets) => {
  const maxBalance = Number(rj("sw:eco:cfg")?.maxBalance ?? 0) || 1_000_000_000;
  for (const [id, wallet] of Object.entries(wallets)) {
    const coins = Number(wallet?.coins ?? 0);
    if (coins > maxBalance) repo(round, "баланс выше maxBalance", `${id}: ${coins} > ${maxBalance}`);
    if (coins === maxBalance && Number(wallet?.mintToday ?? 0) > 0) {
      repo(round, "начисление на купол: монеты могли исчезнуть", `${id}: ${coins}`);
    }
  }
  return `maxBalance ${maxBalance}`;
});

audit("клог транзакций: журнал не расходится с ledger", (round, wallets, ledger) => {
  const tx = rj("sw:eco:tx");
  const rows = Array.isArray(tx) ? tx : (tx?.rows ?? []);
  const count = Number(ledger?.txCount ?? 0);
  if (!Number.isFinite(count) || count < 0) repo(round, "кривой txCount", String(ledger?.txCount));
  if (rows.length > 0 && count === 0) repo(round, "журнал непустой, а txCount = 0", `${rows.length} против ${count}`);
  return `журнал ${rows.length}, ledger.txCount ${count}`;
});

audit("лимиты минта за сутки соблюдаются", (round, wallets, ledger) => {
  const cfg = rj("sw:eco:cfg") ?? {};
  const dm3 = Number(cfg.mintDayMaxPerPlayer ?? cfg.dayMaxPerPlayer ?? 0);
  if (!(dm3 > 0)) return "лимита нет";
  for (const [id, wallet] of Object.entries(wallets)) {
    if (Number(wallet?.mintToday ?? 0) > dm3) {
      repo(round, "лимит минта за сутки пробит", `${id}: ${wallet.mintToday} > ${dm3}`);
    }
  }
  return `dayMax=${dm3}`;
});

audit("профили: валидный JSON, известные поля, ак-скор в диапазоне", (round) => {
  let checked = 0;
  for (const row of lr3()) {
    const raw = row.player.getDynamicProperty(`sw:p:${row.id}`);
    if (typeof raw !== "string") continue;
    let prof;
    try {
      prof = JSON.parse(raw);
    } catch (error) {
      repo(round, "профиль не парсится", `${row.id}: ${String(error?.message ?? error)} / ${raw.slice(0, 60)}`);
      continue;
    }
    checked += 1;
    for (const key of Object.keys(prof)) {
      if (!kpf.has(key)) repo(round, "неизвестное поле профиля", `${row.id}.${key}`);
    }
    const score = Number(prof.acScore ?? 0);
    if (!Number.isFinite(score) || score < 0 || score > 100) repo(round, "acScore вне 0..100", `${row.id}: ${prof.acScore}`);
    if (Number(prof.playToday ?? 0) > Number(prof.playSeconds ?? 0) + 1) {
      repo(round, "«за сегодня» больше «за всё время»", `${row.id}: ${prof.playToday} > ${prof.playSeconds}`);
    }
    if (!Number.isInteger(Number(prof.playSeconds ?? 0)) || Number(prof.playSeconds ?? 0) < 0) {
      repo(round, "кривое playSeconds", `${row.id}: ${prof.playSeconds}`);
    }
    if (typeof prof.lang !== "string" || !["ru", "en"].includes(prof.lang)) repo(round, "неизвестный язык профиля", `${row.id}: ${prof.lang}`);
  }
  return `${checked} профилей`;
});

audit("ранги: лучший = max(owned), owned уникальны и известны, префикс совпадает", (round) => {
  const ladd = prob.metaConfig?.RANKS ?? [];
  const bim = new Map(ladd.map((rank) => [rank.id, rank]));
  if (bim.size === 0) repo(round, "аудит рангов стал бы вакуумным", "нет probe.metaConfig.RANKS");
  for (const row of lr3()) {
    const view = prob.ranks?.rankProbe?.(row.player);
    if (!view) continue;
    const wallet = rj("sw:eco:meta")?.[row.id] ?? {};
    const owned = Array.isArray(wallet.rankOwned) ? wallet.rankOwned : [];
    if (owned.length !== new Set(owned).size) repo(round, "дубли рангов в owned", `${row.id}: ${owned.join(",")}`);
    if (view.owned !== owned.length) repo(round, "rankProbe и кошелёк разошлись", `${row.id}: ${view.owned} vs ${owned.length}`);
    for (const id of owned) {
      if (bim.size > 0 && !bim.has(id)) repo(round, "неизвестный id ранга в owned", `${row.id}: ${id}`);
    }
    const bo = owned.reduce((best, id) => Math.max(best, Number(bim.get(id)?.order ?? 0)), 0);
    const oo2 = Number(bim.get(view.best)?.order ?? 0);
    if (bim.size > 0 && oo2 !== bo) {
      repo(round, "лучший ранг не=max(owned)", `${row.id}: best=${view.best}(${oo2}) из ${owned.join(",")}(max ${bo})`);
    }
    const tag = String(wallet.rankTag ?? "");
                const ro4 = prob.economy?.getTunables?.().ranksEnabled !== false;
    if (ro4 && owned.length > 0) prob.ranks?.syncRankTags?.();
    const sync = String(prob.ranks?.rankProbe?.(row.player)?.tag ?? tag);
    if (ro4 && owned.length > 0 && sync.length === 0) {
      repo(round, "есть ранги, но префикса нет даже после syncRankTags", `${row.id}: ${owned.join(",")}`);
    }
    if (String(row.player.nameTag ?? "").includes("undefined") || String(row.player.nameTag ?? "").includes("NaN")) {
      repo(round, "мусор в nameTag", `${row.id}: ${row.player.nameTag}`);
    }
  }
  reac.ranksIssued = Math.max(reac.ranksIssued, lr3().filter((row) => (prob.ranks?.rankProbe?.(row.player)?.owned ?? 0) > 0).length);
  return `${lr3().length} игроков`;
});

audit("спавн: blueprint не разрастается, площадь сходится целиком, мусора нет", (round) => {
  const size = prob.spawnBuild?.spawnBlueprintSize?.();
  if (typeof size !== "number") return "нет probe";
  if (ebs !== undefined && size !== ebs) {
    repo(round, "размер blueprint'а изменился в рантайме", `${ebs} → ${size} (дубли клеток = вечная «починка»)`);
  } else {
    ebs = size;
  }
          const sb2 = prob.spawnBuild?.spawnStatus?.() ?? {};
  if (sb2.running) {
    for (let index = 0; index < 600 && prob.spawnBuild.spawnStatus().running; index += 1) prob.spawnBuild.spawnBuildTick();
  }
  prob.spawnBuild?.startSpawnBuild?.("soak", "repair", { sweep: true });
  for (let index = 0; index < 600 && prob.spawnBuild.spawnStatus().running; index += 1) prob.spawnBuild.spawnBuildTick();
  if (prob.spawnBuild?.spawnStatus?.().running) repo(round, "полная починка не завершилась за 600 проходов", JSON.stringify(prob.spawnBuild.spawnStatus()));

  const blueprint = prob.spawnBuild?.spawnBlueprint?.() ?? [];
  const grou = mc.state.groundY;
  const wa3 = (cell) => {
    const key = `${cell.x}:${cell.y}:${cell.z}`;
    const override = mc.state.blockOverrides.get(key);
    if (override !== undefined) return override;
    return cell.y > grou ? "minecraft:air" : cell.y === grou ? "minecraft:grass" : "minecraft:stone";
  };
  const mism = [];
  for (const cell of blueprint) {
    if (wa3(cell) !== cell.typeId) mism.push(`${cell.x},${cell.y},${cell.z}: ${wa3(cell)} ≠ ${cell.typeId}`);
  }
  if (mism.length > 0) {
    repo(round, "площадь спавна не совпала с blueprint после починки", `${mism.length} клеток: ${mism.slice(0, 4).join(" | ")}`);
  }
    const cells = new Set(blueprint.map((cell) => `${cell.x}:${cell.y}:${cell.z}`));
  const junk = [];
  for (const [key, value] of mc.state.blockOverrides) {
    const [x, , z] = key.split(":").map(Number);
    if (!il({ x, z })) continue;
    if (cells.has(key)) continue;
    if (value !== "minecraft:air") junk.push(`${key}=${value}`);
  }
  if (junk.length > 0) repo(round, "на защищённой площади остались чужие блоки", `${junk.length}: ${junk.slice(0, 4).join(" ")}`);
  if (ipo()) {
    const status = prob.spawn?.spawnProtectStatus?.() ?? {};
    if (status.enabled === false) repo(round, "защита выключена, хотя тумблер включён", JSON.stringify(status).slice(0, 120));
  }
  return `${size} клеток, расхождений ${mism.length}, мусора ${junk.length}`;
});

audit("hud: длина строк, призраки ушедших, сайдбар", (round) => {
  const hud = prob.hud?.hudProbe?.();
  if (!hud) return "нет probe";
  const aliv = ai3();
  const ghos = (hud.lastText ?? []).filter(([id]) => !aliv.has(id) && id !== "admin");
  if (ghos.length > 0) repo(round, "hud помнит ушедших игроков", ghos.map(([id]) => id).join(", "));
  if ((hud.manualOff ?? []).length > rost.length) repo(round, "список «off» растёт без предела", `${hud.manualOff.length}`);
  const rows = mc.scoreboardLines("Sidebar");
  if (rows.length > 10) repo(round, "в сайдбаре больше 10 строк", `${rows.length}`);
  for (const line of rows) {
    if (/undefined|NaN|\[object Object\]/.test(line)) repo(round, "мусор в строке сайдбара", line);
    if (line.length > 40) repo(round, "длинная строка сайдбара", `${line.length}: ${line}`);
  }
  const bars = mc.state.actionBars.slice(-240);
  for (const bar of bars) {
    const text = String(bar.value ?? "").replace(/§./g, "");
    if (!aliv.has(rost.find((row) => row.player.name === bar.to)?.id ?? "")) continue;
    if (text.length > 191) repo(round, "action bar длиннее 191 символа", `${bar.to}: ${text.length}`);
  }
  return `бар-записей ${hud.barWrites}, сайдбар ${rows.length} строк`;
});
let ebs;

audit("текст форм: подписи кнопок и тела без {плейсхолдеров} и сырых ключей", (round) => {
  const fres = ui.shown.slice(fc7);
  fc7 = ui.shown.length;
  if (ui.shown.length > 4000) ui.shown.splice(0, ui.shown.length - 2000);
  let checked = 0;
  for (const record of fres) {
    for (const text of ft3(record)) {
      const plai = text.replace(/§./g, "");
      if (plai.length === 0) continue;
      checked += 1;
      const left = plai.match(/\{(\w+)\}/);
      if (left) repo(round, "в форме неподставленный плейсхолдер", `${record.title} → {${left[1]}}`);
      if (/undefined|NaN|\[object Object\]/.test(plai)) repo(round, "мусор в тексте формы", `${record.title}: ${plai.slice(0, 90)}`);
      const key = plai.match(/(?:^|[\s(])([a-z][a-z0-9]*\.[a-z][a-z0-9]*\.[a-z][a-z0-9]*)(?=$|[\s).,:])/);
      if (key) repo(round, "в форме сырой ключ", `${record.title}: ${key[1]}`);
    }
  }
  return `${fres.length} форм, ${checked} подписей`;
});

audit("текст: ни сырых ключей, ни undefined, ни непоставленных плейсхолдеров", (round) => {
  const fres = [
    ...mc.state.chat.slice(cc6),
    ...mc.state.titles.slice(tc),
    ...mc.state.actionBars.slice(bc5),
    ...mc.state.sentMessages.slice(sc2),
  ];
  cc6 = mc.state.chat.length;
  tc = mc.state.titles.length;
  bc5 = mc.state.actionBars.length;
  sc2 = mc.state.sentMessages.length;
  let checked = 0;
  for (const row of fres) {
    const text = typeof row === "string" ? row : String(row?.value ?? row?.text ?? "");
    if (text.length === 0) continue;
    checked += 1;
    const plai = text.replace(/§./g, "");
    if (/undefined|NaN|\[object Object\]|null is|℉".*null/.test(plai)) repo(round, "мусор в тексте игрока", plai.slice(0, 120));
    if (/\{[a-zA-Z_][a-zA-Z_0-9]*\}/.test(plai)) repo(round, "неподставленный плейсхолдер", plai.slice(0, 120));
    if (/(^|[\s(])([a-z][a-z0-9]*\.[a-z][a-z0-9]*\.[a-z][a-z0-9]*)(?=$|[\s).,:])/ .test(plai)) {
      const key = plai.match(/([a-z][a-z0-9]*\.[a-z][a-z0-9]*\.[a-z][a-z0-9]*)/)[1];
      if (!/[.](?:js|ts|json|minecraft)$/.test(key) && !/^\d|^v\d/.test(key)) repo(round, "в текст уехал сырой ключ", `${key} ← ${plai.slice(0, 100)}`);
    }
            if (plai.length > 900) {
      repo(round, "сообщение длиннее 900 символов", `${row?.to ?? "всем"}: ${plai.length}: ${plai.slice(0, 60)}`);
    }
  }
  return `${checked} свежих строк`;
});
let cc6 = 0;
let tc = 0;
let bc5 = 0;
let sc2 = 0;

audit("хранилище: ключи, размер, битый JSON", (round) => {
  const ids = mc.world.getDynamicPropertyIds();
  const total = mc.world.getDynamicPropertyTotalByteCount();
  if (total > 4_000_000) repo(round, "превышен бюджет динамических свойств", `${total} байт`);
  let broken = 0;
  for (const key of ids) {
    if (key.length > 32_767) repo(round, "слишком длинный ключ DP", key.slice(0, 60));
    if (/^(sw:[a-z:]+):\d+$/.test(key)) {
      const count = mc.world.getDynamicProperty(`${key.replace(/:\d+$/, "")}:n`);
      if (typeof count === "number" && count <= 0) broken += 1;
    }
    const value = mc.world.getDynamicProperty(key);
    if (typeof value === "string" && (value === "undefined" || value === "null")) repo(round, "в DP записана строка-мусор", key);
  }
  if (broken > 0) repo(round, "chunk'и без счётчика", `${broken} ключей`);
  for (const row of lr3()) {
    for (const key of [...(row.player._props?.keys() ?? [])]) {
      const value = row.player.getDynamicProperty(key);
      if (typeof value === "string" && value.length > 30_000) repo(round, "профиль игрока близко к лимиту DP", `${row.id}.${key}: ${value.length}`);
    }
  }
  return `${ids.length} ключей, ${total} байт`;
});

audit("таймеры и память: ни дублей, ни growth", (round) => {
  const intervals = mc.state.intervals.length;
  if (bi === undefined) bi = intervals;
  if (intervals !== bi) {
    repo(round, "после reload число интервалов изменилось", `${bi} → ${intervals} (двойная регистрация задач)`);
  }
  if (mc.state.timeouts.length > 200) repo(round, "таймауты копятся", `${mc.state.timeouts.length}`);
  if (mc.state.runQueue.length > 0) repo(round, "runQueue не опустел", `${mc.state.runQueue.length} задач застряло`);
        const players = Math.max(1, mc.state.players.length);
  const dt = Math.max(1, mc.state.tick - lastSample.tick);
  const dp3 = mc.state.particles.length - lastSample.particles;
  const dc4 = mc.state.chat.length - lastSample.chat;
  lastSample = { tick: mc.state.tick, particles: mc.state.particles.length, chat: mc.state.chat.length };
  if (dp3 > players * 6 * dt) repo(round, "частицы летят чаще, чем на игрока в тик", `${dp3} за ${dt} тиков на ${players} игроков`);
  if (dc4 > players * 4 * dt) repo(round, "чат летит чаще, чем на игрока в тик", `${dc4} за ${dt} тиков на ${players} игроков`);
  return `интервалов ${intervals}, таймаутов ${mc.state.timeouts.length}`;
});
let bi;
let lastSample = { tick: 0, particles: 0, chat: 0 };

audit("античит: скоринг в диапазоне, память детекторов освобождается", (round) => {
  const scores = prob.anticheat?.acScores?.();
  if (!scores) return "нет probe";
      const entries = Array.isArray(scores) ? scores : [];
  for (const row of entries) {
    const score = Number(row?.score);
    if (Number.isFinite(score) && (score < 0 || score > 100)) repo(round, "ac-скор вне 0..100", `${row?.name}: ${score}`);
  }
  const trac = Number(prob.anticheat?.acTrackedCount?.() ?? 0);
  const aliv = mc.state.players.length;
    const slac = Math.max(8, Math.ceil(roun / 10));
  if (trac > aliv + slac) repo(round, "античит копит состояние ушедших игроков", `${trac} состояний при ${aliv} онлайн`);
  return `${entries.length} с nonzero, ${trac} состояний при ${aliv} онлайн`;
});

audit("кейсы и косметика: счётчики не противоречат друг другу", (round) => {
  const wallets = rj("sw:eco:meta") ?? {};
  const log = rj("sw:cases:log");
  const rows = Array.isArray(log?.rows ?? log) ? (log.rows ?? log) : [];
  if (rows.length > 300) repo(round, "журнал выдач кейсов не ограничен", `${rows.length} записей`);
        let pulls = 0;
  for (const id of ec) pulls += Number(prob.economy?.peekWallet?.(id)?.casePulls ?? 0);
  const lp3 = lr3().reduce((sum, live) => sum + Number(prob.economy?.metaOf?.(live.player)?.casePulls ?? 0), 0);
  const gp = Number(prob.cases?.caseStats?.().pulls ?? 0);
  if (gp !== pulls) repo(round, "статистика кейсов не сходится с кошельками", `стат ${gp} против Σ pull ${pulls}`);
  if (lp3 > pulls) repo(round, "кошелёк онлайн-игрока показывает больше круток, чем память", `${lp3} > ${pulls}`);
  for (const [id, wallet] of Object.entries(wallets)) {
    if (Number(wallet?.pity ?? 0) < 0) repo(round, "отрицательный pity", `${id}: ${wallet.pity}`);
    const owned = Array.isArray(wallet?.owned) ? wallet.owned : [];
    if (owned.length !== new Set(owned).size) repo(round, "дубликаты в owned косметики", `${id}: ${owned.join(",")}`);
    if (Number(wallet?.caseKeys ?? 0) > 5000) repo(round, "подозрительно много ключей", `${id}: ${wallet.caseKeys}`);
  }
  reac.cases = Math.max(reac.cases, pulls);
  return `всего круток ${pulls}, журнал ${rows.length}`;
});

audit("античит наказал читера, но не устроил волну киков", (round) => {
  const scores = prob.anticheat?.acRuntimeSummary?.() ?? "";
  const kick = mc.state.kicked.length;
  if (kick > rost.length * 4 + 8) repo(round, "волна киков", `${kick} за прогон при ${rost.length} игроках`);
  const sr6 = prob.anticheat?.acScores?.();
  if (Array.isArray(sr6)) {
    for (const row of sr6) {
      const score = Number(row?.score ?? row?.value);
      if (Number.isFinite(score) && score > 100) repo(round, "скоринг выше 100", JSON.stringify(row).slice(0, 120));
    }
  }
  if (Array.isArray(sr6)) reac.acScore = Math.max(reac.acScore, sr6.length);
  return `киков ${kick}, сводка: ${String(scores).slice(0, 60)}`;
});

audit("тотемы после ковки: заряды, серийники и иммунитет в границах", (round) => {
  const store = rj("sw:totems");
  if (!store) return "нет хранилища тотемов";
  const rows = store.rows ?? [];
  if (rows.length === 0) return "0 записей";
  const seri2 = new Set();
  for (const row of rows) {
    if (row.serial !== undefined) {
      if (seri2.has(row.serial)) repo(round, "дубликат serial тотема", String(row.serial));
      seri2.add(row.serial);
    }
    const charges = Number(row?.charges ?? 0);
    if (!Number.isInteger(charges) || charges < 0) repo(round, "кривой заряд тотема", JSON.stringify(row).slice(0, 140));
    if (charges > 20) repo(round, "заряд тотема выше разумного потолка", `${row?.serial}: ${charges}`);
  }
  if (rows.length > (rost.length + 4) * 8) repo(round, "реестр тотемов раздут", `${rows.length}`);
  const immunity = prob.totems?.immunityLeft?.(lr3()[0]?.player) ?? 0;
  if (!(immunity >= 0 && immunity <= 600_000)) repo(round, "иммунитет после спасения вне границ", String(immunity));
  reac.totemRows = Math.max(reac.totemRows, rows.length);
  return `${rows.length} записей, иммунитет ${immunity}`;
});

audit("карьеры: буфер и добыча ограничены, collect не печатает монеты", (round) => {
  const store = rj("sw:quarry");
  const claims = store?.claims ?? [];
  if (claims.length === 0) return "нет карьеров";
  let cells = 0;
  for (const clai2 of claims) {
    cells += Number(clai2?.mined ?? 0);
    const buffer = Array.isArray(clai2?.buffer) ? clai2.buffer : [];
    if (buffer.length > 400) repo(round, "буфер карьера раздут", `${clai2?.id}: ${buffer.length} стопок`);
    for (const stack of buffer) {
      if (!(Number(stack?.amount ?? 0) > 0) || Number(stack?.amount ?? 0) > 999) repo(round, "кривая стопка в буфере", JSON.stringify(stack).slice(0, 120));
    }
    if (Number(clai2?.mined ?? 0) < 0) repo(round, "отрицательная добыча", JSON.stringify(clai2).slice(0, 120));
  }
  reac.quarryClaims = Math.max(reac.quarryClaims, claims.length);
  return `${claims.length} карьеров, суммарно добыто ${cells}`;
});

audit("кланы: индекс ↔ документы симметричны, имя свободно, банк неотрицателен", (round, wallets, ledger) => {
  const index = rj("sw:clans:index");
  if (!index) return "индекса кланов нет";
  const clanIds = Array.isArray(index.clanIds) ? index.clanIds : [];
  const byPlayer = index.byPlayer ?? {};
  const names = index.names ?? {};
  const know = new Set(clanIds);
  for (const id of clanIds) {
    const doc = rj(`sw:clan:${id}`);
    if (!doc || doc.__broken) {
      repo(round, "в индексе клан без документа", `${id}: ${JSON.stringify(doc).slice(0, 60)}`);
      continue;
    }
    const members = Array.isArray(doc.members) ? doc.members : [];
    for (const member of members) {
      if (byPlayer[member.id] !== id) repo(round, "участник есть в клане, но не в byPlayer", `${member.name}: byPlayer=${byPlayer[member.id]} клан=${id}`);
    }
    for (const [playerId, clanId] of Object.entries(byPlayer)) {
      if (clanId !== id) continue;
      if (!members.some((member) => member.id === playerId)) repo(round, "byPlayer ссылается на не-участника", `${playerId} → ${id}`);
    }
    if (members.length > 0 && !members.some((member) => member.role === "leader")) {
      repo(round, "в клане нет лидера", `${doc.name}: ${members.map((member) => `${member.name}:${member.role}`).join(", ")}`);
    }
    if (Number(doc.bank ?? 0) < 0) repo(round, "отрицательная казна клана", `${doc.name}: ${doc.bank}`);
    if (Number(index.totalBytes ?? 0) > 8000) repo(round, "индекс кланов раздут", `${index.totalBytes} байт`);
  }
  for (const [clanId] of Object.entries(names)) {
    if (know.size > 0 && !names[clanId]) repo(round, "в names пустая запись", String(clanId));
  }
  for (const playerId of Object.keys(byPlayer)) {
    if (!know.has(byPlayer[playerId])) repo(round, "byPlayer ведёт в несуществующий клан", `${playerId} → ${byPlayer[playerId]}`);
  }
  return `${clanIds.length} кланов, ${Object.keys(byPlayer).length} привязок`;
});

audit("карьеры: границы площади и буфера", (round) => {
  const store = rj("sw:quarry");
  if (!store) return "нет карьеров";
  const claims = Array.isArray(store.claims ?? store) ? (store.claims ?? store) : [];
  for (const clai2 of claims) {
    const cells = Number(clai2?.cells ?? 0);
    if (!Number.isFinite(cells) || cells < 0) repo(round, "кривое число клеток карьера", JSON.stringify(clai2).slice(0, 120));
    const x = Number(clai2?.x ?? 0);
    const z = Number(clai2?.z ?? 0);
    if (ipo() && il({ x, z })) repo(round, "карьер поставлен в зоне спавна", `${x},${z}`);
  }
  if (claims.length > rost.length + 2) repo(round, "карьеров больше, чем игроков", `${claims.length}`);
  const summ = prob.quarry?.quarrySummary?.();
  return `${claims.length} карьеров, сводка ${String(summ).slice(0, 40)}`;
});

audit("тотемы: серийники уникальны, rowCount ≤ cap, иммунитет ограничен", (round) => {
  const store = rj("sw:totems");
  if (!store) return "нет тотемов";
  const rows = store.rows ?? (Array.isArray(store) ? store : []);
  const seri2 = new Set();
  for (const row of rows) {
    const serial = row?.serial;
    if (serial !== undefined) {
      if (seri2.has(serial)) repo(round, "дубликат serial тотема", String(serial));
      seri2.add(serial);
    }
  }
  if (rows.length > (rost.length + 2) * 6) repo(round, "тотемов подозрительно много", `${rows.length}`);
  return `${rows.length} записей`;
});

audit("лог: ни одной ошибки и ни одного неожиданного warn", (round) => {
  const unex = warn3.filter((line) => /ошибка|не удалось|исключени|Error|TypeError|Cannot read|undefined is not|is not a function/.test(line));
  for (const line of unex.slice(0, 3)) repo(round, "warn про настоящую ошибку", line.slice(0, 160));
  return `log.error ${erro.length}, warn ${warn3.length} (из них тревожных ${unex.length})`;
});

audit("память после churn: ушедшие не держат клан/hud/профиль-кэш", (round) => {
  const index = rj("sw:clans:index");
  const byPlayer = index?.byPlayer ?? {};
  const aliv = ai3();
      for (const playerId of Object.keys(byPlayer)) {
    if (!ec.has(playerId)) repo(round, "клан держит игрока, которого не было в ростере", playerId);
  }
  if (Object.keys(byPlayer).length > ec.size + 2) repo(round, "byPlayer раздут", `${Object.keys(byPlayer).length} против ${ec.size} id`);
      const wallets = rj("sw:eco:meta") ?? {};
  const know = ec;
  for (const id of Object.keys(wallets)) {
    if (!know.has(id)) repo(round, "в кошельках id, которого нет в ростере", id);
  }
  if (Object.keys(wallets).length > ec.size + 2) repo(round, "кошельков больше, чем игроков", `${Object.keys(wallets).length} против ${ec.size} id`);
  const cach2 = prob.hud?.hudProbe?.() ?? {};
  for (const playerId of Object.keys(byPlayer)) {
    if (aliv.has(playerId)) continue;
    if ((cach2.lastText ?? []).some(([id]) => id === playerId)) repo(round, "hud держит строку ушедшего", playerId);
  }
  return `привязок ${Object.keys(byPlayer).length}, кошельков ${Object.keys(wallets).length}`;
});

const ai3 = () => new Set([...mc.state.players.map((player) => player.id), ...rost.filter((row) => !row.left).map((row) => row.id)]);
const lr3 = () => rost.filter((row) => !row.left && mc.state.players.includes(row.player));
const ss2 = () => ({
  wallets: rj("sw:eco:meta") ?? {},
  blueprint: prob.spawnBuild?.spawnBlueprintSize?.(),
  intervals: mc.state.intervals.length,
  ledger: rj("sw:eco:ledger") ?? {},
});

const prob = globalThis.__swipecraftProbe ?? {};
sr5(pc3);
sett(20);
let rn = 0;
const stat3 = new Map();
const reac = { acScore: 0, quarryClaims: 0, totemRows: 0, marketListings: 0, cases: 0, ranksIssued: 0 };
const an2 = new Map();
const startedAt = process.hrtime.bigint();

for (let round = 1; round <= roun; round += 1) {
  rn = round;
  fir = 0;
  for (const row of rost) row.forms = 0;
  const befo = ss2();
  const wb = befo.wallets;
  const acto = Math.max(2, Math.round(lr3().length * (0.4 + rng() * 0.5)));
  const chos = [...rost].sort(() => rng() - 0.5).slice(0, acto);
  for (const row of chos) {
    if (row.left) continue;
    const name = pick(ab3);
    stat3.set(name, (stat3.get(name) ?? 0) + 1);
    try {
      await acti[name]?.(row);
      await drai();
    } catch (error) {
      repo(round, "действие упало", `${name} ${row.name}: ${String(error?.stack ?? error).slice(0, 200)}`);
    }
    if (chan2(0.5)) sett(betw(1, 5));
  }
  sett(betw(6, 24));
  fa3();
  sett(6);
  const wa = ss2().wallets;
  for (const key of Object.keys(wa)) {
    if (JSON.stringify(wb[key]) !== JSON.stringify(wa[key])) cba.add(key);
  }
  const wallets = wa;
  const ledger = rj("sw:eco:ledger") ?? {};
  for (const { name, fn } of audi) {
    try {
      const detail = fn(round, wallets, ledger);
      an2.set(name, String(detail ?? ""));
      if (verb2) log(`  r${round} ${name}: ${detail ?? ""}`);
    } catch (error) {
      repo(round, "аудит упал", `${name}: ${String(error?.message ?? error).slice(0, 160)}`);
    }
  }
}

const elap = Number(process.hrtime.bigint() - startedAt) / 1e6;
log(`\nsoak: сид ${SEED}, игроков ${rost.length}, раундов ${roun}, форм сыграно ${ui.shown.length}, ${Math.round(elap)} мс`);
log("действия: " + [...stat3.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => `${name} ${count}`).join(", "));
log(`инвариантов: ${audi.length}, log.error ${erro.length}, warn ${warn3.length}`);
if (erro.length > 0) {
  log("\nОШИБКИ ЛОГА:");
  for (const line of [...new Set(erro)].slice(0, 25)) log(`  · ${line}`);
}
const bk2 = new Map();
for (const find3 of find2) bk2.set(find3.kind, (bk2.get(find3.kind) ?? 0) + 1);
if (find2.length > 0) {
  log(`\nНАРУШЕНИЙ: ${find2.length} (уникальных видов: ${bk2.size})`);
  for (const [kind, count] of [...bk2.entries()].sort((a, b) => b[1] - a[1])) {
    log(`\n✗ ${kind} — ×${count}`);
    for (const find3 of find2.filter((row) => row.kind === kind).slice(0, 4)) {
      log(`    r${find3.round}: ${find3.detail.slice(0, 240)}`);
    }
  }
} else {
  log("\nнарушений инвариантов не найдено");
}
const wk = new Map();
for (const line of warn3) {
  const key = line.replace(/^\[[^\]]+\]/, "").slice(0, 70);
  wk.set(key, (wk.get(key) ?? 0) + 1);
}
const nr = Object.entries(reac).filter(([, count]) => count === 0).map(([name]) => name);
if (nr.length > 0) {
  log(`\nпути, до состояния которых soak не дошёл (аудиты по ним молчат): ${nr.join(", ")}`);
}
const empt = [...an2.entries()].filter(([, detail]) => /^нет |^0$|не найдено|\b0 записей$/.test(detail));
if (empt.length > 0) {
  log(`\nаудиты без данных (проверить, что они не вакуумные):`);
  for (const [name, detail] of empt) log(`  · ${name} → ${detail}`);
}
log(`\nwarn по видам: ${[...wk.entries()].map(([key, count]) => `${count}× ${key}`).join(" | ").slice(0, 600)}`);
process.exitCode = find2.length > 0 || erro.length > 0 ? 1 : 0;
