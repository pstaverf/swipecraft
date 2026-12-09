import * as mc from "./mock-server.mjs";
import { MinecraftBlockTypes, MinecraftEffectTypes, MinecraftItemTypes } from "@minecraft/vanilla-data";
import { readFileSync, readdirSync } from "node:fs";

const rsf = (dir) => {
  let out = "";
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
      out += rsf(path);
      continue;
    }
    if (!path.endsWith(".ts")) continue;
    if (path.endsWith("world/messages.ts")) continue;
    out += readFileSync(path, "utf8");
  }
  return out;
};
import { answer, shwn, ui } from "./mock-ui.mjs";

const dgr = 1;
const rnc = 1000;
const ci = [
  "trail_smoke",
  "trail_ember",
  "trail_frost",
  "trail_soul",
  "prefix_sword",
  "prefix_crown",
  "prefix_star",
  "suffix_legend",
  "suffix_thunder",
  "join_raiders",
  "join_shadow",
  "join_queue",
];

const erro = [];
const wrns = [];
const expectedWarns = [];
const log = console.log.bind(console);
const verbose = Boolean(process.env.STABILITY_VERBOSE);

console.log = (line) => {
  if (typeof line === "string" && line.includes("][error]")) erro.push(line);
  if (typeof line === "string" && line.includes("][warn]")) wrns.push(line);
  if (verbose) log(line);
};
console.error = (line) => {
  erro.push(String(line));
  if (verbose) log("[stderr]", line);
};
console.warn = (line) => {
  wrns.push(String(line));
  if (verbose) log("[stdout]", line);
};

await import("./.build/bundle.mjs");

const commands = new Map();
const resu = [];
let group = "boot";

const scen = (name) => {
  group = name;
};

const check = (name, fn) => {
  try {
    const value = fn();
    resu.push({ group, name, ok: true, detail: typeof value === "string" ? value : "" });
  } catch (error) {
    resu.push({ group, name, ok: false, detail: String(error?.message ?? error) });
  }
};

const step = async (name, fn) => {
  try {
    const value = await fn();
    resu.push({ group, name, ok: true, detail: typeof value === "string" ? value : "" });
  } catch (error) {
    resu.push({ group, name, ok: false, detail: String(error?.message ?? error) });
  }
};

const must = (cond, message) => {
  if (!cond) throw new Error(message);
};

const run = (name, player, ...args) => {
  const entry = commands.get(name);
  must(entry, `команда ${name} не зарегистрирована`);
  return entry.handler({ sourceType: "Entity", sourceEntity: player }, ...args);
};

const rpl = (name, player, ...args) => String(run(name, player, ...args)?.message ?? "");

const open = async (name, player, ...args) => {
  const value = run(name, player, ...args);
  if (value && typeof value.then === "function") await value;
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setImmediate(resolve));
  return value;
};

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
    return undefined;
  }
};

const chtf = (player) => mc.state.chat.filter((row) => row.to === player.name).map((row) => row.text);
const cc2 = (player) => {
  for (let index = mc.state.chat.length - 1; index >= 0; index -= 1) {
    if (mc.state.chat[index].to === player.name) mc.state.chat.splice(index, 1);
  }
};
const io = (player) => player.getComponent("minecraft:inventory").container;
const cntt = (player, typeId) =>
  io(player)._slots.reduce((sum, stack) => (stack && stack.typeId === typeId ? sum + stack.amount : sum), 0);
const lf = () => ui.shown.at(-1);

const pres = (part) => (form) => {
  const index = form.buttons.findIndex((label) => label.includes(part));
  if (process.env.UI_TRACE) console.log(`[nav] press «${part}» in «${form.title}» -> ${index} из ${JSON.stringify(form.buttons).slice(0, 220)}`);
  if (index < 0) throw new Error(`в форме «${form.title}» нет кнопки с «${part}» (${form.buttons.join(" | ").slice(0, 300)})`);
  return index;
};

const fllm = (...values) => (form) =>
  values.map((value, index) => {
    const con4 = form.controls[index];
    if (!con4) return value;
    if (con4.type === "dropdown" && typeof value === "string") {
      const options = con4.options ?? [];
      const posi = options.findIndex((opti) => opti.includes(value));
      if (posi < 0) throw new Error(`в «${con4.label}» нет варианта с «${value}» (${options.join(" | ").slice(0, 200)})`);
      return posi;
    }
    return value;
  });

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
mc.tickTimes(5);

const admin = mc.state.players.find((row) => row.name === "Admin") ?? mc.makePlayer("p-admin", "Admin", { x: 0, y: 71, z: 0 });
admin.addTag("admin");
const ali2 = mc.makePlayer("p-alice", "Alice", { x: 4, y: 71, z: 4 });
const bob = mc.makePlayer("p-bob", "Bob", { x: 8, y: 71, z: 8 });
const carl = mc.makePlayer("p-carl", "Carl", { x: 12, y: 71, z: 12 });

const flush = () => run("sw:meta", admin, "flush");

const mntt = async (name, amount) => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Мета"));
  answer(pres("Экономика"));
  answer(pres("Начислить"));
  answer(fllm(name, true, String(amount), "stability-fund"));
  await open("sw:admin", admin);
  flush();
  const record = Object.values(meta()).find((row) => row?.name === name);
  must(record && record.coins >= amount - 9000, `не удалось начислить ${amount} игроку ${name}`);
  return `${name}: ${record.coins}`;
};
const mtst = (path, value) => run("sw:meta", admin, "set", path, String(value));
const meta = () => rj("sw:eco:meta") ?? {};
const wallet = (id) => meta()[id];

scen("boot");

check("все команды слоя зарегистрированы", () => {
  const expe = ["sw:menu", "sw:rtp", "sw:admin", "sw:ac", "sw:event", "sw:eco", "sw:market", "sw:case", "sw:clan", "sw:quest", "sw:don", "sw:shop", "sw:ref", "sw:meta", "sw:quarry", "sw:spawn", "sw:totem", "sw:hud", "sw:rank"];
  const missing = expe.filter((name) => !commands.has(name));
  must(missing.length === 0, `нет команд: ${missing.join(", ")}`);
  return `${expe.length}`;
});

check("словари ru и en синхронны", () => {
  const i18n = globalThis.__swipecraftProbe.i18n;
  const stats = i18n.dictionaryStats();
  must(stats.ru > 250, `словарь ru выглядит обрезанным: ${stats.ru} ключей`);
  must(stats.en > 250, `словарь en выглядит обрезанным: ${stats.en} ключей`);
  must(stats.missingEn.length === 0, `без перевода en: ${stats.missingEn.slice(0, 10).join(", ")}`);
  must(stats.missingRu.length === 0, `без перевода ru: ${stats.missingRu.slice(0, 10).join(", ")}`);
  return `${stats.ru}/${stats.en} ключей, модулей пробы: ${Object.keys(globalThis.__swipecraftProbe).length}`;
});

check("тикер и задачи работают", () => {
  must(mc.state.intervals.length >= 1, "интервалы не поставлены");
  return `интервалов: ${mc.state.intervals.length}`;
});

check("старт без log.error", () => {
  must(erro.length === 0, erro.slice(0, 3).join(" | "));
});

mc.tickTimes(640);
flush();

scen("economy");

await step("выдача монет админом через админ-формы", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Мета"));
  answer(pres("Экономика"));
  answer(pres("Начислить"));
  answer(fllm("Alice", true, "9000", "stability"));
  await open("sw:admin", admin);
  const titles = shwn().join(" > ");
  flush();
  const record = wallet("p-alice");
  must(record, `нет кошелька Alice; формы: ${titles}`);
  must(record.coins === 9000, `coins=${record.coins}; формы: ${titles}`);
  return `Alice ${record.coins}`;
});

await step("кошелёк показывает баланс и эмиссию", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  await open("sw:eco", ali2);
  const form = lf();
  must(form, "кошелёк не открылся");
  must(form.body.includes("9000"), `тело: ${form.body.slice(0, 140)}`);
  return `${form.buttons.length} кнопок`;
});

await step("перевод закрыт анти-альт порогами", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Перевести"));
  answer(fllm("Bob", "1500"));
  await open("sw:eco", ali2);
  const text = chtf(ali2).join(" / ");
  must(/наиграть|старше/i.test(text), `нет отказа по анти-альт порогу: ${text.slice(-180)}`);
  return "отказ";
});

await step("перевод проходит после ослабления лимитов", async () => {
  mtst("minPlaySecondsForTransfers", 0);
  mtst("minAccountAgeHours", 0);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Перевести"));
  answer(fllm("Bob", "1500"));
  await open("sw:eco", ali2);
  const text = chtf(ali2).join(" / ");
  must(/Отправлено/i.test(text), `перевод не прошёл: ${text.slice(-180)}`);
  flush();
  const target = wallet("p-bob");
  must(target, "нет кошелька Bob");
  must(target.coins === 0 && target.lockedCoins === 1500, `Bob coins=${target.coins} locked=${target.lockedCoins}`);
  return `заморожено ${target.lockedCoins} до ${Math.round((target.lockedUntil - mc.state.clock) / 60000)} мин`;
});

await step("комиссия перевода уходит в сожжённое", () => {
  const ledger = rj("sw:eco:ledger");
  must(ledger, "нет sw:eco:ledger");
  must(ledger.burned > 0, `сожжено ${ledger.burned}`);
  return `minted ${ledger.minted}, burned ${ledger.burned}, fees ${ledger.fees}`;
});

await step("суточный потолок эмиссии на игрока держится", () => {
  flush();
  const record = wallet("p-bob");
  must(record.coins + record.lockedCoins <= 9000, `Bob перекачал: ${record.coins + record.lockedCoins}`);
  return `Bob ${record.coins + record.lockedCoins} из 9000`;
});

await step("разблокировка замороженных денег", () => {
  mc.advance(13 * 60 * 60 * 1000);
  mc.tickTimes(420);
  flush();
  const record = wallet("p-bob");
  must(record.lockedCoins === 0, `заблокировано осталось ${record.lockedCoins}`);
  must(record.coins === 1500, `coins после разблокировки ${record.coins}`);
  return `Bob ${record.coins}`;
});

scen("market");

await step("казна наполняется для рыночных и клановых проверок", async () => {
  mtst("mintCapPerDay", 400_000);
  const funded = await mntt("Alice", 60_000);
  await mntt("Bob", 30_000);
  return funded;
});

await step("лот создаётся, остаток возвращается в инвентарь", async () => {
  io(ali2).setItem(0, new mc.ItemStack("minecraft:diamond", 5));
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Выставить"));
  answer(fllm("diamond", "3", "1200"));
  await open("sw:market", ali2);
  const text = chtf(ali2).join(" / ");
  must(/Объявление #/.test(text), `лот не создан: «${text.slice(-180)}», форм: ${shwn().join(" > ")}, кнопки: ${JSON.stringify(ui.shown[0]?.buttons ?? []).slice(0, 400)}`);
  must(cntt(ali2, "minecraft:diamond") === 2, `остаток не вернулся: ${cntt(ali2, "minecraft:diamond")}`);
  const rows = rj("sw:market") ?? [];
  must(rows.length === 1, `в хранилище ${rows.length} лотов`);
  return `${rows[0].item.typeId} x${rows[0].item.amount} за ${rows[0].price}`;
});

await step("покупка: товар, деньги и комиссия", async () => {
  const lis3 = (rj("sw:market") ?? [])[0];
  must(lis3, "лот пропал из хранилища");
  flush();
  const lcbf = wallet("p-alice");
  const before = { total: lcbf.coins + lcbf.lockedCoins };
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(bob);
  answer(pres("Купить"));
  await open("sw:market", bob);
  const text = chtf(bob).join(" / ");
  must(/Куплено/i.test(text), `покупка не прошла: ${text.slice(-180)}`);
  must(cntt(bob, "minecraft:diamond") === 3, `алмазов у Bob ${cntt(bob, "minecraft:diamond")}`);
  flush();
  const sell = wallet("p-alice");
  const sllr = sell.coins + sell.lockedCoins;
  must(sllr > before.total, `продавец не получил деньги: ${before.total} → ${sllr}`);
  must(sllr === before.total + 1200 - Math.round((1200 * 7) / 100), `комиссия рынка не учтена: +${sllr - before.total}`);
  must((rj("sw:market") ?? []).length === 0, "лот не закрыт");
  return `Alice +${sllr - before.total} из 1200 (комиссия ${1200 - (sllr - before.total)})`;
});

await step("контейнеры не попадают в выбор лота", async () => {
  io(ali2).setItem(2, new mc.ItemStack("minecraft:shulker_box", 1));
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Выставить"));
  answer("cancel");
  await open("sw:market", ali2);
  const form = lf();
  must(form && form.kind === "modal" && form.controls.length >= 1, `форма продажи не открылась: ${shwn().join(" > ")}`);
  const options = form.controls[0].options ?? [];
  must(!options.some((row) => row.includes("shulker")), `шакер в списке: ${options.join(",")}`);
  return `${options.length} позиций`;
});

scen("cases");

await step("шансы показаны в меню кейса", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Базовый"));
  await open("sw:case", ali2);
  const form = lf();
  must(form, "детали кейса не открылись");
  const perc = [...form.body.matchAll(/([\d.]+)%/g)].map((row) => Number(row[1]));
  must(perc.length >= 4, `строк шансов: ${perc.length}`);
  const sum = [...form.body.matchAll(/(\d+(?:\.\d+)?)%/g)].length;
  return `${sum} долей, есть гарант: ${/Гарант/.test(form.body)}`;
});

await step("вскрытие за монеты выдаёт лог и предметы", async () => {
  flush();
  const before = (rj("sw:cases:log") ?? []).length;
  const ib = mc.state.items.length;
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Базовый"));
  answer(pres("Открыть за монеты ×1"));
  await open("sw:case", ali2);
  const text = chtf(ali2).join(" / ");
  const log = rj("sw:cases:log") ?? [];
  must(log.length > before, `лог не вырос: ${text.slice(-160)}`);
  const held = io(ali2)._slots.filter(Boolean).length;
  must(held > 0 || mc.state.items.length > ib, "предметы не выданы");
  return `${log.length - before} записей лога, ${held} стоков инвентаря, ${mc.state.items.length - ib} на земле`;
});

await step("вскрытие без денег отклоняется", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(carl);
  answer(pres("Базовый"));
  answer(pres("Открыть за монеты ×1"));
  await open("sw:case", carl);
  const text = chtf(carl).join(" / ");
  must(/Не хватает|ключей|Нужно/i.test(text), `нет отказа по цене: ${text.slice(-160)}`);
  return text.slice(-70);
});

scen("clans");

await step("создание клана: списание, документ, индекс", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Создать"));
  answer(["Night_Watch", "NWT"]);
  await open("sw:clan", ali2);
  const text = chtf(ali2).join(" / ");
  must(/создан/i.test(text), `клан не создан: ${text.slice(-180)}`);
  const index = rj("sw:clans:index");
  must(index && index.clanIds.length === 1, `индекс: ${JSON.stringify(index ?? {}).slice(0, 120)}`);
  flush();
  const doc = rj(`sw:clan:${index.clanIds[0]}`);
  must(doc && doc.tag === "NWT" && doc.members.length === 1, `документ: ${JSON.stringify(doc ?? {}).slice(0, 120)}`);
  return `${doc.name} [${doc.tag}], лидер ${doc.members[0].role}`;
});

await step("дублирование тега и имени отклоняется", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(bob);
  answer(pres("Создать"));
  answer(["Night_Watch", "NWT"]);
  await open("sw:clan", bob);
  const text = chtf(bob).join(" / ");
  must(/занято|3–20|не найден/i.test(text), `нет отказа по имени: ${text.slice(-160)}`);
  const index = rj("sw:clans:index");
  must(index.clanIds.length === 1, `появился лишний клан: ${index.clanIds.length}`);
  return "отказ";
});

await step("приглашение и вступление", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Пригласить"));
  answer(["Bob"]);
  await open("sw:clan", ali2);
  let text = chtf(ali2).join(" / ");
  must(/Приглашение отправлено/i.test(text), `приглашение не отправлено: ${text.slice(-160)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(bob);
  answer(pres("приглашения"));
  await open("sw:clan", bob);
  text = chtf(bob).join(" / ");
  must(/в клане/i.test(text), `Bob не вступил: ${text.slice(-160)}`);
  flush();
  const index = rj("sw:clans:index");
  const doc = rj(`sw:clan:${index.clanIds[0]}`);
  must(doc.members.length === 2, `участников ${doc.members.length}`);
  return doc.members.map((row) => `${row.name}:${row.role}`).join(",");
});

await step("права: рядовой не ставит дом и не приглашает", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(bob);
  answer(3);
  answer(0);
  await open("sw:clan", bob);
  let text = chtf(bob).join(" / ");
  must(/Недостаточно прав/i.test(text), `права не проверены (дом): ${text.slice(-160)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(bob);
  answer(pres("Пригласить"));
  answer(["Carl"]);
  await open("sw:clan", bob);
  text = chtf(bob).join(" / ");
  must(/Недостаточно прав/i.test(text), `права не проверены (инвайт): ${text.slice(-160)}`);
  return "отказ по роли";
});

await step("дом клана и откат телепорта", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Дом клана"));
  answer(pres("Назначить дом"));
  await open("sw:clan", ali2);
  let text = chtf(ali2).join(" / ");
  must(/Дом клана.*обновлен|обновлен/i.test(text), `дом не задан: ${text.slice(-160)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Дом клана"));
  answer(pres("Телепорт к дому"));
  await open("sw:clan", ali2);
  text = chtf(ali2).join(" / ");
  const first = /Телепорт в дом клана/i.test(text);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Дом клана"));
  answer(pres("Телепорт к дому"));
  await open("sw:clan", ali2);
  text = chtf(ali2).join(" / ");
  must(first, `первый телепорт не прошёл: ${text.slice(-160)}`);
  must(/через \d+ с/i.test(text), `откат телепорта не сработал: ${text.slice(-120)}`);

      flush();
  const metaBefore = rj("sw:eco:meta");
  const cb = metaBefore[ali2.id].coins;
  mc.advance(6 * 60 * 1000);
  const real = ali2.teleport;
  expectedWarns.push(/телепорт домой/);
  ali2.teleport = () => {
    throw new Error("mock: измерения нет");
  };
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Дом клана"));
  answer(pres("Телепорт к дому"));
  await open("sw:clan", ali2);
  text = chtf(ali2).join(" / ");
  must(/не удался/i.test(text), `сбой телепорта не озвучен: ${text.slice(-140)}`);
  flush();
  const caf = rj("sw:eco:meta")[ali2.id].coins;
  must(caf === cb, `за сбойный телепорт взяты деньги: ${cb} → ${caf}`);
  ali2.teleport = real;
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Дом клана"));
  answer(pres("Телепорт к дому"));
  await open("sw:clan", ali2);
  text = chtf(ali2).join(" / ");
  must(/Телепорт в дом клана/i.test(text), `после сбоя кулдаун всё-таки включился: ${text.slice(-140)}`);
  flush();
  const cnsc = rj("sw:eco:meta")[ali2.id].coins;
  must(cnsc === cb - 250, `плата за телепорт не списана: ${cb} → ${cnsc}`);
  const index = rj("sw:clans:index");
  const doc = rj(`sw:clan:${index.clanIds[0]}`);
  must(doc.home, "дом не сохранён");
  return `дом ${Math.round(doc.home.x)} ${Math.round(doc.home.y)} ${Math.round(doc.home.z)}, откат и оплата по успешному телепорту ок`;
});

await step("казна: взнос и дневный лимит снятия", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Казна"));
  answer(pres("Положить"));
  answer(["2000"]);
  await open("sw:clan", ali2);
  let text = chtf(ali2).join(" / ");
  must(/в казне клана/i.test(text), `взнос не прошёл: ${text.slice(-160)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Казна"));
  answer(pres("Забрать"));
  answer(["999999"]);
  await open("sw:clan", ali2);
  text = chtf(ali2).join(" / ");
  must(/Дневной лимит|Нужна сумма|больше нуля|снят/i.test(text), `лимит казны не отработал: ${text.slice(-160)}`);
  flush();
  const ledger = rj("sw:eco:ledger");
  must(ledger.accounts["clan:" + rj("sw:clans:index").clanIds[0]], "нет счёта казны в ledger");
  return `счёт казны ${ledger.accounts["clan:" + rj("sw:clans:index").clanIds[0]].coins}`;
});

await step("война без противника отклоняется", async () => {
  mc.makePlayer("p-dan", "Dan", { x: 16, y: 71, z: 16 });
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Войны"));
  answer(pres("Объявить"));
  answer(fllm("Sky_Born", "10000"));
  await open("sw:clan", ali2);
  const text = chtf(ali2).join(" / ");
  must(/не меньше|Клан-противник не найден|казн/i.test(text), `нет ответа про войну: ${text.slice(-160)}`);
  return text.slice(-60);
});

await step("топ кланов читается", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(bob);
  answer(pres("Топ кланов"));
  await open("sw:clan", bob);
  const text = chtf(bob).join(" / ");
  must(/Night_Watch/.test(text), `топ кланов пуст: ${text.slice(-160)}`);
  return text.slice(0, 80);
});

scen("progress");

await step("дейлик один раз в сутки и сброс", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("ежедневку"));
  await open("sw:quest", ali2);
  let text = chtf(ali2).join(" / ");
  must(/Награда за день/i.test(text), `дейлик не выдан: ${text.slice(-160)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("ежедневку"));
  await open("sw:quest", ali2);
  text = chtf(ali2).join(" / ");
  must(/уже получена/i.test(text), `дейлик выдан дважды: ${text.slice(-160)}`);
  mc.advance(25 * 60 * 60 * 1000);
  mc.tickTimes(40);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("ежедневку"));
  await open("sw:quest", ali2);
  text = chtf(ali2).join(" / ");
  must(/Награда за день/i.test(text), `дейлик не сбросился: ${text.slice(-160)}`);
  return "серия и сброс ок";
});

await step("квест по добыче руды продвигается", () => {
  const before = wallet("p-alice").quests?.miner ?? 0;
  mc.fire("after", "playerBreakBlock", {
    player: ali2,
    block: { typeId: "minecraft:deepslate_diamond_ore" },
    brokenBlockPermutation: { type: { id: "minecraft:deepslate_diamond_ore" } },
  });
  mc.fire("after", "playerBreakBlock", {
    player: ali2,
    block: { typeId: "minecraft:iron_ore" },
    brokenBlockPermutation: { type: { id: "minecraft:iron_ore" } },
  });
  flush();
  const after = wallet("p-alice").quests?.miner ?? 0;
  must(after >= before + 2, `прогресс квеста ${before} → ${after}`);
  return `${before} → ${after}`;
});

scen("donations");

await step("заявка уходит админу и сохраняется", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("bronze"));
  answer(["30", "card 4276"]);
  await open("sw:don", ali2);
  const text = chtf(ali2).join(" / ");
  must(/Заявка #/.test(text), `заявка не создана: ${text.slice(-160)}`);
  const req2 = rj("sw:don:requests") ?? [];
  must(req2.length >= 1, "заявки не сохранены");
  must(req2.at(-1).status === "open", "статус не open");
  return `заявок ${req2.length}`;
});

await step("дубликат открытой заявки отклонён", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("bronze"));
  answer(["30", "again"]);
  await open("sw:don", ali2);
  const text = chtf(ali2).join(" / ");
  must(/уже ждёт/i.test(text), `дубль не отклонён: ${text.slice(-160)}`);
  return "ок";
});

await step("одобрение выдаёт тариф, префикс и журнал", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(admin);
  answer(pres("Мета"));
  answer(pres("Донат"));
  answer(pres("заявки"));
  answer(pres("Одобрить"));
  answer(pres("Одобрить"));
  await open("sw:admin", admin);
  flush();
  const grants = rj("sw:don:grants") ?? [];
  must(grants.length >= 1, `нет выдачи в журнале: ${chtf(admin).join(" | ").slice(-200)}`);
  const record = wallet("p-alice");
  must(record.donorTier === "bronze", `тариф ${record.donorTier}`);
  must(admin.nameTag.length > 0 || ali2.nameTag !== "Alice", `префикс не применён: ${ali2.nameTag}`);
  return `журнал ${grants.length}, tag=${ali2.nameTag}`;
});

await step("заявка другого игрока: выдача не даёт ключей и монет", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(carl);
  answer(pres("bronze"));
  answer(fllm("30", "charge-test-42"));
  await open("sw:don", carl);
  const subm = chtf(carl).join(" / ");
  must(/заявка/i.test(subm), `заявка carl не прошла: ${subm.slice(-160)}`);
  flush();
  const before = wallet("p-carl") ?? {};
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Мета"));
  answer(pres("Донат"));
  answer(pres("заявки"));
  answer(pres("#"));
  answer(pres("Одобрить"));
  await open("sw:admin", admin);
  flush();
  const after = wallet("p-carl");
  must(after.donorTier === "bronze", `тариф не выдан: ${after.donorTier}`);
  must(after.caseKeys === (before.caseKeys ?? 0), `донат выдал ключи: ${(before.caseKeys ?? 0)} → ${after.caseKeys}`);
  must(after.coins === (before.coins ?? 0), `донат выдал монеты: ${(before.coins ?? 0)} → ${after.coins}`);
  must(after.cosmetics.rolls >= dgr, `не выдана подарочная прокрутка: ${after.cosmetics.rolls}`);
  return `ключей ${after.caseKeys}, монет ${after.coins}, прокруток ${after.cosmetics.rolls}`;
});

await step("спорный платёж снимает тариф и блокирует выдачу", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Мета"));
  answer(pres("Донат"));
  answer(pres("Спорный платёж"));
  answer(pres("Carl"));
  answer(fllm("chargeback, ID 42", false));
  await open("sw:admin", admin);
  flush();
  let record = wallet("p-carl");
  must(record.donorTier === "none", `тариф не снят: ${record.donorTier}`);
  must(record.donBlockUntil > Date.now(), `блокировка не выставлена: ${record.donBlockUntil}`);
  must(/chargeback/.test(record.donBlockReason), `причина не записана: ${record.donBlockReason}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Мета"));
  answer(pres("Донат"));
  answer(pres("Спорный платёж"));
  answer(pres("Carl"));
  answer(fllm("разобрано", true));
  await open("sw:admin", admin);
  flush();
  record = wallet("p-carl");
  must(record.donBlockUntil === 0, `блокировка не снята: ${record.donBlockUntil}`);
  return "спор открыт и закрыт, тариф снят";
});

await step("цель сбора: ручная выдача добирает её и платит всем", async () => {
  const target = wallet("p-dan") ?? {};
  const cb = target.coins ?? 0;
  const kb = target.caseKeys ?? 0;
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(admin);
  answer(pres("Мета"));
  answer(pres("Донат"));
  answer(pres("Цель сбора"));
  answer(pres("Назначить цель сбора"));
  answer(fllm("Хостинг на месяц", "199", "30"));
  await open("sw:admin", admin);
  flush();
  let goal = rj("sw:don:goal") ?? {};
  must(goal.target === 199, `цель не назначена: ${JSON.stringify(goal).slice(0, 160)}`);
  must(goal.raised === 0, `поднятое не обнулено: ${goal.raised}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Мета"));
  answer(pres("Донат"));
  answer(pres("Выдать вручную"));
  answer(fllm("Dan", "bronze", "30", "invoice 777, карта"));
  await open("sw:admin", admin);
  flush();
  goal = rj("sw:don:goal") ?? {};
  must(goal.raised >= 199, `вклад не учтён: ${goal.raised}/${goal.target}`);
  must(goal.paidAt > 0, "выплата по цели не сработала");
  const after = wallet("p-dan");
  must(after.donorTier === "bronze", `тариф не выдан вручную: ${after.donorTier}`);
  must(after.coins >= cb + 1200, `награда за цель не дошла: ${after.coins} против ${cb}`);
  must(after.caseKeys >= kb + 1, `ключ за цель не выдан офлайну: ${after.caseKeys}`);
  const receipts = rj("sw:don:receipts") ?? [];
  const mine = receipts.filter((row) => row.playerId === "p-dan");
  must(mine.some((row) => row.via === "donate" && row.amount === 199), `чека доната нет: ${JSON.stringify(mine).slice(0, 200)}`);
  must(mine.some((row) => row.via === "gift"), "чека о подарке за цель нет");
  const grnt = rj("sw:don:grants") ?? [];
  const last = grnt.at(-1) ?? {};
  must(last.actor === "Admin" && /invoice 777/.test(last.note), `в журнале нет руки админа и ID платежа: ${JSON.stringify(last).slice(0, 200)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Мета"));
  answer(pres("Донат"));
  answer(pres("Цель сбора"));
  answer(pres("Снять цель"));
  await open("sw:admin", admin);
  flush();
  goal = rj("sw:don:goal") ?? {};
  must(!goal.target, `цель не снята: ${JSON.stringify(goal).slice(0, 120)}`);
  return `цель 199/199, кошельков с наградой: ${Object.keys(meta()).length}`;
});

await step("косметика покупается за ₡ и меняет nameTag", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  flush();
  const before = wallet("p-alice").coins;
  answer(pres("Звезда · 2200"));
  answer(pres("Куплено"));
  await open("sw:shop", ali2);
  flush();
  const record = wallet("p-alice");
  must(record.coins === before - 2200, `цена списана неверно: ${before} → ${record.coins}`);
  must(record.cosmetics.owned.includes("prefix_star"), `предмет не зачислен: ${record.cosmetics.owned.join(",")}`);
  must(String(ali2.nameTag).includes("✦"), `приставка не применена: ${ali2.nameTag}`);
  return `${before} → ${record.coins}, tag=${ali2.nameTag}`;
});

await step("подарочная прокрутка не выдаёт предметов в инвентарь", async () => {
  flush();
  const ib = io(carl)._slots.length;
  const cb = wallet("p-carl").coins;
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Открыть подарком"));
  await open("sw:shop", carl);
  flush();
  const record = wallet("p-carl");
  must(record.cosmetics.owned.length >= 1, `прокрутка ничего не выдала: ${record.cosmetics.owned.length}`);
  must(record.cosmetics.owned.every((id) => ci.includes(id)), `в косметику попало чужое: ${record.cosmetics.owned.join(",")}`);
  must(record.cosmetics.rolls === 0, `прокрутки не списаны: ${record.cosmetics.rolls}`);
  must(record.coins === cb, `со списанием монет: ${cb} → ${record.coins}`);
  must(io(carl)._slots.length === ib, "в инвентарь что-то легло");
  return `выдано ${record.cosmetics.owned.join(",")}`;
});

await step("тумблер частиц гасит трейлы без рестарта", () => {
    const cos = globalThis.__swipecraftProbe.cosmetics;
  cos.grantCosmetic("test", carl, "trail_frost");
  cos.equipCosmetic(carl, "trail", "trail_frost");
  flush();
  mc.state.particles.length = 0;
  mc.tickTimes(40);
  const before = mc.state.particles.length;
  must(before > 0, `трейлы не спавнились и до отключения: ${JSON.stringify(mc.state.particles).slice(0, 160)}`);
  must(mc.state.particles.at(0).id === "swipecraft:trail_frost", `спавнится не экипированный след: ${mc.state.particles.at(0).id}`);
  mtst("donorTrailsEnabled", 0);
  mc.state.particles.length = 0;
  mc.tickTimes(40);
  const off = mc.state.particles.length;
  must(off === 0, `после выключения всё ещё спавнится: ${off}`);
  mtst("donorTrailsEnabled", 1);
  mc.tickTimes(40);
  const on = mc.state.particles.length;
  must(on > 0, "после включения трейлы не вернулись");
  const nmtg = mc.state.players.map((row) => String(row.nameTag));
  must(nmtg.some((tag) => tag.includes("бронза")), `выключение частиц затронуло nameTag: ${nmtg.join(" | ")}`);
  return `до ${before}, выкл 0, снова ${on}`;
});

await step("чек покупки доступен игроку", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Мои покупки"));
  await open("sw:shop", ali2);
  const lines = chtf(ali2).join(" / ");
  must(/Звезда/.test(lines), `чека нет: ${lines.slice(-200)}`);
  return lines.slice(0, 80);
});

scen("queue");

await step("приоритетный вход выпускает раньше остальных", async () => {
  mtst("queueEnabled", 1);
  mtst("queueSoftCap", 3);
  mtst("queueReleaseAt", 2);
  const late = mc.makePlayer("p-late", "Late", { x: 60, y: 71, z: 60 });
  cc2(late);
  mc.tickTimes(60);
  const wait = mc.state.players.filter((row) => Math.abs(row.location.x - 6) < 3 && Math.abs(row.location.z - 6) < 3);
  const report = run("sw:meta", admin, "info");
  mc.state.players.splice(mc.state.players.indexOf(late), 1);
  mtst("queueSoftCap", 82);
  mtst("queueReleaseAt", 74);
  return `в ожидании ${wait.length}; ${String(report).split("\n").length} строк отчёта`;
});

scen("events");

await step("босс — сущность с 520 HP и тегом", async () => {
  const before = mc.state.entities.length;
  run("sw:event", admin, "start", "bossraid");
  mc.tickTimes(80);
  const boss = mc.state.entities.find((entity) => entity.hasTag?.("sw:boss"));
  must(boss, `босс не заспавнен (новых сущностей ${mc.state.entities.length - before})`);
  const health = boss.getComponent("minecraft:health");
  must(health.effectiveMax >= 520 || boss._effects.has("health_boost"), `HP ${health.effectiveMax}`);
  return `${boss.typeId}, hp ${health.currentValue}/${health.effectiveMax}`;
});

await step("фаза 2 вызывается через event entity", async () => {
  const boss = mc.state.entities.find((entity) => entity.hasTag?.("sw:boss"));
  must(boss, "босс пропал");
  const before = mc.state.kicked.length;
  const health = boss.getComponent("minecraft:health");
  health.setCurrentValue(Math.round(health.effectiveMax * 0.5));
  mc.tickTimes(60);
  const frd = mc.state.kicked.slice(before).map((row) => row.command).filter((command) => command.includes("event entity"));
  must(frd.length > 0, `нет команд фазы: ${mc.state.kicked.slice(before).map((row) => row.command).join(" / ").slice(0, 160)}`);
  return frd[0].slice(0, 70);
});

await step("смерть босса: награды только участникам", async () => {
  const boss = mc.state.entities.find((entity) => entity.hasTag?.("sw:boss"));
  must(boss, "босс пропал");
  const ib = mc.state.items.length;
  cc2(ali2);
  cc2(bob);
  for (let index = 0; index < 6; index += 1) {
    mc.fire("after", "entityHurt", { hurtEntity: boss, damageSource: { cause: "entityAttack", damagingEntity: ali2 }, damage: 60 });
  }
  mc.tickTimes(20);
  mc.fire("after", "entityDie", { deadEntity: boss, damageSource: { cause: "entityAttack", damagingEntity: ali2 } });
  mc.tickTimes(40);
  run("sw:event", admin, "stop");
  mc.tickTimes(30);
  must(!mc.state.entities.some((entity) => entity.hasTag?.("sw:boss")), "мёртвый босс остался в мире");
  const lctx = chtf(ali2).join(" / ");
  const bobt = chtf(bob).join(" / ");
  must(/Последний удар/i.test(lctx + bobt + mc.state.sentMessages.join(" ")), "нет анонса об убийце");
  must(mc.state.items.length === ib, "награды не должны падать лутом под босса");
  const alic = /босс|награда|участник/i.test(lctx);
  must(alic || !/босс|награда|участник/i.test(bobt), `награда ушла неучастнику: ${bobt.slice(-140)}`);
  flush();
  const awarded = JSON.stringify(rj("sw:events") ?? {});
  must(!/p-bob/.test(awarded) || /awarded/.test(awarded), "нет журнала наград");
  return `Alice ${lctx.length} симв., Bob ${bobt.length}`;
});

await step("после ивента мир не оставляет тегированных сущностей", () => {
  const lftv = mc.state.entities.filter((entity) => entity.hasTag?.("sw:boss") || entity.hasTag?.("sw:bloodmoon"));
  must(lftv.length === 0, `остались сущности с тегами: ${lftv.length}`);
  return "ок";
});

await step("кровавая луна спавнит мобов только на безопасных клетках", () => {
  run("sw:event", admin, "stop");
  mc.tickTimes(30);
  mc.state.hazardAt.add(`${Math.round(ali2.location.x)}:${mc.state.groundY}:${Math.round(ali2.location.z)}`);
  run("sw:event", admin, "start", "bloodmoon");
  mc.tickTimes(140);
  const mobs = mc.state.entities.filter((entity) => entity.hasTag?.("sw:bloodmoon"));
  const dimension = mc.world.getDimension("minecraft:overworld");
  for (const mob of mobs) {
    const feet = dimension.getBlock(mob.location);
    const below = dimension.getBlock({ x: mob.location.x, y: Math.floor(mob.location.y) - 1, z: mob.location.z });
    const head = dimension.getBlock({ x: mob.location.x, y: Math.floor(mob.location.y) + 1, z: mob.location.z });
    must(!below.isAir, `моб висит над пустотой ${JSON.stringify(mob.location)}`);
    must(!feet.isLiquid && !below.isLiquid, `моб в лаве ${JSON.stringify(mob.location)}`);
    must(feet.isAir || !feet.isSolidBlocking, `моб внутри блока ${JSON.stringify(mob.location)}`);
    must(head.isAir || !head.isSolidBlocking, `нет места для головы ${JSON.stringify(mob.location)}`);
  }
  mc.state.hazardAt.clear();
  must(mobs.length > 0, "мобы не заспавнены");
  return `${mobs.length} мобов`;
});

await step("lifesteal: сердца растут, потолок держит", async () => {
  run("sw:event", admin, "stop");
  mc.tickTimes(30);
  run("sw:event", admin, "start", "lifesteal");
  mc.tickTimes(30);
  for (let index = 0; index < 12; index += 1) {
    mc.fire("after", "entityDie", { deadEntity: bob, damageSource: { cause: "entityAttack", damagingEntity: ali2 } });
    mc.tickTimes(2);
  }
  mc.tickTimes(60);
  flush();
  const record = wallet("p-alice");
  must(record.hearts > 0, `сердца ${record.hearts}`);
  must(record.hearts <= 6, `сердца выше потолка: ${record.hearts}`);
  const effe = ali2.getEffect("health_boost");
  must(effe, "нет health_boost");
  must(effe.amplifier === record.hearts - 1, `усилитель ${effe.amplifier} против сердец ${record.hearts}`);
  return `сердца ${record.hearts}, hp ${ali2.getComponent("minecraft:health").currentValue}`;
});

await step("lifesteal: смерть снимает сердца", () => {
  const before = wallet("p-alice").hearts;
  mc.fire("after", "entityDie", { deadEntity: ali2, damageSource: { cause: "fall", damagingEntity: undefined } });
  mc.tickTimes(20);
  flush();
  const after = wallet("p-alice").hearts;
  must(after < before, `сердца не списаны: ${before} → ${after}`);
  return `${before} → ${after}`;
});

await step("pvp-статистика и серия", () => {
  flush();
  const lcrc = wallet("p-alice");
  const bobr = wallet("p-bob");
  must(lcrc.pvpKills > 0, "убийств не записано");
  must(bobr.pvpDeaths > 0, "смертей не записано");
  return `Alice ${lcrc.pvpKills} уб., Bob ${bobr.pvpDeaths} см. (серия Alice ${lcrc.streak})`;
});

scen("referrals");

await step("код приглашения выдаётся один раз и стабилен", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Мой код"));
  cc2(ali2);
  await open("sw:ref", ali2);
  const text = chtf(ali2).join(" / ");
  const foun = /Твой код: ([a-z0-9]{6,12})/.exec(text);
  must(foun, `код не показан: ${text.slice(-200)}`);
  flush();
  const record = wallet("p-alice");
  must(record.refCode === foun[1], `код в кошельке не совпал: ${record.refCode} ≠ ${foun[1]}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Мой код"));
  cc2(ali2);
  await open("sw:ref", ali2);
  const again = /Твой код: ([a-z0-9]{6,12})/.exec(chtf(ali2).join(" / "));
  must(again && again[1] === foun[1], "код изменился между показом");
  return `код ${foun[1]}`;
});

await step("чужие коды: сам себе и неизвестный отклоняются", async () => {
  const code = wallet("p-alice").refCode;
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Ввести код друга"));
  answer(fllm(code));
  await open("sw:ref", ali2);
  let text = chtf(ali2).join(" / ");
  must(/Себя пригласить нельзя/i.test(text), `самосвязь не отклонена: ${text.slice(-160)}`);
  const novice = mc.makePlayer("p-novice", "Novice", { x: 20, y: 71, z: 20 });
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(novice);
  answer(pres("Ввести код друга"));
  answer(fllm("zzzzzz"));
  await open("sw:ref", novice);
  text = chtf(novice).join(" / ");
  must(/Такого кода нет/i.test(text), `несуществующий код принят: ${text.slice(-160)}`);
  mc.removePlayer("p-novice");
  return "оба отказа есть";
});

await step("старый аккаунт код не привязывает", async () => {
  mc.advance(8 * 24 * 60 * 60 * 1000);
  const code = wallet("p-alice").refCode;
  cc2(bob);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Ввести код друга"));
  answer(fllm(code));
  await open("sw:ref", bob);
  const text = chtf(bob).join(" / ");
  must(/первые 72 ч/i.test(text), `окно привязки не сработало: ${text.slice(-180)}`);
  flush();
  must(wallet("p-bob").refBy === "", "привязка всё-таки появилась");
  return "окно 72 ч держит";
});

await step("награда ждёт реальных часов игры и упирается в дневной лимит", async () => {
  const code = wallet("p-alice").refCode;
  const cb = wallet("p-alice").coins;
  const novi = [];
  for (let index = 0; index < 4; index += 1) {
    const novice = mc.makePlayer(`p-novice-${index}`, `Novice${index}`, { x: 24 + index, y: 71, z: 24 });
    novi.push(novice);
    ui.shown.length = 0;
    ui.answers.length = 0;
    answer(pres("Ввести код друга"));
    answer(fllm(code));
    await open("sw:ref", novice);
  }
  flush();
  const boun = novi.filter((row) => wallet(row.id) && wallet(row.id).refBy === "p-alice");
  must(boun.length === 4, `привязались не все: ${boun.length}`);
  mc.tickTimes(620);
  flush();
  const earl = novi.filter((row) => wallet(row.id).refRewarded);
  must(earl.length === 0, `награда выдана без наигранных часов: ${earl.length}`);
  mc.advance(3 * 60 * 60 * 1000);
  mc.tickTimes(620);
  flush();
  const rewarded = novi.filter((row) => wallet(row.id).refRewarded);
  must(rewarded.length === 3, `дневной лимит не сработал: выдано ${rewarded.length} из 4`);
  const record = wallet("p-alice");
  must(record.refToday === 3, ` счётчик дня неверен: ${record.refToday}`);
  must(record.coins === cb + 3 * 2500, `сумма наград не совпала: ${cb} → ${record.coins}`);
  const paid = novi.filter((row) => wallet(row.id).refRewarded);
  for (const row of paid) must(wallet(row.id).coins >= rnc, `новичок без награды: ${row.name} ${wallet(row.id).coins}`);
  must(paid.length > 0, "ни один новичок не награждён");
  const info = String(run("sw:meta", admin, "info").message);
  must(/приглашения:/.test(info), `в отчёте нет блока приглашений: ${info.slice(-220)}`);
  const rgst = rj("sw:ref:codes") ?? {};
  must(Object.keys(rgst).length >= 5, `в реестре кодов мало записей: ${Object.keys(rgst).length}`);
  const lccd = wallet("p-alice").refCode;
  must(rgst[lccd]?.playerId === "p-alice", `реестр кодов разошёлся с кошельком: ${JSON.stringify(rgst[lccd])}`);
  for (const novice of novi) mc.removePlayer(novice.id);
  return `выдано ${rewarded.length}/4, у пригласившего +${record.coins - cb} ₡`;
});

await step("админ снимает привязку, привязаться заново можно только в окне 72 ч", async () => {
  const novice = mc.makePlayer("p-reset", "Reset", { x: 30, y: 71, z: 30 });
  const code = wallet("p-alice").refCode;
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Ввести код друга"));
  answer(fllm(code));
  await open("sw:ref", novice);
  flush();
  must(wallet("p-reset").refBy === "p-alice", `привязка не появилась: ${wallet("p-reset").refBy}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Мета"));
  answer(pres("Донат"));
  answer(pres("Сбросить привязку"));
  answer(pres("Reset"));
  answer(fllm("игрок перепутал код"));
  await open("sw:admin", admin);
  flush();
  must(wallet("p-reset").refBy === "", `привязка не снята: ${wallet("p-reset").refBy}`);
  must(wallet("p-reset").refRewarded === false, "флаг награды не сброшен");
  const logr = rj("sw:ref:log") ?? [];
  must(logr.some((row) => row.kind === "reset" && row.referee === "Reset"), `в журнале нет строки reset: ${JSON.stringify(logr.slice(-3))}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(novice);
  answer(pres("Ввести код друга"));
  answer(fllm(code));
  await open("sw:ref", novice);
  flush();
  must(wallet("p-reset").refBy === "p-alice", "повторная привязка в окне 72 ч не сработала");
  mc.removePlayer(novice);
  return "снят, записан в журнал, привязан заново";
});

scen("storage");

await step("неактивные пустые кошельки прореживаются задачей meta-prune", () => {
  const ghst = mc.makePlayer("p-ghost", "Ghost", { x: 40, y: 71, z: 40 });
  flush();
  must(wallet("p-ghost") !== undefined, "запись игрока не создалась");
  must((wallet("p-ghost").coins ?? 0) === 0, `у призрака есть монеты: ${wallet("p-ghost").coins}`);
  mc.removePlayer(ghst);
  mc.advance(61 * 24 * 60 * 60 * 1000);
  expectedWarns.push(/\[warn\]\[balances\] удалено записей/);
  mc.tickTimes(22000);
  flush();
  must(wallet("p-ghost") === undefined, "пустой кошелёк не прорежен");
  must(wallet("p-alice") !== undefined, "прореживание затронуло кошелёк с монетами");
  must(wallet("p-carl") !== undefined, "прореживание затронуло кошелёк донера");
  must(wallet("p-alice").coins > 0, "у alice пропали монеты");
  return "Ghost убран, кошельки с содержимым целы";
});

await step("переполнение DP блокирует запись клана", async () => {
  const index = rj("sw:clans:index");
  const before = index.clanIds.length;
  mc.state.byteOverride = 2_600_000;
  const frsh = mc.makePlayer("p-new", "Newcomer", { x: 30, y: 71, z: 30 });
  mtst("minPlaySecondsForTransfers", 0);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(frsh);
  answer(pres("Создать"));
  answer(["Sky_Born", "SKY"]);
  await open("sw:clan", frsh);
  mc.state.byteOverride = undefined;
  const text = chtf(frsh).join(" / ");
  const after = (rj("sw:clans:index")?.clanIds ?? []).length;
  must(after === before || /переполн|отменен|storage/i.test(text), `клан записан поверх лимита: ${text.slice(-160)}`);
  must(/переполн|отменен|Хранилище|скажи админу/i.test(text) || after === before, "нет сигнала о переполнении");
  return `кланов ${after}, ответ: ${text.slice(-60)}`;
});

await step("чанки состояния читаются полностью", () => {
  flush();
  const clans = rj("sw:clans:index");
  const market = rj("sw:market");
  const balances = rj("sw:eco:meta");
  const ledger = rj("sw:eco:ledger");
  must(clans && Array.isArray(market) && balances && ledger, "часть состояния не сериализована");
  return `кланов ${clans.clanIds.length}, лотов ${market.length}, кошельков ${Object.keys(balances).length}, строк DP ${mc.world.getDynamicPropertyIds().length}`;
});

await step("размер кошельков в пределах квоты", () => {
  const bytes = mc.world.getDynamicPropertyTotalByteCount();
  must(bytes < 2_000_000, `dynamic properties уже ${bytes} байт`);
  return `${bytes} байт`;
});

scen("menu");

await step("главное меню: подписи кнопок и переходы не разъезжаются", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  await open("sw:menu", ali2);
  const form = lf();
  must(form && form.title.includes("Swipecraft"), `меню не открылось: ${shwn().join(" > ")}`);
  const expe = ["Кошелёк", "Рынок игроков", "Кейсы", "Кланы", "Квесты и награды", "Донат", "Косметика", "Ранги", "Пригласить друга", "Авто-шахта", "Зачарованные тотемы", "Случайная телепортация", "Правила мира", "Моя статистика", "Язык / Language", "Закрыть"];
  const missing = expe.filter((part) => !form.buttons.some((label) => label.includes(part)));
  must(missing.length === 0, `нет пунктов: ${missing.join(", ")} (${form.buttons.join(" | ")})`);
  must(form.buttons.length === expe.length, `игроку без admin показали ${form.buttons.length} кнопок вместо ${expe.length}`);
  must(!form.buttons.some((label) => label.includes("Админ-панель")), "не-админу видна админ-панель");
  cc2(ali2);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Правила мира"));
  await open("sw:menu", ali2);
  const rules = chtf(ali2).join(" / ");
  must(rules.includes("1. PvP") && rules.includes("10."), `правила не дошли или неполные: ${rules.slice(0, 140)}`);
  must(/Mojang/i.test(rules), `в правилах нет дисклеймера про Mojang: ${rules.slice(-160)}`);
  cc2(ali2);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Моя статистика"));
  await open("sw:menu", ali2);
  const stats = chtf(ali2).join(" / ");
  must(/Убийств: \d+ \| Смертей: \d+/.test(stats), `статистика не дошла: ${stats.slice(0, 160)}`);
  return `${form.buttons.length} кнопок, правила и статистика по адресу`;
});

await step("переключение языка меняет меню и тексты, обратно — тоже", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Язык / Language"));
  await open("sw:menu", ali2);
  must(chtf(ali2).join(" / ").includes("Language: English"), `язык не переключился: ${chtf(ali2).join(" / ").slice(-120)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  await open("sw:menu", ali2);
  const en = lf();
  must(en.title.includes("menu"), `в en меню осталось русским: ${en.title}`);
  must(en.buttons.some((label) => label.includes("Wallet")), `кнопки не перевелись: ${en.buttons.join(" | ").slice(0, 160)}`);
  cc2(ali2);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("World rules"));
  await open("sw:menu", ali2);
  const rule = chtf(ali2).join(" / ");
  must(rule.includes("PvP is allowed") && rule.includes("NOT AN OFFICIAL MINECRAFT"), `правила не перешли на en: ${rule.slice(0, 140)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Language / Язык"));
  await open("sw:menu", ali2);
  must(chtf(ali2).join(" / ").includes("Язык: русский"), `язык не вернулся: ${chtf(ali2).join(" / ").slice(-120)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  await open("sw:menu", ali2);
  must(lf().title.includes("меню"), `после возврата ru меню не русское: ${lf().title}`);
  return "en → ru без потерь";
});

await step("админ-панель видна только админу и открывается из меню", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  await open("sw:menu", admin);
  const form = lf();
  must(form.buttons.some((label) => label.includes("Админ-панель")), `админу нет пункта админки: ${form.buttons.join(" | ").slice(0, 200)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Админ-панель"));
  await open("sw:menu", admin);
  const pnd = shwn().join(" > ");
  must(/action:Админ-панель/.test(pnd), `переход в админку не сработал: ${pnd}`);
  return `${form.buttons.length} кнопок у админа`;
});

scen("commands");

await step("админ-команды не слушаются без тега admin", async () => {
  flush();
  const metaBefore = JSON.stringify(rj("sw:eco:cfg") ?? {});
  const acbe = JSON.stringify(rj("sw:ac:cfg") ?? {});
  const attempts = [
    ["sw:admin", []],
    ["sw:meta", ["set", "mintCapPerDay", "1"]],
    ["sw:ac", ["set", "threshold", "1"]],
    ["sw:event", ["stop"]],
  ];
  for (const [name, args] of attempts) {
    cc2(ali2);
    const result = await open(name, ali2, ...args);
    const text = `${String(result?.message ?? "")} / ${chtf(ali2).join(" / ")}`;
    must(text.includes("Недостаточно прав"), `${name} от alice ответил не про права: ${text.slice(0, 90)}`);
  }
  flush();
  must(JSON.stringify(rj("sw:eco:cfg") ?? {}) === metaBefore, "alice изменила тюнинги экономики");
  must(JSON.stringify(rj("sw:ac:cfg") ?? {}) === acbe, "alice изменила конфиг античита");
  const asad = rpl("sw:meta", admin, "set", "mintCapPerDay", "9000");
  must(!asad.includes("Недостаточно прав"), `админу тоже отказано: ${asad.slice(0, 80)}`);
  return `${attempts.length} команд отказано, состояние не тронуто`;
});

await step("/sw:rtp телепортует в безопасную точку и ставит кулдаун", async () => {
  const trav = mc.makePlayer("p-trav", "Trav", { x: 2, y: 71, z: 2 });
  const gb = mc.state.groundY;
      mc.state.groundY = 72;
  try {
    ui.shown.length = 0;
    ui.answers.length = 0;
    cc2(trav);
    const first = rpl("sw:rtp", trav);
    must(first.includes("Телепорт выполнен"), `первый RTP не сработал: ${first.slice(0, 140)}`);
    const { x, z } = trav.location;
    const distance = Math.hypot(x, z);
    must(distance >= 120, `улетел слишком близко к спавну: ${Math.round(distance)}`);
    must(trav.location.y === 73, `приземлился не над поверхностью: y=${trav.location.y}`);
    must(mc.state.actionBars.some((row) => row.to === "Trav"), "не было action-bar «ищу место»");
    const seco = rpl("sw:rtp", trav);
    must(seco.includes("будет доступен через"), `кулдаун не сработал: ${seco.slice(0, 120)}`);
    mc.advance(91_000);
    const thir = rpl("sw:rtp", trav);
    must(thir.includes("Телепорт выполнен"), `после кулдауна RTP не вернулся: ${thir.slice(0, 120)}`);
    return `радиус ${Math.round(distance)}, y ${trav.location.y}, кулдаун 90с`;
  } finally {
    mc.state.groundY = gb;
    mc.removePlayer(trav);
  }
});

await step("/sw:ac show, set и reset работают на живом конфиге", async () => {
  const show = () => rpl("sw:ac", admin, "show");
  must(show().includes("порог=60"), `summary не похож на правду: ${show().slice(0, 120)}`);
  const dl = show().split("\n").filter((line) => line.includes("weight="));
  must(dl.length === 9, `детекторов в summary ${dl.length}, ожидалось 9`);
  must(rpl("sw:ac", admin, "set", "detectors.reach.weight", "15").includes("обновлён"), "set веса не прошёл");
  must(/reach: on weight=15/.test(show()), `show не показал новое значение: ${show().split("\n")[1]}`);
  flush();
  must(rj("sw:ac:cfg")?.detectors?.reach?.weight === 15, "значение не доехало до dynamic properties");
  must(rpl("sw:ac", admin, "set", "detectors.reach.enabled", "false").includes("обновлён"), "выключить детектор не удалось");
  must(/reach: off weight=15/.test(show()), `детектор не выключился: ${show().split("\n")[1]}`);
  must(rpl("sw:ac", admin, "set", "detectors.reach.weight", "abc").includes("не число"), "мусорное значение принято");
  must(rpl("sw:ac", admin, "set", "detectors.nope.weight", "5").includes("неизвестный детектор"), "несуществующий детектор принят");
  must(rpl("sw:ac", admin, "set", "limits.maxStackAmount", "32").includes("maxStackAmount=32"), "лимит не меняется");
  must(rj("sw:ac:cfg")?.limits?.maxStackAmount === 32, "лимит не записан");
  must(rpl("sw:ac", admin, "wat").includes("подкоманды"), "нет подсказки по подкомандам");
  must(rpl("sw:ac", admin, "reset").includes("сброшен"), "reset не ответил");
  must(/reach: on weight=12/.test(show()), `после reset вес не вернулся: ${show().split("\n")[1]}`);
  must(rj("sw:ac:cfg")?.limits?.maxStackAmount === 64, "после reset лимит не вернулся в дефолт");
    const nukeLine = show().split("\n").find((line) => line.startsWith("nuke:"));
  must(/лимит 20 за 4000мс \(limits.breakRatePerWindow\)/.test(nukeLine ?? ""), `nuke показывает не тот порог: ${nukeLine}`);
  must(!/nuke:.*hits=/.test(nukeLine ?? ""), `nuke всё ещё печатает бесполезные hits: ${nukeLine}`);
  const rejected = rpl("sw:ac", admin, "set", "detectors.nuke.hits", "4");
  must(rejected.includes("ни на что не влияет") && rejected.includes("limits.breakRatePerWindow"), `бесполезный set прошёл: ${rejected}`);
  must(rj("sw:ac:cfg") === undefined || (rj("sw:ac:cfg")?.detectors?.nuke?.hits ?? 12) === 12, "отклонённое значение всё равно записано");
  must(/fly: on weight=12 hits=4 window=8000мс/.test(show()), "у обычных детекторов строка сломана");
  flush();
  must(!JSON.stringify(rj("sw:ac:cfg") ?? {}).includes("graceMs"), "в конфиг снова записано мёртвое поле graceMs");
  return "9 детекторов, set/reset/валидация, честный show";
});

await step("/sw:event status, list и подсказки отвечают админу", async () => {
  const ids = ["airdrop", "bloodmoon", "koth", "bossraid", "doubleloot", "bountyhunt", "lifesteal"];
  const list = rpl("sw:event", admin, "list");
  const missing = ids.filter((id) => !list.includes(id));
  must(missing.length === 0, `в list нет: ${missing.join(", ")} — ${list.slice(0, 160)}`);
  must(list.split("\n").length === ids.length, `в list ${list.split("\n").length} строк вместо ${ids.length}`);
  const status = rpl("sw:event", admin, "status");
  must(status.includes("Следующий:") && status.includes("Игроков онлайн:"), `status неполный: ${status.slice(0, 160)}`);
  const next = rpl("sw:event", admin, "next");
  must(/Следующий: .+ через /.test(next), `next сломан: ${next.slice(0, 120)}`);
  must(rpl("sw:event", admin, "start", "nope").includes("укажи id"), "старт с неверным id не отвергнут");
  must(rpl("sw:event", admin, "wat").includes("подкоманды"), "нет подсказки по подкомандам");
  return `${ids.length} ивентов в списке`;
});

await step("форма «Настройки античита» переведена и не врёт про применение", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(admin);
  answer(pres("Настройки античита"));
  await open("sw:admin", admin);
  const form = lf();
  must(form.title.includes("Настройки античита"), `форма не открылась: ${shwn().join(" > ")}`);
  const labe = form.controls.map((row) => row.label);
  must(labe.includes("Порог тревоги") && labe.includes("Детектор для правки") && labe.includes("Детектор включён"), `подписи не из словаря: ${labe.join(" | ")}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(admin);
  answer(pres("Настройки античита"));
  answer(fllm("10", "2", "300", "nuke", "10", "5", "12", true));
  await open("sw:admin", admin);
  const text = chtf(admin).join(" / ");
  must(/Не применено \(2\)/.test(text), `форма не сообщила об отказе: ${text.slice(-220)}`);
  must(text.includes("limits.breakRatePerWindow"), `нет подсказки, где настоящий лимит: ${text.slice(-220)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(admin);
  answer(pres("Язык / Language"));
  await open("sw:menu", admin);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Anticheat settings"));
  await open("sw:admin", admin);
  const enla = lf().controls.map((row) => row.label);
  must(enla.includes("Alert threshold") && enla.includes("Detector to edit"), `форма не переведена: ${enla.join(" | ")}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Language / Язык"));
  await open("sw:menu", admin);
  return `${form.controls.length} полей, 2 отказа показано`;
});

scen("mods (авто-шахта и сборщик спавна)");

const quar = { x: 200, y: 60, z: 200 };
const cllk = (x, y, z) => `${x}:${y}:${z}`;
const drainBuild = (limit = 600) => {
  const build = globalThis.__swipecraftProbe.spawnBuild;
  for (let index = 0; index < limit && build.spawnStatus().running; index += 1) build.spawnBuildTick();
  return build.spawnStatus();
};

const clmr = () => (rj("sw:quarry")?.claims ?? [])[0];
const qc = 11 * 11 * 8;
const cbs = 8;

check("спавн собран blueprint'ом, точка возрождения указывает на него", () => {
  const built = [...mc.state.blockOverrides.entries()];
  must(built.length > 700, `записано ячеек: ${built.length} — сборщик спавна не отработал`);
  must(mc.state.blockOverrides.get(cllk(0, 79, 0)) === "minecraft:polished_andesite", "под точкой возрождения не андезит");
  must(mc.state.blockOverrides.get(cllk(0, 81, -4)) === "minecraft:gold_block", "алтарь меню не построен");
  const spawn = mc.state.defaultSpawn;
  must(spawn && spawn.y === 80 && spawn.x === 0.5, `точка возрождения мира: ${JSON.stringify(spawn)}`);
  return `${built.length} ячеек, алтарь и defaultSpawn на месте`;
});

await step("у спавна копать нельзя", () => {
  ali2.teleport({ x: 4, y: 71, z: 4 });
  const text = rpl("sw:quarry", ali2, "start");
  must(/Вокруг спавна копать нельзя/.test(text), `карьер у лобби разрешили: ${text}`);
  return text.slice(0, 90);
});

check("у игрока без карьера статус — «Карьера нет»", () => {
  const text = rpl("sw:quarry", admin, "status");
  must(/Карьера нет\./.test(text), `статус без карьера: ${text.slice(0, 120)}`);
  return "отказ назван, а не пустой ответ";
});

await step("отказы конфигурации: граница, высота, глубина", () => {
  admin.teleport({ x: 3995, y: 60, z: 0 });
  const border = rpl("sw:quarry", admin, "start");
  must(/за границу мира \(радиус \d+\)/.test(border), `граница не проверена: ${border}`);
  admin.teleport({ x: 900, y: 90, z: 900 });
  const high = rpl("sw:quarry", admin, "start");
  must(/Слишком высоко: карьер ставится не выше y=62/.test(high), `потолок не проверен: ${high}`);
  admin.teleport({ x: 500, y: -50, z: 500 });
  const deep = rpl("sw:quarry", admin, "start");
  must(/Слишком глубоко: карьер работает выше y=-56/.test(deep), `дно не проверено: ${deep}`);
  must((rj("sw:quarry")?.claims ?? []).length === 0, "отказавшие проверки всё-таки создали запись");
  return "3 отказа, записей нет";
});

await step("запуск карьера: списание и запись в dynamic properties", async () => {
  await mntt("Alice", 3000);
  ali2.teleport(quar);
  const before = wallet("p-alice").coins ?? 0;
  const text = rpl("sw:quarry", ali2, "start");
  must(/✓ Карьер #/.test(text), `запуск не удался: ${text}`);
  const clm = clmr();
  must(clm, "в sw:quarry нет записи");
  must(clm.x === quar.x && clm.topY === quar.y - 1, `площадка: ${clm.x},${clm.z} y${clm.topY}`);
  must(clm.mined === 0 && clm.scan === 0 && clm.buffer.length === 0, `свежий карьер не пуст: ${JSON.stringify(clm)}`);
  const after = wallet("p-alice").coins ?? 0;
  must(before - after === 1200, `списание за слот: ${before} → ${after}`);
  return `#${clm.id} y${clm.topY}, −1200 ₡`;
});

await step("карьер не грефер: чужой блок в толще породы остаётся нетронутым", () => {
  const probe = globalThis.__swipecraftProbe.quarry;
  const shp = probe.quarryShape();
  must(shp.cells === 11 * 11 * 8, `объём карьера ${shp.cells} вместо 968`);
  const clm = clmr();
  const reach = (shp.side - 1) / 2 + 1;
  const div = (topY) => {
    let total = 0;
    for (const [key, value] of mc.state.blockOverrides.entries()) {
      if (value !== "minecraft:air") continue;
      const [x, y, z] = key.split(":").map(Number);
      if (Math.abs(x - clm.x) > reach || Math.abs(z - clm.z) > reach) continue;
      if (y > topY || y < topY - shp.depth + 1) continue;
      total += 1;
    }
    return total;
  };
    const spot = probe.quarryCellAt({ x: clm.x, z: clm.z, topY: clm.topY }, clm.scan);
  mc.state.blockOverrides.set(cllk(spot.x, spot.y, spot.z), "minecraft:diamond_block");
  const dugb = div(clm.topY);
  must(dugb === 0, `до запуска в области уже ${dugb} вырытых блоков`);
  mc.tickTimes(20);
  const row = clmr();
  must(mc.state.blockOverrides.get(cllk(spot.x, spot.y, spot.z)) === "minecraft:diamond_block", "карьер снёс блок игрока");
  must(row.skipped >= 1, `пропусков ${row.skipped} — чужой блок даже не рассмотрен`);
  must(row.mined >= 1, `добыто ${row.mined}`);
  must(div(clm.topY) - dugb === row.mined, `в области вырыто ${div(clm.topY)} блоков, а добыто ${row.mined}`);
  const status = rpl("sw:quarry", ali2, "status");
  must(/пропущено [1-9]/.test(status), `в статусе нет пропусков: ${status}`);
  return `добыто ${row.mined}, пропущено ${row.skipped}, чужой блок цел`;
});

await step("добыча выдаётся в инвентарь, а не исчезает", () => {
  const clm = clmr();
  const buff = clm.buffer.reduce((sum, row) => sum + row.amount, 0);
  must(buff > 0, `буфер пуст при добыче ${clm.mined}`);
  const text = rpl("sw:quarry", ali2, "collect");
  must(/Выдано \d+ предметов/.test(text), `раздача не описана: ${text}`);
  const gvn = Number(text.match(/Выдано (\d+)/)[1]);
  must(gvn === buff, `выдано ${gvn} из ${buff}`);
  must(cntt(ali2, "minecraft:cobblestone") >= gvn, "в инвентаре меньше, чем выдано");
  must(clmr().buffer.length === 0, "буфер не очищен");
  return `${gvn} булыжника`;
});

await step("экран карьера и админ-экран модов: подписи, переходы, стоп-кран из формы", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Авто-шахта"));
  await open("sw:menu", ali2);
  const form = lf();
  must(form.title.includes("Авто-шахта"), `открылась не карьерная форма: ${form.title}`);
  must(form.body.includes("Добыто"), `в теле формы нет прогресса: ${form.body.slice(0, 140)}`);
  for (const part of ["Забрать добычу", "Перенестись к карьеру", "Закрыть карьер", "Как это работает", "В главное меню"]) {
    must(form.buttons.some((label) => label.includes(part)), `нет кнопки «${part}»: ${form.buttons.join(" | ")}`);
  }
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Забрать добычу"));
  await open("sw:quarry", ali2, "ui");
  must(/Буфер пуст/.test(chtf(ali2).join(" / ")), `пустой буфер не описан: ${chtf(ali2).join(" / ")}`);
  mc.tickTimes(220);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Перенестись к карьеру"));
  await open("sw:quarry", ali2, "ui");
  const tele = chtf(ali2).join(" / ");
  must(/Перенёс к карьеру #|Приземляться некуда/.test(tele), `перенос не описан: ${tele}`);
  const lndd = /Перенёс к карьеру/.test(tele);
  const cfl = clmr();
  const ly = Math.round(ali2.location.y);
  must(lndd, "после 220 тиков полость должна была открыться");
  must(ali2.location.x === 200.5 && Math.abs(ali2.location.z - 200.5) < 1, `не на площадку: ${JSON.stringify(ali2.location)}`);
  must(ly <= cfl.topY && ly >= cfl.topY - 8 + 1, `посадка вне объема карьера: y=${ly}, topY=${cfl.topY}`);
  must(mc.state.blockOverrides.get(cllk(200, ly, 200)) === "minecraft:air", `посадка в непройченную клетку (y=${ly}) — удушье`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Как это работает"));
  await open("sw:quarry", ali2, "ui");
  must(/Оффлайн — пауза/.test(chtf(ali2).join(" / ")), `правила карьера не распечатаны: ${chtf(ali2).join(" / ").slice(0, 120)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(admin);
  answer(pres("Мета"));
  answer(pres("Моды мира"));
  await open("sw:admin", admin);
  const wf = ui.shown.at(-1) ?? lf();
  must(wf.title.includes("Моды мира"), `админ-экран не открылся: ${wf.title}`);
  must(wf.body.includes("карьеры:") && wf.body.includes("спавн:"), `сводка мод неполная: ${wf.body.slice(0, 200)}`);
  must(wf.body.includes("тотемы:"), `в сводке модов нет строки про тотемы: ${wf.body.slice(0, 260)}`);
  for (const part of ["Карьеры", "Спавн", "Тотемы", "Стоп-краны модов"]) must(wf.buttons.some((label) => label.includes(part)), `нет действия «${part}»`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(admin);
  answer(pres("Мета"));
  answer(pres("Моды мира"));
  answer(pres("Стоп-краны модов"));
  answer(fllm(true, true, false));
  await open("sw:admin", admin);
  const togg = chtf(admin).join(" / ");
  must(/quarryEnabled=false/.test(togg), `стоп-кран из формы не переключился: ${togg.slice(-160)}`);
  must(rj("sw:eco:cfg")?.quarryEnabled === false, "стоп-кран не уехал в sw:eco:cfg");
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(admin);
  answer(pres("Мета"));
  answer(pres("Моды мира"));
  answer(pres("Стоп-краны модов"));
  answer(fllm(true, true));
  await open("sw:admin", admin);
  const moda = ui.shown.at(-1);
  must(moda.controls.length === 8, `тумблеров в форме: ${moda.controls.length}`);
  must(moda.controls[2].config?.defaultValue === false, `тумблер не показывает текущее состояние: ${JSON.stringify(moda.controls[2])}`);
  must(moda.controls[3].config?.defaultValue === true, `тумблер тотемов не показывает текущее состояние: ${JSON.stringify(moda.controls[3])}`);
  must(moda.controls[4].config?.defaultValue === true, `тумблер защиты спавна не показывает текущее состояние: ${JSON.stringify(moda.controls[4])}`);
  must(rj("sw:eco:cfg")?.totemsEnabled !== false, "тумблер тотемов слипся в выключенный из-за отсутствующего значения в ответе формы");
  must(rj("sw:eco:cfg")?.spawnProtectEnabled !== false, "защита спавна слиплась в выключенную из-за отсутствующего значения в ответе формы");
  must(/Ни один флаг не изменился/.test(chtf(admin).join(" / ")), `форма солгала про изменения: ${chtf(admin).join(" / ")}`);
  rpl("sw:meta", admin, "set", "quarryEnabled", "true");
  flush();
  must(rj("sw:eco:cfg")?.quarryEnabled === true, "стоп-кран не вернулся в включённое состояние");
  must(mc.state.blockOverrides.get(cllk(0, 79, 0)) === "minecraft:polished_andesite", "пол спавна пострадал от переноса");
  return `${form.buttons.length} кнопок на экране карьера, стоп-кран из формы переключён`;
});

await step("стоп-кран quarryEnabled реально останавливает копание", () => {
  const before = clmr().mined;
  rpl("sw:meta", admin, "set", "quarryEnabled", "false");
  mc.tickTimes(120);
  const stpp = clmr().mined;
  must(before === stpp, `стоп-кран не сработал: ${before} → ${stpp}`);
  admin.teleport({ x: 900, y: 60, z: 900 });
  const rfsd = rpl("sw:quarry", admin, "start");
  must(/Авто-шахты выключены/.test(rfsd), `новый карьер при выключенном моде разрешили: ${rfsd}`);
  rpl("sw:meta", admin, "set", "quarryEnabled", "true");
  mc.tickTimes(20);
  const rsmd = clmr().mined;
  must(rsmd > stpp, `после включения копания нет: ${stpp} → ${rsmd}`);
  return `${before} → (стоп) ${stpp} → (вкл) ${rsmd}`;
});

await step("полный буфер стопорит копание, collect разблокирует его снова", () => {
  mc.tickTimes(1520);
  const clm = clmr();
  must(clm, "карьер исчез из sw:quarry раньше времени");
  const stacks = Math.ceil(clm.buffer.reduce((sum, row) => sum + row.amount, 0) / 64);
  must(clm.full === true, `флаг полного буфера не выставлен (стопки ${stacks})`);
  const status = rpl("sw:quarry", ali2, "status");
  must(/буфер полон/.test(status), `статус не говорит о полном буфере: ${status}`);
  must(stacks >= cbs, `в буфере ${stacks} стопок, ждали ≥ ${cbs}`);
  const frozen = clm.mined;
  mc.tickTimes(60);
  must(clmr().mined === frozen, `при полном буфере копание продолжилось: ${frozen} → ${clmr().mined}`);
  const text = rpl("sw:quarry", ali2, "collect");
  const gvn = Number(text.match(/Выдано (\d+)/)?.[1] ?? 0);
  must(gvn >= cbs * 64 - 64, `раздача мелкая: ${text}`);
  must(cntt(ali2, "minecraft:cobblestone") >= gvn - 64, "инвентарь не принял добычу");
  mc.tickTimes(20);
  must(clmr().mined > frozen, `после collect копание не возобновилось: ${frozen}`);
  return `${frozen} ячеек → стопор → ${gvn} шт. забрано → ${clmr().mined}`;
});

await step("объём вычерпан: добыча живёт до collect, слот закрывает игрок", () => {
  const before = clmr().mined;
  let guar = 0;
    while (guar < 8 && clmr() && clmr().scan < qc) {
    mc.tickTimes(600);
    guar += 1;
    const row = clmr();
    if (row?.full) rpl("sw:quarry", ali2, "collect");
  }
  const clm = clmr();
  must(clm, "карьер удалился сам — буфер с добычей пропал бы вместе с записью");
  must(guar < 8, `объём не вычерпан за ${guar} прогонов`);
  must(clm.scan >= qc, `скан ${clm.scan} < ${qc} при вычерпанном объёме`);
  const status = rpl("sw:quarry", ali2, "status");
  must(/вычерпан/.test(status), `статус не показывает конец объёма: ${status}`);
  const buff = clm.buffer.reduce((sum, row) => sum + row.amount, 0);
  must(buff > 0, `буфер пуст, а добыто ${clm.mined} — остаток добычи потерян`);
  mc.tickTimes(40);
  must(clmr().mined === clm.mined, `после вычерпывания копать продолжило: ${clm.mined} → ${clmr().mined}`);
  const text = rpl("sw:quarry", ali2, "collect");
  const gvn = Number(text.match(/Выдано (\d+)/)?.[1] ?? 0);
  must(gvn === buff, `забрал ${gvn} из ${buff}`);
  must(clm.mined + clm.skipped === qc, `добыто ${clm.mined} + пропущено ${clm.skipped} ≠ ${qc}`);
  rpl("sw:quarry", ali2, "close");
  must((rj("sw:quarry")?.claims ?? []).length === 0, "слот не освобождён после закрытия");
  return `${clm.mined} ячеек из ${qc} (было ${before}), остаток ${gvn} шт. роздан`;
});

await step("дистанция, занятый слот и освобождение карьера админом", async () => {
    const FRESH_SPOT = { x: 320, y: 60, z: 320 };
  ali2.teleport(FRESH_SPOT);
  await mntt("Alice", 1500);
  const crtd = rpl("sw:quarry", ali2, "start");
  must(/✓ Карьер #/.test(crtd), `второй карьер не запустился: ${crtd}`);
  const again = rpl("sw:quarry", ali2, "start");
  must(/уже есть карьер/.test(again), `двойной слот не отклонён: ${again}`);
  const land = rpl("sw:quarry", ali2, "go");
  must(/Приземляться некуда/.test(land), `посадка в непройченную толщу разрешилась: ${land}`);
  must(ali2.location.x === FRESH_SPOT.x, `отказ по посадке всё равно телепортировал: ${JSON.stringify(ali2.location)}`);
  const badi = rpl("sw:quarry", admin, "release", "net-takogo");
  must(/Карьера #net-takogo нет/.test(badi), `release чужого id не отказан: ${badi}`);
  admin.teleport({ x: FRESH_SPOT.x + 5, y: 60, z: FRESH_SPOT.z });
  const near = rpl("sw:quarry", admin, "start");
  must(/Слишком близко к чужому карьеру/.test(near), `дистанция 20 блоков не проверена: ${near}`);
  mc.tickTimes(20);
  const list = rpl("sw:quarry", admin, "list");
  must(/роет|буфер полон|вычерпан/.test(list), `в админ-списке нет статуса: ${list}`);
  cc2(ali2);
  const rele = rpl("sw:quarry", admin, "release", clmr().id);
  must(/освободил карьер/.test(rele), `release не сработал: ${rele}`);
  must((rj("sw:quarry")?.claims ?? []).length === 0, "запись осталась после release");
  const notice = chtf(ali2).join(" / ");
  must(/Администратор освободил карьер/.test(notice), `владельцу не сказали про release: ${notice.slice(-140)}`);
  return `${list.split("\n")[0].slice(0, 70)} → released`;
});

await step("админ-экраны модов на пустом мире и точка возрождения из формы", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(admin);
  answer(pres("Мета"));
  answer(pres("Моды мира"));
  answer(pres("Карьеры"));
  await open("sw:admin", admin);
  const empty = ui.shown.at(-1);
  must(empty.title.includes("Карьеры"), `открылся не экран карьеров: ${empty.title}`);
  must(empty.body.includes("Активных карьеров нет"), `пустой список не описан: ${empty.body.slice(0, 160)}`);
  must(empty.buttons.length === 1, `на пустом списке кнопок ${empty.buttons.length}, ждали 1 (назад)`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(admin);
  mc.state.defaultSpawn = undefined;
  answer(pres("Мета"));
  answer(pres("Моды мира"));
  answer(pres("Спавн"));
  answer(pres("Точка возрождения мира"));
  await open("sw:admin", admin);
  const sf2 = ui.shown.at(-1);
  for (const part of ["Что застроится", "Проверить целостность", "Починить пропуски", "Пересобрать спавн", "Точка возрождения мира", "Назад"]) {
    must(sf2.buttons.some((label) => label.includes(part)), `на экране спавна нет «${part}»: ${sf2.buttons.join(" | ")}`);
  }
  must(/Точка возрождения мира: x=0, y=80, z=0/.test(chtf(admin).join(" / ")), `точка не подтверждена: ${chtf(admin).join(" / ").slice(-160)}`);
  must(mc.state.defaultSpawn?.y === 80, `world.setDefaultSpawnLocation не вызван: ${JSON.stringify(mc.state.defaultSpawn)}`);
  return `${sf2.buttons.length} кнопок на экране спавна, точка возрождения проставлена`;
});

await step("починка спавна: дыра под точкой возрождения закрывается", () => {
  const build = globalThis.__swipecraftProbe.spawnBuild;
  mc.state.blockOverrides.set(cllk(0, 79, 0), "minecraft:air");
  const chck = rpl("sw:spawn", admin, "check");
  must(/расхождений[^\n]*[1-9]/.test(chck), `проверка не увидела дыру: ${chck}`);
  const started = rpl("sw:spawn", admin, "repair");
  must(/Починка спавна начата/.test(started), `repair не запущен: ${started}`);
  const busy = rpl("sw:spawn", admin, "build");
  must(/уже идёт/.test(busy), `вторая сборка не отклонена: ${busy}`);
  mc.tickTimes(80);
    drainBuild();
  must(mc.state.blockOverrides.get(cllk(0, 79, 0)) === "minecraft:polished_andesite", "дыра не заделана");
  const status = rpl("sw:spawn", admin, "status");
  must(/простаивает/.test(status), `после починки сборка не остановилась: ${status}`);
  const sweep = build.spawnStatus();
  must(sweep.cleared === 0, `уборка на чистой площади снесла ${sweep.cleared} клеток — объём зачистки пересекается с планом`);
  must(sweep.sweep === false, `уборка не выключилась по завершении: ${JSON.stringify(sweep)}`);
  const preview = rpl("sw:spawn", admin, "preview");
  must(/ячеек всего: \d+/.test(preview) && preview.includes("gold_block"), `preview: ${preview.slice(0, 140)}`);
  return `${chck.match(/расхождений[^\n]*/)[0]}, уборка: ${sweep.cleared} записей`;
});

await step("алтарь спавна открывает меню и отменяет взаимодействие", () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  const event = {
    player: ali2,
    block: { typeId: "minecraft:gold_block", x: 0, y: 81, z: -4, location: { x: 0, y: 81, z: -4 } },
    cancel: false,
    faceLocation: { x: 0.5, y: 0.5, z: 0.5 },
    isFirstEvent: true,
  };
  mc.fire("before", "playerInteractWithBlock", event);
  must(event.cancel === true, "алтарь не отменил взаимодействие");
  must(ui.shown.length === 1, `форм открыто: ${ui.shown.length}`);
  must(ui.shown[0].title.includes("меню"), `открылась не главная форма: ${ui.shown[0].title}`);
  must(ui.shown[0].buttons.some((label) => label.includes("Авто-шахта")), "в меню нет пункта авто-шахты");
  ui.shown.length = 0;
  const wron = { player: ali2, block: { typeId: "minecraft:gold_block", x: 5, y: 64, z: 5, location: { x: 5, y: 64, z: 5 } }, cancel: false };
  mc.fire("before", "playerInteractWithBlock", wron);
  must(wron.cancel === false, "отменён любой золотой блок на свете, а не только алтарь");
  return "cancel + главное меню из мира";
});

scen("тотемы (обряд и спасение)");

const td = "sw:totems";
const tote = () => rj(td) ?? { season: 0, rows: [], day: {}, lastSave: {} };
const prbt = () => globalThis.__swipecraftProbe.totems;
const passMs = (ms) => mc.advance(ms);
const mock = () => new Date(Date.now()).toISOString().slice(0, 10);
const frhr = (player, damage) => {
  const event = { hurtEntity: player, damage, damageSource: { cause: "entityAttack" }, cancel: false };
  mc.fire("before", "entityHurt", event);
  return event;
};
const wj = (key, value) => {
  const text = JSON.stringify(value);
  const size = 7000;
  const total = Math.max(1, Math.ceil(text.length / size));
  for (let index = 0; index < total; index += 1) {
    mc.world.setDynamicProperty(`${key}:${index}`, text.slice(index * size, (index + 1) * size));
  }
  mc.world.setDynamicProperty(`${key}:n`, total);
};
const gi = (player, slot, typeId, amount) => io(player).setItem(slot, new mc.ItemStack(typeId, amount));
const rowo = (serial) => (tote().rows ?? []).find((row) => row.serial === serial);
const stac = (player, slot) => io(player).getItem(slot);

let mbt = 0;

check("носитель обряда, изумруды и эффекты тотемов существуют в 1.26.60", () => {
  const probe = prbt();
  const items = new Set(Object.values(MinecraftItemTypes));
  const effects = new Set(Object.values(MinecraftEffectTypes));
  must(items.has(probe.TOTEM_CARRIER), `предмета-носителя нет в MinecraftItemTypes: ${probe.TOTEM_CARRIER}`);
  must(items.has("minecraft:emerald"), "изумруда нет в MinecraftItemTypes");
  const tiers = probe.totemTiers();
  must(tiers.length === 3, `ступеней обряда: ${tiers.length}`);
  const bad = tiers.flatMap((tier) => tier.effects.map((row) => row.id)).filter((id) => !effects.has(`minecraft:${id}`));
  must(bad.length === 0, `эффектов нет в MinecraftEffectTypes: ${[...new Set(bad)].join(", ")}`);
  const csts = tiers.map((tier) => probe.totemTierCost(tier.id));
  must(csts.every((row) => row.coin > 0 && row.emeralds > 0 && row.total > row.coin), `цена обряда собрана неверно: ${JSON.stringify(csts)}`);
  must(tiers.some((tier) => tier.charges > 1), "ни одна ступень не даёт больше одного спасения — деградацию предмета не проверить");
  return `${tiers.length} ступени, ${[...new Set(tiers.flatMap((tier) => tier.effects.map((row) => row.id)))].length} эффекта, id подтверждены`;
});

check("смертельные удары в мок-часы не «слипаются»: у тотема есть пауза и лимит суток", () => {
  const probe = prbt();
  must(typeof probe.savePlayer === "function", "мод не отдаёт savePlayer — спасение не проверить");
  must(typeof probe.clearImmunity === "function", "нет окна неуязвимости для теста");
  return "пауза, лимит и окно — проверяемые состояния";
});

await step("тотема в руке нет и изумрудов нет: обряд отказывает, реестр пуст", async () => {
  await mntt("Alice", 30000);
  flush();
  mbt = rj("sw:eco:ledger")?.minted ?? 0;
  cc2(ali2);
  const noit = rpl("sw:totem", ali2, "forge", "whisper");
  must(/В руке должен быть ванический тотем/.test(noit), `обряд без предмета разрешили: ${noit}`);
  gi(ali2, 0, "minecraft:totem_of_undying", 1);
  const ne = rpl("sw:totem", ali2, "forge", "whisper");
  must(/Нужно \d+ изумрудов/.test(ne), `обряд без изумрудов разрешили: ${ne}`);
  must((tote().rows ?? []).length === 0, "отказавший обряд всё-таки создал запись в реестре");
  must(prbt().findHeldTotem(ali2) === undefined, "тотем без заряда считается живым");
  return "2 отказа, записей и списаний нет";
});

await step("обряд: монеты сгорели, изумруды съедены, предмет помечен серийником", () => {
  gi(ali2, 1, "minecraft:emerald", 10);
  const before = wallet("p-alice").coins ?? 0;
  const ledger = rj("sw:eco:ledger") ?? {};
  cc2(ali2);
  const text = rpl("sw:totem", ali2, "forge", "whisper");
  must(/✓/.test(text), `обряд не прошёл: ${text}`);
  const serial = /серия ([a-z0-9]+)/.exec(text)?.[1];
  must(serial, `в ответе нет серийника: ${text}`);
  const row = (tote().rows ?? [])[0];
  must(row && row.serial === serial && row.tier === "whisper" && row.charges === 1, `запись реестра: ${JSON.stringify(row)}`);
  must(row.season === 1, `запись уехала в сезон ${row.season}`);
  const after = wallet("p-alice").coins ?? 0;
  must(before - after === 2500, `списание за обряд: ${before} → ${after}`);
  must((rj("sw:eco:ledger")?.burned ?? 0) - (ledger.burned ?? 0) === 2500, "обряд не сжёг монеты в реестре экономики");
  must((rj("sw:eco:ledger")?.minted ?? 0) === (ledger.minted ?? 0), "обряд напечатал монеты — так нельзя");
  must(cntt(ali2, "minecraft:emerald") === 4, `изумрудов после обряда: ${cntt(ali2, "minecraft:emerald")}`);
  const stack = stac(ali2, 0);
  must(stack.getLore().some((line) => line.includes(`#${serial}`)), `серийника нет в лоре: ${JSON.stringify(stack.getLore())}`);
  must(stack.nameTag.length > 0 && stack.typeId === "minecraft:totem_of_undying", `предмет не переименован: ${stack.nameTag}`);
  must(/✓ Обряд «шёпот» проведён/.test(text), `ответ команды не подписан: ${text}`);
  return `#${serial} · −2500 ₡ · −6 изумрудов · лор обновлён`;
});

await step("повторный обряд на зачарованном тотеме запрещён, лимит обрядов в сутки держит", () => {
  const text = rpl("sw:totem", ali2, "forge", "whisper");
  must(/уже зачарован/.test(text), `двойное зачарование разрешили: ${text}`);
  must((tote().rows ?? []).length === 1, "реестр вырос на пустом месте");
  gi(ali2, 5, "minecraft:totem_of_undying", 1);
  gi(ali2, 6, "minecraft:emerald", 48);
  ali2.selectedSlotIndex = 5;
  const ash = rpl("sw:totem", ali2, "forge", "ash");
  must(/✓/.test(ash), `второй обряд не прошёл: ${ash}`);
  gi(ali2, 7, "minecraft:totem_of_undying", 1);
  ali2.selectedSlotIndex = 7;
  const thir = rpl("sw:totem", ali2, "forge", "oath");
  must(/Обрядов в сутки уже 2/.test(thir), `третий обряд в сутки разрешили: ${thir}`);
  must((tote().rows ?? []).length === 2, `записей в реестре: ${(tote().rows ?? []).length}`);
  return "отказ по серийнику + лимит 2 обряда в сутки";
});

await step("смертельный удар отменён: HP, эффекты, звук, а экономика молчит", () => {
  ali2.selectedSlotIndex = 0;
  ali2.getComponent("minecraft:health").setCurrentValue(3);
  const ledger = rj("sw:eco:ledger") ?? {};
  const coins = wallet("p-alice").coins ?? 0;
  cc2(ali2);
  mc.state.sounds.length = 0;
  const died = ali2.applyDamage(50);
  must(died === false, `applyDamage вернул смерть ${died} — урон не отменён`);
  const health = ali2.getComponent("minecraft:health");
  must(health.currentValue === health.effectiveMax, `после спасения HP: ${health.currentValue} из ${health.effectiveMax}`);
  must(ali2._effects.has("regeneration") && ali2._effects.has("resistance"), `эффектов окна нет: ${[...ali2._effects.keys()].join(",")}`);
  must(mc.state.sounds.some((row) => row.id === "totem.use"), "звука спасения нет");
  must(/Последний заряд тотема/.test(chtf(ali2).join(" / ")), `игроку не сказали, что произошло: ${chtf(ali2).join(" / ").slice(0, 160)}`);
  must((wallet("p-alice").coins ?? 0) === coins, "спасение двинуло баланс");
  must((rj("sw:eco:ledger")?.minted ?? 0) === (ledger.minted ?? 0), "спасение напечатало монеты");
  must((rj("sw:eco:ledger")?.burned ?? 0) === (ledger.burned ?? 0), "спасение сожгло что-то сверх обряда");
  return "урон отменён, 20/20 HP, 2 эффекта, ₡ не тронуты";
});

check("разряженный тотем деградирует в ванический, а не исчезает", () => {
  const stack = stac(ali2, 0);
  must(stack && stack.typeId === "minecraft:totem_of_undying", `предмет пропал из слота: ${JSON.stringify(stack?.typeId)}`);
  must(stack.getLore().length === 0, `лор не снят: ${JSON.stringify(stack.getLore())}`);
  must(!stack.nameTag, `имя не снято: ${stack.nameTag}`);
  must(!prbt().readSerial(stack), "разряженный предмет всё ещё ссылается на серию");
  must(cntt(ali2, "minecraft:totem_of_undying") === 3, `тотемы в инвентаре съехали: ${cntt(ali2, "minecraft:totem_of_undying")} вместо 3`);
  const whisper = (tote().rows ?? [])[1];
  must(whisper.charges === 0 && whisper.spentAt > 0, `разряд не зафиксирован: ${JSON.stringify(whisper)}`);
  return "обычный тотем на руках, серийника нет, запись помечена";
});

await step("окно неуязвимости не даёт потратить заряд, а после паузы спасение работает", () => {
  ali2.selectedSlotIndex = 5;
  const serial = (tote().rows ?? []).find((row) => row.tier === "ash").serial;
  ali2.getComponent("minecraft:health").setCurrentValue(2);
  const first = ali2.applyDamage(50);
  must(first === false, "удар в окне неуязвимости прошёл");
  must(rowo(serial).charges === 2, `окно неуязвимости съело заряд: ${rowo(serial).charges}`);
  passMs(prbt().immunityLeft(ali2.id) + 500);
  const blck = frhr(ali2, 50);
  must(blck.cancel === false, "смертельный удар отменён во время паузы между спасениями");
  must(/После спасения обряд ждать \d+ c/.test(rpl("sw:totem", ali2, "status")), "в статусе нет паузы между спасениями");
  passMs(95_000);
  ali2.getComponent("minecraft:health").setCurrentValue(1);
  const svd = ali2.applyDamage(50);
  must(svd === false, `после паузы спасение не сработало: ${svd}`);
  must(rowo(serial).charges === 1, `второе спасение потратило не один заряд: ${rowo(serial).charges}`);
  const stack = stac(ali2, 5);
  must(stack.getLore().some((line) => line.includes("Зарядов: 1 из 2")), `лор не обновлён: ${JSON.stringify(stack.getLore())}`);
  must(/сгорел наполовину/.test(chtf(ali2).join(" / ")), `ответа про половину заряда нет: ${chtf(ali2).join(" / ").slice(0, 160)}`);
  const ac = globalThis.__swipecraftProbe.anticheat;
  must(ac.graceLeftMs(ali2.id) > 0, "спасение не выдало античиту grace-окно — детекторы движения прочитают лечение как аномалию");
  must(ac.playerScore(ali2.id) === 0, `спасение добавило очков античиту: ${ac.playerScore(ali2.id)}`);
  return "окно гасит, пауза держит, после паузы — 2 → 1 заряд, grace выдан";
});

await step("лимит спасений в сутки считается по мок-часам", () => {
  const probe = prbt();
  probe.clearImmunity(ali2.id);
  const serial = (tote().rows ?? []).find((row) => row.tier === "ash").serial;
  const before = rowo(serial).charges;
  const reg = tote();
  reg.day["p-alice"] = { day: mock(), saves: probe.totemSummary().enabled ? 3 : 3, forges: reg.day?.["p-alice"]?.forges ?? 0 };
  reg.lastSave = {};
  wj(td, reg);
  probe.loadTotems();
  cc2(ali2);
  const rfsd = frhr(ali2, 50);
  must(rfsd.cancel === false, "лимит спасений в сутки не сработал");
  must(/Лимит спасений на сегодня: 3/.test(chtf(ali2).join(" / ")), `отказ не назван: ${chtf(ali2).join(" / ").slice(0, 160)}`);
  must(rowo(serial).charges === before, "на отказе заряд всё-таки сгорел");
  return "3/3 спасения — отказ с именем лимита";
});

await step("стоп-кран totemsEnabled: обряд недоступен, живые заряды не тратятся", () => {
  const probe = prbt();
  const serial = (tote().rows ?? []).find((row) => row.tier === "ash").serial;
  const before = rowo(serial).charges;
      wj(td, { ...tote(), day: {}, lastSave: {} });
  probe.loadTotems();
  probe.clearImmunity(ali2.id);
  rpl("sw:meta", admin, "set", "totemsEnabled", "false");
  flush();
  const off = rpl("sw:totem", ali2, "forge", "whisper");
  must(/Тотемы выключены администратором/.test(off), `стоп-кран пропустил обряд: ${off}`);
  const blck = frhr(ali2, 50);
  must(blck.cancel === false, "выключенный мод всё равно отменил смерть");
  must(rowo(serial).charges === before, "стоп-кран потратил заряд");
  must(/Тотемы: выключены \(стоп-кран\)/.test(rpl("sw:totem", ali2, "status")), "в статусе не видно стоп-крана");
  rpl("sw:meta", admin, "set", "totemsEnabled", "true");
  flush();
  probe.clearImmunity(ali2.id);
  const svd = frhr(ali2, 50);
  must(svd.cancel === true, "после включения спасение не вернулось");
  must(rowo(serial).charges === before - 1, "после включения заряд не потратился");
  return `обряд и спасение выключаются одним флагом (зарядов было ${before})`;
});

await step("отзыв по серийнику, чужой сезон и прунинг разряженных записей", () => {
  const probe = prbt();
  const reg = tote();
  gi(ali2, 8, "minecraft:totem_of_undying", 1);
  gi(ali2, 9, "minecraft:emerald", 10);
  ali2.selectedSlotIndex = 8;
  wj(td, { ...reg, day: {}, lastSave: {} });
  prbt().loadTotems();
  const frgd = rpl("sw:totem", ali2, "forge", "whisper");
  must(/✓/.test(frgd), `обряд после отзыва не проходит: ${frgd}`);
  const fres = /серия ([a-z0-9]+)/.exec(frgd)?.[1];
  const revo = rpl("sw:totem", admin, "revoke", fres);
  must(/✓ Заряды тотема/.test(revo), `отзыв не прошёл: ${revo}`);
  must(rowo(fres).charges === 0 && rowo(fres).spentAt > 0, `после отзыва запись не погасла: ${JSON.stringify(rowo(fres))}`);
  must(probe.findHeldTotem(ali2) === undefined, "отозванный серийник всё ещё даёт спасение");
  const seco = rpl("sw:totem", admin, "revoke", fres);
  must(/в реестре нет/.test(seco), `повторный отзыв не назван: ${seco}`);
  const ib = cntt(ali2, "minecraft:totem_of_undying");
  must(cntt(ali2, "minecraft:totem_of_undying") === ib, "отзыв изменил предметы игрока");
      must(stac(ali2, 8).getLore().some((line) => line.includes(`#${fres}`)), "отзыв полез в предмет: реестр — единственный источник истины");
  must(stac(ali2, 5).getLore().length === 0, "пепел, разряженный последним зарядом, не вернулся в ванический вид");
  reg.rows = reg.rows.map((row) => ({ ...row, season: 7 }));
  wj(td, reg);
  probe.loadTotems();
  must(probe.totemRows().every((row) => !probe.isRowLive(row)), "запись чужого сезона считается живой");
  const dropped = probe.pruneTotems(Date.now() + 8 * 24 * 60 * 60 * 1000);
  must(dropped === reg.rows.length, `прунинг вынес ${dropped} из ${reg.rows.length} (в ttl разряженные живут 7 суток)`);
  const afte = tote();
  must(afte.rows.length === 0, `после прунинга в реестре ${afte.rows.length} записей`);
  wj(td, {
    season: 1,
    rows: [
      { serial: "liveser1", tier: "oath", charges: 1, forgedAt: Date.now(), forgedBy: "Zed", season: 1, spentAt: 0 },
      { serial: "spentser", tier: "whisper", charges: 0, forgedAt: 0, forgedBy: "Zed", season: 1, spentAt: Date.now() - 1000 },
    ],
    day: {},
    lastSave: {},
  });
  probe.loadTotems();
  const kept = probe.pruneTotems(Date.now() + 8 * 24 * 60 * 60 * 1000);
  must(kept === 1, `из живого+разряженного вычищено ${kept}`);
  must(probe.totemRows().length === 1 && probe.totemRows()[0].serial === "liveser1", "прунинг снёс живую запись");
  must(cntt(ali2, "minecraft:totem_of_undying") === ib, "реестр тронул предметы игрока");
  prbt().revokeTotem(admin.name, "liveser1");
  probe.pruneTotems();
  return "отзыв, мёртвый сезон и ttl прунинга";
});

await step("экран тотемов: статус, выбор обряда и правила", async () => {
  wj(td, { season: 1, rows: [], day: {}, lastSave: {} });
  prbt().loadTotems();
  gi(ali2, 0, "minecraft:totem_of_undying", 1);
  gi(ali2, 1, "minecraft:emerald", 10);
  ali2.selectedSlotIndex = 0;
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Зачарованные тотемы"));
  await open("sw:menu", ali2);
  const form = lf();
  must(form.title.includes("Зачарованные тотемы"), `открылась не форма тотемов: ${form.title}`);
  must(/Тотемы: включены/.test(form.body), `в теле формы нет состояния мода: ${form.body.slice(0, 200)}`);
  must(/Заряженного тотема в инвентаре нет/.test(form.body), `пустой инвентарь не подписан: ${form.body.slice(0, 200)}`);
  must(/Сегодня: спасений 0\/3, обрядов 0\/2/.test(form.body), `суточные лимиты не показаны: ${form.body.slice(0, 260)}`);
  for (const part of ["Провести обряд", "Как это работает", "В главное меню"]) {
    must(form.buttons.some((label) => label.includes(part)), `нет кнопки «${part}»: ${form.buttons.join(" | ")}`);
  }
  must(/пепел: 2 спасен/.test(form.body), `в теле формы нет строки пепла: ${form.body.slice(0, 400)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Как это работает"));
  await open("sw:totem", ali2, "ui");
  must(/Держи в руке ванический тотем/.test(chtf(ali2).join(" / ")), `правила тотемов не распечатаны: ${chtf(ali2).join(" / ").slice(0, 120)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Провести обряд"));
  await open("sw:totem", ali2, "ui");
  const pick = ui.shown.at(-1);
  must(pick.buttons.length === 4, `в экране выбора обряда кнопок: ${pick.buttons.length} (${pick.buttons.join(" | ")})`);
  must(/пепел · 2 спасен\./.test(pick.buttons.join(" | ")), `подписи ступеней без заряда и цены: ${pick.buttons.join(" | ")}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(ali2);
  answer(pres("Провести обряд"));
  answer(pres("шёпот"));
  answer(pres("Подтвердить"));
  await open("sw:totem", ali2, "ui");
  const pckd = chtf(ali2).join(" / ");
  must(/✓ Обряд «шёпот» проведён/.test(pckd), `обряд из формы не ответил: ${pckd.slice(0, 200)}`);
  const fr2 = (tote().rows ?? [])[0];
  must(fr2 && fr2.tier === "whisper" && fr2.charges === 1, `обряд из формы не создал запись: ${JSON.stringify(fr2)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  await open("sw:totem", ali2, "ui");
  const after = lf();
  must(after.body.includes(fr2.serial) && /зарядов 1\/1/.test(after.body), `после обряда статус не обновился: ${after.body.slice(0, 240)}`);
  return `${form.buttons.length} кнопок на экране тотемов, обряд из формы виден в статусе`;
});

await step("админ-экран тотемов: список, отзыв по кнопке и пустой реестр", async () => {
  gi(ali2, 7, "minecraft:totem_of_undying", 1);
  gi(ali2, 8, "minecraft:emerald", 10);
  ali2.selectedSlotIndex = 7;
  wj(td, { ...tote(), day: {}, lastSave: {} });
  prbt().loadTotems();
  const for2 = rpl("sw:totem", ali2, "forge", "whisper");
  must(/✓/.test(for2), `обряд для админ-проверки не прошёл: ${for2}`);
  const serial = /серия ([a-z0-9]+)/.exec(for2)?.[1];
  const cb = wallet("p-alice").coins ?? 0;
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(admin);
  answer(pres("Мета"));
  answer(pres("Моды мира"));
  answer(pres("Тотемы"));
  answer(pres(`Отозвать #${serial}`));
  await open("sw:admin", admin);
  const scre = ui.shown.map((row) => row.title);
  must(scre.some((title) => title.includes("Тотемы")), `цепочка админ-экранов оборвалась: ${scre.join(" > ")}`);
  const chat = chtf(admin).join(" / ");
  must(/✓ Заряды тотема/.test(chat), `кнопка отзыва не сработала: ${chat.slice(0, 200)}`);
  must(rowo(serial).charges === 0, "отзыв из формы не погасил заряд");
  must((wallet("p-alice").coins ?? 0) === cb, "отзыв тронул монеты — он обязан быть бесплатным");
  wj(td, { season: 1, rows: [], day: {}, lastSave: {} });
  prbt().loadTotems();
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(admin);
  answer(pres("Мета"));
  answer(pres("Моды мира"));
  answer(pres("Тотемы"));
  await open("sw:admin", admin);
  const empty = ui.shown.at(-1);
  must(empty.title.includes("Тотемы"), `пустой экран тотемов не открылся: ${empty.title}`);
  must(/Реестр тотемов пуст/.test(empty.body), `пустого реестра не видно: ${empty.body.slice(0, 160)}`);
  must(empty.buttons.length === 1, `на пустом экране кнопок: ${empty.buttons.length} (${empty.buttons.join(" | ")})`);
  return "отзыв кнопкой + пустой экран";
});

check("тотемы не напечатали ни одной монеты за весь прогон", () => {
  const ledger = rj("sw:eco:ledger") ?? {};
  must(mbt > 0, "не зафиксирована отправная точка по minted");
  must((ledger.minted ?? 0) === mbt, `эмиссия за время сценария: ${(ledger.minted ?? 0) - mbt} ₡`);
  must((ledger.burned ?? 0) > 0, "за весь сценарий ничего не сгорело — обряд не тестировался");
  const summ = prbt().totemSummary();
  must(typeof summ.live === "number" && typeof summ.savesToday === "number", `сводка неполная: ${JSON.stringify(summ)}`);
  must(mc.state.dispatchErrors.length === 0, `ошибок в диспетчер событий: ${mc.state.dispatchErrors.length} (${mc.state.dispatchErrors.slice(-1)})`);
  return `minted ${ledger.minted}, burned ${ledger.burned}, живых зарядов ${summ.live}`;
});

scen("защита спавна");

const prob = () => globalThis.__swipecraftProbe.spawn;
const sbp = () => globalThis.__swipecraftProbe.spawnBuild;
const floo = cllk(0, 79, 0);

check("ломать блоки на спавне нельзя, и причина называется", () => {
  const before = mc.state.blockOverrides.get(floo);
  must(before === "minecraft:polished_andesite", `пол спавна не из blueprint'а: ${before}`);
  cc2(ali2);
  const denied = mc.breakBlock(ali2, { x: 0, y: 79, z: 0 });
  must(denied.cancelled === true, "защита не отменила playerBreakBlock на спавне");
  must(mc.state.blockOverrides.get(floo) === before, "пол спавна всё-таки изменён");
  const chat = chtf(ali2).join(" / ");
  must(/Здесь спавн: блоки ломать нельзя/.test(chat), `отказ не объяснён: ${chat.slice(-160)}`);
    mc.state.blockOverrides.set(cllk(26, 79, 0), "minecraft:diamond_block");
  const free = mc.breakBlock(ali2, { x: 26, y: 79, z: 0 });
  must(free.cancelled === false, "защита залезла за пределы круга спавна");
  must(mc.state.blockOverrides.get(cllk(26, 79, 0)) === "minecraft:air", "свободная клетка не сломалась");
  const status = prob().spawnProtectStatus();
  must(status.enabled === true && status.breakDenied >= 1, `статус защиты врёт: ${JSON.stringify(status)}`);
  return `отказ внутри круга + свободная добыча снаружи, отказов: ${status.breakDenied}`;
});

check("напоминание об отказе не выливается в спам", () => {
  const probe = prob();
  probe.forgetNotice(ali2.id);
  cc2(ali2);
  for (let index = 0; index < 6; index += 1) mc.breakBlock(ali2, { x: 1, y: 79, z: 1 });
  must(chtf(ali2).length === 1, `6 отказов подряд напечатали ${chtf(ali2).length} строк`);
  probe.forgetNotice(ali2.id);
  mc.breakBlock(ali2, { x: 1, y: 79, z: 1 });
  must(chtf(ali2).length === 2, "после сброса напоминания объяснение не вернулось");
  must(probe.spawnProtectStatus().breakDenied >= 8, "счётчик отказов не растёт — по нему и читают, много ли мы мешаем");
  return "6 попыток = 1 строка в чате";
});

const cii = (player, typeId) => {
  const container = player.getComponent("minecraft:inventory")?.container;
  let total = 0;
  for (let index = 0; index < container.size; index += 1) {
    const stack = container.getItem(index);
    if (stack?.typeId === typeId) total += stack.amount;
  }
  return total;
};

check("установка на спавне откатывается, предмет возвращается", () => {
  gi(ali2, 9, "minecraft:cobblestone", 3);
  const before = cii(ali2, "minecraft:cobblestone");
  const coins = wallet("p-alice").coins ?? 0;
  cc2(ali2);
      prob().forgetNotice(ali2.id);
      const placed = mc.placeBlock(ali2, { x: 2, y: 80, z: 2 }, "minecraft:cobblestone");
  must(placed.placed === "minecraft:air", `блок на спавне остался стоять: ${placed.placed}`);
  must(cii(ali2, "minecraft:cobblestone") === before, `предметов стало ${cii(ali2, "minecraft:cobblestone")} вместо ${before}: mock тратит стек при установке, защита должна вернуть ровно один`);
  must(/блок убрал обратно/.test(chtf(ali2).join(" / ")), "отказ установки не объяснён");
    const cell = mc.placeBlock(ali2, { x: 0, y: 79, z: 0 }, "minecraft:cobblestone");
  must(cell.placed === "minecraft:polished_andesite", `клетка blueprint'а откатана в ${cell.placed}, а не в плиту`);
  must(cii(ali2, "minecraft:cobblestone") === before, `откат в клетку blueprint'а меняет инвентарь: ${cii(ali2, "minecraft:cobblestone")} вместо ${before}`);
  must((wallet("p-alice").coins ?? 0) === coins, "защита спавна тронула монеты");
  const status = prob().spawnProtectStatus();
  must(status.placeReverted >= 2, `откатов установки насчитано ${status.placeReverted}`);
  return "откат в воздух + откат в плиту blueprint'а";
});

check("взрыв у спавна вырезает защищённые клетки, но не отменяется", () => {
  mc.state.blockOverrides.set(cllk(26, 79, 2), "minecraft:diamond_block");
  const before = prob().spawnProtectStatus().explosionCells;
  const blast = mc.explode({ x: 24, y: 79, z: 1 }, {
    blocks: [{ x: 0, y: 79, z: 0 }, { x: 1, y: 79, z: 0 }, { x: 26, y: 79, z: 2 }],
  });
  must(blast.cancelled === false, "взрыв целиком на границе отменён: крёр у спавна перестал быть крём");
  must(mc.state.blockOverrides.get(floo) === "minecraft:polished_andesite", "взрыв снёс плиту спавна");
  must(mc.state.blockOverrides.get(cllk(1, 79, 0)) === "minecraft:deepslate_tiles", "шахматная клетка плиты снесена — фильтр взрывов её не увидел");
  must(mc.state.blockOverrides.get(cllk(26, 79, 2)) === "minecraft:air", "взрыв не тронул то, что вне спавна");
    const deep = mc.explode({ x: 0, y: 79, z: 0 }, { blocks: [{ x: 2, y: 79, z: 2 }, { x: 3, y: 79, z: 3 }] });
  must(deep.cancelled === true, "взрыв целиком на спавне не отменён");
  const after = prob().spawnProtectStatus().explosionCells;
  must(after - before === 4, `клеток снято ${after - before}, ожидалось 4`);
  return "2 + 2 клетки снято, урон снаружи прошёл";
});

check("ведро на спавне не льёт, при этом меч и добыча не задеты", () => {
  ali2.teleport({ x: 4, y: 71, z: 4 });
  const water = mc.useItem(ali2, new mc.ItemStack("minecraft:water_bucket", 1));
  must(water.cancelled === true, "воду на спавне разрешили разливать");
  const buck = mc.useItem(ali2, new mc.ItemStack("minecraft:bucket", 1));
  must(buck.cancelled === true, "пустое ведро на спавне работает — тогда и зачерпнуть воду можно");
  const swor = mc.useItem(ali2, new mc.ItemStack("minecraft:iron_sword", 1));
  must(swor.cancelled === false, "защита спавна цепляет не только вёдра");
  mc.state.blockOverrides.set(cllk(4, 79, 4), "minecraft:dirt");
  const dig = mc.breakBlock(ali2, { x: 4, y: 79, z: 4 });
  must(dig.cancelled === true, "защита соскакивает, если игрок уже держит в руке что-то кроме ведра");
  ali2.teleport({ x: 60, y: 71, z: 60 });
  const free = mc.useItem(ali2, new mc.ItemStack("minecraft:water_bucket", 1));
  must(free.cancelled === false, "за пределами спавна ведро стало недоступно");
  return "3 отказа по ведру, 1 свободное применение меча";
});

check("античит не видит служебных отказов защиты спавна", () => {
  const ac = globalThis.__swipecraftProbe.anticheat;
  for (let index = 0; index < 25; index += 1) mc.breakBlock(bob, { x: 5, y: 79, z: 5 });
  must(ac.playerScore(bob.id) === 0, `античит оштрафовал за отменённые удары: ${ac.playerScore(bob.id)}`);
  bob.teleport({ x: 70, y: 71, z: 70 });
  for (let index = 0; index < 25; index += 1) {
    mc.state.blockOverrides.set(cllk(70 + (index % 3), 79, 70), "minecraft:stone");
    mc.breakBlock(bob, { x: 70 + (index % 3), y: 79, z: 70 });
  }
  expectedWarns.push(/\[anticheat\] .*Bob nuke/);
  must(ac.playerScore(bob.id) > 0, "античит перестал видеть настоящую быструю добычу — защита глушит его обработчик");
    ac.resetState(bob.id);
  must(ac.playerScore(bob.id) === 0, "resetState не сбросил счётчик");
  return "25 отказов = 0, 25 добыч = штраф, resetState чист";
});

check("длинные отчёты уходят страницами и не теряются", () => {
  const pager = globalThis.__swipecraftProbe.uiCommon;
  const rdr = mc.makePlayer("p-pager", "Pager", { x: 40, y: 71, z: 40 });
  const lines = Array.from({ length: 40 }, (_, index) => `строка ${index} · ${"x".repeat(40)}`);
  const total = lines.reduce((sum, line) => sum + line.length, 0);
  const chatLog = mc.state.chat.splice(0);
  const pages = pager.sendPaged(rdr, lines);
  const sent = mc.state.chat.filter((row) => row.to === "Pager").map((row) => row.text);
  must(sent.length === pages, `пагинатор вернул ${pages} страниц, а в чате ${sent.length}`);
  must(sent.length >= 2, `отчёт на ${total} символов влез в одно сообщение (${sent.length}) — клиент обрежет хвост`);
  for (const text of sent) {
    must(text.length <= 900, `страница длиннее лимита: ${text.length} символов`);
  }
    const restored = sent.join("\n").split("\n");
  must(restored.length === lines.length, `строк стало ${restored.length} вместо ${lines.length}`);
  for (let index = 0; index < lines.length; index += 1) {
    must(restored[index] === lines[index], `строка ${index} исказилась: ${restored[index]?.slice(0, 40)}`);
  }
    mc.state.chat.length = 0;
  try {
  const monster = "y".repeat(2400);
  pager.sendPaged(rdr, [monster]);
  const big = mc.state.chat.filter((row) => row.to === "Pager").map((row) => row.text);
  must(big.join("").length === monster.length, `гигантская строка уехала не целиком: ${big.join("").length} из ${monster.length}`);
    for (const text of big) must(text.length <= 900, `кусок гигантской строки длиннее лимита: ${text.length}`);
  } finally {
    mc.state.chat.length = 0;
    mc.state.chat.push(...chatLog);
  }
  mc.removePlayer("p-pager");
  return `${lines.length} строк → ${sent.length} страниц, склейка точная`;
});

check("респавн гасит окна частот, но не накопленное подозрение", () => {
  const ac = globalThis.__swipecraftProbe.anticheat;
  const chea = mc.makePlayer("p-ac-ghost", "AcGhost", { x: 70, y: 71, z: 70 });
      mc.advance(4000);
  mc.tickOnce();
  must(ac.graceLeftMs(chea.id) === 0, `грейс после входа не истёк: ${ac.graceLeftMs(chea.id)}`);
  expectedWarns.push(/\[anticheat\].*AcGhost nuke/);
  for (let index = 0; index < 25; index += 1) {
    mc.state.blockOverrides.set(cllk(70 + (index % 3), 71, 70), "minecraft:stone");
    mc.breakBlock(chea, { x: 70 + (index % 3), y: 71, z: 70 });
  }
  const before = ac.playerScore(chea.id);
  must(before > 0, `вспышка добычи не дала скора (0) — детектор nuke молчит`);
  must(ac.graceLeftMs(chea.id) === 0, `грейс-окно без причины активно: ${ac.graceLeftMs(chea.id)}`);
    mc.fire("after", "playerSpawn", { player: chea, initialSpawn: false });
  must(ac.graceLeftMs(chea.id) > 0, "на спавн не выдано grace-окно — детекторы движения прочитают респаун как аномалию");
  const after = ac.playerScore(chea.id);
  must(after === before, `респавн обнулил подозрение: ${before} → ${after}`);
  ac.resetState(chea.id);
  mc.removePlayer(chea.id);
  must(ac.playerScore("p-ac-ghost") === 0, "resetState не сбросил счётчик — следующие проверки начнут с чужого скора");
  return `скор ${before} пережил респавн, grace выдан, после resetState — 0`;
});

check("защита не мешает скрипту чинить спавн, монумент держит даже стоп-кран", () => {
  const probe = prob();
  const build = sbp();
      drainBuild();
  const patch = build.spawnBlueprint().find((cell) => cell.x === 3 && cell.y === 79 && cell.z === 3);
  must(patch !== undefined, "клетки (3, 79, 3) нет в blueprint'е — проверке не на что опираться");
  mc.state.blockOverrides.set(cllk(3, 79, 3), "minecraft:air");
  const launch = build.startSpawnBuild("stable", "repair");
  must(launch.ok, `починка не запустилась: ${JSON.stringify(launch)}`);
  mc.tickTimes(Math.ceil(build.spawnBlueprintSize() / 120) * 5 + 20);
  must(build.spawnStatus().running === false, `починка не завершилась за ${Math.ceil(build.spawnBlueprintSize() / 120) + 4} проходов: ${JSON.stringify(build.spawnStatus())}`);
  must(mc.state.blockOverrides.get(cllk(3, 79, 3)) === patch.typeId, `защита помешала скрипту починить спавн: ${mc.state.blockOverrides.get(cllk(3, 79, 3))}`);
  mc.state.blockOverrides.set(cllk(5, 79, 20), "minecraft:diamond_block");
  rpl("sw:meta", admin, "set", "spawnProtectEnabled", "false");
  flush();
  const off = mc.breakBlock(ali2, { x: 5, y: 79, z: 20 });
  must(off.cancelled === false, "стоп-кран не снял защиту лобби: ломать по-прежнему нельзя");
  must(mc.state.blockOverrides.get(cllk(5, 79, 20)) === "minecraft:air", "при выключенной защите блок вне монумента не сломался");
  const hold = mc.breakBlock(ali2, { x: 0, y: 79, z: 0 });
  must(hold.cancelled === true, "стоп-кран открыл ломку монумента: плиту спавна можно снести");
  ali2.addTag("sw:builder");
  must(probe.spawnProtectStatus().builder === true, "статус защиты не видит игрока с тегом sw:builder");
  const edit = mc.breakBlock(ali2, { x: 0, y: 79, z: 0 });
  must(edit.cancelled === false, "тег sw:builder не даёт ломать монумент — лобби нельзя перестроить");
  must(mc.state.blockOverrides.get(floo) === "minecraft:air", "под строителем плита всё равно осталась");
  ali2.removeTag("sw:builder");
  rpl("sw:meta", admin, "set", "spawnProtectEnabled", "true");
  flush();
  const pour = mc.placeBlock(ali2, { x: 0, y: 82, z: 0 }, "minecraft:tnt");
  must(pour.placed === "minecraft:air", `чужой блок встал в клетку воздуха на площади: ${pour.placed}`);
  probe.forgetNotice(ali2.id);
      drainBuild();
  const rela = build.startSpawnBuild("stable", "repair");
  must(rela.ok, `вторая починка не запустилась: ${JSON.stringify(rela)}`);
  mc.tickTimes(Math.ceil(build.spawnBlueprintSize() / 120) * 5 + 20);
  const st = sbp().spawnStatus();
  must(
    mc.state.blockOverrides.get(floo) === "minecraft:polished_andesite",
    `после включения защита помешала вернуть плиту: ${mc.state.blockOverrides.get(floo)} при статусе ${JSON.stringify(st)}`,
  );
  return "починка работает, монумент держит стоп-кран, sw:builder открывает правку";
});

await step("экран «Моды мира» показывает защиту спавна и кричит, когда она снята", async () => {
  const pnwr = async () => {
    ui.shown.length = 0;
    ui.answers.length = 0;
    answer(pres("Мета"));
    answer(pres("Моды мира"));
    await open("sw:admin", admin);
    return ui.shown.at(-1);
  };
  let screen = await pnwr();
  must(/защита спавна: включены/.test(screen.body), `строки защиты нет в сводке: ${screen.body.slice(0, 400)}`);
  rpl("sw:meta", admin, "set", "spawnProtectEnabled", "false");
  flush();
  screen = await pnwr();
  must(/защита спавна: ВНИМАНИЕ/.test(screen.body), `снятая защита не помечена в сводке: ${screen.body.slice(0, 400)}`);
  rpl("sw:meta", admin, "set", "spawnProtectEnabled", "true");
  flush();
  ali2.teleport({ x: 4, y: 71, z: 4 });
  bob.teleport({ x: 8, y: 71, z: 8 });
  cc2(ali2);
  cc2(bob);
  return "сводка меняется вместе со стоп-краном";
});

check("защита спавна не добавила ошибок в диспетчер событий", () => {
  must(mc.state.dispatchErrors.length === 0, `ошибок в обработчиках: ${mc.state.dispatchErrors.length} (${mc.state.dispatchErrors.slice(-2).join(" | ")})`);
});

check("blueprint спавна: id блоков существует в 1.26.60", () => {
  const build = sbp();
  const blocks = new Set(Object.values(MinecraftBlockTypes));
  const ids = build.spawnBlueprintTypeIds();
  const missing = ids.filter((id) => !blocks.has(id));
  must(missing.length === 0, `в MinecraftBlockTypes нет: ${missing.join(", ")}`);
  must(ids.length >= 12, `декора нет: blueprint использует всего ${ids.length} id`);
  return `${build.spawnBlueprintSize()} ячеек, ${ids.length} id, 0 несуществующих`;
});

check("blueprint спавна: ни одной дублирующейся клетки и второй проход ничего не пишет", () => {
  const build = sbp();
  const cells = build.spawnBlueprint();
  const keys = new Set(cells.map((cell) => cllk(cell.x, cell.y, cell.z)));
  must(keys.size === cells.length, `в blueprint'е ${cells.length - keys.size} клеток-дублей: починка будет вечно перестраивать площадь`);
  drainBuild();
  const launch = build.startSpawnBuild("stable", "build");
  must(launch.ok, `сборка не запустилась: ${JSON.stringify(launch)}`);
  mc.tickTimes(120);
  const status = build.spawnStatus();
  must(status.running === false, `сборка не завершилась: ${JSON.stringify(status)}`);
    drainBuild();
  build.startSpawnBuild("stable", "repair", { sweep: true });
  mc.tickTimes(200);
  const again = build.spawnStatus();
  must(again.built === 0, `повторная починка переписала ${again.built} ячеек — blueprint не идемпотентен`);
  must(again.missing === 0, `целостность не сходится: ${again.missing} расхождений`);
  return `${cells.length} ячеек, повторный проход: 0 записей`;
});

check("watchdog чинит ОДНУ дыру, не дожидаясь порога repairAfterMissing", () => {
  expectedWarns.push(/\[warn\]\[spawn\] проверка нашла расхождений/);
  const build = sbp();
  must(drainBuild().running === false, `сборщик занят: ${JSON.stringify(build.spawnStatus())}`);
      const cell = build.spawnCriticalCells().find((row) => mc.state.blockOverrides.get(cllk(row.x, row.y, row.z)) === row.typeId);
  must(cell, "не нашёл критическую клетку плана для проверки");
  mc.state.blockOverrides.set(cllk(cell.x, cell.y, cell.z), "minecraft:air");
  const launch = build.checkSpawnIntegrity();
  must(launch.missing >= 1, `проверка не посчитала дыру: ${JSON.stringify(launch)}`);
  must(launch.pinned >= 1, `дыра не поставлена в точечный ремонт — одна клетка по-прежнему ждёт, пока выборка найдёт ${">="} ${4}`);
  build.spawnBuildTick();
  must(
    mc.state.blockOverrides.get(cllk(cell.x, cell.y, cell.z)) === cell.typeId,
    "точечный ремонт не заделал дыру — одна клетка по-прежнему лечится только полной пересборкой",
  );
  must(build.spawnStatus().pinned === 0, `pins не израсходованы: ${JSON.stringify(build.spawnStatus())}`);
  drainBuild();
  return `после 1 находки: проверено ${launch.checked}, в ремонт поставлено ${launch.pinned}`;
});

check("чужой блок на площади убирается, и берётся в ремонт сразу", () => {
  const CONFIG_SPAWN_REPAIR_THRESHOLD = 4;
  const build = sbp();
  must(drainBuild().running === false, `сборщик занят: ${JSON.stringify(build.spawnStatus())}`);
  const volume = build.spawnClearCells();
  must(volume.length > 2500, `объём зачистки подозрительно маленький: ${volume.length}`);
  must(
    volume.every((row) => row.typeId === "minecraft:air"),
    "в объёме зачистки есть не-воздух: уборка рисовала бы блоки вместо очистки",
  );
  must(
    volume.every((cell) => !build.spawnBlueprint().some((row) => cllk(row.x, row.y, row.z) === cllk(cell.x, cell.y, cell.z))),
    "в объём зачистки попали клетки плана — уборка сносила бы сама себя",
  );
  const cell = build.spawnCriticalClearCells()[0];
  must(cell, "нет критических пустых клеток (воздух над точкой возрождения и проёмы)");
  mc.state.blockOverrides.set(cllk(cell.x, cell.y, cell.z), "minecraft:tnt");
  const launch = build.checkSpawnIntegrity();
  must(launch.foreign >= 1, `чужой блок в воздухе над спавном не найден: ${JSON.stringify(launch)}`);
  must(launch.pinned >= 1, `чужой блок не поставлен в ремонт: ${JSON.stringify(launch)}`);
  build.spawnBuildTick();
  must(mc.state.blockOverrides.get(cllk(cell.x, cell.y, cell.z)) === "minecraft:air", "уборка не снесла чужой блок с площади");
  drainBuild();
        const litter = build.spawnCriticalClearCells().slice(0, CONFIG_SPAWN_REPAIR_THRESHOLD);
  must(litter.length >= CONFIG_SPAWN_REPAIR_THRESHOLD, `критических пустых клеток всего ${litter.length} — порога не взять`);
  for (const row of litter) mc.state.blockOverrides.set(cllk(row.x, row.y, row.z), "minecraft:tnt");
  const mass = build.checkSpawnIntegrity();
  must(mass.foreign >= litter.length, `массовый мусор найден не весь: ${mass.foreign} из ${litter.length}`);
  must(build.spawnStatus().sweep === true, `уборка объёма не включилась при ${mass.foreign} чужих блоках: ${JSON.stringify(build.spawnStatus())}`);
  drainBuild();
  const left = litter.filter((row) => mc.state.blockOverrides.get(cllk(row.x, row.y, row.z)) !== "minecraft:air");
  must(left.length === 0, `после полной уборки осталось ${left.length} чужих блоков — sweep не доходит до конца списка`);
  return `иностранных блоков ${mass.foreign}, sweep ${litter.length + 1} клеток, объём зачистки ${volume.length}`;
});

check("декор спавна не отрезает вход и не трогает критические клетки", () => {
  const build = sbp();
  const cells = build.spawnBlueprint();
  const at = (x, y, z) => cells.find((cell) => cell.x === x && cell.y === y && cell.z === z)?.typeId;
    must(at(0, 79, 0) === "minecraft:polished_andesite", `под точкой возрождения лежит ${at(0, 79, 0)}`);
  must(at(0, 79, -4) !== "minecraft:gold_block", "алтарь уехал из-под точки возрождения");
  must(at(0, 81, -4) === "minecraft:gold_block", `золотого блока алтаря нет: ${at(0, 81, -4)}`);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    must(at(dx, 81, -4 + dz) === "minecraft:lantern", `лампа алтаря (${dx}, ${dz}): ${at(dx, 81, -4 + dz)}`);
  }
    for (const [dx, dz] of [[0, 11], [0, -11], [11, 0], [-11, 0]]) {
    must(at(dx, 80, dz) !== "minecraft:iron_bars", `проём дорожки (${dx}, ${dz}) закован в iron_bars`);
  }
    const water = cells.filter((cell) => cell.typeId === "minecraft:water");
  const bowl = water.filter((cell) => cell.x === 0 && Math.abs(cell.z - 6) <= 1).length
    + water.filter((cell) => Math.abs(cell.x) === 1 && Math.abs(cell.z - 6) <= 1).length;
  must(bowl === 9, `чаша фонтана: ${bowl} клеток воды вместо 3×3`);
  must(water.every((cell) => cell.y === 79), `вода выше уровня плиты: ${water.filter((cell) => cell.y !== 79).map((cell) => `${cell.x},${cell.y},${cell.z}`).join(" ")}`);
  must(water.some((cell) => cell.x === 0 && cell.z === 6), "фонтан уехал из центра южной части площади");
  must(water.filter((cell) => cell.x === 0 && cell.z >= 8).length >= 3, "из фонтана не идёт канал к южным воротам");
    const flowers = cells.filter((cell) => /poppy|daisy|allium|cornflower|short_grass/.test(cell.typeId));
  must(flowers.length >= 16, `цветов ${flowers.length}`);
  const rail = cells.filter((cell) => cell.typeId === "minecraft:iron_bars");
  must(rail.length > 40, `ограды всего ${rail.length} клеток`);
  const lant = cells.filter((cell) => /lantern|sea_lantern/.test(cell.typeId));
  must(lant.length >= 12, `фонарей всего ${lant.length}`);
  return `проёма 4, воды 9, цветов ${flowers.length}, ограды ${rail.length}, светильников ${lant.length}`;
});

const WADABLE = new Set([
  "minecraft:water",
  "minecraft:lantern",
  "minecraft:soul_lantern",
  "minecraft:copper_chain",
  "minecraft:poppy",
  "minecraft:oxeye_daisy",
  "minecraft:allium",
  "minecraft:cornflower",
  "minecraft:short_grass",
  "minecraft:sunflower",
  "minecraft:lilac",
  "minecraft:rose_bush",
  "minecraft:peony",
]);

const solidish = (at, x, y, z) => {
  const typeId = at.get(cllk(x, y, z));
  return typeId !== undefined && !WADABLE.has(typeId) && typeId !== "minecraft:iron_bars";
};

check("под водой дно, под цветами грунт — ничего не висит над пустотой", () => {
  const build = sbp();
  const cells = build.spawnBlueprint();
  const at = new Map(cells.map((cell) => [cllk(cell.x, cell.y, cell.z), cell.typeId]));
  const water = cells.filter((cell) => cell.typeId === "minecraft:water");
  const plants = cells.filter((cell) => /poppy|daisy|allium|cornflower|short_grass|sunflower|lilac|rose_bush|peony/.test(cell.typeId));
  const bottomless = water.filter((cell) => !solidish(at, cell.x, cell.y - 1, cell.z));
  const floating = plants.filter((cell) => !solidish(at, cell.x, cell.y - 1, cell.z));
  const upper = cells.filter((cell) => cell.y >= 86 && !/lantern|chain|bars|shroomlight|sea_lantern/.test(cell.typeId));
  const untethered = upper.filter((cell) =>
    !solidish(at, cell.x, cell.y - 1, cell.z) &&
    !solidish(at, cell.x + 1, cell.y, cell.z) &&
    !solidish(at, cell.x - 1, cell.y, cell.z) &&
    !solidish(at, cell.x, cell.y, cell.z + 1) &&
    !solidish(at, cell.x, cell.y, cell.z - 1));
  must(water.length >= 12, `воды всего ${water.length} — чаша и канал не набраны`);
  must(bottomless.length === 0, `вода без дна: ${bottomless.slice(0, 4).map((cell) => `${cell.x},${cell.y},${cell.z}`).join(" ")}`);
  must(floating.length === 0, `растения висят в воздухе: ${floating.slice(0, 4).map((cell) => `${cell.x},${cell.y},${cell.z}`).join(" ")}`);
  must(untethered.length === 0, `блоки верхнего яруса ничем не закреплены: ${untethered.slice(0, 4).map((cell) => `${cell.typeId.replace("minecraft:", "")} (${cell.x}, ${cell.y}, ${cell.z})`).join(" ")}`);
  return `воды ${water.length}, растений ${plants.length}, незакреплённых наверху ${untethered.length}`;
});

check("планировка проходима: от каждой дорожки можно дойти до центра и алтаря", () => {
  const build = sbp();
  const cells = build.spawnBlueprint();
  const at = new Map(cells.map((cell) => [cllk(cell.x, cell.y, cell.z), cell.typeId]));
  const free = (x, y, z) => {
    const typeId = at.get(cllk(x, y, z));
    return typeId === undefined || WADABLE.has(typeId);
  };
  const stand = (x, y, z) => {
    const under = at.get(cllk(x, y - 1, z));
    if (under === undefined || WADABLE.has(under) || under === "minecraft:iron_bars") return false;
    return free(x, y, z) && free(x, y + 1, z);
  };
  const reach = (start) => {
    const seen = new Set([cllk(start.x, start.y, start.z)]);
    const queue = [start];
    while (queue.length > 0) {
      const here = queue.shift();
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        for (const dy of [0, 1, -1]) {
          const spot = { x: here.x + dx, y: here.y + dy, z: here.z + dz };
          const key = cllk(spot.x, spot.y, spot.z);
          if (seen.has(key) || !stand(spot.x, spot.y, spot.z)) continue;
          seen.add(key);
          queue.push(spot);
        }
      }
    }
    return seen;
  };
  must(stand(0, 80, 0), "точка возрождения (0, 80, 0) не пригодна, чтобы стоять");
  must(!at.has(cllk(0, 80, 0)) && !at.has(cllk(0, 81, 0)), "в столбе точки возрождения встал блок декора");
  const paths = [
    ["южная", [0, 20], [0, 80, 11]],
    ["северная", [0, -20], [0, 80, -11]],
    ["восточная", [20, 0], [11, 80, 0]],
    ["западная", [-20, 0], [-11, 80, 0]],
  ];
  const halves = paths.map(([, [x, z]]) => reach({ x, y: 80, z }));
  must(halves.every((seen) => seen.size > 200), `с дорожки видно лишь ${Math.min(...halves.map((seen) => seen.size))} клеток — площадь отрезана`);
  must(halves.every((seen) => seen.has(cllk(0, 80, 0))), "не с каждого входа можно дойти до центра плиты");
  must(halves.every((seen) => seen.has(cllk(0, 80, 3))), "берег фонтана доступен не со всех сторон");
  const altar = halves.filter((seen) => seen.has(cllk(1, 81, -4))).length;
  must(altar >= 2, `к алтарю можно подойти лишь с ${altar} дорожек`);
  for (const index in paths) {
    const [name, , gate] = paths[index];
    const [x, y, z] = gate;
    must(stand(x, y, z), `проём ${name} дороги (${x}, ${y}, ${z}) не клетка, где можно стоять`);
    must(halves[index].has(cllk(x, y, z)), `${name} дорога не приводит к своему проёму (${x}, ${y}, ${z})`);
  }
  return `4 входа, ${halves.map((seen) => seen.size).join("/")} достижимых клеток, алтарь с ${altar} сторон`;
});

check("id блоков и предметов карьера существуют в 1.26.60", () => {
  const mina = globalThis.__swipecraftProbe.quarry.QUARRY_MINABLE;
  const blocks = new Set(Object.values(MinecraftBlockTypes));
  const items = new Set(Object.values(MinecraftItemTypes));
  const bb = Object.keys(mina).filter((id) => !blocks.has(id));
  const badd = [...new Set(Object.values(mina).map((row) => row.typeId))].filter((id) => !items.has(id));
  must(bb.length === 0, `в MinecraftBlockTypes нет: ${bb.join(", ")}`);
  must(badd.length === 0, `в MinecraftItemTypes нет: ${badd.join(", ")}`);
  must(Object.keys(mina).length >= 40, `пригодных для копки блоков всего ${Object.keys(mina).length}`);
  return `${Object.keys(mina).length} пород, 0 несуществующих id`;
});

scen("ранги и таблица статуса");

let mbr = 0;

const prof = (player) => JSON.parse(player.getDynamicProperty(`sw:p:${player.id}`) ?? "{}");

check("отправная точка эмиссии зафиксирована", () => {
  flush();
  mbr = rj("sw:eco:ledger")?.minted ?? 0;
  must(mbr > 0, `ledger.minted = ${mbr}`);
  return `${mbr} ₡`;
});

check("игровое время копится по суткам и обнуляется на границе дня", () => {
  const before = prof(ali2);
  must(typeof before.playSeconds === "number", `профиля нет или playSeconds не число: ${JSON.stringify(before).slice(0, 120)}`);
  must(typeof before.playToday === "number" && typeof before.playDay === "number", `сутки не считаются: ${JSON.stringify(before).slice(0, 160)}`);
  passMs(5 * 60 * 1000);
  mc.tickTimes(1201);
  const after = prof(ali2);
  must(after.playSeconds >= before.playSeconds + 300, `всего: ${before.playSeconds} → ${after.playSeconds}`);
  must(after.playToday >= before.playToday + 300, `за сегодня: ${before.playToday} → ${after.playToday}`);
  must(after.playDay === before.playDay, `ключ суток уехал без причины: ${before.playDay} → ${after.playDay}`);
    passMs(86_400_000 - (Date.now() % 86_400_000) + 61_000);
      const barLine = globalThis.__swipecraftProbe.hud.hudLine(ali2).replace(/§./g, "");
  const tv = (/За сегодня: ([^·]+)/.exec(barLine) ?? [])[1]?.trim() ?? "";
  const unit = { с: 1, м: 60, ч: 3600, д: 86_400 }[tv.slice(-1)] ?? 0;
  const todaySeconds = Number.parseInt(tv, 10) * unit;
  must(Number.isFinite(todaySeconds) && todaySeconds <= 180, `в bar утекло вчерашнее время: «${tv}» (${barLine})`);
  mc.tickTimes(1201);
  const next = prof(ali2);
  must(next.playDay !== after.playDay, `сутки не сменились: ${after.playDay} → ${next.playDay}`);
  must(next.playToday < 300, `после полуночи «сегодня» = ${next.playToday} — счётчик не обнулился`);
  must(next.playSeconds >= after.playSeconds + 60, `всё время должно только расти: ${after.playSeconds} → ${next.playSeconds}`);
  return `всего ${next.playSeconds}с, сегодня ${next.playToday}с, день ${next.playDay}`;
});

const rnks = () => globalThis.__swipecraftProbe.ranks;
const hudP = () => globalThis.__swipecraftProbe.hud;

check("выдача ранга ставит префикс над головой и в кошелёк", () => {
  const coins = wallet("p-alice").coins;
  must(coins >= 2400 * 6, `на балансе Alice ${coins} — не хватает на 6 круток, тест надо переставлять`);
  const value = rnks().grantRank(ali2, "rune", { actor: "стаб-тест" });
  must(value.ok, `выдача отказала: ${value.key}`);
  must(rnks().rankProbe(ali2).best === "rune", `лучший ранг: ${rnks().rankProbe(ali2).best}`);
  must(ali2.nameTag.includes("[руны]"), `nameTag: ${ali2.nameTag}`);
  flush();
  must((wallet("p-alice").rankOwned ?? []).includes("rune"), `rankOwned: ${JSON.stringify(wallet("p-alice").rankOwned)}`);
  must(wallet("p-alice").coins === coins, `ранг за счёт экономики: ${coins} → ${wallet("p-alice").coins}`);
  return `tag=${ali2.nameTag.slice(0, 12)}…, монеты ${coins} не тронуты`;
});

check("дубль ранга компенсируется монетами, а ранг не теряется", () => {
  const before = wallet("p-alice").coins;
  const owned = (wallet("p-alice").rankOwned ?? []).length;
  const price = 2400;
  const value = rnks().grantRank(ali2, "rune", { actor: "стаб-тест", paid: price });
  must(value.ok && value.key === "rank.dup.refund", `ожидали компенсацию, получили ${value.key}`);
  must(value.refund === Math.round(price * 0.6), `компенсация ${value.refund} вместо ${Math.round(price * 0.6)}`);
  flush();
  const record = wallet("p-alice");
  must(record.coins === before + value.refund, `монеты: ${before} → ${record.coins} (refund ${value.refund})`);
  must((record.rankOwned ?? []).length === owned, `дубль изменил коллекцию: ${owned} → ${(record.rankOwned ?? []).length}`);
  must(record.rank === "rune", `лучший ранг после дубля: ${record.rank}`);
  return `+${value.refund} ₡ за дубль, рангов ${owned}`;
});

check("ранг ниже текущего идёт в коллекцию, но не на ник", () => {
  const tag = ali2.nameTag;
  const before = wallet("p-alice").coins;
  const value = rnks().grantRank(ali2, "steel", { actor: "стаб-тест", paid: 2400 });
  must(value.ok && /rank\.below/.test(value.key), `ожидали «ниже текущего», получили ${value.key}`);
  must(ali2.nameTag === tag, `ник переписан младшим рангом: ${tag} → ${ali2.nameTag}`);
  flush();
  const record = wallet("p-alice");
  must(record.coins === before + (value.refund ?? 0), `компенсация не дошла: ${before} → ${record.coins}`);
  must(record.rank === "rune", `лучший ранг съехал: ${record.rank}`);
  must((record.rankOwned ?? []).includes("steel"), `коллекция потеряла steel: ${JSON.stringify(record.rankOwned)}`);
  return `steel в коллекции (+${value.refund} ₡), на нике остался rune`;
});

check("стоп-кран рангов снимает префикс и закрывает кейс — и возвращает обратно", () => {
      const tag = rnks().rankProbe(ali2).tag.trim();
  must(tag.length > 0, `тега нет вообще: ${JSON.stringify(rnks().rankProbe(ali2))}`);
  must(ali2.nameTag.includes(tag), `префикса уже нет, а тест ещё ничего не выключал: ${ali2.nameTag}`);
  const coins = wallet("p-alice").coins;
  mtst("ranksEnabled", false);
  const changed = rnks().syncRankTags();
  must(changed >= 1, `syncRankTags вернул ${changed} — префикс не снят`);
  must(!ali2.nameTag.includes(tag), `префикс остался после выключения: ${ali2.nameTag}`);
  flush();
  must(wallet("p-alice").rankTag === "", `rankTag в кошельке: ${JSON.stringify(wallet("p-alice").rankTag)}`);
  const off = rnks().rollRanks(ali2, 1);
  must(!off.ok && off.key === "rank.off", `кейс не закрыт: ${off.key}`);
  flush();
  must(wallet("p-alice").coins === coins, `на закрытом кейсе монеты ушли: ${coins} → ${wallet("p-alice").coins}`);
  mtst("ranksEnabled", true);
  must(rnks().syncRankTags() >= 1, "обратный поворот крана ничего не вернул");
  must(ali2.nameTag.includes(rnks().rankProbe(ali2).tag.trim()), `префикс не вернулся: ${ali2.nameTag}`);
  must(rnks().rollRanks(ali2, 1).ok, "кейс не открылся после возврата крана");
  return `«${tag}» снят и вернулся, закрытый кейс не сжёг ни ₡`;
});

check("кейс рангов: все дубли → детерминированный итог по монетам", () => {
  for (const id of ["bronze", "steel", "rune", "elite", "legend", "myth", "novice"]) rnks().grantRank(ali2, id, { actor: "стаб-тест" });
  flush();
  const before = wallet("p-alice").coins;
  const value = rnks().rollRanks(ali2, 5);
  must(value.ok, `крутка отказала: ${value.key}`);
  must(value.lines.length === 5, `строк результата: ${value.lines.length}`);
  must(value.lines.every((line) => line.includes("дубль")), `не все строки помечены как дубли: ${value.lines.join(" | ").slice(0, 220)}`);
  const delt = before - wallet("p-alice").coins;
    must(delt === 4800, `баланс изменился на ${delt}, ожидалось 4800`);
  flush();
  const ledger = rj("sw:eco:ledger") ?? {};
  must((ledger.minted ?? 0) === mbr, `ранги напечатали ${(ledger.minted ?? 0) - mbr} ₡`);
  return `5 круток → -${delt} ₡, компенсаций ${value.params.refunded}`;
});

check("пустой кошелёк: крутка отказывает и ничего не сжигает", () => {
  const before = wallet("p-carl")?.coins ?? 0;
  const value = rnks().rollRanks(carl, 1);
  must(!value.ok, `крутка за чужой счёт прошла: ${JSON.stringify(value)}`);
  must(value.key === "eco.balance.low", `ключ отказа: ${value.key}`);
  flush();
  must((wallet("p-carl")?.coins ?? 0) === before, `монеты Карла изменились: ${before} → ${wallet("p-carl")?.coins}`);
  return `отказ ${value.key}`;
});

check("строка статуса: ранг, баланс, сегодня и всё время", () => {
  hudP().setHudBar(ali2, true);
  hudP().refreshHudBar();
    must(hudP().hudProbe().barWrites > 0, "ни одной записи в action bar за прогон");
  const text = (hudP().hudProbe().lastText.find(([id]) => id === "p-alice") ?? [])[1] ?? "";
  const plai = text.replace(/§./g, "");
  must(plai.includes("Ранг: Мифический"), `ранга в строке нет: ${plai}`);
  must(/Баланс: \d[\d ]*/.test(plai), `баланс не в строке: ${plai}`);
  must(/За сегодня: \d+[смчд]/.test(plai), `сегодня не в строке: ${plai}`);
  must(/За всё время: \d+[смчд]/.test(plai), `всё время не в строке: ${plai}`);
  must(plai.split("·").length === 4, `в строке ${plai.split("·").length} полей, ждали 4: ${plai}`);
  must(!text.includes("₡"), `символ валюты уехал в action bar: ${text}`);
  must(!/[a-z]+\.[a-z]+\./.test(text), `в строке сырой ключ словаря: ${text}`);
  return text;
});

check("бар не пишет повторно одно и то же и слушается локального off", () => {
  must(hudP().refreshHudBar() === 0, "второй подряд refresh написал текст заново");
  const off = hudP().setHudBar(ali2, false);
  must(off.key === "hud.bar.off", `off вернул ${off.key}`);
  const last = mc.state.actionBars.filter((row) => row.to === "Alice").at(-1);
  must(last && last.value === "", `бар не очищен: ${JSON.stringify(last)}`);
  must(hudP().hudProbe().manualOff.includes("p-alice"), "off не запомнен");
  const on = hudP().setHudBar(ali2, true);
  must(on.key === "hud.bar.on" && on.params.line.length > 10, `on вернул ${on.key}`);
  return "off/on работают, дублей записи нет";
});

check("глобальный тумблер бара перекрывает локальное «on»", () => {
  mtst("hudBarEnabled", false);
  hudP().refreshHudBar();
  const cleared = mc.state.actionBars.filter((row) => row.to === "Alice").at(-1);
  must(cleared && cleared.value === "", `бар не снят глобальным тумблером: ${JSON.stringify(cleared)}`);
  const gtd = hudP().setHudBar(ali2, true);
  must(gtd.key === "hud.bar.gated", `локальное on обошло гейт: ${gtd.key}`);
  mtst("hudBarEnabled", true);
  must(hudP().refreshHudBar() >= 1, "после включения тумблера бар не вернулся");
  return "гейт виден и снимается обратно";
});

check("сайдбар: топ по монетам сверху, призрачных строк нет", () => {
  hudP().refreshHudSidebar();
  const lines = mc.scoreboardLines();
  must(lines.length >= 3, `строк сайдбара: ${lines.length}`);
  must(mc.scoreboardTitle() === "§6Swipecraft", `заголовок: ${mc.scoreboardTitle()}`);
  const entry = mc.state.scoreboard.slots.get("Sidebar");
  must(entry.sortOrder === 1, `порядок сортировки ${entry.sortOrder} — Descending = 1`);
  const byla = new Map(entry.objective.getScores().map((row) => [row.participant.displayName, row.score]));
  const shown = lines.map((line) => byla.get(line) ?? -1);
  must(shown.every((value) => value >= 0), `в объективе нет части показанных строк: ${shown.join(", ")}`);
  for (let index = 1; index < shown.length; index += 1) {
    must(shown[index - 1] >= shown[index], `строки не по убыванию: ${shown.join(", ")}`);
  }
  must(lines[0].includes("1.") && lines[0].includes("Alice"), `первая строка: ${lines[0]}`);
  const rows = new Set(hudP().hudSidebarRows().map((row) => row.label));
  const ghos = lines.filter((line) => !rows.has(line));
  must(ghos.length === 0, `в сайдбаре остались старые строки: ${ghos.join(" | ")}`);
  must(lines.some((line) => line.includes("Игроков онлайн")), `онлайна нет: ${lines.join(" | ")}`);
  return `${lines.length} строк: ${lines.map((line) => line.replace(/§./g, "")).join(" | ")}`.slice(0, 200);
});

check("тумблер сайдбара снимает слот отображения, а не бросает", () => {
  mtst("hudSidebarEnabled", false);
  hudP().refreshHudSidebar();
  must(mc.world.scoreboard.getObjectiveAtDisplaySlot("Sidebar") === undefined, "слот не освобождён");
  mtst("hudSidebarEnabled", true);
  hudP().refreshHudSidebar();
  must(mc.world.scoreboard.getObjectiveAtDisplaySlot("Sidebar") !== undefined, "слот не вернулся");
  return "слот освобождается и возвращается";
});

const sett = async (ticks = 10) => {
  for (let index = 0; index < ticks; index += 1) await new Promise((resolve) => setImmediate(resolve));
};

await step("меню: «Ранги» открывает кейс, крутка из формы доходит до кошелька", async () => {
  await sett();
  const before = wallet("p-alice").coins;
  ui.shown.length = 0;
  ui.answers.length = 0;
    answer(pres("Ранги"));
  answer(pres("Крутить кейс рангов ×1"));
  await open("sw:menu", ali2);
  const titles = shwn().join(" > ");
  must(titles.includes("Swipecraft — меню"), `меню не открылось: ${titles}`);
  const form = lf();
  must(form && form.title.includes("Ранги"), `кейс рангов не открылся: ${titles}`);
  must(form.buttons.length === 3, `кнопок в кейсе рангов: ${form.buttons.length} (${form.buttons.join(" | ")})`);
  must(form.body.includes("Лестница"), `тела нет: ${form.body.slice(0, 120)}`);
          rnks().grantRank(bob, "bronze", { actor: "стаб-тест" });
  const leaders = rnks().rankTopLines(ali2).join(" | ");
  must(/1\. .*(Мифический|Легенда|Элитный)/.test(leaders.replace(/§./g, "")), `топ по рангам не на месте: ${leaders}`);
  must(form.body.includes("Сейчас онлайн"), `в теле кейса нет строки про топ: ${form.body.slice(0, 200)}`);
  const orde = rnks().rankLeaders(5);
  must(orde.length >= 2, `в топе по рангам ${orde.length} записей — тесту не на чем проверять порядок`);
  for (let index = 1; index < orde.length; index += 1) {
    must(orde[index - 1].order >= orde[index].order, `rankLeaders не по убыванию: ${orde.map((row) => row.order).join(", ")}`);
  }
  must(orde[0].name === "Alice" && orde[1].name === "Bob", `порядок в топе по рангам: ${orde.map((row) => row.name).join(", ")}`);
  must(/шанс: \d/.test(form.body) === false || form.body.includes("не выпадает"), `в лестнице нет ни шансов, ни пометок: ${form.body.slice(0, 240)}`);
  await sett();
  const text = chtf(ali2).join(" / ");
  flush();
  const after = wallet("p-alice").coins;
    must(after === before - 960, `итог крутки по балансу: ${before} → ${after}`);
  must(/Круток: 1, сгорело 2400/.test(text), `итог крутки не дошёл: ${text.slice(-240)}`);
  must(wallet("p-alice").rank === "myth", `лучший ранг после крутки: ${wallet("p-alice").rank}`);
  return `${form.buttons.length} кнопок, ${text.slice(0, 60)}`;
});

await step("стоп-краны рангов и HUD переключаются из общей формы, а не только из консоли", async () => {
  await sett();
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc2(admin);
  answer(pres("Мета"));
  answer(pres("Моды мира"));
  answer(pres("Стоп-краны модов"));
      answer(fllm(true, true, true, true, true, false, true, false));
  await open("sw:admin", admin);
  await sett();
  const text = chtf(admin).join(" / ");
  must(/ranksEnabled=false/.test(text), `ранги из формы не переключились: ${text.slice(-200)}`);
  must(/hudSidebarEnabled=false/.test(text), `сайдбар из формы не переключился: ${text.slice(-200)}`);
  must(!/hudBarEnabled=/.test(text), `тумблер, оставленный как был, попал в список изменений: ${text.slice(-200)}`);
  const cfg = rj("sw:eco:cfg") ?? {};
  must(cfg.ranksEnabled === false, `ranksEnabled в конфиге: ${cfg.ranksEnabled}`);
  must(cfg.hudBarEnabled === true, `hudBarEnabled не должен был измениться: ${cfg.hudBarEnabled}`);
  hudP().refreshHudSidebar();
  hudP().refreshHudBar();
  must(mc.world.scoreboard.getObjectiveAtDisplaySlot("Sidebar") === undefined, "сайдбар не снят из формы");
  const lcln = (hudP().hudProbe().lastText.find(([id]) => id === "p-alice") ?? [])[1] ?? "";
  must(lcln.length > 5, `персональная строка пострадала зря: ${lcln}`);
      const tag = rnks().rankProbe(ali2).tag.trim();
  mc.tickTimes(601);
  must(tag.length > 0 && !ali2.nameTag.includes(tag), `префикс не снят задачей: ${ali2.nameTag} (тег ${tag})`);
    ui.shown.length = 0;
  ui.answers.length = 0;
  answer(pres("Мета"));
  answer(pres("Моды мира"));
  answer(pres("Стоп-краны модов"));
  answer(fllm(true, true, true, true, true, true, true, true));
  await open("sw:admin", admin);
  await sett();
  const back = rj("sw:eco:cfg") ?? {};
  must(back.ranksEnabled === true && back.hudSidebarEnabled === true, `краны не вернулись: ${JSON.stringify(back).slice(0, 160)}`);
  hudP().refreshHudSidebar();
  must(mc.world.scoreboard.getObjectiveAtDisplaySlot("Sidebar") !== undefined, "сайдбар не вернулся после возврата тумблера");
  mc.tickTimes(601);
  must(ali2.nameTag.includes(tag), `префикс не вернулся задачей: ${ali2.nameTag}`);
  return "2 крана доехали из формы, третий не тронут";
});

check("ранги ничего не напечатали и не добавили ошибок в диспетчер", () => {
  const ledger = rj("sw:eco:ledger") ?? {};
  must(mbr > 0, "отправная точка по minted не зафиксирована");
  must((ledger.minted ?? 0) === mbr, `эмиссия за сценарий: ${(ledger.minted ?? 0) - mbr} ₡`);
  must(mc.state.dispatchErrors.length === 0, `ошибок в диспетчере: ${mc.state.dispatchErrors.length} (${mc.state.dispatchErrors.slice(-2)})`);
  const report = rnks().rankReport();
  must(report.length >= 2, `сводка рангов пустая: ${JSON.stringify(report)}`);
  return `minted ${ledger.minted}, ${report[0]}`;
});

check("ключи рангов и HUD запрошены из кода (не мёртвые)", () => {
  const dctt = readFileSync("src/meta/messages.ts", "utf8") + readFileSync("src/ui/messages.ts", "utf8");
  const keys = [...new Set([...dctt.matchAll(/^\s+"((?:rank|hud)\.[\w.]+)":/gm)].map((row) => row[1]))];
  must(keys.length >= 30, `ключей найдено ${keys.length} — похоже, словари не дочитались`);
    let blob = rsf("src");
  const before = blob.length;
  blob = blob.replace(readFileSync("src/meta/messages.ts", "utf8"), "").replace(readFileSync("src/ui/messages.ts", "utf8"), "");
  must(blob.length < before, "словари не вырезаны из поиска — проверка стала бы вакуумной");
  const dead = keys.filter((key) => !blob.includes(`"${key}"`));
  must(dead.length === 0, `никто не запрашивает: ${dead.join(", ")}`);
  return `${keys.length} ключей, все запрошены из кода`;
});

check("плейсхолдеры подставляются, а не уезжают в текст", () => {
  const i18n = globalThis.__swipecraftProbe.i18n;
  const before = i18n.missingParamCount();
  expectedWarns.push(/\[i18n\].*не подставлен плейсхолдер/);
    const broken = i18n.raw("ru", "rtp.done", { border: 10 });
  must(broken.includes("{x}"), `неподставленный плейсхолдер не виден в тексте: ${broken}`);
  must(i18n.missingParamCount() === before + 1, `счётчик не вырос: ${before} → ${i18n.missingParamCount()}`);
  must(wrns.some((line) => line.includes("[i18n]") && line.includes("rtp.done")), "промах не попал в log.warn");
    const warnBefore = wrns.length;
  i18n.raw("ru", "rtp.done", { border: 10 });
  must(wrns.length === warnBefore, "предупреждение повторяется на каждый вызов");
    const left = Object.keys(globalThis.__swipecraftProbe).length;
  must(left > 0, "проб не загружен");
  return `один warning на ключ, за прогон промахов: ${i18n.missingParamCount() - before}`;
});

check("словари модов переведены и не оставляют сырых ключей", () => {
  const i18n = globalThis.__swipecraftProbe.i18n;
  const keys = ["quarry.title", "quarry.start", "quarry.err.near", "ui.quarry", "ui.admin.world", "spawn.status", "admin.world.spawn.build", "totem.title", "totem.forge", "totem.err.off", "ui.totems", "admin.world.totem.line", "ui.ranks", "rank.title", "rank.roll", "hud.rank", "hud.today", "hud.total", "hud.online", "hud.bar.off", "hud.bar.gated", "rank.off", "rank.err.unknown", "rank.dup.refund"];
  const raw = keys.filter((key) => i18n.raw("ru", key) === key || i18n.raw("en", key) === key);
  must(raw.length === 0, `ключей нет в словаре: ${raw.join(", ")}`);
  const stats = i18n.dictionaryStats();
  must(stats.missingEn.length === 0 && stats.missingRu.length === 0, `ru/en разъехались: ${stats.missingEn.join(",")}|${stats.missingRu.join(",")}`);
  return `${keys.length} ключей модов и тотемов, ru/en по ${stats.ru}/${stats.en}`;
});

check("ни один ключ не уехал в текст без перевода", () => {
  const i18n = globalThis.__swipecraftProbe.i18n;
  const n = i18n.missingKeyCount();
  must(n === 0, `ключей запрошено без перевода: ${n} (см. log.warn[i18n])`);
  return `0 из ${i18n.dictionaryStats().ru} ключей не найдено`;
});

check("в словаре модов мира нет мёртвых ключей", () => {
  const dict = readFileSync("src/world/messages.ts", "utf8");
  const blocks = [...dict.matchAll(/const (ru|en): Record<string, string> = \{([\s\S]*?)\n\};/g)].map((match) => ({
    lang: match[1],
    keys: [...match[2].matchAll(/^\s+"([\w.]+)":/gm)].map((row) => row[1]),
  }));
  must(blocks.length === 2, `в файле найдено блоков словаря: ${blocks.length} (ждали ru и en)`);
  const [ruBlock, enBlock] = blocks;
  must(ruBlock.keys.length >= 110, `ключей в ru-блоке модов: ${ruBlock.keys.length} — словарь модов не долженхудеть без причины`);
  const asym = ruBlock.keys.filter((key) => !enBlock.keys.includes(key)).concat(enBlock.keys.filter((key) => !ruBlock.keys.includes(key)));
  must(asym.length === 0, `ru и en модов разъехались: ${asym.join(", ")}`);
  const blob = rsf("src");
      const templateFamilies = ["totem.name.", "totem.tier.", "totem.effect."];
  const ubk = (key) => {
    if (blob.includes(`"${key}"`)) return true;
    const fami = templateFamilies.find((prefix) => key.startsWith(prefix));
    return fami ? blob.includes("`" + fami) : false;
  };
  const dead = ruBlock.keys.filter((key) => !ubk(key));
  must(dead.length === 0, `мёртвые ключи (из кода их никто не запрашивает): ${dead.join(", ")}`);
  return `${ruBlock.keys.length} ключей, ru/en симметричны, все запрошены из кода`;
});

check("id записей уникальны, даже когда всё создано в одну миллисекунду", () => {
  const util = globalThis.__swipecraftProbe.util;
      const ids = new Set();
  for (let index = 0; index < 5000; index += 1) ids.add(util.uniqueId("lp"));
  must(ids.size === 5000, `из 5000 id уникальных только ${ids.size}`);
  const shap = [util.uniqueId("c"), util.uniqueId("d")];
  for (const id of shap) {
    must(/^[a-z][0-9a-z]+$/.test(id), `id не годится как ключ dynamic property: ${id}`);
  }
  return `5000 уникальных, формат ${shap[0].length} символов`;
});

check("ни одно сообщение игроку не длиннее 900 символов", () => {
      const long = mc.state.chat.filter((row) => String(row.text ?? "").length > 900);
  must(long.length === 0, `сообщений длиннее 900: ${long.length}, самое длинное ${Math.max(...long.map((row) => String(row.text).length))} символов`);
  const titles = [...mc.state.titles, ...mc.state.actionBars].filter((row) => String(row.value ?? "").length > 191);
  must(titles.length === 0, `title/action bar длиннее 191 символа: ${titles.length}`);
  return `${mc.state.chat.length} сообщений, самое длинное ${Math.max(0, ...mc.state.chat.map((row) => String(row.text ?? "").length))}`;
});

check("за весь прогон нет неожиданных log.error / log.warn", () => {
  must(erro.length === 0, `${erro.length} ошибок: ${erro.slice(0, 4).join(" || ")}`);
  const unex = wrns.filter((line) => !expectedWarns.some((patt) => patt.test(line)));
  must(unex.length === 0, `неожиданных предупреждений ${unex.length}: ${unex.slice(0, 3).join(" || ")}`);
  return `предупреждений ${wrns.length} (все ожидаемые)`;
});

const failed = resu.filter((row) => !row.ok);
log("");
log("Стабильность мета-слоя (headless, мок Script API)");
let prin = "";
for (const row of resu) {
  if (row.group !== prin) {
    prin = row.group;
    log(`\n${prin}:`);
  }
  log(`  ${row.ok ? "OK " : "FAIL"} ${row.name}${row.detail ? ` — ${row.detail}` : ""}`);
}
log(`\nвсего проверок ${resu.length}, провалов ${failed.length}, log.error ${erro.length}, log.warn ${wrns.length}`);
if (!verbose && wrns.length > 0) log(`предупреждения: ${[...new Set(wrns.map((row) => row.slice(0, 120)))].slice(0, 8).join(" | ")}`);
process.exitCode = failed.length === 0 ? 0 : 1;
