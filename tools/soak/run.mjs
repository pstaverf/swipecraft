import * as mc from "../stability/mock-server.mjs";
import { ui } from "../stability/mock-ui.mjs";

const SEED = Number(process.env.SOAK_SEED ?? 20261113);
const plr = Number(process.env.SOAK_PLAYERS ?? 14);
const roun = Number(process.env.SOAK_ROUNDS ?? 140);
const verb = Boolean(process.env.SOAK_VERBOSE);
const log = console.log.bind(console);

const mulberry32 = (a) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rng = mulberry32(SEED);
const rand = (n) => Math.floor(rng() * Math.max(1, n));
const pick = (rows) => rows[rand(rows.length)];
const chnc = (p) => rng() < p;
const betw = (min, max) => min + rand(max - min + 1);

const erro = [];
const wrns = [];
console.log = (line) => {
  if (typeof line === "string" && line.includes("][error]")) erro.push(line);
  if (typeof line === "string" && line.includes("][warn]")) wrns.push(line);
  if (verb) log(line);
};
console.error = (line) => {
  erro.push(String(line));
  if (verb) log("[stderr]", line);
};
console.warn = (line) => {
  wrns.push(String(line));
  if (verb) log("[warn]", line);
};

const fndn = [];
const seen = new Set();
const report = (round, kind, detail) => {
  const id = `${kind}::${String(detail).slice(0, 160)}`;
  if (seen.has(id)) return;
  seen.add(id);
  fndn.push({ round, kind, detail: String(detail) });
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

const nam2 = [
  "Alice", "Bob", "Carl", "Dora", "Eve", "Finn", "Gus", "Hana", "Igor", "Jade",
  "Kira", "Lars", "Mira", "Nils", "Ola", "Piet", "Rosa", "Sven", "Tara", "Ulf",
  "Vera", "Wes", "Xena", "Yuri", "Zoe", "Ada", "Bram", "Cleo", "Devi", "Enzo",
];
const dmn = "Admin";

const runc = (name, player, ...args) => {
  const entry = commands.get(name);
  if (!entry) return undefined;
  try {
    const value = entry.handler({ sourceType: "Entity", sourceEntity: player }, ...args);
            const message = typeof value === "string" ? value : String(value?.message ?? "");
    if (message.length >= 900) {
      report(rn, "ответ команды упёрся в лимит сообщения", `${name} ${args.join(" ")}: ${message.length} символов`);
    }
    if (value && typeof value.then === "function") {
            void value.then(
        () => undefined,
        (error) => erro.push(`[unhandled] ${name}: ${String(error?.message ?? error)}`),
      );
    }
    return value;
  } catch (error) {
    report(rn, "исключение команды", `${name} ${args.join(" ")} → ${String(error?.message ?? error)}`);
    return undefined;
  }
};
const sett = (ticks = 6) => mc.tickTimes(ticks);
const drain = async (times = 3) => {
  for (let index = 0; index < times; index += 1) await new Promise((resolve) => setImmediate(resolve));
};
const withAnswers = async (values, fn) => {
  const policy = ui.policy;
  ui.policy = undefined;
  ui.answers.length = 0;
  ui.answers.push(...values);
  try {
    const result = await fn();
    await drain();
    return result;
  } finally {
    ui.answers.length = 0;
    ui.policy = policy;
  }
};
const fa2 = () => runc("sw:meta", admin, "flush");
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

const admin = mc.state.players.find((row) => row.name === dmn) ?? mc.makePlayer("p-admin", dmn, { x: 0, y: 71, z: 0 });
admin.addTag("admin");

const roster = [];
const spwn = (count) => {
  for (let index = 0; index < count; index += 1) {
    const name = nam2[index % nam2.length];
    const id = `p-s${index}`;
    const nsd = index % 3 !== 0;
    const location = nsd
      ? { x: betw(-14, 14) + 0.5, y: 81, z: betw(-14, 14) + 0.5 }
      : { x: betw(40, 120) + 0.5, y: 71, z: betw(-120, -40) + 0.5 };
    everCreated.add(id);
    const player = mc.makePlayer(id, name, location);
    if (index % 5 === 0) player.addTag("admin");
    const isAdmin = index % 5 === 0;
    player.clientSystemInfo.locale = index % 2 === 0 ? "ru_RU" : "en_US";
    roster.push({ player, id, name, forms: 0, minted: 0, quarantine: 0, left: false, admin: isAdmin });
  }
};
const byId = (id) => roster.find((row) => row.id === id);
const everCreated = new Set(["p-admin"]);

const DEEP_LABELS = [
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
const mv = (con4) => {
  if (!con4) return "";
  if (con4.type === "dropdown") return chnc(0.1) ? con4.options.length + 2 : rand(Math.max(1, con4.options.length));
  if (con4.type === "slider") return String(betw(Number(con4.min ?? 0), Number(con4.max ?? 10)));
  if (con4.type === "toggle") return chnc(0.5);
  return chnc(0.45) ? pick(host) : chnc(0.5) ? String(betw(0, 3000)) : pick(nam2);
};

let fir = 0;
ui.policy = (record) => {
  fir += 1;
  const row = roster.find((entry) => entry.player.name === record.player);
  if (!row || fir > 90 || row.forms > 4 || chnc(0.14)) return "cancel";
  row.forms += 1;
  if (record.kind === "message") return chnc(0.5) ? 0 : 1;
  if (record.kind === "modal") return record.controls.map((con4) => mv(con4));
  const labe = record.buttons ?? [];
  if (labe.length === 0) return "cancel";
  if (chnc(0.55)) {
    const want = labe.findIndex((label) => DEEP_LABELS.some((part) => label.includes(part)));
    if (want >= 0) return want;
  }
  return rand(labe.length);
};

const CMD_ARGS = {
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
const llc = Object.keys(CMD_ARGS);

const actions = {
  menu: async (row) => {
    row.player.sendMessage("/sw:menu");
    await runc("sw:menu", row.player);
    for (let depth = 0; depth < 3; depth += 1) await drain();
  },
  commands: async (row) => {
    const name = pick(llc);
    const args = pick(CMD_ARGS[name] ?? [[]]);
    await runc(name, row.player, ...args);
  },
  adminCommands: async (row) => {
        if (!row.admin) {
      const fingerprint = JSON.stringify(rj("sw:eco:cfg") ?? {}) + JSON.stringify(rj("sw:ac:cfg") ?? {});
      await runc("sw:meta", row.player, "set", "mintPerKey", "0");
      await runc("sw:meta", row.player, "set", "ranksEnabled", "false");
      await runc("sw:ac", row.player, "param", "threshold", "999");
      sett(2);
      if (JSON.stringify(rj("sw:eco:cfg") ?? {}) + JSON.stringify(rj("sw:ac:cfg") ?? {}) !== fingerprint) {
        report(rn, "не-админ изменил конфиг", `${row.name}: ${fingerprint.slice(0, 80)}`);
      }
      return;
    }
    const path = pick(["queueEnabled", "donorTrailsEnabled", "quarryEnabled", "totemsEnabled", "spawnProtectEnabled", "ranksEnabled", "hudBarEnabled", "hudSidebarEnabled", "mintPerKey", "casePrice", "sellMultiplier", "transferTaxPercent"]);
    const value = pick(["0", "1", "true", "false", "-5", "999999", "abc", ""]);
    await runc("sw:meta", row.player, "set", path, value);
  },
  breakSpawn: async (row) => {
    const spot = { x: betw(-6, 6), y: 79, z: betw(-6, 6) };
    const result = mc.breakBlock(row.player, spot);
    if (isProtectOn() && !result.cancelled && !nrbl(row.player)) {
      report(rn, "защита спавна пропускает ломку", `${row.name} сломал ${spot.x},${spot.y},${spot.z} (отмена=${result.cancelled})`);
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
    const at = chnc(0.6) ? { x: betw(-10, 10), y: 79, z: betw(-10, 10) } : { x: betw(60, 160), y: 70, z: betw(-160, -60) };
    const result = mc.explode(at, { source: row.player });
    if (isProtectOn()) {
      const leak = result.destroyed.filter((cell) => il(cell));
      if (leak.length > 0) report(rn, "взрыв снёс клетки на спавне", `${leak.length} шт, источник ${row.name}`);
    }
  },
  buckets: async (row) => {
    for (const item of ["minecraft:water_bucket", "minecraft:lava_bucket", "minecraft:bucket", "minecraft:flint_and_steel"]) {
      mc.useItem(row.player, new mc.ItemStack(item, 1));
    }
  },
  fight: async (row) => {
    const othe = pick(roster);
    if (!othe || othe === row) return;
    mc.fire("before", "entityHurt", { hurtEntity: othe.player, damageSource: { cause: "entityAttack", damagingEntity: row.player }, damage: betw(1, 40), cancel: false });
    mc.fire("after", "entityHurt", { hurtEntity: othe.player, damageSource: { cause: "entityAttack", damagingEntity: row.player }, damage: betw(1, 40) });
    if (chnc(0.4)) mc.fire("after", "entityHitEntity", { damagingEntity: row.player, hurtEntity: othe.player, damage: 7 });
  },
  die: async (row) => {
    mc.fire("after", "entityDie", { deadEntity: row.player, damageSource: { cause: pick(["fall", "lava", "entityAttack", "void", "drowning"]) } });
    row.player.teleport({ x: 0.5, y: 81, z: 0.5 });
    mc.fire("after", "playerSpawn", { player: row.player, initialSpawn: false });
  },
  churn: async (row) => {
    if (roster.length <= 6) return;
    if (row.quarantine > 0) {
      row.quarantine -= 1;
      return;
    }
    if (chnc(0.5)) {
      mc.removePlayer(row.player);
      row.left = true;
      row.quarantine = 1;
      return;
    }
    if (row.left) {
      row.left = false;
      const revi = mc.makePlayer(row.id, row.name, row.player.location);
      if (roster[0] === row) revi.addTag("admin");
      row.player = revi;
    }
  },
  move: async (row) => {
    const target = chnc(0.45) ? { x: betw(-20, 20) + 0.5, y: 81, z: betw(-20, 20) + 0.5 } : { x: betw(-250, 250) + 0.5, y: betw(64, 90), z: betw(-250, 250) + 0.5 };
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
    await withAnswers(
      [
        (form) => prss(form, "Мета"),
        (form) => prss(form, "Экономика"),
        (form) => prss(form, "Начислить"),
        (form) => fill(form, [row.name, true, amount, "soak-fund"]),
      ],
      () => runc("sw:admin", admin),
    );
    row.minted += Number(amount) || 0;
  },
  timeWarp: async () => {
    mc.advance(betw(1, 30) * 60_000);
    if (chnc(0.35)) mc.advance(24 * 60 * 60_000);
    if (chnc(0.3)) mc.world.setTimeOfDay(betw(0, 23_000));
  },
  restart: async () => {
    fa2();
    sett(4);
    const before = snap();
    mc.fire("after", "worldLoad", {});
    sett(40);
    const after = snap();
    for (const key of Object.keys(before.wallets)) {
      const left = JSON.stringify(before.wallets[key] ?? null);
      const righ = JSON.stringify(after.wallets[key] ?? null);
      if (left !== righ && !cba.has(key)) {
        report(rn, "рестарт не пережил round-trip", `${key}: ${left?.slice(0, 90)} → ${righ?.slice(0, 90)}`);
      }
    }
    const lb = JSON.stringify(before.blueprint);
    const rb = JSON.stringify(after.blueprint);
    if (lb !== rb) report(rn, "blueprint спавна изменился после рестарта", `${lb} → ${rb}`);
    if (after.intervals < before.intervals) report(rn, "после повторного worldLoad таймеров меньше", `${before.intervals} → ${after.intervals}`);
    iar.push(after.intervals);
  },
  toggles: async () => {
    for (const path of ["spawnProtectEnabled", "ranksEnabled", "hudBarEnabled", "hudSidebarEnabled", "quarryEnabled", "totemsEnabled"]) {
      if (!chnc(0.45)) continue;
      await runc("sw:meta", admin, "set", path, pick(["true", "false"]));
    }
    sett(4);
  },
};
const walletOf = (id) => {
  const row = roster.find((entry) => entry.id === id);
  const live = row && !row.left ? probe.economy?.metaOf?.(row.player) : undefined;
  return live ?? (rj("sw:eco:meta") ?? {})[id] ?? {};
};
const pric = (label) => Number(String(label).match(/([\d ]+)\s*₡/)?.[1]?.replace(/\s/g, "") ?? 0);

const validModal = (form) =>
  (form.controls ?? []).map((con4) => {
    if (!con4) return "";
    if (con4.type === "dropdown") return 0;
    if (con4.type === "slider") return Number(con4.max ?? 1);
    if (con4.type === "toggle") return true;
    return "";
  });

const walkMenu = async (row, labe) => {
  const before = ui.shown.length;
  let stpn = 0;
  const previous = ui.policy;
          ui.policy = (record) => {
    if (record.player !== row.player.name) return previous ? previous(record) : "cancel";
    if (record.kind === "message") return 0;
    if (record.kind === "modal") return validModal(record);
    const label = labe[stpn];
    stpn += 1;
    if (label === undefined) return "cancel";
                const parts = Array.isArray(label) ? label : [label];
    const index = (record.buttons ?? []).findIndex((text) => parts.some((part) => text.includes(part)));
    return index < 0 ? "cancel" : index;
  };
  try {
    await runc("sw:menu", row.player);
    await drain();
    await sett(betw(4, 14));
    await drain();
  } finally {
    ui.policy = previous;
  }
  return ui.shown.slice(before);
};

actions.caseRush = async (row) => {
  const CASE = ["Базовый", "Basic"];
  const matc = (text, parts) => parts.some((part) => String(text ?? "").includes(part));
  const scre = await walkMenu(row, [["Кейсы", "Cases"], CASE]);
  const cssc = scre.find((record) => (record.buttons ?? []).some((label) => matc(label, CASE)));
  if (!cssc) return;
  const price = pric((cssc.buttons ?? []).find((text) => matc(text, CASE)));
      if (price > 0 && Number(walletOf(row.id).coins ?? 0) < price + 500) await actions.mint(row);
  const was = walletOf(row.id);
  const wasp = Number(probe.economy?.metaOf?.(row.player)?.casePulls ?? 0);
    await walkMenu(row, [["Кейсы", "Cases"], CASE, ["Открыть за монеты", "Open with coins"]]);
  const now = walletOf(row.id);
  const nowp = Number(probe.economy?.metaOf?.(row.player)?.casePulls ?? 0);
  if (nowp > wasp) reached.cases = Math.max(reached.cases, nowp);
  if (price > 0 && Number(was.coins ?? 0) >= price && nowp === wasp) {
            report(rn, "пуск кейса не дошёл до состояния", `${row.id}: списано ${Number(was.coins ?? 0) - Number(now.coins ?? 0)}, круток ${wasp} → ${nowp}`);
  }
  const spent = Number(was.coins ?? 0) - Number(now.coins ?? 0);
  const ku = Number(was.caseKeys ?? 0) - Number(now.caseKeys ?? 0);
  if (spent < 0 || ku < 0) report(rn, "кейс начислил монеты/ключи при открытии", `${row.name}: ${spent} / ${ku}`);
  if (spent > 0 && ku > 0) report(rn, "кейс взял и монеты, и ключ", `${row.name}: ${spent} ₡ + ${ku} ключ(ей)`);
        if (spent > 0 && price > 0 && spent > price) {
    report(rn, "кейс списал больше объявленной цены", `${row.name}: списано ${spent}, на кнопке ${price}`);
  }
  if (spent > 0 && price > 0 && spent < price && !probe.quarry?.findQuarry?.(row.id)) {
    report(rn, "кейс списал меньше объявленной цены", `${row.name}: списано ${spent}, на кнопке ${price}`);
  }
  if (Number(now.caseKeys ?? 0) < 0) report(rn, "отрицательные ключи", `${row.name}: ${now.caseKeys}`);
};

actions.shopBuy = async (row) => {
  const scre = await walkMenu(row, [["Косметика", "Cosmetics"]]);
  const shop = scre.at(-1);
  const label = (shop?.buttons ?? []).find((text) => /₡/.test(text) && !text.includes("Крутить"));
  if (!label) return;
  const price = pric(label);
  const part = label.split("·")[0].trim();
  const was = walletOf(row.id);
  const con3 = ui.answers.length;
  await walkMenu(row, [["Косметика", "Cosmetics"], part, ["Да", "Yes", "Куплю", "Buy"]]);
  void con3;
  const now = walletOf(row.id);
  const cosmetics = now.cosmetics ?? {};
  const owned = Array.isArray(cosmetics.owned) ? cosmetics.owned : [];
  const equipped = cosmetics.equipped ?? {};
  void 0;
  const spent = Number(was.coins ?? 0) - Number(now.coins ?? 0);
  if (spent < 0) report(rn, "покупка косметики начислила монеты", `${row.name}: +${-spent}`);
  if (spent > 0 && owned.length === 0) report(rn, "монеты списаны, а косметики нет", `${row.name}: ${spent} ₡, owned пуст`);
  if (spent > price + 1) report(rn, "косметика дороже объявленного", `${row.name}: ${spent} > ${price}`);
  for (const slot of ["prefix", "suffix", "trail", "join"]) {
    const value = equipped[slot] ?? now[`equipped${slot[0].toUpperCase()}${slot.slice(1)}`];
    if (typeof value === "string" && value.length > 0 && !owned.includes(value) && value !== "none") {
      report(rn, "экипирован непрокупленный предмет", `${row.name}: ${slot}=${value}, owned ${owned.join(",") || "∅"}`);
    }
  }
};

actions.questTwice = async (row) => {
  const scre = await walkMenu(row, ["Квесты"]);
  const button = (scre.at(-1)?.buttons ?? []).find((text) => /Забрать/.test(text));
  if (!button) return;
  await walkMenu(row, ["Квесты", "Забрать"]);
  const betw = Number(walletOf(row.id).coins ?? 0);
  await walkMenu(row, ["Квесты", "Забрать"]);
  const after = Number(walletOf(row.id).coins ?? 0);
  if (after > betw) {
    report(rn, "ежедневная награда выдана дважды за сутки", `${row.name}: +${after - betw} ₡ со второго нажатия`);
  }
};

actions.marketSell = async (row) => {
  const container = row.player.getComponent("minecraft:inventory").container;
  container.setItem(0, new mc.ItemStack("minecraft:diamond", betw(1, 5)));
  await withAnswers([(form) => prss(form, "Продержать")], () => runc("sw:eco", row.player));
  await sett(4);
  await walkMenu(row, ["Рынок", "Выставить"]);
  const lis2 = rj("sw:market");
  const rows = Array.isArray(lis2?.rows ?? lis2) ? (lis2.rows ?? lis2) : [];
  reached.marketListings = Math.max(reached.marketListings, rows.length);
  if (rows.length > 400) report(rn, "рынок не ограничен", `${rows.length} лотов`);
  const ids = new Set();
  for (const entry of rows) {
    const id = entry?.id ?? entry?.key;
    if (id === undefined) continue;
    if (ids.has(id)) report(rn, "дубликат id лота", String(id));
    ids.add(id);
    if (Number(entry?.price ?? 0) < 0 || !Number.isFinite(Number(entry?.price))) {
      report(rn, "некорректная цена лота", JSON.stringify(entry).slice(0, 120));
    }
  }
};

actions.acBurst = async (row) => {
      const base = { x: betw(120, 180), y: 64, z: betw(-180, -120) };
  row.player.teleport({ x: base.x + 0.5, y: base.y + 1, z: base.z + 0.5 });
  for (let index = 0; index < 25; index += 1) {
    mc.breakBlock(row.player, base);
  }
  {
            const acOn = probe.anticheat?.getAcConfig?.().enabled !== false;
            const score = Number(probe.anticheat?.playerScore?.(row.id) ?? 0);
    const grac = Number(probe.anticheat?.graceLeftMs?.(row.id) ?? 0);
    if (acOn && grac === 0) {
      reached.acScore = Math.max(reached.acScore, 1);
      if (!(score > 0)) report(rn, "античит не отреагировал на 25 ломаний в одной клетке", `${row.id}: score ${score}`);
      if (score > 100) report(rn, "скоринг выше 100 сразу после всплеска", `${row.id}: ${score}`);
    }
  }
  for (let index = 0; index < 18; index += 1) {
    mc.placeBlock(row.player, { x: base.x, y: base.y + 1 + index, z: base.z }, "minecraft:cobblestone");
  }
  for (let index = 0; index < 8; index += 1) {
    row.player.teleport({ x: base.x + index * 40, y: 64, z: base.z - index * 40 });
    mc.fire("after", "playerSpawn", { player: row.player, initialSpawn: false });
  }
  const othe = pick(roster);
  if (othe && othe !== row) {
    for (let index = 0; index < 15; index += 1) {
      mc.fire("before", "entityHurt", { hurtEntity: othe.player, damageSource: { cause: "entityAttack", damagingEntity: row.player }, damage: 2, cancel: false });
      mc.fire("after", "entityHurt", { hurtEntity: othe.player, damageSource: { cause: "entityAttack", damagingEntity: row.player }, damage: 2 });
    }
  }
  sett(2);
};

actions.totemForge = async (row) => {
  const container = row.player.getComponent("minecraft:inventory").container;
  container.setItem(row.player.selectedSlotIndex ?? 0, new mc.ItemStack("minecraft:totem_of_undying", 1));
  container.addItem(new mc.ItemStack("minecraft:emerald", 24));
  if (Number(walletOf(row.id).coins ?? 0) < 30000) await actions.mint(row);
  await walkMenu(row, [["тотемы", "totems"], ["Провести обряд", "Perform", "Ritual"], ["шёпот", "whisper"], ["Подтвердить", "Confirm"]]);
  await walkMenu(row, [["тотемы", "totems"], ["Как это работает", "How it works"]]);
  sett(6);
};

actions.quarryRush = async (row) => {
  if (Number(walletOf(row.id).coins ?? 0) < 6000) await actions.mint(row);
        const deep = chnc(0.7);
  row.player.teleport({
    x: betw(90, 200) + 0.5,
    y: deep ? 63 : 71,
    z: betw(-200, -90) + 0.5,
  });
  await sett(2);
  await walkMenu(row, [["Авто-шахта", "quarry"], ["Запустить", "Launch"], ["Подтверд", "Confirm"]]);
  await runc("sw:quarry", row.player, "start");
  sett(betw(20, 60));
  await runc("sw:quarry", row.player, "collect");
  await runc("sw:quarry", row.player, "status");
  if (chnc(0.2)) await runc("sw:quarry", row.player, "close");
};

actions.rankRoll = async (row) => {
        const price = 2400;
  if (Number(walletOf(row.id).coins ?? 0) < price * 6) await actions.mint(row);
  const snps = () => {
    const meta = probe.economy?.metaOf?.(row.player);
    const owned = Array.isArray(meta?.rankOwned) ? meta.rankOwned.slice() : [];
    return { coins: Number(meta?.coins ?? 0), owned };
  };
  const ranksOn = probe.economy?.getTunables?.().ranksEnabled !== false;
      const funded = Number(probe.economy?.metaOf?.(row.player)?.coins ?? 0) >= price * 5;
  const was = snps();
  await walkMenu(row, [["Ранги", "Ranks"], "×5"]);
  const now = snps();
  if (ranksOn) {
    reached.ranksIssued = Math.max(reached.ranksIssued, now.owned.length);
            const spent = was.coins - now.coins;
    if (spent > price * 5) report(rn, "кейс рангов списал больше объявленной цены", `${row.id}: ${spent} > ${price * 5}`);
    if (now.owned.length > was.owned.length + 5) {
      report(rn, "рангов выдано больше, чем было круток", `${row.id}: ${was.owned.length} → ${now.owned.length} за 5 круток`);
    }
            const gotRanks = now.owned.length > was.owned.length;
    if (funded && spent === 0 && !gotRanks) {
      report(rn, "крутка кейса рангов не дошла до состояния", `${row.id}: списано ${spent}, рангов ${was.owned.length} → ${now.owned.length}`);
    }
  }
  await walkMenu(row, [["Ранги", "Ranks"], "×1"]);
  await runc("sw:rank", row.player, "top");
};

actions.massJoin = async () => {
    const before = mc.state.players.length;
  const extr = [];
  for (let index = 0; index < 6; index += 1) {
    const id = `p-x${rn}-${index}`;
    everCreated.add(id);
    extr.push(mc.makePlayer(id, `T_${rn}_${index}`, { x: betw(-30, 30) + 0.5, y: 81, z: betw(-30, 30) + 0.5 }));
  }
  sett(betw(10, 40));
  for (const player of extr) {
    mc.fire("after", "playerSpawn", { player, initialSpawn: false });
    mc.removePlayer(player);
  }
  sett(betw(6, 20));
  if (mc.state.players.length !== before) {
    report(rn, "после волны входов/выходов счётчик игроков разошёлся", `${before} → ${mc.state.players.length}`);
  }
};

const WEIGHTS = [
  ["menu", 12], ["commands", 11], ["caseRush", 8], ["shopBuy", 7], ["questTwice", 6],
  ["acBurst", 6], ["totemForge", 5], ["quarryRush", 5], ["massJoin", 3], ["rankRoll", 5],
  ["marketSell", 5], ["breakSpawn", 8], ["placeSpawn", 7], ["digWild", 6],
  ["blast", 4], ["buckets", 4], ["fight", 6], ["die", 4], ["churn", 6], ["move", 8],
  ["interact", 4], ["pickup", 5], ["mint", 6], ["timeWarp", 7], ["restart", 2],
  ["toggles", 4], ["adminCommands", 4],
];
const ctn = WEIGHTS.flatMap(([name, weight]) => Array.from({ length: weight }, () => name));

const prss = (form, part) => {
  const index = (form.buttons ?? []).findIndex((label) => label.includes(part));
  return index < 0 ? "cancel" : index;
};
const fill = (form, values) =>
  values.map((value, index) => {
    const con4 = (form.controls ?? [])[index];
    if (!con4) return value;
    if (con4.type === "dropdown" && typeof value === "string") {
      const posi = (con4.options ?? []).findIndex((opti) => opti.includes(value));
      return posi < 0 ? "cancel" : posi;
    }
    return value;
  });
const nrbl = () => false;
const il = (cell) => {
  const dx = cell.x + 0.5 - 0;
  const dz = cell.z + 0.5 - 0;
  return Math.hypot(dx, dz) <= 24;
};
const isProtectOn = () => (probe.spawn?.spawnProtectActive ? probe.spawn.spawnProtectActive() : rj("sw:eco:cfg")?.spawnProtectEnabled !== false);
const cba = new Set();
const iar = [];

const KNOWN_WALLET_FIELDS = new Set([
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
const LIFESTEAL_MIN_HEARTS = Number(process.env.SOAK_HEARTS_MIN ?? -3);
const lmh = Number(process.env.SOAK_HEARTS_MAX ?? 6);

const dts = [];
const audit = (name, fn) => dts.push({ name, fn });

let formCursor = 0;
const ft2 = (record) => [
  String(record.title ?? ""),
  String(record.body ?? ""),
  ...(record.buttons ?? []).map((label) => String(label)),
  ...(record.controls ?? []).map((con4) => {
    const options = Array.isArray(con4.options) ? con4.options.join(" ") : "";
    return `${String(con4.label ?? "")} ${String(con4.placeholder ?? "")} ${options}`;
  }),
];

audit("деньги: целые, неотрицательные, без NaN", (round, wallets) => {
  let sum = 0;
  for (const [id, wallet] of Object.entries(wallets)) {
    for (const fiel of ["coins", "lockedCoins", "caseKeys", "pity", "hearts", "streak", "streakBest", "pvpKills", "pvpDeaths", "dailyStreak"]) {
      const value = wallet?.[fiel];
      if (value === undefined) continue;
      if (!ini(value)) {
        report(round, "нечисловое поле кошелька", `${id}.${fiel} = ${JSON.stringify(value)}`);
        continue;
      }
                  const floor = fiel === "hearts" ? LIFESTEAL_MIN_HEARTS : 0;
      if (value < floor) report(round, "поле кошелька ниже дна", `${id}.${fiel} = ${value} (дно ${floor})`);
      if (fiel === "hearts" && value > lmh) report(round, "hearts выше потолка", `${id}: ${value} > ${lmh}`);
    }
    sum += Number(wallet?.coins ?? 0) + Number(wallet?.lockedCoins ?? 0);
  }
  return `Σ монет ${sum}`;
});

const mnsm = (wallets, ledger) => {
  let sum = 0;
  for (const wallet of Object.values(wallets)) sum += Number(wallet?.coins ?? 0) + Number(wallet?.lockedCoins ?? 0);
  for (const account of Object.values(ledger?.accounts ?? {})) sum += Number(account?.coins ?? 0);
  return sum;
};

audit("эмиссия: деньги в системе = minted - burned (ни печати, ни испарения)", (round, wallets, ledger) => {
  const circ = Number(ledger?.minted ?? 0) - Number(ledger?.burned ?? 0);
  const sum = mnsm(wallets, ledger);
  const drif = sum - circ;
  if (Math.abs(drif) > 2) {
    report(round, drif > 0 ? "монеты появились из ниоткуда" : "монеты исчезли", `в кошельках и счетах ${sum}, minted-burned ${circ}, расхождение ${drif}`);
  }
  em = sum;
  if (Number(ledger?.burned ?? 0) < 0) report(round, "отрицательный burn", JSON.stringify(ledger));
  if (Number(ledger?.minted ?? 0) < 0) report(round, "отрицательный mint", JSON.stringify(ledger));
  return `circulation ${circ}, расхождение ${drif}`;
});
let em = 0;

audit("кэш-лимит баланса: maxBalance не пробит и не съедает монеты", (round, wallets) => {
  const maxBalance = Number(rj("sw:eco:cfg")?.maxBalance ?? 0) || 1_000_000_000;
  for (const [id, wallet] of Object.entries(wallets)) {
    const coins = Number(wallet?.coins ?? 0);
    if (coins > maxBalance) report(round, "баланс выше maxBalance", `${id}: ${coins} > ${maxBalance}`);
    if (coins === maxBalance && Number(wallet?.mintToday ?? 0) > 0) {
      report(round, "начисление на купол: монеты могли исчезнуть", `${id}: ${coins}`);
    }
  }
  return `maxBalance ${maxBalance}`;
});

audit("клог транзакций: журнал не расходится с ledger", (round, wallets, ledger) => {
  const tx = rj("sw:eco:tx");
  const rows = Array.isArray(tx) ? tx : (tx?.rows ?? []);
  const count = Number(ledger?.txCount ?? 0);
  if (!Number.isFinite(count) || count < 0) report(round, "кривой txCount", String(ledger?.txCount));
  if (rows.length > 0 && count === 0) report(round, "журнал непустой, а txCount = 0", `${rows.length} против ${count}`);
  return `журнал ${rows.length}, ledger.txCount ${count}`;
});

audit("лимиты минта за сутки соблюдаются", (round, wallets, ledger) => {
  const cfg = rj("sw:eco:cfg") ?? {};
  const daym = Number(cfg.mintDayMaxPerPlayer ?? cfg.dayMaxPerPlayer ?? 0);
  if (!(daym > 0)) return "лимита нет";
  for (const [id, wallet] of Object.entries(wallets)) {
    if (Number(wallet?.mintToday ?? 0) > daym) {
      report(round, "лимит минта за сутки пробит", `${id}: ${wallet.mintToday} > ${daym}`);
    }
  }
  return `dayMax=${daym}`;
});

audit("профили: валидный JSON, известные поля, ак-скор в диапазоне", (round) => {
  let checked = 0;
  for (const row of lvrw()) {
    const raw = row.player.getDynamicProperty(`sw:p:${row.id}`);
    if (typeof raw !== "string") continue;
    let pro2;
    try {
      pro2 = JSON.parse(raw);
    } catch (error) {
      report(round, "профиль не парсится", `${row.id}: ${String(error?.message ?? error)} / ${raw.slice(0, 60)}`);
      continue;
    }
    checked += 1;
    for (const key of Object.keys(pro2)) {
      if (!kpf.has(key)) report(round, "неизвестное поле профиля", `${row.id}.${key}`);
    }
    const score = Number(pro2.acScore ?? 0);
    if (!Number.isFinite(score) || score < 0 || score > 100) report(round, "acScore вне 0..100", `${row.id}: ${pro2.acScore}`);
    if (Number(pro2.playToday ?? 0) > Number(pro2.playSeconds ?? 0) + 1) {
      report(round, "«за сегодня» больше «за всё время»", `${row.id}: ${pro2.playToday} > ${pro2.playSeconds}`);
    }
    if (!Number.isInteger(Number(pro2.playSeconds ?? 0)) || Number(pro2.playSeconds ?? 0) < 0) {
      report(round, "кривое playSeconds", `${row.id}: ${pro2.playSeconds}`);
    }
    if (typeof pro2.lang !== "string" || !["ru", "en"].includes(pro2.lang)) report(round, "неизвестный язык профиля", `${row.id}: ${pro2.lang}`);
  }
  return `${checked} профилей`;
});

audit("ранги: лучший = max(owned), owned уникальны и известны, префикс совпадает", (round) => {
  const ladd = probe.metaConfig?.RANKS ?? [];
  const bim = new Map(ladd.map((rank) => [rank.id, rank]));
  if (bim.size === 0) report(round, "аудит рангов стал бы вакуумным", "нет probe.metaConfig.RANKS");
  for (const row of lvrw()) {
    const view = probe.ranks?.rankProbe?.(row.player);
    if (!view) continue;
    const wallet = rj("sw:eco:meta")?.[row.id] ?? {};
    const owned = Array.isArray(wallet.rankOwned) ? wallet.rankOwned : [];
    if (owned.length !== new Set(owned).size) report(round, "дубли рангов в owned", `${row.id}: ${owned.join(",")}`);
    if (view.owned !== owned.length) report(round, "rankProbe и кошелёк разошлись", `${row.id}: ${view.owned} vs ${owned.length}`);
    for (const id of owned) {
      if (bim.size > 0 && !bim.has(id)) report(round, "неизвестный id ранга в owned", `${row.id}: ${id}`);
    }
    const bo = owned.reduce((best, id) => Math.max(best, Number(bim.get(id)?.order ?? 0)), 0);
    const owno = Number(bim.get(view.best)?.order ?? 0);
    if (bim.size > 0 && owno !== bo) {
      report(round, "лучший ранг не=max(owned)", `${row.id}: best=${view.best}(${owno}) из ${owned.join(",")}(max ${bo})`);
    }
    const tag = String(wallet.rankTag ?? "");
                const ranksOn = probe.economy?.getTunables?.().ranksEnabled !== false;
    if (ranksOn && owned.length > 0) probe.ranks?.syncRankTags?.();
    const sncd = String(probe.ranks?.rankProbe?.(row.player)?.tag ?? tag);
    if (ranksOn && owned.length > 0 && sncd.length === 0) {
      report(round, "есть ранги, но префикса нет даже после syncRankTags", `${row.id}: ${owned.join(",")}`);
    }
    if (String(row.player.nameTag ?? "").includes("undefined") || String(row.player.nameTag ?? "").includes("NaN")) {
      report(round, "мусор в nameTag", `${row.id}: ${row.player.nameTag}`);
    }
  }
  reached.ranksIssued = Math.max(reached.ranksIssued, lvrw().filter((row) => (probe.ranks?.rankProbe?.(row.player)?.owned ?? 0) > 0).length);
  return `${lvrw().length} игроков`;
});

audit("спавн: blueprint не разрастается, площадь сходится целиком, мусора нет", (round) => {
  const size = probe.spawnBuild?.spawnBlueprintSize?.();
  if (typeof size !== "number") return "нет probe";
  if (ebs !== undefined && size !== ebs) {
    report(round, "размер blueprint'а изменился в рантайме", `${ebs} → ${size} (дубли клеток = вечная «починка»)`);
  } else {
    ebs = size;
  }
          const statusBefore = probe.spawnBuild?.spawnStatus?.() ?? {};
  if (statusBefore.running) {
    for (let index = 0; index < 600 && probe.spawnBuild.spawnStatus().running; index += 1) probe.spawnBuild.spawnBuildTick();
  }
  probe.spawnBuild?.startSpawnBuild?.("soak", "repair", { sweep: true });
  for (let index = 0; index < 600 && probe.spawnBuild.spawnStatus().running; index += 1) probe.spawnBuild.spawnBuildTick();
  if (probe.spawnBuild?.spawnStatus?.().running) report(round, "полная починка не завершилась за 600 проходов", JSON.stringify(probe.spawnBuild.spawnStatus()));

  const blueprint = probe.spawnBuild?.spawnBlueprint?.() ?? [];
  const grou = mc.state.groundY;
  const worl = (cell) => {
    const key = `${cell.x}:${cell.y}:${cell.z}`;
    const override = mc.state.blockOverrides.get(key);
    if (override !== undefined) return override;
    return cell.y > grou ? "minecraft:air" : cell.y === grou ? "minecraft:grass" : "minecraft:stone";
  };
  const mism = [];
  for (const cell of blueprint) {
    if (worl(cell) !== cell.typeId) mism.push(`${cell.x},${cell.y},${cell.z}: ${worl(cell)} ≠ ${cell.typeId}`);
  }
  if (mism.length > 0) {
    report(round, "площадь спавна не совпала с blueprint после починки", `${mism.length} клеток: ${mism.slice(0, 4).join(" | ")}`);
  }
    const cells = new Set(blueprint.map((cell) => `${cell.x}:${cell.y}:${cell.z}`));
  const junk = [];
  for (const [key, value] of mc.state.blockOverrides) {
    const [x, , z] = key.split(":").map(Number);
    if (!il({ x, z })) continue;
    if (cells.has(key)) continue;
    if (value !== "minecraft:air") junk.push(`${key}=${value}`);
  }
  if (junk.length > 0) report(round, "на защищённой площади остались чужие блоки", `${junk.length}: ${junk.slice(0, 4).join(" ")}`);
  if (isProtectOn()) {
    const status = probe.spawn?.spawnProtectStatus?.() ?? {};
    if (status.enabled === false) report(round, "защита выключена, хотя тумблер включён", JSON.stringify(status).slice(0, 120));
  }
  return `${size} клеток, расхождений ${mism.length}, мусора ${junk.length}`;
});

audit("hud: длина строк, призраки ушедших, сайдбар", (round) => {
  const hud = probe.hud?.hudProbe?.();
  if (!hud) return "нет probe";
  const lv = aliv();
  const ghos = (hud.lastText ?? []).filter(([id]) => !lv.has(id) && id !== "admin");
  if (ghos.length > 0) report(round, "hud помнит ушедших игроков", ghos.map(([id]) => id).join(", "));
  if ((hud.manualOff ?? []).length > roster.length) report(round, "список «off» растёт без предела", `${hud.manualOff.length}`);
  const rows = mc.scoreboardLines("Sidebar");
  if (rows.length > 10) report(round, "в сайдбаре больше 10 строк", `${rows.length}`);
  for (const line of rows) {
    if (/undefined|NaN|\[object Object\]/.test(line)) report(round, "мусор в строке сайдбара", line);
    if (line.length > 40) report(round, "длинная строка сайдбара", `${line.length}: ${line}`);
  }
  const bars = mc.state.actionBars.slice(-240);
  for (const bar of bars) {
    const text = String(bar.value ?? "").replace(/§./g, "");
    if (!lv.has(roster.find((row) => row.player.name === bar.to)?.id ?? "")) continue;
    if (text.length > 191) report(round, "action bar длиннее 191 символа", `${bar.to}: ${text.length}`);
  }
  return `бар-записей ${hud.barWrites}, сайдбар ${rows.length} строк`;
});
let ebs;

audit("текст форм: подписи кнопок и тела без {плейсхолдеров} и сырых ключей", (round) => {
  const frsh = ui.shown.slice(formCursor);
  formCursor = ui.shown.length;
  if (ui.shown.length > 4000) ui.shown.splice(0, ui.shown.length - 2000);
  let checked = 0;
  for (const record of frsh) {
    for (const text of ft2(record)) {
      const plai = text.replace(/§./g, "");
      if (plai.length === 0) continue;
      checked += 1;
      const left = plai.match(/\{(\w+)\}/);
      if (left) report(round, "в форме неподставленный плейсхолдер", `${record.title} → {${left[1]}}`);
      if (/undefined|NaN|\[object Object\]/.test(plai)) report(round, "мусор в тексте формы", `${record.title}: ${plai.slice(0, 90)}`);
      const key = plai.match(/(?:^|[\s(])([a-z][a-z0-9]*\.[a-z][a-z0-9]*\.[a-z][a-z0-9]*)(?=$|[\s).,:])/);
      if (key) report(round, "в форме сырой ключ", `${record.title}: ${key[1]}`);
    }
  }
  return `${frsh.length} форм, ${checked} подписей`;
});

audit("текст: ни сырых ключей, ни undefined, ни непоставленных плейсхолдеров", (round) => {
  const frsh = [
    ...mc.state.chat.slice(chatCursor),
    ...mc.state.titles.slice(tc),
    ...mc.state.actionBars.slice(barc),
    ...mc.state.sentMessages.slice(sntc),
  ];
  chatCursor = mc.state.chat.length;
  tc = mc.state.titles.length;
  barc = mc.state.actionBars.length;
  sntc = mc.state.sentMessages.length;
  let checked = 0;
  for (const row of frsh) {
    const text = typeof row === "string" ? row : String(row?.value ?? row?.text ?? "");
    if (text.length === 0) continue;
    checked += 1;
    const plai = text.replace(/§./g, "");
    if (/undefined|NaN|\[object Object\]|null is|℉".*null/.test(plai)) report(round, "мусор в тексте игрока", plai.slice(0, 120));
    if (/\{[a-zA-Z_][a-zA-Z_0-9]*\}/.test(plai)) report(round, "неподставленный плейсхолдер", plai.slice(0, 120));
    if (/(^|[\s(])([a-z][a-z0-9]*\.[a-z][a-z0-9]*\.[a-z][a-z0-9]*)(?=$|[\s).,:])/ .test(plai)) {
      const key = plai.match(/([a-z][a-z0-9]*\.[a-z][a-z0-9]*\.[a-z][a-z0-9]*)/)[1];
      if (!/[.](?:js|ts|json|minecraft)$/.test(key) && !/^\d|^v\d/.test(key)) report(round, "в текст уехал сырой ключ", `${key} ← ${plai.slice(0, 100)}`);
    }
            if (plai.length > 900) {
      report(round, "сообщение длиннее 900 символов", `${row?.to ?? "всем"}: ${plai.length}: ${plai.slice(0, 60)}`);
    }
  }
  return `${checked} свежих строк`;
});
let chatCursor = 0;
let tc = 0;
let barc = 0;
let sntc = 0;

audit("хранилище: ключи, размер, битый JSON", (round) => {
  const ids = mc.world.getDynamicPropertyIds();
  const total = mc.world.getDynamicPropertyTotalByteCount();
  if (total > 4_000_000) report(round, "превышен бюджет динамических свойств", `${total} байт`);
  let broken = 0;
  for (const key of ids) {
    if (key.length > 32_767) report(round, "слишком длинный ключ DP", key.slice(0, 60));
    if (/^(sw:[a-z:]+):\d+$/.test(key)) {
      const count = mc.world.getDynamicProperty(`${key.replace(/:\d+$/, "")}:n`);
      if (typeof count === "number" && count <= 0) broken += 1;
    }
    const value = mc.world.getDynamicProperty(key);
    if (typeof value === "string" && (value === "undefined" || value === "null")) report(round, "в DP записана строка-мусор", key);
  }
  if (broken > 0) report(round, "chunk'и без счётчика", `${broken} ключей`);
  for (const row of lvrw()) {
    for (const key of [...(row.player._props?.keys() ?? [])]) {
      const value = row.player.getDynamicProperty(key);
      if (typeof value === "string" && value.length > 30_000) report(round, "профиль игрока близко к лимиту DP", `${row.id}.${key}: ${value.length}`);
    }
  }
  return `${ids.length} ключей, ${total} байт`;
});

audit("таймеры и память: ни дублей, ни growth", (round) => {
  const intervals = mc.state.intervals.length;
  if (bi === undefined) bi = intervals;
  if (intervals !== bi) {
    report(round, "после reload число интервалов изменилось", `${bi} → ${intervals} (двойная регистрация задач)`);
  }
  if (mc.state.timeouts.length > 200) report(round, "таймауты копятся", `${mc.state.timeouts.length}`);
  if (mc.state.runQueue.length > 0) report(round, "runQueue не опустел", `${mc.state.runQueue.length} задач застряло`);
        const players = Math.max(1, mc.state.players.length);
  const dt = Math.max(1, mc.state.tick - lastSample.tick);
  const dpar = mc.state.particles.length - lastSample.particles;
  const dcha = mc.state.chat.length - lastSample.chat;
  lastSample = { tick: mc.state.tick, particles: mc.state.particles.length, chat: mc.state.chat.length };
  if (dpar > players * 6 * dt) report(round, "частицы летят чаще, чем на игрока в тик", `${dpar} за ${dt} тиков на ${players} игроков`);
  if (dcha > players * 4 * dt) report(round, "чат летит чаще, чем на игрока в тик", `${dcha} за ${dt} тиков на ${players} игроков`);
  return `интервалов ${intervals}, таймаутов ${mc.state.timeouts.length}`;
});
let bi;
let lastSample = { tick: 0, particles: 0, chat: 0 };

audit("античит: скоринг в диапазоне, память детекторов освобождается", (round) => {
  const scores = probe.anticheat?.acScores?.();
  if (!scores) return "нет probe";
      const entries = Array.isArray(scores) ? scores : [];
  for (const row of entries) {
    const score = Number(row?.score);
    if (Number.isFinite(score) && (score < 0 || score > 100)) report(round, "ac-скор вне 0..100", `${row?.name}: ${score}`);
  }
  const trac = Number(probe.anticheat?.acTrackedCount?.() ?? 0);
  const lv = mc.state.players.length;
    const slack = Math.max(8, Math.ceil(roun / 10));
  if (trac > lv + slack) report(round, "античит копит состояние ушедших игроков", `${trac} состояний при ${lv} онлайн`);
  return `${entries.length} с nonzero, ${trac} состояний при ${lv} онлайн`;
});

audit("кейсы и косметика: счётчики не противоречат друг другу", (round) => {
  const wallets = rj("sw:eco:meta") ?? {};
  const log = rj("sw:cases:log");
  const rows = Array.isArray(log?.rows ?? log) ? (log.rows ?? log) : [];
  if (rows.length > 300) report(round, "журнал выдач кейсов не ограничен", `${rows.length} записей`);
        let pulls = 0;
  for (const id of everCreated) pulls += Number(probe.economy?.peekWallet?.(id)?.casePulls ?? 0);
  const lvpl = lvrw().reduce((sum, live) => sum + Number(probe.economy?.metaOf?.(live.player)?.casePulls ?? 0), 0);
  const gp = Number(probe.cases?.caseStats?.().pulls ?? 0);
  if (gp !== pulls) report(round, "статистика кейсов не сходится с кошельками", `стат ${gp} против Σ pull ${pulls}`);
  if (lvpl > pulls) report(round, "кошелёк онлайн-игрока показывает больше круток, чем память", `${lvpl} > ${pulls}`);
  for (const [id, wallet] of Object.entries(wallets)) {
    if (Number(wallet?.pity ?? 0) < 0) report(round, "отрицательный pity", `${id}: ${wallet.pity}`);
    const owned = Array.isArray(wallet?.owned) ? wallet.owned : [];
    if (owned.length !== new Set(owned).size) report(round, "дубликаты в owned косметики", `${id}: ${owned.join(",")}`);
    if (Number(wallet?.caseKeys ?? 0) > 5000) report(round, "подозрительно много ключей", `${id}: ${wallet.caseKeys}`);
  }
  reached.cases = Math.max(reached.cases, pulls);
  return `всего круток ${pulls}, журнал ${rows.length}`;
});

audit("античит наказал читера, но не устроил волну киков", (round) => {
  const scores = probe.anticheat?.acRuntimeSummary?.() ?? "";
  const kick = mc.state.kicked.length;
  if (kick > roster.length * 4 + 8) report(round, "волна киков", `${kick} за прогон при ${roster.length} игроках`);
  const scor = probe.anticheat?.acScores?.();
  if (Array.isArray(scor)) {
    for (const row of scor) {
      const score = Number(row?.score ?? row?.value);
      if (Number.isFinite(score) && score > 100) report(round, "скоринг выше 100", JSON.stringify(row).slice(0, 120));
    }
  }
  if (Array.isArray(scor)) reached.acScore = Math.max(reached.acScore, scor.length);
  return `киков ${kick}, сводка: ${String(scores).slice(0, 60)}`;
});

audit("тотемы после ковки: заряды, серийники и иммунитет в границах", (round) => {
  const store = rj("sw:totems");
  if (!store) return "нет хранилища тотемов";
  const rows = store.rows ?? [];
  if (rows.length === 0) return "0 записей";
  const srls = new Set();
  for (const row of rows) {
    if (row.serial !== undefined) {
      if (srls.has(row.serial)) report(round, "дубликат serial тотема", String(row.serial));
      srls.add(row.serial);
    }
    const charges = Number(row?.charges ?? 0);
    if (!Number.isInteger(charges) || charges < 0) report(round, "кривой заряд тотема", JSON.stringify(row).slice(0, 140));
    if (charges > 20) report(round, "заряд тотема выше разумного потолка", `${row?.serial}: ${charges}`);
  }
  if (rows.length > (roster.length + 4) * 8) report(round, "реестр тотемов раздут", `${rows.length}`);
  const immunity = probe.totems?.immunityLeft?.(lvrw()[0]?.player) ?? 0;
  if (!(immunity >= 0 && immunity <= 600_000)) report(round, "иммунитет после спасения вне границ", String(immunity));
  reached.totemRows = Math.max(reached.totemRows, rows.length);
  return `${rows.length} записей, иммунитет ${immunity}`;
});

audit("карьеры: буфер и добыча ограничены, collect не печатает монеты", (round) => {
  const store = rj("sw:quarry");
  const claims = store?.claims ?? [];
  if (claims.length === 0) return "нет карьеров";
  let cells = 0;
  for (const clm of claims) {
    cells += Number(clm?.mined ?? 0);
    const buffer = Array.isArray(clm?.buffer) ? clm.buffer : [];
    if (buffer.length > 400) report(round, "буфер карьера раздут", `${clm?.id}: ${buffer.length} стопок`);
    for (const stack of buffer) {
      if (!(Number(stack?.amount ?? 0) > 0) || Number(stack?.amount ?? 0) > 999) report(round, "кривая стопка в буфере", JSON.stringify(stack).slice(0, 120));
    }
    if (Number(clm?.mined ?? 0) < 0) report(round, "отрицательная добыча", JSON.stringify(clm).slice(0, 120));
  }
  reached.quarryClaims = Math.max(reached.quarryClaims, claims.length);
  return `${claims.length} карьеров, суммарно добыто ${cells}`;
});

audit("кланы: индекс ↔ документы симметричны, имя свободно, банк неотрицателен", (round, wallets, ledger) => {
  const index = rj("sw:clans:index");
  if (!index) return "индекса кланов нет";
  const clanIds = Array.isArray(index.clanIds) ? index.clanIds : [];
  const byPlayer = index.byPlayer ?? {};
  const names = index.names ?? {};
  const known = new Set(clanIds);
  for (const id of clanIds) {
    const doc = rj(`sw:clan:${id}`);
    if (!doc || doc.__broken) {
      report(round, "в индексе клан без документа", `${id}: ${JSON.stringify(doc).slice(0, 60)}`);
      continue;
    }
    const members = Array.isArray(doc.members) ? doc.members : [];
    for (const member of members) {
      if (byPlayer[member.id] !== id) report(round, "участник есть в клане, но не в byPlayer", `${member.name}: byPlayer=${byPlayer[member.id]} клан=${id}`);
    }
    for (const [playerId, clanId] of Object.entries(byPlayer)) {
      if (clanId !== id) continue;
      if (!members.some((member) => member.id === playerId)) report(round, "byPlayer ссылается на не-участника", `${playerId} → ${id}`);
    }
    if (members.length > 0 && !members.some((member) => member.role === "leader")) {
      report(round, "в клане нет лидера", `${doc.name}: ${members.map((member) => `${member.name}:${member.role}`).join(", ")}`);
    }
    if (Number(doc.bank ?? 0) < 0) report(round, "отрицательная казна клана", `${doc.name}: ${doc.bank}`);
    if (Number(index.totalBytes ?? 0) > 8000) report(round, "индекс кланов раздут", `${index.totalBytes} байт`);
  }
  for (const [clanId] of Object.entries(names)) {
    if (known.size > 0 && !names[clanId]) report(round, "в names пустая запись", String(clanId));
  }
  for (const playerId of Object.keys(byPlayer)) {
    if (!known.has(byPlayer[playerId])) report(round, "byPlayer ведёт в несуществующий клан", `${playerId} → ${byPlayer[playerId]}`);
  }
  return `${clanIds.length} кланов, ${Object.keys(byPlayer).length} привязок`;
});

audit("карьеры: границы площади и буфера", (round) => {
  const store = rj("sw:quarry");
  if (!store) return "нет карьеров";
  const claims = Array.isArray(store.claims ?? store) ? (store.claims ?? store) : [];
  for (const clm of claims) {
    const cells = Number(clm?.cells ?? 0);
    if (!Number.isFinite(cells) || cells < 0) report(round, "кривое число клеток карьера", JSON.stringify(clm).slice(0, 120));
    const x = Number(clm?.x ?? 0);
    const z = Number(clm?.z ?? 0);
    if (isProtectOn() && il({ x, z })) report(round, "карьер поставлен в зоне спавна", `${x},${z}`);
  }
  if (claims.length > roster.length + 2) report(round, "карьеров больше, чем игроков", `${claims.length}`);
  const summ = probe.quarry?.quarrySummary?.();
  return `${claims.length} карьеров, сводка ${String(summ).slice(0, 40)}`;
});

audit("тотемы: серийники уникальны, rowCount ≤ cap, иммунитет ограничен", (round) => {
  const store = rj("sw:totems");
  if (!store) return "нет тотемов";
  const rows = store.rows ?? (Array.isArray(store) ? store : []);
  const srls = new Set();
  for (const row of rows) {
    const serial = row?.serial;
    if (serial !== undefined) {
      if (srls.has(serial)) report(round, "дубликат serial тотема", String(serial));
      srls.add(serial);
    }
  }
  if (rows.length > (roster.length + 2) * 6) report(round, "тотемов подозрительно много", `${rows.length}`);
  return `${rows.length} записей`;
});

audit("лог: ни одной ошибки и ни одного неожиданного warn", (round) => {
  const unex = wrns.filter((line) => /ошибка|не удалось|исключени|Error|TypeError|Cannot read|undefined is not|is not a function/.test(line));
  for (const line of unex.slice(0, 3)) report(round, "warn про настоящую ошибку", line.slice(0, 160));
  return `log.error ${erro.length}, warn ${wrns.length} (из них тревожных ${unex.length})`;
});

audit("память после churn: ушедшие не держат клан/hud/профиль-кэш", (round) => {
  const index = rj("sw:clans:index");
  const byPlayer = index?.byPlayer ?? {};
  const lv = aliv();
      for (const playerId of Object.keys(byPlayer)) {
    if (!everCreated.has(playerId)) report(round, "клан держит игрока, которого не было в ростере", playerId);
  }
  if (Object.keys(byPlayer).length > everCreated.size + 2) report(round, "byPlayer раздут", `${Object.keys(byPlayer).length} против ${everCreated.size} id`);
      const wallets = rj("sw:eco:meta") ?? {};
  const known = everCreated;
  for (const id of Object.keys(wallets)) {
    if (!known.has(id)) report(round, "в кошельках id, которого нет в ростере", id);
  }
  if (Object.keys(wallets).length > everCreated.size + 2) report(round, "кошельков больше, чем игроков", `${Object.keys(wallets).length} против ${everCreated.size} id`);
  const cch = probe.hud?.hudProbe?.() ?? {};
  for (const playerId of Object.keys(byPlayer)) {
    if (lv.has(playerId)) continue;
    if ((cch.lastText ?? []).some(([id]) => id === playerId)) report(round, "hud держит строку ушедшего", playerId);
  }
  return `привязок ${Object.keys(byPlayer).length}, кошельков ${Object.keys(wallets).length}`;
});

const aliv = () => new Set([...mc.state.players.map((player) => player.id), ...roster.filter((row) => !row.left).map((row) => row.id)]);
const lvrw = () => roster.filter((row) => !row.left && mc.state.players.includes(row.player));
const snap = () => ({
  wallets: rj("sw:eco:meta") ?? {},
  blueprint: probe.spawnBuild?.spawnBlueprintSize?.(),
  intervals: mc.state.intervals.length,
  ledger: rj("sw:eco:ledger") ?? {},
});

const probe = globalThis.__swipecraftProbe ?? {};
spwn(plr);
sett(20);
let rn = 0;
const stats = new Map();
const reached = { acScore: 0, quarryClaims: 0, totemRows: 0, marketListings: 0, cases: 0, ranksIssued: 0 };
const auditNotes = new Map();
const startedAt = process.hrtime.bigint();

for (let round = 1; round <= roun; round += 1) {
  rn = round;
  fir = 0;
  for (const row of roster) row.forms = 0;
  const before = snap();
  const wb = before.wallets;
  const ctrs = Math.max(2, Math.round(lvrw().length * (0.4 + rng() * 0.5)));
  const chos = [...roster].sort(() => rng() - 0.5).slice(0, ctrs);
  for (const row of chos) {
    if (row.left) continue;
    const name = pick(ctn);
    stats.set(name, (stats.get(name) ?? 0) + 1);
    try {
      await actions[name]?.(row);
      await drain();
    } catch (error) {
      report(round, "действие упало", `${name} ${row.name}: ${String(error?.stack ?? error).slice(0, 200)}`);
    }
    if (chnc(0.5)) sett(betw(1, 5));
  }
  sett(betw(6, 24));
  fa2();
  sett(6);
  const wa = snap().wallets;
  for (const key of Object.keys(wa)) {
    if (JSON.stringify(wb[key]) !== JSON.stringify(wa[key])) cba.add(key);
  }
  const wallets = wa;
  const ledger = rj("sw:eco:ledger") ?? {};
  for (const { name, fn } of dts) {
    try {
      const detail = fn(round, wallets, ledger);
      auditNotes.set(name, String(detail ?? ""));
      if (verb) log(`  r${round} ${name}: ${detail ?? ""}`);
    } catch (error) {
      report(round, "аудит упал", `${name}: ${String(error?.message ?? error).slice(0, 160)}`);
    }
  }
}

const elapsed = Number(process.hrtime.bigint() - startedAt) / 1e6;
log(`\nsoak: сид ${SEED}, игроков ${roster.length}, раундов ${roun}, форм сыграно ${ui.shown.length}, ${Math.round(elapsed)} мс`);
log("действия: " + [...stats.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => `${name} ${count}`).join(", "));
log(`инвариантов: ${dts.length}, log.error ${erro.length}, warn ${wrns.length}`);
if (erro.length > 0) {
  log("\nОШИБКИ ЛОГА:");
  for (const line of [...new Set(erro)].slice(0, 25)) log(`  · ${line}`);
}
const byki = new Map();
for (const fin2 of fndn) byki.set(fin2.kind, (byki.get(fin2.kind) ?? 0) + 1);
if (fndn.length > 0) {
  log(`\nНАРУШЕНИЙ: ${fndn.length} (уникальных видов: ${byki.size})`);
  for (const [kind, count] of [...byki.entries()].sort((a, b) => b[1] - a[1])) {
    log(`\n✗ ${kind} — ×${count}`);
    for (const fin2 of fndn.filter((row) => row.kind === kind).slice(0, 4)) {
      log(`    r${fin2.round}: ${fin2.detail.slice(0, 240)}`);
    }
  }
} else {
  log("\nнарушений инвариантов не найдено");
}
const wk = new Map();
for (const line of wrns) {
  const key = line.replace(/^\[[^\]]+\]/, "").slice(0, 70);
  wk.set(key, (wk.get(key) ?? 0) + 1);
}
const nr = Object.entries(reached).filter(([, count]) => count === 0).map(([name]) => name);
if (nr.length > 0) {
  log(`\nпути, до состояния которых soak не дошёл (аудиты по ним молчат): ${nr.join(", ")}`);
}
const empty = [...auditNotes.entries()].filter(([, detail]) => /^нет |^0$|не найдено|\b0 записей$/.test(detail));
if (empty.length > 0) {
  log(`\nаудиты без данных (проверить, что они не вакуумные):`);
  for (const [name, detail] of empty) log(`  · ${name} → ${detail}`);
}
log(`\nwarn по видам: ${[...wk.entries()].map(([key, count]) => `${count}× ${key}`).join(" | ").slice(0, 600)}`);
process.exitCode = fndn.length > 0 || erro.length > 0 ? 1 : 0;
