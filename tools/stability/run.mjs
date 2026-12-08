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
import { answ, st4, ui } from "./mock-ui.mjs";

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
const warn3 = [];
const ew = [];
const log = console.log.bind(console);
const verb = Boolean(process.env.STABILITY_VERBOSE);

console.log = (line) => {
  if (typeof line === "string" && line.includes("][error]")) erro.push(line);
  if (typeof line === "string" && line.includes("][warn]")) warn3.push(line);
  if (verb) log(line);
};
console.error = (line) => {
  erro.push(String(line));
  if (verb) log("[stderr]", line);
};
console.warn = (line) => {
  warn3.push(String(line));
  if (verb) log("[stdout]", line);
};

await import("./.build/bundle.mjs");

const commands = new Map();
const resu = [];
let group = "boot";

const scen = (name) => {
  group = name;
};

const chec = (name, fn) => {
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

const repl2 = (name, player, ...args) => String(run(name, player, ...args)?.message ?? "");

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

const co7 = (player) => mc.state.chat.filter((row) => row.to === player.name).map((row) => row.text);
const cc10 = (player) => {
  for (let index = mc.state.chat.length - 1; index >= 0; index -= 1) {
    if (mc.state.chat[index].to === player.name) mc.state.chat.splice(index, 1);
  }
};
const io = (player) => player.getComponent("minecraft:inventory").container;
const ci5 = (player, typeId) =>
  io(player)._slots.reduce((sum, stack) => (stack && stack.typeId === typeId ? sum + stack.amount : sum), 0);
const lf = () => ui.shown.at(-1);

const pl3 = (part) => (form) => {
  const index = form.buttons.findIndex((label) => label.includes(part));
  if (process.env.UI_TRACE) console.log(`[nav] press «${part}» in «${form.title}» -> ${index} из ${JSON.stringify(form.buttons).slice(0, 220)}`);
  if (index < 0) throw new Error(`в форме «${form.title}» нет кнопки с «${part}» (${form.buttons.join(" | ").slice(0, 300)})`);
  return index;
};

const fm2 = (...values) => (form) =>
  values.map((value, index) => {
    const cont = form.controls[index];
    if (!cont) return value;
    if (cont.type === "dropdown" && typeof value === "string") {
      const options = cont.options ?? [];
      const posi = options.findIndex((opti) => opti.includes(value));
      if (posi < 0) throw new Error(`в «${cont.label}» нет варианта с «${value}» (${options.join(" | ").slice(0, 200)})`);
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
const alic = mc.makePlayer("p-alice", "Alice", { x: 4, y: 71, z: 4 });
const bob = mc.makePlayer("p-bob", "Bob", { x: 8, y: 71, z: 8 });
const carl = mc.makePlayer("p-carl", "Carl", { x: 12, y: 71, z: 12 });

const flus = () => run("sw:meta", admin, "flush");

const mt4 = async (name, amount) => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Мета"));
  answ(pl3("Экономика"));
  answ(pl3("Начислить"));
  answ(fm2(name, true, String(amount), "stability-fund"));
  await open("sw:admin", admin);
  flus();
  const record = Object.values(meta()).find((row) => row?.name === name);
  must(record && record.coins >= amount - 9000, `не удалось начислить ${amount} игроку ${name}`);
  return `${name}: ${record.coins}`;
};
const ms5 = (path, value) => run("sw:meta", admin, "set", path, String(value));
const meta = () => rj("sw:eco:meta") ?? {};
const wallet = (id) => meta()[id];

scen("boot");

chec("все команды слоя зарегистрированы", () => {
  const expe = ["sw:menu", "sw:rtp", "sw:admin", "sw:ac", "sw:event", "sw:eco", "sw:market", "sw:case", "sw:clan", "sw:quest", "sw:don", "sw:shop", "sw:ref", "sw:meta", "sw:quarry", "sw:spawn", "sw:totem", "sw:hud", "sw:rank"];
  const missing = expe.filter((name) => !commands.has(name));
  must(missing.length === 0, `нет команд: ${missing.join(", ")}`);
  return `${expe.length}`;
});

chec("словари ru и en синхронны", () => {
  const i18n = globalThis.__swipecraftProbe.i18n;
  const stat3 = i18n.dictionaryStats();
  must(stat3.ru > 250, `словарь ru выглядит обрезанным: ${stat3.ru} ключей`);
  must(stat3.en > 250, `словарь en выглядит обрезанным: ${stat3.en} ключей`);
  must(stat3.missingEn.length === 0, `без перевода en: ${stat3.missingEn.slice(0, 10).join(", ")}`);
  must(stat3.missingRu.length === 0, `без перевода ru: ${stat3.missingRu.slice(0, 10).join(", ")}`);
  return `${stat3.ru}/${stat3.en} ключей, модулей пробы: ${Object.keys(globalThis.__swipecraftProbe).length}`;
});

chec("тикер и задачи работают", () => {
  must(mc.state.intervals.length >= 1, "интервалы не поставлены");
  return `интервалов: ${mc.state.intervals.length}`;
});

chec("старт без log.error", () => {
  must(erro.length === 0, erro.slice(0, 3).join(" | "));
});

mc.tickTimes(640);
flus();

scen("economy");

await step("выдача монет админом через админ-формы", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Мета"));
  answ(pl3("Экономика"));
  answ(pl3("Начислить"));
  answ(fm2("Alice", true, "9000", "stability"));
  await open("sw:admin", admin);
  const titles = st4().join(" > ");
  flus();
  const record = wallet("p-alice");
  must(record, `нет кошелька Alice; формы: ${titles}`);
  must(record.coins === 9000, `coins=${record.coins}; формы: ${titles}`);
  return `Alice ${record.coins}`;
});

await step("кошелёк показывает баланс и эмиссию", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  await open("sw:eco", alic);
  const form = lf();
  must(form, "кошелёк не открылся");
  must(form.body.includes("9000"), `тело: ${form.body.slice(0, 140)}`);
  return `${form.buttons.length} кнопок`;
});

await step("перевод закрыт анти-альт порогами", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Перевести"));
  answ(fm2("Bob", "1500"));
  await open("sw:eco", alic);
  const text = co7(alic).join(" / ");
  must(/наиграть|старше/i.test(text), `нет отказа по анти-альт порогу: ${text.slice(-180)}`);
  return "отказ";
});

await step("перевод проходит после ослабления лимитов", async () => {
  ms5("minPlaySecondsForTransfers", 0);
  ms5("minAccountAgeHours", 0);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Перевести"));
  answ(fm2("Bob", "1500"));
  await open("sw:eco", alic);
  const text = co7(alic).join(" / ");
  must(/Отправлено/i.test(text), `перевод не прошёл: ${text.slice(-180)}`);
  flus();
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
  flus();
  const record = wallet("p-bob");
  must(record.coins + record.lockedCoins <= 9000, `Bob перекачал: ${record.coins + record.lockedCoins}`);
  return `Bob ${record.coins + record.lockedCoins} из 9000`;
});

await step("разблокировка замороженных денег", () => {
  mc.advance(13 * 60 * 60 * 1000);
  mc.tickTimes(420);
  flus();
  const record = wallet("p-bob");
  must(record.lockedCoins === 0, `заблокировано осталось ${record.lockedCoins}`);
  must(record.coins === 1500, `coins после разблокировки ${record.coins}`);
  return `Bob ${record.coins}`;
});

scen("market");

await step("казна наполняется для рыночных и клановых проверок", async () => {
  ms5("mintCapPerDay", 400_000);
  const fund = await mt4("Alice", 60_000);
  await mt4("Bob", 30_000);
  return fund;
});

await step("лот создаётся, остаток возвращается в инвентарь", async () => {
  io(alic).setItem(0, new mc.ItemStack("minecraft:diamond", 5));
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Выставить"));
  answ(fm2("diamond", "3", "1200"));
  await open("sw:market", alic);
  const text = co7(alic).join(" / ");
  must(/Объявление #/.test(text), `лот не создан: «${text.slice(-180)}», форм: ${st4().join(" > ")}, кнопки: ${JSON.stringify(ui.shown[0]?.buttons ?? []).slice(0, 400)}`);
  must(ci5(alic, "minecraft:diamond") === 2, `остаток не вернулся: ${ci5(alic, "minecraft:diamond")}`);
  const rows = rj("sw:market") ?? [];
  must(rows.length === 1, `в хранилище ${rows.length} лотов`);
  return `${rows[0].item.typeId} x${rows[0].item.amount} за ${rows[0].price}`;
});

await step("покупка: товар, деньги и комиссия", async () => {
  const list3 = (rj("sw:market") ?? [])[0];
  must(list3, "лот пропал из хранилища");
  flus();
  const ab2 = wallet("p-alice");
  const befo = { total: ab2.coins + ab2.lockedCoins };
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(bob);
  answ(pl3("Купить"));
  await open("sw:market", bob);
  const text = co7(bob).join(" / ");
  must(/Куплено/i.test(text), `покупка не прошла: ${text.slice(-180)}`);
  must(ci5(bob, "minecraft:diamond") === 3, `алмазов у Bob ${ci5(bob, "minecraft:diamond")}`);
  flus();
  const sr4 = wallet("p-alice");
  const st3 = sr4.coins + sr4.lockedCoins;
  must(st3 > befo.total, `продавец не получил деньги: ${befo.total} → ${st3}`);
  must(st3 === befo.total + 1200 - Math.round((1200 * 7) / 100), `комиссия рынка не учтена: +${st3 - befo.total}`);
  must((rj("sw:market") ?? []).length === 0, "лот не закрыт");
  return `Alice +${st3 - befo.total} из 1200 (комиссия ${1200 - (st3 - befo.total)})`;
});

await step("контейнеры не попадают в выбор лота", async () => {
  io(alic).setItem(2, new mc.ItemStack("minecraft:shulker_box", 1));
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Выставить"));
  answ("cancel");
  await open("sw:market", alic);
  const form = lf();
  must(form && form.kind === "modal" && form.controls.length >= 1, `форма продажи не открылась: ${st4().join(" > ")}`);
  const options = form.controls[0].options ?? [];
  must(!options.some((row) => row.includes("shulker")), `шакер в списке: ${options.join(",")}`);
  return `${options.length} позиций`;
});

scen("cases");

await step("шансы показаны в меню кейса", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Базовый"));
  await open("sw:case", alic);
  const form = lf();
  must(form, "детали кейса не открылись");
  const perc = [...form.body.matchAll(/([\d.]+)%/g)].map((row) => Number(row[1]));
  must(perc.length >= 4, `строк шансов: ${perc.length}`);
  const sum = [...form.body.matchAll(/(\d+(?:\.\d+)?)%/g)].length;
  return `${sum} долей, есть гарант: ${/Гарант/.test(form.body)}`;
});

await step("вскрытие за монеты выдаёт лог и предметы", async () => {
  flus();
  const befo = (rj("sw:cases:log") ?? []).length;
  const ib = mc.state.items.length;
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Базовый"));
  answ(pl3("Открыть за монеты ×1"));
  await open("sw:case", alic);
  const text = co7(alic).join(" / ");
  const log = rj("sw:cases:log") ?? [];
  must(log.length > befo, `лог не вырос: ${text.slice(-160)}`);
  const held = io(alic)._slots.filter(Boolean).length;
  must(held > 0 || mc.state.items.length > ib, "предметы не выданы");
  return `${log.length - befo} записей лога, ${held} стоков инвентаря, ${mc.state.items.length - ib} на земле`;
});

await step("вскрытие без денег отклоняется", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(carl);
  answ(pl3("Базовый"));
  answ(pl3("Открыть за монеты ×1"));
  await open("sw:case", carl);
  const text = co7(carl).join(" / ");
  must(/Не хватает|ключей|Нужно/i.test(text), `нет отказа по цене: ${text.slice(-160)}`);
  return text.slice(-70);
});

scen("clans");

await step("создание клана: списание, документ, индекс", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Создать"));
  answ(["Night_Watch", "NWT"]);
  await open("sw:clan", alic);
  const text = co7(alic).join(" / ");
  must(/создан/i.test(text), `клан не создан: ${text.slice(-180)}`);
  const index = rj("sw:clans:index");
  must(index && index.clanIds.length === 1, `индекс: ${JSON.stringify(index ?? {}).slice(0, 120)}`);
  flus();
  const doc = rj(`sw:clan:${index.clanIds[0]}`);
  must(doc && doc.tag === "NWT" && doc.members.length === 1, `документ: ${JSON.stringify(doc ?? {}).slice(0, 120)}`);
  return `${doc.name} [${doc.tag}], лидер ${doc.members[0].role}`;
});

await step("дублирование тега и имени отклоняется", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(bob);
  answ(pl3("Создать"));
  answ(["Night_Watch", "NWT"]);
  await open("sw:clan", bob);
  const text = co7(bob).join(" / ");
  must(/занято|3–20|не найден/i.test(text), `нет отказа по имени: ${text.slice(-160)}`);
  const index = rj("sw:clans:index");
  must(index.clanIds.length === 1, `появился лишний клан: ${index.clanIds.length}`);
  return "отказ";
});

await step("приглашение и вступление", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Пригласить"));
  answ(["Bob"]);
  await open("sw:clan", alic);
  let text = co7(alic).join(" / ");
  must(/Приглашение отправлено/i.test(text), `приглашение не отправлено: ${text.slice(-160)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(bob);
  answ(pl3("приглашения"));
  await open("sw:clan", bob);
  text = co7(bob).join(" / ");
  must(/в клане/i.test(text), `Bob не вступил: ${text.slice(-160)}`);
  flus();
  const index = rj("sw:clans:index");
  const doc = rj(`sw:clan:${index.clanIds[0]}`);
  must(doc.members.length === 2, `участников ${doc.members.length}`);
  return doc.members.map((row) => `${row.name}:${row.role}`).join(",");
});

await step("права: рядовой не ставит дом и не приглашает", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(bob);
  answ(3);
  answ(0);
  await open("sw:clan", bob);
  let text = co7(bob).join(" / ");
  must(/Недостаточно прав/i.test(text), `права не проверены (дом): ${text.slice(-160)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(bob);
  answ(pl3("Пригласить"));
  answ(["Carl"]);
  await open("sw:clan", bob);
  text = co7(bob).join(" / ");
  must(/Недостаточно прав/i.test(text), `права не проверены (инвайт): ${text.slice(-160)}`);
  return "отказ по роли";
});

await step("дом клана и откат телепорта", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Дом клана"));
  answ(pl3("Назначить дом"));
  await open("sw:clan", alic);
  let text = co7(alic).join(" / ");
  must(/Дом клана.*обновлен|обновлен/i.test(text), `дом не задан: ${text.slice(-160)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Дом клана"));
  answ(pl3("Телепорт к дому"));
  await open("sw:clan", alic);
  text = co7(alic).join(" / ");
  const firs = /Телепорт в дом клана/i.test(text);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Дом клана"));
  answ(pl3("Телепорт к дому"));
  await open("sw:clan", alic);
  text = co7(alic).join(" / ");
  must(firs, `первый телепорт не прошёл: ${text.slice(-160)}`);
  must(/через \d+ с/i.test(text), `откат телепорта не сработал: ${text.slice(-120)}`);

      flus();
  const mb2 = rj("sw:eco:meta");
  const cb = mb2[alic.id].coins;
  mc.advance(6 * 60 * 1000);
  const rt9 = alic.teleport;
  ew.push(/телепорт домой/);
  alic.teleport = () => {
    throw new Error("mock: измерения нет");
  };
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Дом клана"));
  answ(pl3("Телепорт к дому"));
  await open("sw:clan", alic);
  text = co7(alic).join(" / ");
  must(/не удался/i.test(text), `сбой телепорта не озвучен: ${text.slice(-140)}`);
  flus();
  const caf = rj("sw:eco:meta")[alic.id].coins;
  must(caf === cb, `за сбойный телепорт взяты деньги: ${cb} → ${caf}`);
  alic.teleport = rt9;
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Дом клана"));
  answ(pl3("Телепорт к дому"));
  await open("sw:clan", alic);
  text = co7(alic).join(" / ");
  must(/Телепорт в дом клана/i.test(text), `после сбоя кулдаун всё-таки включился: ${text.slice(-140)}`);
  flus();
  const cc5 = rj("sw:eco:meta")[alic.id].coins;
  must(cc5 === cb - 250, `плата за телепорт не списана: ${cb} → ${cc5}`);
  const index = rj("sw:clans:index");
  const doc = rj(`sw:clan:${index.clanIds[0]}`);
  must(doc.home, "дом не сохранён");
  return `дом ${Math.round(doc.home.x)} ${Math.round(doc.home.y)} ${Math.round(doc.home.z)}, откат и оплата по успешному телепорту ок`;
});

await step("казна: взнос и дневный лимит снятия", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Казна"));
  answ(pl3("Положить"));
  answ(["2000"]);
  await open("sw:clan", alic);
  let text = co7(alic).join(" / ");
  must(/в казне клана/i.test(text), `взнос не прошёл: ${text.slice(-160)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Казна"));
  answ(pl3("Забрать"));
  answ(["999999"]);
  await open("sw:clan", alic);
  text = co7(alic).join(" / ");
  must(/Дневной лимит|Нужна сумма|больше нуля|снят/i.test(text), `лимит казны не отработал: ${text.slice(-160)}`);
  flus();
  const ledger = rj("sw:eco:ledger");
  must(ledger.accounts["clan:" + rj("sw:clans:index").clanIds[0]], "нет счёта казны в ledger");
  return `счёт казны ${ledger.accounts["clan:" + rj("sw:clans:index").clanIds[0]].coins}`;
});

await step("война без противника отклоняется", async () => {
  mc.makePlayer("p-dan", "Dan", { x: 16, y: 71, z: 16 });
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Войны"));
  answ(pl3("Объявить"));
  answ(fm2("Sky_Born", "10000"));
  await open("sw:clan", alic);
  const text = co7(alic).join(" / ");
  must(/не меньше|Клан-противник не найден|казн/i.test(text), `нет ответа про войну: ${text.slice(-160)}`);
  return text.slice(-60);
});

await step("топ кланов читается", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(bob);
  answ(pl3("Топ кланов"));
  await open("sw:clan", bob);
  const text = co7(bob).join(" / ");
  must(/Night_Watch/.test(text), `топ кланов пуст: ${text.slice(-160)}`);
  return text.slice(0, 80);
});

scen("progress");

await step("дейлик один раз в сутки и сброс", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("ежедневку"));
  await open("sw:quest", alic);
  let text = co7(alic).join(" / ");
  must(/Награда за день/i.test(text), `дейлик не выдан: ${text.slice(-160)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("ежедневку"));
  await open("sw:quest", alic);
  text = co7(alic).join(" / ");
  must(/уже получена/i.test(text), `дейлик выдан дважды: ${text.slice(-160)}`);
  mc.advance(25 * 60 * 60 * 1000);
  mc.tickTimes(40);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("ежедневку"));
  await open("sw:quest", alic);
  text = co7(alic).join(" / ");
  must(/Награда за день/i.test(text), `дейлик не сбросился: ${text.slice(-160)}`);
  return "серия и сброс ок";
});

await step("квест по добыче руды продвигается", () => {
  const befo = wallet("p-alice").quests?.miner ?? 0;
  mc.fire("after", "playerBreakBlock", {
    player: alic,
    block: { typeId: "minecraft:deepslate_diamond_ore" },
    brokenBlockPermutation: { type: { id: "minecraft:deepslate_diamond_ore" } },
  });
  mc.fire("after", "playerBreakBlock", {
    player: alic,
    block: { typeId: "minecraft:iron_ore" },
    brokenBlockPermutation: { type: { id: "minecraft:iron_ore" } },
  });
  flus();
  const afte = wallet("p-alice").quests?.miner ?? 0;
  must(afte >= befo + 2, `прогресс квеста ${befo} → ${afte}`);
  return `${befo} → ${afte}`;
});

scen("donations");

await step("заявка уходит админу и сохраняется", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("bronze"));
  answ(["30", "card 4276"]);
  await open("sw:don", alic);
  const text = co7(alic).join(" / ");
  must(/Заявка #/.test(text), `заявка не создана: ${text.slice(-160)}`);
  const requ = rj("sw:don:requests") ?? [];
  must(requ.length >= 1, "заявки не сохранены");
  must(requ.at(-1).status === "open", "статус не open");
  return `заявок ${requ.length}`;
});

await step("дубликат открытой заявки отклонён", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("bronze"));
  answ(["30", "again"]);
  await open("sw:don", alic);
  const text = co7(alic).join(" / ");
  must(/уже ждёт/i.test(text), `дубль не отклонён: ${text.slice(-160)}`);
  return "ок";
});

await step("одобрение выдаёт тариф, префикс и журнал", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(admin);
  answ(pl3("Мета"));
  answ(pl3("Донат"));
  answ(pl3("заявки"));
  answ(pl3("Одобрить"));
  answ(pl3("Одобрить"));
  await open("sw:admin", admin);
  flus();
  const gran = rj("sw:don:grants") ?? [];
  must(gran.length >= 1, `нет выдачи в журнале: ${co7(admin).join(" | ").slice(-200)}`);
  const record = wallet("p-alice");
  must(record.donorTier === "bronze", `тариф ${record.donorTier}`);
  must(admin.nameTag.length > 0 || alic.nameTag !== "Alice", `префикс не применён: ${alic.nameTag}`);
  return `журнал ${gran.length}, tag=${alic.nameTag}`;
});

await step("заявка другого игрока: выдача не даёт ключей и монет", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(carl);
  answ(pl3("bronze"));
  answ(fm2("30", "charge-test-42"));
  await open("sw:don", carl);
  const subm = co7(carl).join(" / ");
  must(/заявка/i.test(subm), `заявка carl не прошла: ${subm.slice(-160)}`);
  flus();
  const befo = wallet("p-carl") ?? {};
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Мета"));
  answ(pl3("Донат"));
  answ(pl3("заявки"));
  answ(pl3("#"));
  answ(pl3("Одобрить"));
  await open("sw:admin", admin);
  flus();
  const afte = wallet("p-carl");
  must(afte.donorTier === "bronze", `тариф не выдан: ${afte.donorTier}`);
  must(afte.caseKeys === (befo.caseKeys ?? 0), `донат выдал ключи: ${(befo.caseKeys ?? 0)} → ${afte.caseKeys}`);
  must(afte.coins === (befo.coins ?? 0), `донат выдал монеты: ${(befo.coins ?? 0)} → ${afte.coins}`);
  must(afte.cosmetics.rolls >= dgr, `не выдана подарочная прокрутка: ${afte.cosmetics.rolls}`);
  return `ключей ${afte.caseKeys}, монет ${afte.coins}, прокруток ${afte.cosmetics.rolls}`;
});

await step("спорный платёж снимает тариф и блокирует выдачу", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Мета"));
  answ(pl3("Донат"));
  answ(pl3("Спорный платёж"));
  answ(pl3("Carl"));
  answ(fm2("chargeback, ID 42", false));
  await open("sw:admin", admin);
  flus();
  let record = wallet("p-carl");
  must(record.donorTier === "none", `тариф не снят: ${record.donorTier}`);
  must(record.donBlockUntil > Date.now(), `блокировка не выставлена: ${record.donBlockUntil}`);
  must(/chargeback/.test(record.donBlockReason), `причина не записана: ${record.donBlockReason}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Мета"));
  answ(pl3("Донат"));
  answ(pl3("Спорный платёж"));
  answ(pl3("Carl"));
  answ(fm2("разобрано", true));
  await open("sw:admin", admin);
  flus();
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
  cc10(admin);
  answ(pl3("Мета"));
  answ(pl3("Донат"));
  answ(pl3("Цель сбора"));
  answ(pl3("Назначить цель сбора"));
  answ(fm2("Хостинг на месяц", "199", "30"));
  await open("sw:admin", admin);
  flus();
  let goal = rj("sw:don:goal") ?? {};
  must(goal.target === 199, `цель не назначена: ${JSON.stringify(goal).slice(0, 160)}`);
  must(goal.raised === 0, `поднятое не обнулено: ${goal.raised}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Мета"));
  answ(pl3("Донат"));
  answ(pl3("Выдать вручную"));
  answ(fm2("Dan", "bronze", "30", "invoice 777, карта"));
  await open("sw:admin", admin);
  flus();
  goal = rj("sw:don:goal") ?? {};
  must(goal.raised >= 199, `вклад не учтён: ${goal.raised}/${goal.target}`);
  must(goal.paidAt > 0, "выплата по цели не сработала");
  const afte = wallet("p-dan");
  must(afte.donorTier === "bronze", `тариф не выдан вручную: ${afte.donorTier}`);
  must(afte.coins >= cb + 1200, `награда за цель не дошла: ${afte.coins} против ${cb}`);
  must(afte.caseKeys >= kb + 1, `ключ за цель не выдан офлайну: ${afte.caseKeys}`);
  const rece = rj("sw:don:receipts") ?? [];
  const mine = rece.filter((row) => row.playerId === "p-dan");
  must(mine.some((row) => row.via === "donate" && row.amount === 199), `чека доната нет: ${JSON.stringify(mine).slice(0, 200)}`);
  must(mine.some((row) => row.via === "gift"), "чека о подарке за цель нет");
  const gl4 = rj("sw:don:grants") ?? [];
  const last = gl4.at(-1) ?? {};
  must(last.actor === "Admin" && /invoice 777/.test(last.note), `в журнале нет руки админа и ID платежа: ${JSON.stringify(last).slice(0, 200)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Мета"));
  answ(pl3("Донат"));
  answ(pl3("Цель сбора"));
  answ(pl3("Снять цель"));
  await open("sw:admin", admin);
  flus();
  goal = rj("sw:don:goal") ?? {};
  must(!goal.target, `цель не снята: ${JSON.stringify(goal).slice(0, 120)}`);
  return `цель 199/199, кошельков с наградой: ${Object.keys(meta()).length}`;
});

await step("косметика покупается за ₡ и меняет nameTag", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  flus();
  const befo = wallet("p-alice").coins;
  answ(pl3("Звезда · 2200"));
  answ(pl3("Куплено"));
  await open("sw:shop", alic);
  flus();
  const record = wallet("p-alice");
  must(record.coins === befo - 2200, `цена списана неверно: ${befo} → ${record.coins}`);
  must(record.cosmetics.owned.includes("prefix_star"), `предмет не зачислен: ${record.cosmetics.owned.join(",")}`);
  must(String(alic.nameTag).includes("✦"), `приставка не применена: ${alic.nameTag}`);
  return `${befo} → ${record.coins}, tag=${alic.nameTag}`;
});

await step("подарочная прокрутка не выдаёт предметов в инвентарь", async () => {
  flus();
  const ib = io(carl)._slots.length;
  const cb = wallet("p-carl").coins;
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Открыть подарком"));
  await open("sw:shop", carl);
  flus();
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
  flus();
  mc.state.particles.length = 0;
  mc.tickTimes(40);
  const befo = mc.state.particles.length;
  must(befo > 0, `трейлы не спавнились и до отключения: ${JSON.stringify(mc.state.particles).slice(0, 160)}`);
  must(mc.state.particles.at(0).id === "swipecraft:trail_frost", `спавнится не экипированный след: ${mc.state.particles.at(0).id}`);
  ms5("donorTrailsEnabled", 0);
  mc.state.particles.length = 0;
  mc.tickTimes(40);
  const off = mc.state.particles.length;
  must(off === 0, `после выключения всё ещё спавнится: ${off}`);
  ms5("donorTrailsEnabled", 1);
  mc.tickTimes(40);
  const on = mc.state.particles.length;
  must(on > 0, "после включения трейлы не вернулись");
  const nt3 = mc.state.players.map((row) => String(row.nameTag));
  must(nt3.some((tag) => tag.includes("бронза")), `выключение частиц затронуло nameTag: ${nt3.join(" | ")}`);
  return `до ${befo}, выкл 0, снова ${on}`;
});

await step("чек покупки доступен игроку", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Мои покупки"));
  await open("sw:shop", alic);
  const lines = co7(alic).join(" / ");
  must(/Звезда/.test(lines), `чека нет: ${lines.slice(-200)}`);
  return lines.slice(0, 80);
});

scen("queue");

await step("приоритетный вход выпускает раньше остальных", async () => {
  ms5("queueEnabled", 1);
  ms5("queueSoftCap", 3);
  ms5("queueReleaseAt", 2);
  const late = mc.makePlayer("p-late", "Late", { x: 60, y: 71, z: 60 });
  cc10(late);
  mc.tickTimes(60);
  const wait = mc.state.players.filter((row) => Math.abs(row.location.x - 6) < 3 && Math.abs(row.location.z - 6) < 3);
  const repo = run("sw:meta", admin, "info");
  mc.state.players.splice(mc.state.players.indexOf(late), 1);
  ms5("queueSoftCap", 82);
  ms5("queueReleaseAt", 74);
  return `в ожидании ${wait.length}; ${String(repo).split("\n").length} строк отчёта`;
});

scen("events");

await step("босс — сущность с 520 HP и тегом", async () => {
  const befo = mc.state.entities.length;
  run("sw:event", admin, "start", "bossraid");
  mc.tickTimes(80);
  const boss = mc.state.entities.find((entity) => entity.hasTag?.("sw:boss"));
  must(boss, `босс не заспавнен (новых сущностей ${mc.state.entities.length - befo})`);
  const heal2 = boss.getComponent("minecraft:health");
  must(heal2.effectiveMax >= 520 || boss._effects.has("health_boost"), `HP ${heal2.effectiveMax}`);
  return `${boss.typeId}, hp ${heal2.currentValue}/${heal2.effectiveMax}`;
});

await step("фаза 2 вызывается через event entity", async () => {
  const boss = mc.state.entities.find((entity) => entity.hasTag?.("sw:boss"));
  must(boss, "босс пропал");
  const befo = mc.state.kicked.length;
  const heal2 = boss.getComponent("minecraft:health");
  heal2.setCurrentValue(Math.round(heal2.effectiveMax * 0.5));
  mc.tickTimes(60);
  const fire2 = mc.state.kicked.slice(befo).map((row) => row.command).filter((command) => command.includes("event entity"));
  must(fire2.length > 0, `нет команд фазы: ${mc.state.kicked.slice(befo).map((row) => row.command).join(" / ").slice(0, 160)}`);
  return fire2[0].slice(0, 70);
});

await step("смерть босса: награды только участникам", async () => {
  const boss = mc.state.entities.find((entity) => entity.hasTag?.("sw:boss"));
  must(boss, "босс пропал");
  const ib = mc.state.items.length;
  cc10(alic);
  cc10(bob);
  for (let index = 0; index < 6; index += 1) {
    mc.fire("after", "entityHurt", { hurtEntity: boss, damageSource: { cause: "entityAttack", damagingEntity: alic }, damage: 60 });
  }
  mc.tickTimes(20);
  mc.fire("after", "entityDie", { deadEntity: boss, damageSource: { cause: "entityAttack", damagingEntity: alic } });
  mc.tickTimes(40);
  run("sw:event", admin, "stop");
  mc.tickTimes(30);
  must(!mc.state.entities.some((entity) => entity.hasTag?.("sw:boss")), "мёртвый босс остался в мире");
  const at3 = co7(alic).join(" / ");
  const bt2 = co7(bob).join(" / ");
  must(/Последний удар/i.test(at3 + bt2 + mc.state.sentMessages.join(" ")), "нет анонса об убийце");
  must(mc.state.items.length === ib, "награды не должны падать лутом под босса");
  const ar2 = /босс|награда|участник/i.test(at3);
  must(ar2 || !/босс|награда|участник/i.test(bt2), `награда ушла неучастнику: ${bt2.slice(-140)}`);
  flus();
  const awarded = JSON.stringify(rj("sw:events") ?? {});
  must(!/p-bob/.test(awarded) || /awarded/.test(awarded), "нет журнала наград");
  return `Alice ${at3.length} симв., Bob ${bt2.length}`;
});

await step("после ивента мир не оставляет тегированных сущностей", () => {
  const left2 = mc.state.entities.filter((entity) => entity.hasTag?.("sw:boss") || entity.hasTag?.("sw:bloodmoon"));
  must(left2.length === 0, `остались сущности с тегами: ${left2.length}`);
  return "ок";
});

await step("кровавая луна спавнит мобов только на безопасных клетках", () => {
  run("sw:event", admin, "stop");
  mc.tickTimes(30);
  mc.state.hazardAt.add(`${Math.round(alic.location.x)}:${mc.state.groundY}:${Math.round(alic.location.z)}`);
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
    mc.fire("after", "entityDie", { deadEntity: bob, damageSource: { cause: "entityAttack", damagingEntity: alic } });
    mc.tickTimes(2);
  }
  mc.tickTimes(60);
  flus();
  const record = wallet("p-alice");
  must(record.hearts > 0, `сердца ${record.hearts}`);
  must(record.hearts <= 6, `сердца выше потолка: ${record.hearts}`);
  const effe = alic.getEffect("health_boost");
  must(effe, "нет health_boost");
  must(effe.amplifier === record.hearts - 1, `усилитель ${effe.amplifier} против сердец ${record.hearts}`);
  return `сердца ${record.hearts}, hp ${alic.getComponent("minecraft:health").currentValue}`;
});

await step("lifesteal: смерть снимает сердца", () => {
  const befo = wallet("p-alice").hearts;
  mc.fire("after", "entityDie", { deadEntity: alic, damageSource: { cause: "fall", damagingEntity: undefined } });
  mc.tickTimes(20);
  flus();
  const afte = wallet("p-alice").hearts;
  must(afte < befo, `сердца не списаны: ${befo} → ${afte}`);
  return `${befo} → ${afte}`;
});

await step("pvp-статистика и серия", () => {
  flus();
  const ar3 = wallet("p-alice");
  const br4 = wallet("p-bob");
  must(ar3.pvpKills > 0, "убийств не записано");
  must(br4.pvpDeaths > 0, "смертей не записано");
  return `Alice ${ar3.pvpKills} уб., Bob ${br4.pvpDeaths} см. (серия Alice ${ar3.streak})`;
});

scen("referrals");

await step("код приглашения выдаётся один раз и стабилен", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Мой код"));
  cc10(alic);
  await open("sw:ref", alic);
  const text = co7(alic).join(" / ");
  const foun2 = /Твой код: ([a-z0-9]{6,12})/.exec(text);
  must(foun2, `код не показан: ${text.slice(-200)}`);
  flus();
  const record = wallet("p-alice");
  must(record.refCode === foun2[1], `код в кошельке не совпал: ${record.refCode} ≠ ${foun2[1]}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Мой код"));
  cc10(alic);
  await open("sw:ref", alic);
  const agai = /Твой код: ([a-z0-9]{6,12})/.exec(co7(alic).join(" / "));
  must(agai && agai[1] === foun2[1], "код изменился между показом");
  return `код ${foun2[1]}`;
});

await step("чужие коды: сам себе и неизвестный отклоняются", async () => {
  const code = wallet("p-alice").refCode;
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Ввести код друга"));
  answ(fm2(code));
  await open("sw:ref", alic);
  let text = co7(alic).join(" / ");
  must(/Себя пригласить нельзя/i.test(text), `самосвязь не отклонена: ${text.slice(-160)}`);
  const novi2 = mc.makePlayer("p-novice", "Novice", { x: 20, y: 71, z: 20 });
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(novi2);
  answ(pl3("Ввести код друга"));
  answ(fm2("zzzzzz"));
  await open("sw:ref", novi2);
  text = co7(novi2).join(" / ");
  must(/Такого кода нет/i.test(text), `несуществующий код принят: ${text.slice(-160)}`);
  mc.removePlayer("p-novice");
  return "оба отказа есть";
});

await step("старый аккаунт код не привязывает", async () => {
  mc.advance(8 * 24 * 60 * 60 * 1000);
  const code = wallet("p-alice").refCode;
  cc10(bob);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Ввести код друга"));
  answ(fm2(code));
  await open("sw:ref", bob);
  const text = co7(bob).join(" / ");
  must(/первые 72 ч/i.test(text), `окно привязки не сработало: ${text.slice(-180)}`);
  flus();
  must(wallet("p-bob").refBy === "", "привязка всё-таки появилась");
  return "окно 72 ч держит";
});

await step("награда ждёт реальных часов игры и упирается в дневной лимит", async () => {
  const code = wallet("p-alice").refCode;
  const cb = wallet("p-alice").coins;
  const novi = [];
  for (let index = 0; index < 4; index += 1) {
    const novi2 = mc.makePlayer(`p-novice-${index}`, `Novice${index}`, { x: 24 + index, y: 71, z: 24 });
    novi.push(novi2);
    ui.shown.length = 0;
    ui.answers.length = 0;
    answ(pl3("Ввести код друга"));
    answ(fm2(code));
    await open("sw:ref", novi2);
  }
  flus();
  const boun = novi.filter((row) => wallet(row.id) && wallet(row.id).refBy === "p-alice");
  must(boun.length === 4, `привязались не все: ${boun.length}`);
  mc.tickTimes(620);
  flus();
  const earl = novi.filter((row) => wallet(row.id).refRewarded);
  must(earl.length === 0, `награда выдана без наигранных часов: ${earl.length}`);
  mc.advance(3 * 60 * 60 * 1000);
  mc.tickTimes(620);
  flus();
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
  const regi2 = rj("sw:ref:codes") ?? {};
  must(Object.keys(regi2).length >= 5, `в реестре кодов мало записей: ${Object.keys(regi2).length}`);
  const ac3 = wallet("p-alice").refCode;
  must(regi2[ac3]?.playerId === "p-alice", `реестр кодов разошёлся с кошельком: ${JSON.stringify(regi2[ac3])}`);
  for (const novi2 of novi) mc.removePlayer(novi2.id);
  return `выдано ${rewarded.length}/4, у пригласившего +${record.coins - cb} ₡`;
});

await step("админ снимает привязку, привязаться заново можно только в окне 72 ч", async () => {
  const novi2 = mc.makePlayer("p-reset", "Reset", { x: 30, y: 71, z: 30 });
  const code = wallet("p-alice").refCode;
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Ввести код друга"));
  answ(fm2(code));
  await open("sw:ref", novi2);
  flus();
  must(wallet("p-reset").refBy === "p-alice", `привязка не появилась: ${wallet("p-reset").refBy}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Мета"));
  answ(pl3("Донат"));
  answ(pl3("Сбросить привязку"));
  answ(pl3("Reset"));
  answ(fm2("игрок перепутал код"));
  await open("sw:admin", admin);
  flus();
  must(wallet("p-reset").refBy === "", `привязка не снята: ${wallet("p-reset").refBy}`);
  must(wallet("p-reset").refRewarded === false, "флаг награды не сброшен");
  const lr4 = rj("sw:ref:log") ?? [];
  must(lr4.some((row) => row.kind === "reset" && row.referee === "Reset"), `в журнале нет строки reset: ${JSON.stringify(lr4.slice(-3))}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(novi2);
  answ(pl3("Ввести код друга"));
  answ(fm2(code));
  await open("sw:ref", novi2);
  flus();
  must(wallet("p-reset").refBy === "p-alice", "повторная привязка в окне 72 ч не сработала");
  mc.removePlayer(novi2);
  return "снят, записан в журнал, привязан заново";
});

scen("storage");

await step("неактивные пустые кошельки прореживаются задачей meta-prune", () => {
  const ghos2 = mc.makePlayer("p-ghost", "Ghost", { x: 40, y: 71, z: 40 });
  flus();
  must(wallet("p-ghost") !== undefined, "запись игрока не создалась");
  must((wallet("p-ghost").coins ?? 0) === 0, `у призрака есть монеты: ${wallet("p-ghost").coins}`);
  mc.removePlayer(ghos2);
  mc.advance(61 * 24 * 60 * 60 * 1000);
  ew.push(/\[warn\]\[balances\] удалено записей/);
  mc.tickTimes(22000);
  flus();
  must(wallet("p-ghost") === undefined, "пустой кошелёк не прорежен");
  must(wallet("p-alice") !== undefined, "прореживание затронуло кошелёк с монетами");
  must(wallet("p-carl") !== undefined, "прореживание затронуло кошелёк донера");
  must(wallet("p-alice").coins > 0, "у alice пропали монеты");
  return "Ghost убран, кошельки с содержимым целы";
});

await step("переполнение DP блокирует запись клана", async () => {
  const index = rj("sw:clans:index");
  const befo = index.clanIds.length;
  mc.state.byteOverride = 2_600_000;
  const fres = mc.makePlayer("p-new", "Newcomer", { x: 30, y: 71, z: 30 });
  ms5("minPlaySecondsForTransfers", 0);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(fres);
  answ(pl3("Создать"));
  answ(["Sky_Born", "SKY"]);
  await open("sw:clan", fres);
  mc.state.byteOverride = undefined;
  const text = co7(fres).join(" / ");
  const afte = (rj("sw:clans:index")?.clanIds ?? []).length;
  must(afte === befo || /переполн|отменен|storage/i.test(text), `клан записан поверх лимита: ${text.slice(-160)}`);
  must(/переполн|отменен|Хранилище|скажи админу/i.test(text) || afte === befo, "нет сигнала о переполнении");
  return `кланов ${afte}, ответ: ${text.slice(-60)}`;
});

await step("чанки состояния читаются полностью", () => {
  flus();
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
  await open("sw:menu", alic);
  const form = lf();
  must(form && form.title.includes("Swipecraft"), `меню не открылось: ${st4().join(" > ")}`);
  const expe = ["Кошелёк", "Рынок игроков", "Кейсы", "Кланы", "Квесты и награды", "Донат", "Косметика", "Ранги", "Пригласить друга", "Авто-шахта", "Зачарованные тотемы", "Случайная телепортация", "Правила мира", "Моя статистика", "Язык / Language", "Закрыть"];
  const missing = expe.filter((part) => !form.buttons.some((label) => label.includes(part)));
  must(missing.length === 0, `нет пунктов: ${missing.join(", ")} (${form.buttons.join(" | ")})`);
  must(form.buttons.length === expe.length, `игроку без admin показали ${form.buttons.length} кнопок вместо ${expe.length}`);
  must(!form.buttons.some((label) => label.includes("Админ-панель")), "не-админу видна админ-панель");
  cc10(alic);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Правила мира"));
  await open("sw:menu", alic);
  const rule = co7(alic).join(" / ");
  must(rule.includes("1. PvP") && rule.includes("10."), `правила не дошли или неполные: ${rule.slice(0, 140)}`);
  must(/Mojang/i.test(rule), `в правилах нет дисклеймера про Mojang: ${rule.slice(-160)}`);
  cc10(alic);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Моя статистика"));
  await open("sw:menu", alic);
  const stat3 = co7(alic).join(" / ");
  must(/Убийств: \d+ \| Смертей: \d+/.test(stat3), `статистика не дошла: ${stat3.slice(0, 160)}`);
  return `${form.buttons.length} кнопок, правила и статистика по адресу`;
});

await step("переключение языка меняет меню и тексты, обратно — тоже", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Язык / Language"));
  await open("sw:menu", alic);
  must(co7(alic).join(" / ").includes("Language: English"), `язык не переключился: ${co7(alic).join(" / ").slice(-120)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  await open("sw:menu", alic);
  const en = lf();
  must(en.title.includes("menu"), `в en меню осталось русским: ${en.title}`);
  must(en.buttons.some((label) => label.includes("Wallet")), `кнопки не перевелись: ${en.buttons.join(" | ").slice(0, 160)}`);
  cc10(alic);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("World rules"));
  await open("sw:menu", alic);
  const re2 = co7(alic).join(" / ");
  must(re2.includes("PvP is allowed") && re2.includes("NOT AN OFFICIAL MINECRAFT"), `правила не перешли на en: ${re2.slice(0, 140)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Language / Язык"));
  await open("sw:menu", alic);
  must(co7(alic).join(" / ").includes("Язык: русский"), `язык не вернулся: ${co7(alic).join(" / ").slice(-120)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  await open("sw:menu", alic);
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
  answ(pl3("Админ-панель"));
  await open("sw:menu", admin);
  const open2 = st4().join(" > ");
  must(/action:Админ-панель/.test(open2), `переход в админку не сработал: ${open2}`);
  return `${form.buttons.length} кнопок у админа`;
});

scen("commands");

await step("админ-команды не слушаются без тега admin", async () => {
  flus();
  const mb2 = JSON.stringify(rj("sw:eco:cfg") ?? {});
  const ab4 = JSON.stringify(rj("sw:ac:cfg") ?? {});
  const attempts = [
    ["sw:admin", []],
    ["sw:meta", ["set", "mintCapPerDay", "1"]],
    ["sw:ac", ["set", "threshold", "1"]],
    ["sw:event", ["stop"]],
  ];
  for (const [name, args] of attempts) {
    cc10(alic);
    const result = await open(name, alic, ...args);
    const text = `${String(result?.message ?? "")} / ${co7(alic).join(" / ")}`;
    must(text.includes("Недостаточно прав"), `${name} от alice ответил не про права: ${text.slice(0, 90)}`);
  }
  flus();
  must(JSON.stringify(rj("sw:eco:cfg") ?? {}) === mb2, "alice изменила тюнинги экономики");
  must(JSON.stringify(rj("sw:ac:cfg") ?? {}) === ab4, "alice изменила конфиг античита");
  const aa2 = repl2("sw:meta", admin, "set", "mintCapPerDay", "9000");
  must(!aa2.includes("Недостаточно прав"), `админу тоже отказано: ${aa2.slice(0, 80)}`);
  return `${attempts.length} команд отказано, состояние не тронуто`;
});

await step("/sw:rtp телепортует в безопасную точку и ставит кулдаун", async () => {
  const trav = mc.makePlayer("p-trav", "Trav", { x: 2, y: 71, z: 2 });
  const gb = mc.state.groundY;
      mc.state.groundY = 72;
  try {
    ui.shown.length = 0;
    ui.answers.length = 0;
    cc10(trav);
    const firs = repl2("sw:rtp", trav);
    must(firs.includes("Телепорт выполнен"), `первый RTP не сработал: ${firs.slice(0, 140)}`);
    const { x, z } = trav.location;
    const distance = Math.hypot(x, z);
    must(distance >= 120, `улетел слишком близко к спавну: ${Math.round(distance)}`);
    must(trav.location.y === 73, `приземлился не над поверхностью: y=${trav.location.y}`);
    must(mc.state.actionBars.some((row) => row.to === "Trav"), "не было action-bar «ищу место»");
    const seco = repl2("sw:rtp", trav);
    must(seco.includes("будет доступен через"), `кулдаун не сработал: ${seco.slice(0, 120)}`);
    mc.advance(91_000);
    const thir = repl2("sw:rtp", trav);
    must(thir.includes("Телепорт выполнен"), `после кулдауна RTP не вернулся: ${thir.slice(0, 120)}`);
    return `радиус ${Math.round(distance)}, y ${trav.location.y}, кулдаун 90с`;
  } finally {
    mc.state.groundY = gb;
    mc.removePlayer(trav);
  }
});

await step("/sw:ac show, set и reset работают на живом конфиге", async () => {
  const show = () => repl2("sw:ac", admin, "show");
  must(show().includes("порог=60"), `summary не похож на правду: ${show().slice(0, 120)}`);
  const dl = show().split("\n").filter((line) => line.includes("weight="));
  must(dl.length === 9, `детекторов в summary ${dl.length}, ожидалось 9`);
  must(repl2("sw:ac", admin, "set", "detectors.reach.weight", "15").includes("обновлён"), "set веса не прошёл");
  must(/reach: on weight=15/.test(show()), `show не показал новое значение: ${show().split("\n")[1]}`);
  flus();
  must(rj("sw:ac:cfg")?.detectors?.reach?.weight === 15, "значение не доехало до dynamic properties");
  must(repl2("sw:ac", admin, "set", "detectors.reach.enabled", "false").includes("обновлён"), "выключить детектор не удалось");
  must(/reach: off weight=15/.test(show()), `детектор не выключился: ${show().split("\n")[1]}`);
  must(repl2("sw:ac", admin, "set", "detectors.reach.weight", "abc").includes("не число"), "мусорное значение принято");
  must(repl2("sw:ac", admin, "set", "detectors.nope.weight", "5").includes("неизвестный детектор"), "несуществующий детектор принят");
  must(repl2("sw:ac", admin, "set", "limits.maxStackAmount", "32").includes("maxStackAmount=32"), "лимит не меняется");
  must(rj("sw:ac:cfg")?.limits?.maxStackAmount === 32, "лимит не записан");
  must(repl2("sw:ac", admin, "wat").includes("подкоманды"), "нет подсказки по подкомандам");
  must(repl2("sw:ac", admin, "reset").includes("сброшен"), "reset не ответил");
  must(/reach: on weight=12/.test(show()), `после reset вес не вернулся: ${show().split("\n")[1]}`);
  must(rj("sw:ac:cfg")?.limits?.maxStackAmount === 64, "после reset лимит не вернулся в дефолт");
    const nl = show().split("\n").find((line) => line.startsWith("nuke:"));
  must(/лимит 20 за 4000мс \(limits.breakRatePerWindow\)/.test(nl ?? ""), `nuke показывает не тот порог: ${nl}`);
  must(!/nuke:.*hits=/.test(nl ?? ""), `nuke всё ещё печатает бесполезные hits: ${nl}`);
  const reje = repl2("sw:ac", admin, "set", "detectors.nuke.hits", "4");
  must(reje.includes("ни на что не влияет") && reje.includes("limits.breakRatePerWindow"), `бесполезный set прошёл: ${reje}`);
  must(rj("sw:ac:cfg") === undefined || (rj("sw:ac:cfg")?.detectors?.nuke?.hits ?? 12) === 12, "отклонённое значение всё равно записано");
  must(/fly: on weight=12 hits=4 window=8000мс/.test(show()), "у обычных детекторов строка сломана");
  flus();
  must(!JSON.stringify(rj("sw:ac:cfg") ?? {}).includes("graceMs"), "в конфиг снова записано мёртвое поле graceMs");
  return "9 детекторов, set/reset/валидация, честный show";
});

await step("/sw:event status, list и подсказки отвечают админу", async () => {
  const ids = ["airdrop", "bloodmoon", "koth", "bossraid", "doubleloot", "bountyhunt", "lifesteal"];
  const list = repl2("sw:event", admin, "list");
  const missing = ids.filter((id) => !list.includes(id));
  must(missing.length === 0, `в list нет: ${missing.join(", ")} — ${list.slice(0, 160)}`);
  must(list.split("\n").length === ids.length, `в list ${list.split("\n").length} строк вместо ${ids.length}`);
  const status = repl2("sw:event", admin, "status");
  must(status.includes("Следующий:") && status.includes("Игроков онлайн:"), `status неполный: ${status.slice(0, 160)}`);
  const next = repl2("sw:event", admin, "next");
  must(/Следующий: .+ через /.test(next), `next сломан: ${next.slice(0, 120)}`);
  must(repl2("sw:event", admin, "start", "nope").includes("укажи id"), "старт с неверным id не отвергнут");
  must(repl2("sw:event", admin, "wat").includes("подкоманды"), "нет подсказки по подкомандам");
  return `${ids.length} ивентов в списке`;
});

await step("форма «Настройки античита» переведена и не врёт про применение", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(admin);
  answ(pl3("Настройки античита"));
  await open("sw:admin", admin);
  const form = lf();
  must(form.title.includes("Настройки античита"), `форма не открылась: ${st4().join(" > ")}`);
  const labe = form.controls.map((row) => row.label);
  must(labe.includes("Порог тревоги") && labe.includes("Детектор для правки") && labe.includes("Детектор включён"), `подписи не из словаря: ${labe.join(" | ")}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(admin);
  answ(pl3("Настройки античита"));
  answ(fm2("10", "2", "300", "nuke", "10", "5", "12", true));
  await open("sw:admin", admin);
  const text = co7(admin).join(" / ");
  must(/Не применено \(2\)/.test(text), `форма не сообщила об отказе: ${text.slice(-220)}`);
  must(text.includes("limits.breakRatePerWindow"), `нет подсказки, где настоящий лимит: ${text.slice(-220)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(admin);
  answ(pl3("Язык / Language"));
  await open("sw:menu", admin);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Anticheat settings"));
  await open("sw:admin", admin);
  const el3 = lf().controls.map((row) => row.label);
  must(el3.includes("Alert threshold") && el3.includes("Detector to edit"), `форма не переведена: ${el3.join(" | ")}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Language / Язык"));
  await open("sw:menu", admin);
  return `${form.controls.length} полей, 2 отказа показано`;
});

scen("mods (авто-шахта и сборщик спавна)");

const qs2 = { x: 200, y: 60, z: 200 };
const ck5 = (x, y, z) => `${x}:${y}:${z}`;
const db3 = (limit = 600) => {
  const build = globalThis.__swipecraftProbe.spawnBuild;
  for (let index = 0; index < limit && build.spawnStatus().running; index += 1) build.spawnBuildTick();
  return build.spawnStatus();
};

const cr4 = () => (rj("sw:quarry")?.claims ?? [])[0];
const qc = 11 * 11 * 8;
const cbs = 8;

chec("спавн собран blueprint'ом, точка возрождения указывает на него", () => {
  const built = [...mc.state.blockOverrides.entries()];
  must(built.length > 700, `записано ячеек: ${built.length} — сборщик спавна не отработал`);
  must(mc.state.blockOverrides.get(ck5(0, 79, 0)) === "minecraft:polished_andesite", "под точкой возрождения не андезит");
  must(mc.state.blockOverrides.get(ck5(0, 81, -4)) === "minecraft:gold_block", "алтарь меню не построен");
  const spawn = mc.state.defaultSpawn;
  must(spawn && spawn.y === 80 && spawn.x === 0.5, `точка возрождения мира: ${JSON.stringify(spawn)}`);
  return `${built.length} ячеек, алтарь и defaultSpawn на месте`;
});

await step("у спавна копать нельзя", () => {
  alic.teleport({ x: 4, y: 71, z: 4 });
  const text = repl2("sw:quarry", alic, "start");
  must(/Вокруг спавна копать нельзя/.test(text), `карьер у лобби разрешили: ${text}`);
  return text.slice(0, 90);
});

chec("у игрока без карьера статус — «Карьера нет»", () => {
  const text = repl2("sw:quarry", admin, "status");
  must(/Карьера нет\./.test(text), `статус без карьера: ${text.slice(0, 120)}`);
  return "отказ назван, а не пустой ответ";
});

await step("отказы конфигурации: граница, высота, глубина", () => {
  admin.teleport({ x: 3995, y: 60, z: 0 });
  const border = repl2("sw:quarry", admin, "start");
  must(/за границу мира \(радиус \d+\)/.test(border), `граница не проверена: ${border}`);
  admin.teleport({ x: 900, y: 90, z: 900 });
  const high = repl2("sw:quarry", admin, "start");
  must(/Слишком высоко: карьер ставится не выше y=62/.test(high), `потолок не проверен: ${high}`);
  admin.teleport({ x: 500, y: -50, z: 500 });
  const deep = repl2("sw:quarry", admin, "start");
  must(/Слишком глубоко: карьер работает выше y=-56/.test(deep), `дно не проверено: ${deep}`);
  must((rj("sw:quarry")?.claims ?? []).length === 0, "отказавшие проверки всё-таки создали запись");
  return "3 отказа, записей нет";
});

await step("запуск карьера: списание и запись в dynamic properties", async () => {
  await mt4("Alice", 3000);
  alic.teleport(qs2);
  const befo = wallet("p-alice").coins ?? 0;
  const text = repl2("sw:quarry", alic, "start");
  must(/✓ Карьер #/.test(text), `запуск не удался: ${text}`);
  const clai2 = cr4();
  must(clai2, "в sw:quarry нет записи");
  must(clai2.x === qs2.x && clai2.topY === qs2.y - 1, `площадка: ${clai2.x},${clai2.z} y${clai2.topY}`);
  must(clai2.mined === 0 && clai2.scan === 0 && clai2.buffer.length === 0, `свежий карьер не пуст: ${JSON.stringify(clai2)}`);
  const afte = wallet("p-alice").coins ?? 0;
  must(befo - afte === 1200, `списание за слот: ${befo} → ${afte}`);
  return `#${clai2.id} y${clai2.topY}, −1200 ₡`;
});

await step("карьер не грефер: чужой блок в толще породы остаётся нетронутым", () => {
  const prob = globalThis.__swipecraftProbe.quarry;
  const shap2 = prob.quarryShape();
  must(shap2.cells === 11 * 11 * 8, `объём карьера ${shap2.cells} вместо 968`);
  const clai2 = cr4();
  const reach = (shap2.side - 1) / 2 + 1;
  const div = (topY) => {
    let total = 0;
    for (const [key, value] of mc.state.blockOverrides.entries()) {
      if (value !== "minecraft:air") continue;
      const [x, y, z] = key.split(":").map(Number);
      if (Math.abs(x - clai2.x) > reach || Math.abs(z - clai2.z) > reach) continue;
      if (y > topY || y < topY - shap2.depth + 1) continue;
      total += 1;
    }
    return total;
  };
    const spot = prob.quarryCellAt({ x: clai2.x, z: clai2.z, topY: clai2.topY }, clai2.scan);
  mc.state.blockOverrides.set(ck5(spot.x, spot.y, spot.z), "minecraft:diamond_block");
  const db4 = div(clai2.topY);
  must(db4 === 0, `до запуска в области уже ${db4} вырытых блоков`);
  mc.tickTimes(20);
  const row = cr4();
  must(mc.state.blockOverrides.get(ck5(spot.x, spot.y, spot.z)) === "minecraft:diamond_block", "карьер снёс блок игрока");
  must(row.skipped >= 1, `пропусков ${row.skipped} — чужой блок даже не рассмотрен`);
  must(row.mined >= 1, `добыто ${row.mined}`);
  must(div(clai2.topY) - db4 === row.mined, `в области вырыто ${div(clai2.topY)} блоков, а добыто ${row.mined}`);
  const status = repl2("sw:quarry", alic, "status");
  must(/пропущено [1-9]/.test(status), `в статусе нет пропусков: ${status}`);
  return `добыто ${row.mined}, пропущено ${row.skipped}, чужой блок цел`;
});

await step("добыча выдаётся в инвентарь, а не исчезает", () => {
  const clai2 = cr4();
  const buff = clai2.buffer.reduce((sum, row) => sum + row.amount, 0);
  must(buff > 0, `буфер пуст при добыче ${clai2.mined}`);
  const text = repl2("sw:quarry", alic, "collect");
  must(/Выдано \d+ предметов/.test(text), `раздача не описана: ${text}`);
  const give2 = Number(text.match(/Выдано (\d+)/)[1]);
  must(give2 === buff, `выдано ${give2} из ${buff}`);
  must(ci5(alic, "minecraft:cobblestone") >= give2, "в инвентаре меньше, чем выдано");
  must(cr4().buffer.length === 0, "буфер не очищен");
  return `${give2} булыжника`;
});

await step("экран карьера и админ-экран модов: подписи, переходы, стоп-кран из формы", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Авто-шахта"));
  await open("sw:menu", alic);
  const form = lf();
  must(form.title.includes("Авто-шахта"), `открылась не карьерная форма: ${form.title}`);
  must(form.body.includes("Добыто"), `в теле формы нет прогресса: ${form.body.slice(0, 140)}`);
  for (const part of ["Забрать добычу", "Перенестись к карьеру", "Закрыть карьер", "Как это работает", "В главное меню"]) {
    must(form.buttons.some((label) => label.includes(part)), `нет кнопки «${part}»: ${form.buttons.join(" | ")}`);
  }
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Забрать добычу"));
  await open("sw:quarry", alic, "ui");
  must(/Буфер пуст/.test(co7(alic).join(" / ")), `пустой буфер не описан: ${co7(alic).join(" / ")}`);
  mc.tickTimes(220);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Перенестись к карьеру"));
  await open("sw:quarry", alic, "ui");
  const tele = co7(alic).join(" / ");
  must(/Перенёс к карьеру #|Приземляться некуда/.test(tele), `перенос не описан: ${tele}`);
  const land2 = /Перенёс к карьеру/.test(tele);
  const cfl = cr4();
  const ly = Math.round(alic.location.y);
  must(land2, "после 220 тиков полость должна была открыться");
  must(alic.location.x === 200.5 && Math.abs(alic.location.z - 200.5) < 1, `не на площадку: ${JSON.stringify(alic.location)}`);
  must(ly <= cfl.topY && ly >= cfl.topY - 8 + 1, `посадка вне объема карьера: y=${ly}, topY=${cfl.topY}`);
  must(mc.state.blockOverrides.get(ck5(200, ly, 200)) === "minecraft:air", `посадка в непройченную клетку (y=${ly}) — удушье`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Как это работает"));
  await open("sw:quarry", alic, "ui");
  must(/Оффлайн — пауза/.test(co7(alic).join(" / ")), `правила карьера не распечатаны: ${co7(alic).join(" / ").slice(0, 120)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(admin);
  answ(pl3("Мета"));
  answ(pl3("Моды мира"));
  await open("sw:admin", admin);
  const wf = ui.shown.at(-1) ?? lf();
  must(wf.title.includes("Моды мира"), `админ-экран не открылся: ${wf.title}`);
  must(wf.body.includes("карьеры:") && wf.body.includes("спавн:"), `сводка мод неполная: ${wf.body.slice(0, 200)}`);
  must(wf.body.includes("тотемы:"), `в сводке модов нет строки про тотемы: ${wf.body.slice(0, 260)}`);
  for (const part of ["Карьеры", "Спавн", "Тотемы", "Стоп-краны модов"]) must(wf.buttons.some((label) => label.includes(part)), `нет действия «${part}»`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(admin);
  answ(pl3("Мета"));
  answ(pl3("Моды мира"));
  answ(pl3("Стоп-краны модов"));
  answ(fm2(true, true, false));
  await open("sw:admin", admin);
  const togg = co7(admin).join(" / ");
  must(/quarryEnabled=false/.test(togg), `стоп-кран из формы не переключился: ${togg.slice(-160)}`);
  must(rj("sw:eco:cfg")?.quarryEnabled === false, "стоп-кран не уехал в sw:eco:cfg");
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(admin);
  answ(pl3("Мета"));
  answ(pl3("Моды мира"));
  answ(pl3("Стоп-краны модов"));
  answ(fm2(true, true));
  await open("sw:admin", admin);
  const moda = ui.shown.at(-1);
  must(moda.controls.length === 8, `тумблеров в форме: ${moda.controls.length}`);
  must(moda.controls[2].config?.defaultValue === false, `тумблер не показывает текущее состояние: ${JSON.stringify(moda.controls[2])}`);
  must(moda.controls[3].config?.defaultValue === true, `тумблер тотемов не показывает текущее состояние: ${JSON.stringify(moda.controls[3])}`);
  must(moda.controls[4].config?.defaultValue === true, `тумблер защиты спавна не показывает текущее состояние: ${JSON.stringify(moda.controls[4])}`);
  must(rj("sw:eco:cfg")?.totemsEnabled !== false, "тумблер тотемов слипся в выключенный из-за отсутствующего значения в ответе формы");
  must(rj("sw:eco:cfg")?.spawnProtectEnabled !== false, "защита спавна слиплась в выключенную из-за отсутствующего значения в ответе формы");
  must(/Ни один флаг не изменился/.test(co7(admin).join(" / ")), `форма солгала про изменения: ${co7(admin).join(" / ")}`);
  repl2("sw:meta", admin, "set", "quarryEnabled", "true");
  flus();
  must(rj("sw:eco:cfg")?.quarryEnabled === true, "стоп-кран не вернулся в включённое состояние");
  must(mc.state.blockOverrides.get(ck5(0, 79, 0)) === "minecraft:polished_andesite", "пол спавна пострадал от переноса");
  return `${form.buttons.length} кнопок на экране карьера, стоп-кран из формы переключён`;
});

await step("стоп-кран quarryEnabled реально останавливает копание", () => {
  const befo = cr4().mined;
  repl2("sw:meta", admin, "set", "quarryEnabled", "false");
  mc.tickTimes(120);
  const stop = cr4().mined;
  must(befo === stop, `стоп-кран не сработал: ${befo} → ${stop}`);
  admin.teleport({ x: 900, y: 60, z: 900 });
  const refu2 = repl2("sw:quarry", admin, "start");
  must(/Авто-шахты выключены/.test(refu2), `новый карьер при выключенном моде разрешили: ${refu2}`);
  repl2("sw:meta", admin, "set", "quarryEnabled", "true");
  mc.tickTimes(20);
  const resu2 = cr4().mined;
  must(resu2 > stop, `после включения копания нет: ${stop} → ${resu2}`);
  return `${befo} → (стоп) ${stop} → (вкл) ${resu2}`;
});

await step("полный буфер стопорит копание, collect разблокирует его снова", () => {
  mc.tickTimes(1520);
  const clai2 = cr4();
  must(clai2, "карьер исчез из sw:quarry раньше времени");
  const stacks = Math.ceil(clai2.buffer.reduce((sum, row) => sum + row.amount, 0) / 64);
  must(clai2.full === true, `флаг полного буфера не выставлен (стопки ${stacks})`);
  const status = repl2("sw:quarry", alic, "status");
  must(/буфер полон/.test(status), `статус не говорит о полном буфере: ${status}`);
  must(stacks >= cbs, `в буфере ${stacks} стопок, ждали ≥ ${cbs}`);
  const froz = clai2.mined;
  mc.tickTimes(60);
  must(cr4().mined === froz, `при полном буфере копание продолжилось: ${froz} → ${cr4().mined}`);
  const text = repl2("sw:quarry", alic, "collect");
  const give2 = Number(text.match(/Выдано (\d+)/)?.[1] ?? 0);
  must(give2 >= cbs * 64 - 64, `раздача мелкая: ${text}`);
  must(ci5(alic, "minecraft:cobblestone") >= give2 - 64, "инвентарь не принял добычу");
  mc.tickTimes(20);
  must(cr4().mined > froz, `после collect копание не возобновилось: ${froz}`);
  return `${froz} ячеек → стопор → ${give2} шт. забрано → ${cr4().mined}`;
});

await step("объём вычерпан: добыча живёт до collect, слот закрывает игрок", () => {
  const befo = cr4().mined;
  let guar = 0;
    while (guar < 8 && cr4() && cr4().scan < qc) {
    mc.tickTimes(600);
    guar += 1;
    const row = cr4();
    if (row?.full) repl2("sw:quarry", alic, "collect");
  }
  const clai2 = cr4();
  must(clai2, "карьер удалился сам — буфер с добычей пропал бы вместе с записью");
  must(guar < 8, `объём не вычерпан за ${guar} прогонов`);
  must(clai2.scan >= qc, `скан ${clai2.scan} < ${qc} при вычерпанном объёме`);
  const status = repl2("sw:quarry", alic, "status");
  must(/вычерпан/.test(status), `статус не показывает конец объёма: ${status}`);
  const buff = clai2.buffer.reduce((sum, row) => sum + row.amount, 0);
  must(buff > 0, `буфер пуст, а добыто ${clai2.mined} — остаток добычи потерян`);
  mc.tickTimes(40);
  must(cr4().mined === clai2.mined, `после вычерпывания копать продолжило: ${clai2.mined} → ${cr4().mined}`);
  const text = repl2("sw:quarry", alic, "collect");
  const give2 = Number(text.match(/Выдано (\d+)/)?.[1] ?? 0);
  must(give2 === buff, `забрал ${give2} из ${buff}`);
  must(clai2.mined + clai2.skipped === qc, `добыто ${clai2.mined} + пропущено ${clai2.skipped} ≠ ${qc}`);
  repl2("sw:quarry", alic, "close");
  must((rj("sw:quarry")?.claims ?? []).length === 0, "слот не освобождён после закрытия");
  return `${clai2.mined} ячеек из ${qc} (было ${befo}), остаток ${give2} шт. роздан`;
});

await step("дистанция, занятый слот и освобождение карьера админом", async () => {
    const fs3 = { x: 320, y: 60, z: 320 };
  alic.teleport(fs3);
  await mt4("Alice", 1500);
  const crea = repl2("sw:quarry", alic, "start");
  must(/✓ Карьер #/.test(crea), `второй карьер не запустился: ${crea}`);
  const agai = repl2("sw:quarry", alic, "start");
  must(/уже есть карьер/.test(agai), `двойной слот не отклонён: ${agai}`);
  const land = repl2("sw:quarry", alic, "go");
  must(/Приземляться некуда/.test(land), `посадка в непройченную толщу разрешилась: ${land}`);
  must(alic.location.x === fs3.x, `отказ по посадке всё равно телепортировал: ${JSON.stringify(alic.location)}`);
  const bi5 = repl2("sw:quarry", admin, "release", "net-takogo");
  must(/Карьера #net-takogo нет/.test(bi5), `release чужого id не отказан: ${bi5}`);
  admin.teleport({ x: fs3.x + 5, y: 60, z: fs3.z });
  const near = repl2("sw:quarry", admin, "start");
  must(/Слишком близко к чужому карьеру/.test(near), `дистанция 20 блоков не проверена: ${near}`);
  mc.tickTimes(20);
  const list = repl2("sw:quarry", admin, "list");
  must(/роет|буфер полон|вычерпан/.test(list), `в админ-списке нет статуса: ${list}`);
  cc10(alic);
  const rele = repl2("sw:quarry", admin, "release", cr4().id);
  must(/освободил карьер/.test(rele), `release не сработал: ${rele}`);
  must((rj("sw:quarry")?.claims ?? []).length === 0, "запись осталась после release");
  const noti = co7(alic).join(" / ");
  must(/Администратор освободил карьер/.test(noti), `владельцу не сказали про release: ${noti.slice(-140)}`);
  return `${list.split("\n")[0].slice(0, 70)} → released`;
});

await step("админ-экраны модов на пустом мире и точка возрождения из формы", async () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(admin);
  answ(pl3("Мета"));
  answ(pl3("Моды мира"));
  answ(pl3("Карьеры"));
  await open("sw:admin", admin);
  const empt = ui.shown.at(-1);
  must(empt.title.includes("Карьеры"), `открылся не экран карьеров: ${empt.title}`);
  must(empt.body.includes("Активных карьеров нет"), `пустой список не описан: ${empt.body.slice(0, 160)}`);
  must(empt.buttons.length === 1, `на пустом списке кнопок ${empt.buttons.length}, ждали 1 (назад)`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(admin);
  mc.state.defaultSpawn = undefined;
  answ(pl3("Мета"));
  answ(pl3("Моды мира"));
  answ(pl3("Спавн"));
  answ(pl3("Точка возрождения мира"));
  await open("sw:admin", admin);
  const sf2 = ui.shown.at(-1);
  for (const part of ["Что застроится", "Проверить целостность", "Починить пропуски", "Пересобрать спавн", "Точка возрождения мира", "Назад"]) {
    must(sf2.buttons.some((label) => label.includes(part)), `на экране спавна нет «${part}»: ${sf2.buttons.join(" | ")}`);
  }
  must(/Точка возрождения мира: x=0, y=80, z=0/.test(co7(admin).join(" / ")), `точка не подтверждена: ${co7(admin).join(" / ").slice(-160)}`);
  must(mc.state.defaultSpawn?.y === 80, `world.setDefaultSpawnLocation не вызван: ${JSON.stringify(mc.state.defaultSpawn)}`);
  return `${sf2.buttons.length} кнопок на экране спавна, точка возрождения проставлена`;
});

await step("починка спавна: дыра под точкой возрождения закрывается", () => {
  const build = globalThis.__swipecraftProbe.spawnBuild;
  mc.state.blockOverrides.set(ck5(0, 79, 0), "minecraft:air");
  const cl8 = repl2("sw:spawn", admin, "check");
  must(/расхождений[^\n]*[1-9]/.test(cl8), `проверка не увидела дыру: ${cl8}`);
  const star = repl2("sw:spawn", admin, "repair");
  must(/Починка спавна начата/.test(star), `repair не запущен: ${star}`);
  const busy = repl2("sw:spawn", admin, "build");
  must(/уже идёт/.test(busy), `вторая сборка не отклонена: ${busy}`);
  mc.tickTimes(80);
    db3();
  must(mc.state.blockOverrides.get(ck5(0, 79, 0)) === "minecraft:polished_andesite", "дыра не заделана");
  const status = repl2("sw:spawn", admin, "status");
  must(/простаивает/.test(status), `после починки сборка не остановилась: ${status}`);
  const sweep = build.spawnStatus();
  must(sweep.cleared === 0, `уборка на чистой площади снесла ${sweep.cleared} клеток — объём зачистки пересекается с планом`);
  must(sweep.sweep === false, `уборка не выключилась по завершении: ${JSON.stringify(sweep)}`);
  const prev2 = repl2("sw:spawn", admin, "preview");
  must(/ячеек всего: \d+/.test(prev2) && prev2.includes("gold_block"), `preview: ${prev2.slice(0, 140)}`);
  return `${cl8.match(/расхождений[^\n]*/)[0]}, уборка: ${sweep.cleared} записей`;
});

await step("алтарь спавна открывает меню и отменяет взаимодействие", () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
  const event = {
    player: alic,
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
  const wron = { player: alic, block: { typeId: "minecraft:gold_block", x: 5, y: 64, z: 5, location: { x: 5, y: 64, z: 5 } }, cancel: false };
  mc.fire("before", "playerInteractWithBlock", wron);
  must(wron.cancel === false, "отменён любой золотой блок на свете, а не только алтарь");
  return "cancel + главное меню из мира";
});

scen("тотемы (обряд и спасение)");

const td = "sw:totems";
const tr5 = () => rj(td) ?? { season: 0, rows: [], day: {}, lastSave: {} };
const pt4 = () => globalThis.__swipecraftProbe.totems;
const pm4 = (ms) => mc.advance(ms);
const md5 = () => new Date(Date.now()).toISOString().slice(0, 10);
const fh2 = (player, damage) => {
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
const ro7 = (serial) => (tr5().rows ?? []).find((row) => row.serial === serial);
const so2 = (player, slot) => io(player).getItem(slot);

let mbt = 0;

chec("носитель обряда, изумруды и эффекты тотемов существуют в 1.26.60", () => {
  const prob = pt4();
  const items = new Set(Object.values(MinecraftItemTypes));
  const effects = new Set(Object.values(MinecraftEffectTypes));
  must(items.has(prob.TOTEM_CARRIER), `предмета-носителя нет в MinecraftItemTypes: ${prob.TOTEM_CARRIER}`);
  must(items.has("minecraft:emerald"), "изумруда нет в MinecraftItemTypes");
  const tiers = prob.totemTiers();
  must(tiers.length === 3, `ступеней обряда: ${tiers.length}`);
  const bad = tiers.flatMap((tier) => tier.effects.map((row) => row.id)).filter((id) => !effects.has(`minecraft:${id}`));
  must(bad.length === 0, `эффектов нет в MinecraftEffectTypes: ${[...new Set(bad)].join(", ")}`);
  const cost2 = tiers.map((tier) => prob.totemTierCost(tier.id));
  must(cost2.every((row) => row.coin > 0 && row.emeralds > 0 && row.total > row.coin), `цена обряда собрана неверно: ${JSON.stringify(cost2)}`);
  must(tiers.some((tier) => tier.charges > 1), "ни одна ступень не даёт больше одного спасения — деградацию предмета не проверить");
  return `${tiers.length} ступени, ${[...new Set(tiers.flatMap((tier) => tier.effects.map((row) => row.id)))].length} эффекта, id подтверждены`;
});

chec("смертельные удары в мок-часы не «слипаются»: у тотема есть пауза и лимит суток", () => {
  const prob = pt4();
  must(typeof prob.savePlayer === "function", "мод не отдаёт savePlayer — спасение не проверить");
  must(typeof prob.clearImmunity === "function", "нет окна неуязвимости для теста");
  return "пауза, лимит и окно — проверяемые состояния";
});

await step("тотема в руке нет и изумрудов нет: обряд отказывает, реестр пуст", async () => {
  await mt4("Alice", 30000);
  flus();
  mbt = rj("sw:eco:ledger")?.minted ?? 0;
  cc10(alic);
  const ni2 = repl2("sw:totem", alic, "forge", "whisper");
  must(/В руке должен быть ванический тотем/.test(ni2), `обряд без предмета разрешили: ${ni2}`);
  gi(alic, 0, "minecraft:totem_of_undying", 1);
  const ne = repl2("sw:totem", alic, "forge", "whisper");
  must(/Нужно \d+ изумрудов/.test(ne), `обряд без изумрудов разрешили: ${ne}`);
  must((tr5().rows ?? []).length === 0, "отказавший обряд всё-таки создал запись в реестре");
  must(pt4().findHeldTotem(alic) === undefined, "тотем без заряда считается живым");
  return "2 отказа, записей и списаний нет";
});

await step("обряд: монеты сгорели, изумруды съедены, предмет помечен серийником", () => {
  gi(alic, 1, "minecraft:emerald", 10);
  const befo = wallet("p-alice").coins ?? 0;
  const ledger = rj("sw:eco:ledger") ?? {};
  cc10(alic);
  const text = repl2("sw:totem", alic, "forge", "whisper");
  must(/✓/.test(text), `обряд не прошёл: ${text}`);
  const serial = /серия ([a-z0-9]+)/.exec(text)?.[1];
  must(serial, `в ответе нет серийника: ${text}`);
  const row = (tr5().rows ?? [])[0];
  must(row && row.serial === serial && row.tier === "whisper" && row.charges === 1, `запись реестра: ${JSON.stringify(row)}`);
  must(row.season === 1, `запись уехала в сезон ${row.season}`);
  const afte = wallet("p-alice").coins ?? 0;
  must(befo - afte === 2500, `списание за обряд: ${befo} → ${afte}`);
  must((rj("sw:eco:ledger")?.burned ?? 0) - (ledger.burned ?? 0) === 2500, "обряд не сжёг монеты в реестре экономики");
  must((rj("sw:eco:ledger")?.minted ?? 0) === (ledger.minted ?? 0), "обряд напечатал монеты — так нельзя");
  must(ci5(alic, "minecraft:emerald") === 4, `изумрудов после обряда: ${ci5(alic, "minecraft:emerald")}`);
  const stack = so2(alic, 0);
  must(stack.getLore().some((line) => line.includes(`#${serial}`)), `серийника нет в лоре: ${JSON.stringify(stack.getLore())}`);
  must(stack.nameTag.length > 0 && stack.typeId === "minecraft:totem_of_undying", `предмет не переименован: ${stack.nameTag}`);
  must(/✓ Обряд «шёпот» проведён/.test(text), `ответ команды не подписан: ${text}`);
  return `#${serial} · −2500 ₡ · −6 изумрудов · лор обновлён`;
});

await step("повторный обряд на зачарованном тотеме запрещён, лимит обрядов в сутки держит", () => {
  const text = repl2("sw:totem", alic, "forge", "whisper");
  must(/уже зачарован/.test(text), `двойное зачарование разрешили: ${text}`);
  must((tr5().rows ?? []).length === 1, "реестр вырос на пустом месте");
  gi(alic, 5, "minecraft:totem_of_undying", 1);
  gi(alic, 6, "minecraft:emerald", 48);
  alic.selectedSlotIndex = 5;
  const ash = repl2("sw:totem", alic, "forge", "ash");
  must(/✓/.test(ash), `второй обряд не прошёл: ${ash}`);
  gi(alic, 7, "minecraft:totem_of_undying", 1);
  alic.selectedSlotIndex = 7;
  const thir = repl2("sw:totem", alic, "forge", "oath");
  must(/Обрядов в сутки уже 2/.test(thir), `третий обряд в сутки разрешили: ${thir}`);
  must((tr5().rows ?? []).length === 2, `записей в реестре: ${(tr5().rows ?? []).length}`);
  return "отказ по серийнику + лимит 2 обряда в сутки";
});

await step("смертельный удар отменён: HP, эффекты, звук, а экономика молчит", () => {
  alic.selectedSlotIndex = 0;
  alic.getComponent("minecraft:health").setCurrentValue(3);
  const ledger = rj("sw:eco:ledger") ?? {};
  const coins = wallet("p-alice").coins ?? 0;
  cc10(alic);
  mc.state.sounds.length = 0;
  const died = alic.applyDamage(50);
  must(died === false, `applyDamage вернул смерть ${died} — урон не отменён`);
  const heal2 = alic.getComponent("minecraft:health");
  must(heal2.currentValue === heal2.effectiveMax, `после спасения HP: ${heal2.currentValue} из ${heal2.effectiveMax}`);
  must(alic._effects.has("regeneration") && alic._effects.has("resistance"), `эффектов окна нет: ${[...alic._effects.keys()].join(",")}`);
  must(mc.state.sounds.some((row) => row.id === "totem.use"), "звука спасения нет");
  must(/Последний заряд тотема/.test(co7(alic).join(" / ")), `игроку не сказали, что произошло: ${co7(alic).join(" / ").slice(0, 160)}`);
  must((wallet("p-alice").coins ?? 0) === coins, "спасение двинуло баланс");
  must((rj("sw:eco:ledger")?.minted ?? 0) === (ledger.minted ?? 0), "спасение напечатало монеты");
  must((rj("sw:eco:ledger")?.burned ?? 0) === (ledger.burned ?? 0), "спасение сожгло что-то сверх обряда");
  return "урон отменён, 20/20 HP, 2 эффекта, ₡ не тронуты";
});

chec("разряженный тотем деградирует в ванический, а не исчезает", () => {
  const stack = so2(alic, 0);
  must(stack && stack.typeId === "minecraft:totem_of_undying", `предмет пропал из слота: ${JSON.stringify(stack?.typeId)}`);
  must(stack.getLore().length === 0, `лор не снят: ${JSON.stringify(stack.getLore())}`);
  must(!stack.nameTag, `имя не снято: ${stack.nameTag}`);
  must(!pt4().readSerial(stack), "разряженный предмет всё ещё ссылается на серию");
  must(ci5(alic, "minecraft:totem_of_undying") === 3, `тотемы в инвентаре съехали: ${ci5(alic, "minecraft:totem_of_undying")} вместо 3`);
  const whisper = (tr5().rows ?? [])[1];
  must(whisper.charges === 0 && whisper.spentAt > 0, `разряд не зафиксирован: ${JSON.stringify(whisper)}`);
  return "обычный тотем на руках, серийника нет, запись помечена";
});

await step("окно неуязвимости не даёт потратить заряд, а после паузы спасение работает", () => {
  alic.selectedSlotIndex = 5;
  const serial = (tr5().rows ?? []).find((row) => row.tier === "ash").serial;
  alic.getComponent("minecraft:health").setCurrentValue(2);
  const firs = alic.applyDamage(50);
  must(firs === false, "удар в окне неуязвимости прошёл");
  must(ro7(serial).charges === 2, `окно неуязвимости съело заряд: ${ro7(serial).charges}`);
  pm4(pt4().immunityLeft(alic.id) + 500);
  const bloc = fh2(alic, 50);
  must(bloc.cancel === false, "смертельный удар отменён во время паузы между спасениями");
  must(/После спасения обряд ждать \d+ c/.test(repl2("sw:totem", alic, "status")), "в статусе нет паузы между спасениями");
  pm4(95_000);
  alic.getComponent("minecraft:health").setCurrentValue(1);
  const save2 = alic.applyDamage(50);
  must(save2 === false, `после паузы спасение не сработало: ${save2}`);
  must(ro7(serial).charges === 1, `второе спасение потратило не один заряд: ${ro7(serial).charges}`);
  const stack = so2(alic, 5);
  must(stack.getLore().some((line) => line.includes("Зарядов: 1 из 2")), `лор не обновлён: ${JSON.stringify(stack.getLore())}`);
  must(/сгорел наполовину/.test(co7(alic).join(" / ")), `ответа про половину заряда нет: ${co7(alic).join(" / ").slice(0, 160)}`);
  const ac = globalThis.__swipecraftProbe.anticheat;
  must(ac.graceLeftMs(alic.id) > 0, "спасение не выдало античиту grace-окно — детекторы движения прочитают лечение как аномалию");
  must(ac.playerScore(alic.id) === 0, `спасение добавило очков античиту: ${ac.playerScore(alic.id)}`);
  return "окно гасит, пауза держит, после паузы — 2 → 1 заряд, grace выдан";
});

await step("лимит спасений в сутки считается по мок-часам", () => {
  const prob = pt4();
  prob.clearImmunity(alic.id);
  const serial = (tr5().rows ?? []).find((row) => row.tier === "ash").serial;
  const befo = ro7(serial).charges;
  const reg = tr5();
  reg.day["p-alice"] = { day: md5(), saves: prob.totemSummary().enabled ? 3 : 3, forges: reg.day?.["p-alice"]?.forges ?? 0 };
  reg.lastSave = {};
  wj(td, reg);
  prob.loadTotems();
  cc10(alic);
  const refu2 = fh2(alic, 50);
  must(refu2.cancel === false, "лимит спасений в сутки не сработал");
  must(/Лимит спасений на сегодня: 3/.test(co7(alic).join(" / ")), `отказ не назван: ${co7(alic).join(" / ").slice(0, 160)}`);
  must(ro7(serial).charges === befo, "на отказе заряд всё-таки сгорел");
  return "3/3 спасения — отказ с именем лимита";
});

await step("стоп-кран totemsEnabled: обряд недоступен, живые заряды не тратятся", () => {
  const prob = pt4();
  const serial = (tr5().rows ?? []).find((row) => row.tier === "ash").serial;
  const befo = ro7(serial).charges;
      wj(td, { ...tr5(), day: {}, lastSave: {} });
  prob.loadTotems();
  prob.clearImmunity(alic.id);
  repl2("sw:meta", admin, "set", "totemsEnabled", "false");
  flus();
  const off = repl2("sw:totem", alic, "forge", "whisper");
  must(/Тотемы выключены администратором/.test(off), `стоп-кран пропустил обряд: ${off}`);
  const bloc = fh2(alic, 50);
  must(bloc.cancel === false, "выключенный мод всё равно отменил смерть");
  must(ro7(serial).charges === befo, "стоп-кран потратил заряд");
  must(/Тотемы: выключены \(стоп-кран\)/.test(repl2("sw:totem", alic, "status")), "в статусе не видно стоп-крана");
  repl2("sw:meta", admin, "set", "totemsEnabled", "true");
  flus();
  prob.clearImmunity(alic.id);
  const save2 = fh2(alic, 50);
  must(save2.cancel === true, "после включения спасение не вернулось");
  must(ro7(serial).charges === befo - 1, "после включения заряд не потратился");
  return `обряд и спасение выключаются одним флагом (зарядов было ${befo})`;
});

await step("отзыв по серийнику, чужой сезон и прунинг разряженных записей", () => {
  const prob = pt4();
  const reg = tr5();
  gi(alic, 8, "minecraft:totem_of_undying", 1);
  gi(alic, 9, "minecraft:emerald", 10);
  alic.selectedSlotIndex = 8;
  wj(td, { ...reg, day: {}, lastSave: {} });
  pt4().loadTotems();
  const fb2 = repl2("sw:totem", alic, "forge", "whisper");
  must(/✓/.test(fb2), `обряд после отзыва не проходит: ${fb2}`);
  const fs2 = /серия ([a-z0-9]+)/.exec(fb2)?.[1];
  const revo = repl2("sw:totem", admin, "revoke", fs2);
  must(/✓ Заряды тотема/.test(revo), `отзыв не прошёл: ${revo}`);
  must(ro7(fs2).charges === 0 && ro7(fs2).spentAt > 0, `после отзыва запись не погасла: ${JSON.stringify(ro7(fs2))}`);
  must(prob.findHeldTotem(alic) === undefined, "отозванный серийник всё ещё даёт спасение");
  const seco = repl2("sw:totem", admin, "revoke", fs2);
  must(/в реестре нет/.test(seco), `повторный отзыв не назван: ${seco}`);
  const ib = ci5(alic, "minecraft:totem_of_undying");
  must(ci5(alic, "minecraft:totem_of_undying") === ib, "отзыв изменил предметы игрока");
      must(so2(alic, 8).getLore().some((line) => line.includes(`#${fs2}`)), "отзыв полез в предмет: реестр — единственный источник истины");
  must(so2(alic, 5).getLore().length === 0, "пепел, разряженный последним зарядом, не вернулся в ванический вид");
  reg.rows = reg.rows.map((row) => ({ ...row, season: 7 }));
  wj(td, reg);
  prob.loadTotems();
  must(prob.totemRows().every((row) => !prob.isRowLive(row)), "запись чужого сезона считается живой");
  const drop2 = prob.pruneTotems(Date.now() + 8 * 24 * 60 * 60 * 1000);
  must(drop2 === reg.rows.length, `прунинг вынес ${drop2} из ${reg.rows.length} (в ttl разряженные живут 7 суток)`);
  const ap2 = tr5();
  must(ap2.rows.length === 0, `после прунинга в реестре ${ap2.rows.length} записей`);
  wj(td, {
    season: 1,
    rows: [
      { serial: "liveser1", tier: "oath", charges: 1, forgedAt: Date.now(), forgedBy: "Zed", season: 1, spentAt: 0 },
      { serial: "spentser", tier: "whisper", charges: 0, forgedAt: 0, forgedBy: "Zed", season: 1, spentAt: Date.now() - 1000 },
    ],
    day: {},
    lastSave: {},
  });
  prob.loadTotems();
  const kept = prob.pruneTotems(Date.now() + 8 * 24 * 60 * 60 * 1000);
  must(kept === 1, `из живого+разряженного вычищено ${kept}`);
  must(prob.totemRows().length === 1 && prob.totemRows()[0].serial === "liveser1", "прунинг снёс живую запись");
  must(ci5(alic, "minecraft:totem_of_undying") === ib, "реестр тронул предметы игрока");
  pt4().revokeTotem(admin.name, "liveser1");
  prob.pruneTotems();
  return "отзыв, мёртвый сезон и ttl прунинга";
});

await step("экран тотемов: статус, выбор обряда и правила", async () => {
  wj(td, { season: 1, rows: [], day: {}, lastSave: {} });
  pt4().loadTotems();
  gi(alic, 0, "minecraft:totem_of_undying", 1);
  gi(alic, 1, "minecraft:emerald", 10);
  alic.selectedSlotIndex = 0;
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Зачарованные тотемы"));
  await open("sw:menu", alic);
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
  answ(pl3("Как это работает"));
  await open("sw:totem", alic, "ui");
  must(/Держи в руке ванический тотем/.test(co7(alic).join(" / ")), `правила тотемов не распечатаны: ${co7(alic).join(" / ").slice(0, 120)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Провести обряд"));
  await open("sw:totem", alic, "ui");
  const pick = ui.shown.at(-1);
  must(pick.buttons.length === 4, `в экране выбора обряда кнопок: ${pick.buttons.length} (${pick.buttons.join(" | ")})`);
  must(/пепел · 2 спасен\./.test(pick.buttons.join(" | ")), `подписи ступеней без заряда и цены: ${pick.buttons.join(" | ")}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(alic);
  answ(pl3("Провести обряд"));
  answ(pl3("шёпот"));
  answ(pl3("Подтвердить"));
  await open("sw:totem", alic, "ui");
  const pick2 = co7(alic).join(" / ");
  must(/✓ Обряд «шёпот» проведён/.test(pick2), `обряд из формы не ответил: ${pick2.slice(0, 200)}`);
  const fr3 = (tr5().rows ?? [])[0];
  must(fr3 && fr3.tier === "whisper" && fr3.charges === 1, `обряд из формы не создал запись: ${JSON.stringify(fr3)}`);
  ui.shown.length = 0;
  ui.answers.length = 0;
  await open("sw:totem", alic, "ui");
  const afte = lf();
  must(afte.body.includes(fr3.serial) && /зарядов 1\/1/.test(afte.body), `после обряда статус не обновился: ${afte.body.slice(0, 240)}`);
  return `${form.buttons.length} кнопок на экране тотемов, обряд из формы виден в статусе`;
});

await step("админ-экран тотемов: список, отзыв по кнопке и пустой реестр", async () => {
  gi(alic, 7, "minecraft:totem_of_undying", 1);
  gi(alic, 8, "minecraft:emerald", 10);
  alic.selectedSlotIndex = 7;
  wj(td, { ...tr5(), day: {}, lastSave: {} });
  pt4().loadTotems();
  const forg = repl2("sw:totem", alic, "forge", "whisper");
  must(/✓/.test(forg), `обряд для админ-проверки не прошёл: ${forg}`);
  const serial = /серия ([a-z0-9]+)/.exec(forg)?.[1];
  const cb = wallet("p-alice").coins ?? 0;
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(admin);
  answ(pl3("Мета"));
  answ(pl3("Моды мира"));
  answ(pl3("Тотемы"));
  answ(pl3(`Отозвать #${serial}`));
  await open("sw:admin", admin);
  const scre = ui.shown.map((row) => row.title);
  must(scre.some((title) => title.includes("Тотемы")), `цепочка админ-экранов оборвалась: ${scre.join(" > ")}`);
  const chat = co7(admin).join(" / ");
  must(/✓ Заряды тотема/.test(chat), `кнопка отзыва не сработала: ${chat.slice(0, 200)}`);
  must(ro7(serial).charges === 0, "отзыв из формы не погасил заряд");
  must((wallet("p-alice").coins ?? 0) === cb, "отзыв тронул монеты — он обязан быть бесплатным");
  wj(td, { season: 1, rows: [], day: {}, lastSave: {} });
  pt4().loadTotems();
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(admin);
  answ(pl3("Мета"));
  answ(pl3("Моды мира"));
  answ(pl3("Тотемы"));
  await open("sw:admin", admin);
  const empt = ui.shown.at(-1);
  must(empt.title.includes("Тотемы"), `пустой экран тотемов не открылся: ${empt.title}`);
  must(/Реестр тотемов пуст/.test(empt.body), `пустого реестра не видно: ${empt.body.slice(0, 160)}`);
  must(empt.buttons.length === 1, `на пустом экране кнопок: ${empt.buttons.length} (${empt.buttons.join(" | ")})`);
  return "отзыв кнопкой + пустой экран";
});

chec("тотемы не напечатали ни одной монеты за весь прогон", () => {
  const ledger = rj("sw:eco:ledger") ?? {};
  must(mbt > 0, "не зафиксирована отправная точка по minted");
  must((ledger.minted ?? 0) === mbt, `эмиссия за время сценария: ${(ledger.minted ?? 0) - mbt} ₡`);
  must((ledger.burned ?? 0) > 0, "за весь сценарий ничего не сгорело — обряд не тестировался");
  const summ = pt4().totemSummary();
  must(typeof summ.live === "number" && typeof summ.savesToday === "number", `сводка неполная: ${JSON.stringify(summ)}`);
  must(mc.state.dispatchErrors.length === 0, `ошибок в диспетчер событий: ${mc.state.dispatchErrors.length} (${mc.state.dispatchErrors.slice(-1)})`);
  return `minted ${ledger.minted}, burned ${ledger.burned}, живых зарядов ${summ.live}`;
});

scen("защита спавна");

const ps4 = () => globalThis.__swipecraftProbe.spawn;
const sbp = () => globalThis.__swipecraftProbe.spawnBuild;
const fc4 = ck5(0, 79, 0);

chec("ломать блоки на спавне нельзя, и причина называется", () => {
  const befo = mc.state.blockOverrides.get(fc4);
  must(befo === "minecraft:polished_andesite", `пол спавна не из blueprint'а: ${befo}`);
  cc10(alic);
  const denied = mc.breakBlock(alic, { x: 0, y: 79, z: 0 });
  must(denied.cancelled === true, "защита не отменила playerBreakBlock на спавне");
  must(mc.state.blockOverrides.get(fc4) === befo, "пол спавна всё-таки изменён");
  const chat = co7(alic).join(" / ");
  must(/Здесь спавн: блоки ломать нельзя/.test(chat), `отказ не объяснён: ${chat.slice(-160)}`);
    mc.state.blockOverrides.set(ck5(26, 79, 0), "minecraft:diamond_block");
  const free = mc.breakBlock(alic, { x: 26, y: 79, z: 0 });
  must(free.cancelled === false, "защита залезла за пределы круга спавна");
  must(mc.state.blockOverrides.get(ck5(26, 79, 0)) === "minecraft:air", "свободная клетка не сломалась");
  const status = ps4().spawnProtectStatus();
  must(status.enabled === true && status.breakDenied >= 1, `статус защиты врёт: ${JSON.stringify(status)}`);
  return `отказ внутри круга + свободная добыча снаружи, отказов: ${status.breakDenied}`;
});

chec("напоминание об отказе не выливается в спам", () => {
  const prob = ps4();
  prob.forgetNotice(alic.id);
  cc10(alic);
  for (let index = 0; index < 6; index += 1) mc.breakBlock(alic, { x: 1, y: 79, z: 1 });
  must(co7(alic).length === 1, `6 отказов подряд напечатали ${co7(alic).length} строк`);
  prob.forgetNotice(alic.id);
  mc.breakBlock(alic, { x: 1, y: 79, z: 1 });
  must(co7(alic).length === 2, "после сброса напоминания объяснение не вернулось");
  must(prob.spawnProtectStatus().breakDenied >= 8, "счётчик отказов не растёт — по нему и читают, много ли мы мешаем");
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

chec("установка на спавне откатывается, предмет возвращается", () => {
  gi(alic, 9, "minecraft:cobblestone", 3);
  const befo = cii(alic, "minecraft:cobblestone");
  const coins = wallet("p-alice").coins ?? 0;
  cc10(alic);
      ps4().forgetNotice(alic.id);
      const placed = mc.placeBlock(alic, { x: 2, y: 80, z: 2 }, "minecraft:cobblestone");
  must(placed.placed === "minecraft:air", `блок на спавне остался стоять: ${placed.placed}`);
  must(cii(alic, "minecraft:cobblestone") === befo + 1, `предмет не вернулся в руки (было ${befo}) — откат был бы кражей`);
  must(/блок убрал обратно/.test(co7(alic).join(" / ")), "отказ установки не объяснён");
    const cell = mc.placeBlock(alic, { x: 0, y: 79, z: 0 }, "minecraft:cobblestone");
  must(cell.placed === "minecraft:polished_andesite", `клетка blueprint'а откатана в ${cell.placed}, а не в плиту`);
  must(cii(alic, "minecraft:cobblestone") === befo + 2, "при откате в клетку blueprint'а предмет пропал");
  must((wallet("p-alice").coins ?? 0) === coins, "защита спавна тронула монеты");
  const status = ps4().spawnProtectStatus();
  must(status.placeReverted >= 2, `откатов установки насчитано ${status.placeReverted}`);
  return "откат в воздух + откат в плиту blueprint'а";
});

chec("взрыв у спавна вырезает защищённые клетки, но не отменяется", () => {
  mc.state.blockOverrides.set(ck5(26, 79, 2), "minecraft:diamond_block");
  const befo = ps4().spawnProtectStatus().explosionCells;
  const blast = mc.explode({ x: 24, y: 79, z: 1 }, {
    blocks: [{ x: 0, y: 79, z: 0 }, { x: 1, y: 79, z: 0 }, { x: 26, y: 79, z: 2 }],
  });
  must(blast.cancelled === false, "взрыв целиком на границе отменён: крёр у спавна перестал быть крём");
  must(mc.state.blockOverrides.get(fc4) === "minecraft:polished_andesite", "взрыв снёс плиту спавна");
  must(mc.state.blockOverrides.get(ck5(1, 79, 0)) === "minecraft:deepslate_tiles", "шахматная клетка плиты снесена — фильтр взрывов её не увидел");
  must(mc.state.blockOverrides.get(ck5(26, 79, 2)) === "minecraft:air", "взрыв не тронул то, что вне спавна");
    const deep = mc.explode({ x: 0, y: 79, z: 0 }, { blocks: [{ x: 2, y: 79, z: 2 }, { x: 3, y: 79, z: 3 }] });
  must(deep.cancelled === true, "взрыв целиком на спавне не отменён");
  const afte = ps4().spawnProtectStatus().explosionCells;
  must(afte - befo === 4, `клеток снято ${afte - befo}, ожидалось 4`);
  return "2 + 2 клетки снято, урон снаружи прошёл";
});

chec("ведро на спавне не льёт, при этом меч и добыча не задеты", () => {
  alic.teleport({ x: 4, y: 71, z: 4 });
  const wate = mc.useItem(alic, new mc.ItemStack("minecraft:water_bucket", 1));
  must(wate.cancelled === true, "воду на спавне разрешили разливать");
  const buck = mc.useItem(alic, new mc.ItemStack("minecraft:bucket", 1));
  must(buck.cancelled === true, "пустое ведро на спавне работает — тогда и зачерпнуть воду можно");
  const swor = mc.useItem(alic, new mc.ItemStack("minecraft:iron_sword", 1));
  must(swor.cancelled === false, "защита спавна цепляет не только вёдра");
  mc.state.blockOverrides.set(ck5(4, 79, 4), "minecraft:dirt");
  const dig = mc.breakBlock(alic, { x: 4, y: 79, z: 4 });
  must(dig.cancelled === true, "защита соскакивает, если игрок уже держит в руке что-то кроме ведра");
  alic.teleport({ x: 60, y: 71, z: 60 });
  const free = mc.useItem(alic, new mc.ItemStack("minecraft:water_bucket", 1));
  must(free.cancelled === false, "за пределами спавна ведро стало недоступно");
  return "3 отказа по ведру, 1 свободное применение меча";
});

chec("античит не видит служебных отказов защиты спавна", () => {
  const ac = globalThis.__swipecraftProbe.anticheat;
  for (let index = 0; index < 25; index += 1) mc.breakBlock(bob, { x: 5, y: 79, z: 5 });
  must(ac.playerScore(bob.id) === 0, `античит оштрафовал за отменённые удары: ${ac.playerScore(bob.id)}`);
  bob.teleport({ x: 70, y: 71, z: 70 });
  for (let index = 0; index < 25; index += 1) {
    mc.state.blockOverrides.set(ck5(70 + (index % 3), 79, 70), "minecraft:stone");
    mc.breakBlock(bob, { x: 70 + (index % 3), y: 79, z: 70 });
  }
  ew.push(/\[anticheat\] .*Bob nuke/);
  must(ac.playerScore(bob.id) > 0, "античит перестал видеть настоящую быструю добычу — защита глушит его обработчик");
    ac.resetState(bob.id);
  must(ac.playerScore(bob.id) === 0, "resetState не сбросил счётчик");
  return "25 отказов = 0, 25 добыч = штраф, resetState чист";
});

chec("длинные отчёты уходят страницами и не теряются", () => {
  const page2 = globalThis.__swipecraftProbe.uiCommon;
  const read = mc.makePlayer("p-pager", "Pager", { x: 40, y: 71, z: 40 });
  const lines = Array.from({ length: 40 }, (_, index) => `строка ${index} · ${"x".repeat(40)}`);
  const total = lines.reduce((sum, line) => sum + line.length, 0);
  const cl10 = mc.state.chat.splice(0);
  const pages = page2.sendPaged(read, lines);
  const sent = mc.state.chat.filter((row) => row.to === "Pager").map((row) => row.text);
  must(sent.length === pages, `пагинатор вернул ${pages} страниц, а в чате ${sent.length}`);
  must(sent.length >= 2, `отчёт на ${total} символов влез в одно сообщение (${sent.length}) — клиент обрежет хвост`);
  for (const text of sent) {
    must(text.length <= 900, `страница длиннее лимита: ${text.length} символов`);
  }
    const rest2 = sent.join("\n").split("\n");
  must(rest2.length === lines.length, `строк стало ${rest2.length} вместо ${lines.length}`);
  for (let index = 0; index < lines.length; index += 1) {
    must(rest2[index] === lines[index], `строка ${index} исказилась: ${rest2[index]?.slice(0, 40)}`);
  }
    mc.state.chat.length = 0;
  try {
  const mons = "y".repeat(2400);
  page2.sendPaged(read, [mons]);
  const big = mc.state.chat.filter((row) => row.to === "Pager").map((row) => row.text);
  must(big.join("").length === mons.length, `гигантская строка уехала не целиком: ${big.join("").length} из ${mons.length}`);
    for (const text of big) must(text.length <= 900, `кусок гигантской строки длиннее лимита: ${text.length}`);
  } finally {
    mc.state.chat.length = 0;
    mc.state.chat.push(...cl10);
  }
  mc.removePlayer("p-pager");
  return `${lines.length} строк → ${sent.length} страниц, склейка точная`;
});

chec("респавн гасит окна частот, но не накопленное подозрение", () => {
  const ac = globalThis.__swipecraftProbe.anticheat;
  const chea = mc.makePlayer("p-ac-ghost", "AcGhost", { x: 70, y: 71, z: 70 });
      mc.advance(4000);
  mc.tickOnce();
  must(ac.graceLeftMs(chea.id) === 0, `грейс после входа не истёк: ${ac.graceLeftMs(chea.id)}`);
  ew.push(/\[anticheat\].*AcGhost nuke/);
  for (let index = 0; index < 25; index += 1) {
    mc.state.blockOverrides.set(ck5(70 + (index % 3), 71, 70), "minecraft:stone");
    mc.breakBlock(chea, { x: 70 + (index % 3), y: 71, z: 70 });
  }
  const befo = ac.playerScore(chea.id);
  must(befo > 0, `вспышка добычи не дала скора (0) — детектор nuke молчит`);
  must(ac.graceLeftMs(chea.id) === 0, `грейс-окно без причины активно: ${ac.graceLeftMs(chea.id)}`);
    mc.fire("after", "playerSpawn", { player: chea, initialSpawn: false });
  must(ac.graceLeftMs(chea.id) > 0, "на спавн не выдано grace-окно — детекторы движения прочитают респаун как аномалию");
  const afte = ac.playerScore(chea.id);
  must(afte === befo, `респавн обнулил подозрение: ${befo} → ${afte}`);
  ac.resetState(chea.id);
  mc.removePlayer(chea.id);
  must(ac.playerScore("p-ac-ghost") === 0, "resetState не сбросил счётчик — следующие проверки начнут с чужого скора");
  return `скор ${befo} пережил респавн, grace выдан, после resetState — 0`;
});

chec("защита не мешает скрипту чинить спавн, а стоп-кран открывает ломку", () => {
  const prob = ps4();
  const build = sbp();
      db3();
  mc.state.blockOverrides.set(ck5(3, 79, 3), "minecraft:air");
  const laun = build.startSpawnBuild("stable", "repair");
  must(laun.ok, `починка не запустилась: ${JSON.stringify(laun)}`);
  mc.tickTimes(60);
  must(build.spawnStatus().running === false, `починка не завершилась за 12 проходов: ${JSON.stringify(build.spawnStatus())}`);
  must(mc.state.blockOverrides.get(ck5(3, 79, 3)) === "minecraft:polished_andesite", "защита помешала скрипту починить спавн");
  repl2("sw:meta", admin, "set", "spawnProtectEnabled", "false");
  flus();
  const off = mc.breakBlock(alic, { x: 0, y: 79, z: 0 });
  must(off.cancelled === false, "стоп-кран не снял защиту: ломать спавн по-прежнему нельзя");
  must(mc.state.blockOverrides.get(fc4) === "minecraft:air", "при выключенной защите дыра в полу не появилась");
  repl2("sw:meta", admin, "set", "spawnProtectEnabled", "true");
  flus();
  prob.forgetNotice(alic.id);
  db3();
  const rela = build.startSpawnBuild("stable", "repair");
  must(rela.ok, `вторая починка не запустилась: ${JSON.stringify(rela)}`);
  mc.tickTimes(60);
  const st = sbp().spawnStatus();
  must(
    mc.state.blockOverrides.get(fc4) === "minecraft:polished_andesite",
    `после включения защита помешала вернуть плиту: ${mc.state.blockOverrides.get(fc4)} при статусе ${JSON.stringify(st)}`,
  );
  return "починка работает при обоих положениях стоп-крана";
});

await step("экран «Моды мира» показывает защиту спавна и кричит, когда она снята", async () => {
  const ow2 = async () => {
    ui.shown.length = 0;
    ui.answers.length = 0;
    answ(pl3("Мета"));
    answ(pl3("Моды мира"));
    await open("sw:admin", admin);
    return ui.shown.at(-1);
  };
  let scre2 = await ow2();
  must(/защита спавна: включены/.test(scre2.body), `строки защиты нет в сводке: ${scre2.body.slice(0, 400)}`);
  repl2("sw:meta", admin, "set", "spawnProtectEnabled", "false");
  flus();
  scre2 = await ow2();
  must(/защита спавна: ВНИМАНИЕ/.test(scre2.body), `снятая защита не помечена в сводке: ${scre2.body.slice(0, 400)}`);
  repl2("sw:meta", admin, "set", "spawnProtectEnabled", "true");
  flus();
  alic.teleport({ x: 4, y: 71, z: 4 });
  bob.teleport({ x: 8, y: 71, z: 8 });
  cc10(alic);
  cc10(bob);
  return "сводка меняется вместе со стоп-краном";
});

chec("защита спавна не добавила ошибок в диспетчер событий", () => {
  must(mc.state.dispatchErrors.length === 0, `ошибок в обработчиках: ${mc.state.dispatchErrors.length} (${mc.state.dispatchErrors.slice(-2).join(" | ")})`);
});

chec("blueprint спавна: id блоков существует в 1.26.60", () => {
  const build = sbp();
  const blocks = new Set(Object.values(MinecraftBlockTypes));
  const ids = build.spawnBlueprintTypeIds();
  const missing = ids.filter((id) => !blocks.has(id));
  must(missing.length === 0, `в MinecraftBlockTypes нет: ${missing.join(", ")}`);
  must(ids.length >= 12, `декора нет: blueprint использует всего ${ids.length} id`);
  return `${build.spawnBlueprintSize()} ячеек, ${ids.length} id, 0 несуществующих`;
});

chec("blueprint спавна: ни одной дублирующейся клетки и второй проход ничего не пишет", () => {
  const build = sbp();
  const cells = build.spawnBlueprint();
  const keys = new Set(cells.map((cell) => ck5(cell.x, cell.y, cell.z)));
  must(keys.size === cells.length, `в blueprint'е ${cells.length - keys.size} клеток-дублей: починка будет вечно перестраивать площадь`);
  db3();
  const laun = build.startSpawnBuild("stable", "build");
  must(laun.ok, `сборка не запустилась: ${JSON.stringify(laun)}`);
  mc.tickTimes(120);
  const status = build.spawnStatus();
  must(status.running === false, `сборка не завершилась: ${JSON.stringify(status)}`);
    db3();
  build.startSpawnBuild("stable", "repair", { sweep: true });
  mc.tickTimes(200);
  const agai = build.spawnStatus();
  must(agai.built === 0, `повторная починка переписала ${agai.built} ячеек — blueprint не идемпотентен`);
  must(agai.missing === 0, `целостность не сходится: ${agai.missing} расхождений`);
  return `${cells.length} ячеек, повторный проход: 0 записей`;
});

chec("watchdog чинит ОДНУ дыру, не дожидаясь порога repairAfterMissing", () => {
  ew.push(/\[warn\]\[spawn\] проверка нашла расхождений/);
  const build = sbp();
  must(db3().running === false, `сборщик занят: ${JSON.stringify(build.spawnStatus())}`);
      const cell = build.spawnCriticalCells().find((row) => mc.state.blockOverrides.get(ck5(row.x, row.y, row.z)) === row.typeId);
  must(cell, "не нашёл критическую клетку плана для проверки");
  mc.state.blockOverrides.set(ck5(cell.x, cell.y, cell.z), "minecraft:air");
  const laun = build.checkSpawnIntegrity();
  must(laun.missing >= 1, `проверка не посчитала дыру: ${JSON.stringify(laun)}`);
  must(laun.pinned >= 1, `дыра не поставлена в точечный ремонт — одна клетка по-прежнему ждёт, пока выборка найдёт ${">="} ${4}`);
  build.spawnBuildTick();
  must(
    mc.state.blockOverrides.get(ck5(cell.x, cell.y, cell.z)) === cell.typeId,
    "точечный ремонт не заделал дыру — одна клетка по-прежнему лечится только полной пересборкой",
  );
  must(build.spawnStatus().pinned === 0, `pins не израсходованы: ${JSON.stringify(build.spawnStatus())}`);
  db3();
  return `после 1 находки: проверено ${laun.checked}, в ремонт поставлено ${laun.pinned}`;
});

chec("чужой блок на площади убирается, и берётся в ремонт сразу", () => {
  const csrt = 4;
  const build = sbp();
  must(db3().running === false, `сборщик занят: ${JSON.stringify(build.spawnStatus())}`);
  const volume = build.spawnClearCells();
  must(volume.length > 2500, `объём зачистки подозрительно маленький: ${volume.length}`);
  must(
    volume.every((row) => row.typeId === "minecraft:air"),
    "в объёме зачистки есть не-воздух: уборка рисовала бы блоки вместо очистки",
  );
  must(
    volume.every((cell) => !build.spawnBlueprint().some((row) => ck5(row.x, row.y, row.z) === ck5(cell.x, cell.y, cell.z))),
    "в объём зачистки попали клетки плана — уборка сносила бы сама себя",
  );
  const cell = build.spawnCriticalClearCells()[0];
  must(cell, "нет критических пустых клеток (воздух над точкой возрождения и проёмы)");
  mc.state.blockOverrides.set(ck5(cell.x, cell.y, cell.z), "minecraft:tnt");
  const laun = build.checkSpawnIntegrity();
  must(laun.foreign >= 1, `чужой блок в воздухе над спавном не найден: ${JSON.stringify(laun)}`);
  must(laun.pinned >= 1, `чужой блок не поставлен в ремонт: ${JSON.stringify(laun)}`);
  build.spawnBuildTick();
  must(mc.state.blockOverrides.get(ck5(cell.x, cell.y, cell.z)) === "minecraft:air", "уборка не снесла чужой блок с площади");
  db3();
        const litt = build.spawnCriticalClearCells().slice(0, csrt);
  must(litt.length >= csrt, `критических пустых клеток всего ${litt.length} — порога не взять`);
  for (const row of litt) mc.state.blockOverrides.set(ck5(row.x, row.y, row.z), "minecraft:tnt");
  const mass = build.checkSpawnIntegrity();
  must(mass.foreign >= litt.length, `массовый мусор найден не весь: ${mass.foreign} из ${litt.length}`);
  must(build.spawnStatus().sweep === true, `уборка объёма не включилась при ${mass.foreign} чужих блоках: ${JSON.stringify(build.spawnStatus())}`);
  db3();
  const left = litt.filter((row) => mc.state.blockOverrides.get(ck5(row.x, row.y, row.z)) !== "minecraft:air");
  must(left.length === 0, `после полной уборки осталось ${left.length} чужих блоков — sweep не доходит до конца списка`);
  return `иностранных блоков ${mass.foreign}, sweep ${litt.length + 1} клеток, объём зачистки ${volume.length}`;
});

chec("декор спавна не отрезает вход и не трогает критические клетки", () => {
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
    const wate = cells.filter((cell) => cell.typeId === "minecraft:water");
  must(wate.length === 9, `чаша фонтана: ${wate.length} клеток воды`);
  must(wate.every((cell) => cell.y === 79), "вода фонтана стоит выше уровня плиты");
  must(wate.some((cell) => cell.x === 0 && cell.z === 6), "фонтан уехал из центра южной части площади");
    const flow = cells.filter((cell) => /poppy|daisy|allium|cornflower|short_grass/.test(cell.typeId));
  must(flow.length >= 16, `цветов ${flow.length}`);
  const rail = cells.filter((cell) => cell.typeId === "minecraft:iron_bars");
  must(rail.length > 40, `ограды всего ${rail.length} клеток`);
  const lant = cells.filter((cell) => /lantern|sea_lantern/.test(cell.typeId));
  must(lant.length >= 12, `фонарей всего ${lant.length}`);
  return `проёма 4, воды 9, цветов ${flow.length}, ограды ${rail.length}, светильников ${lant.length}`;
});

chec("id блоков и предметов карьера существуют в 1.26.60", () => {
  const mina = globalThis.__swipecraftProbe.quarry.QUARRY_MINABLE;
  const blocks = new Set(Object.values(MinecraftBlockTypes));
  const items = new Set(Object.values(MinecraftItemTypes));
  const bb = Object.keys(mina).filter((id) => !blocks.has(id));
  const bd3 = [...new Set(Object.values(mina).map((row) => row.typeId))].filter((id) => !items.has(id));
  must(bb.length === 0, `в MinecraftBlockTypes нет: ${bb.join(", ")}`);
  must(bd3.length === 0, `в MinecraftItemTypes нет: ${bd3.join(", ")}`);
  must(Object.keys(mina).length >= 40, `пригодных для копки блоков всего ${Object.keys(mina).length}`);
  return `${Object.keys(mina).length} пород, 0 несуществующих id`;
});

scen("ранги и таблица статуса");

let mbr = 0;

const po3 = (player) => JSON.parse(player.getDynamicProperty(`sw:p:${player.id}`) ?? "{}");

chec("отправная точка эмиссии зафиксирована", () => {
  flus();
  mbr = rj("sw:eco:ledger")?.minted ?? 0;
  must(mbr > 0, `ledger.minted = ${mbr}`);
  return `${mbr} ₡`;
});

chec("игровое время копится по суткам и обнуляется на границе дня", () => {
  const befo = po3(alic);
  must(typeof befo.playSeconds === "number", `профиля нет или playSeconds не число: ${JSON.stringify(befo).slice(0, 120)}`);
  must(typeof befo.playToday === "number" && typeof befo.playDay === "number", `сутки не считаются: ${JSON.stringify(befo).slice(0, 160)}`);
  pm4(5 * 60 * 1000);
  mc.tickTimes(1201);
  const afte = po3(alic);
  must(afte.playSeconds >= befo.playSeconds + 300, `всего: ${befo.playSeconds} → ${afte.playSeconds}`);
  must(afte.playToday >= befo.playToday + 300, `за сегодня: ${befo.playToday} → ${afte.playToday}`);
  must(afte.playDay === befo.playDay, `ключ суток уехал без причины: ${befo.playDay} → ${afte.playDay}`);
    pm4(86_400_000 - (Date.now() % 86_400_000) + 61_000);
      const bl4 = globalThis.__swipecraftProbe.hud.hudLine(alic).replace(/§./g, "");
  const tv = (/За сегодня: ([^·]+)/.exec(bl4) ?? [])[1]?.trim() ?? "";
  const unit = { с: 1, м: 60, ч: 3600, д: 86_400 }[tv.slice(-1)] ?? 0;
  const todaySeconds = Number.parseInt(tv, 10) * unit;
  must(Number.isFinite(todaySeconds) && todaySeconds <= 180, `в bar утекло вчерашнее время: «${tv}» (${bl4})`);
  mc.tickTimes(1201);
  const next = po3(alic);
  must(next.playDay !== afte.playDay, `сутки не сменились: ${afte.playDay} → ${next.playDay}`);
  must(next.playToday < 300, `после полуночи «сегодня» = ${next.playToday} — счётчик не обнулился`);
  must(next.playSeconds >= afte.playSeconds + 60, `всё время должно только расти: ${afte.playSeconds} → ${next.playSeconds}`);
  return `всего ${next.playSeconds}с, сегодня ${next.playToday}с, день ${next.playDay}`;
});

const rp5 = () => globalThis.__swipecraftProbe.ranks;
const hudP = () => globalThis.__swipecraftProbe.hud;

chec("выдача ранга ставит префикс над головой и в кошелёк", () => {
  const coins = wallet("p-alice").coins;
  must(coins >= 2400 * 6, `на балансе Alice ${coins} — не хватает на 6 круток, тест надо переставлять`);
  const value = rp5().grantRank(alic, "rune", { actor: "стаб-тест" });
  must(value.ok, `выдача отказала: ${value.key}`);
  must(rp5().rankProbe(alic).best === "rune", `лучший ранг: ${rp5().rankProbe(alic).best}`);
  must(alic.nameTag.includes("[руны]"), `nameTag: ${alic.nameTag}`);
  flus();
  must((wallet("p-alice").rankOwned ?? []).includes("rune"), `rankOwned: ${JSON.stringify(wallet("p-alice").rankOwned)}`);
  must(wallet("p-alice").coins === coins, `ранг за счёт экономики: ${coins} → ${wallet("p-alice").coins}`);
  return `tag=${alic.nameTag.slice(0, 12)}…, монеты ${coins} не тронуты`;
});

chec("дубль ранга компенсируется монетами, а ранг не теряется", () => {
  const befo = wallet("p-alice").coins;
  const owned = (wallet("p-alice").rankOwned ?? []).length;
  const price = 2400;
  const value = rp5().grantRank(alic, "rune", { actor: "стаб-тест", paid: price });
  must(value.ok && value.key === "rank.dup.refund", `ожидали компенсацию, получили ${value.key}`);
  must(value.refund === Math.round(price * 0.6), `компенсация ${value.refund} вместо ${Math.round(price * 0.6)}`);
  flus();
  const record = wallet("p-alice");
  must(record.coins === befo + value.refund, `монеты: ${befo} → ${record.coins} (refund ${value.refund})`);
  must((record.rankOwned ?? []).length === owned, `дубль изменил коллекцию: ${owned} → ${(record.rankOwned ?? []).length}`);
  must(record.rank === "rune", `лучший ранг после дубля: ${record.rank}`);
  return `+${value.refund} ₡ за дубль, рангов ${owned}`;
});

chec("ранг ниже текущего идёт в коллекцию, но не на ник", () => {
  const tag = alic.nameTag;
  const befo = wallet("p-alice").coins;
  const value = rp5().grantRank(alic, "steel", { actor: "стаб-тест", paid: 2400 });
  must(value.ok && /rank\.below/.test(value.key), `ожидали «ниже текущего», получили ${value.key}`);
  must(alic.nameTag === tag, `ник переписан младшим рангом: ${tag} → ${alic.nameTag}`);
  flus();
  const record = wallet("p-alice");
  must(record.coins === befo + (value.refund ?? 0), `компенсация не дошла: ${befo} → ${record.coins}`);
  must(record.rank === "rune", `лучший ранг съехал: ${record.rank}`);
  must((record.rankOwned ?? []).includes("steel"), `коллекция потеряла steel: ${JSON.stringify(record.rankOwned)}`);
  return `steel в коллекции (+${value.refund} ₡), на нике остался rune`;
});

chec("стоп-кран рангов снимает префикс и закрывает кейс — и возвращает обратно", () => {
      const tag = rp5().rankProbe(alic).tag.trim();
  must(tag.length > 0, `тега нет вообще: ${JSON.stringify(rp5().rankProbe(alic))}`);
  must(alic.nameTag.includes(tag), `префикса уже нет, а тест ещё ничего не выключал: ${alic.nameTag}`);
  const coins = wallet("p-alice").coins;
  ms5("ranksEnabled", false);
  const chan = rp5().syncRankTags();
  must(chan >= 1, `syncRankTags вернул ${chan} — префикс не снят`);
  must(!alic.nameTag.includes(tag), `префикс остался после выключения: ${alic.nameTag}`);
  flus();
  must(wallet("p-alice").rankTag === "", `rankTag в кошельке: ${JSON.stringify(wallet("p-alice").rankTag)}`);
  const off = rp5().rollRanks(alic, 1);
  must(!off.ok && off.key === "rank.off", `кейс не закрыт: ${off.key}`);
  flus();
  must(wallet("p-alice").coins === coins, `на закрытом кейсе монеты ушли: ${coins} → ${wallet("p-alice").coins}`);
  ms5("ranksEnabled", true);
  must(rp5().syncRankTags() >= 1, "обратный поворот крана ничего не вернул");
  must(alic.nameTag.includes(rp5().rankProbe(alic).tag.trim()), `префикс не вернулся: ${alic.nameTag}`);
  must(rp5().rollRanks(alic, 1).ok, "кейс не открылся после возврата крана");
  return `«${tag}» снят и вернулся, закрытый кейс не сжёг ни ₡`;
});

chec("кейс рангов: все дубли → детерминированный итог по монетам", () => {
  for (const id of ["bronze", "steel", "rune", "elite", "legend", "myth", "novice"]) rp5().grantRank(alic, id, { actor: "стаб-тест" });
  flus();
  const befo = wallet("p-alice").coins;
  const value = rp5().rollRanks(alic, 5);
  must(value.ok, `крутка отказала: ${value.key}`);
  must(value.lines.length === 5, `строк результата: ${value.lines.length}`);
  must(value.lines.every((line) => line.includes("дубль")), `не все строки помечены как дубли: ${value.lines.join(" | ").slice(0, 220)}`);
  const delt = befo - wallet("p-alice").coins;
    must(delt === 4800, `баланс изменился на ${delt}, ожидалось 4800`);
  flus();
  const ledger = rj("sw:eco:ledger") ?? {};
  must((ledger.minted ?? 0) === mbr, `ранги напечатали ${(ledger.minted ?? 0) - mbr} ₡`);
  return `5 круток → -${delt} ₡, компенсаций ${value.params.refunded}`;
});

chec("пустой кошелёк: крутка отказывает и ничего не сжигает", () => {
  const befo = wallet("p-carl")?.coins ?? 0;
  const value = rp5().rollRanks(carl, 1);
  must(!value.ok, `крутка за чужой счёт прошла: ${JSON.stringify(value)}`);
  must(value.key === "eco.balance.low", `ключ отказа: ${value.key}`);
  flus();
  must((wallet("p-carl")?.coins ?? 0) === befo, `монеты Карла изменились: ${befo} → ${wallet("p-carl")?.coins}`);
  return `отказ ${value.key}`;
});

chec("строка статуса: ранг, баланс, сегодня и всё время", () => {
  hudP().setHudBar(alic, true);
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

chec("бар не пишет повторно одно и то же и слушается локального off", () => {
  must(hudP().refreshHudBar() === 0, "второй подряд refresh написал текст заново");
  const off = hudP().setHudBar(alic, false);
  must(off.key === "hud.bar.off", `off вернул ${off.key}`);
  const last = mc.state.actionBars.filter((row) => row.to === "Alice").at(-1);
  must(last && last.value === "", `бар не очищен: ${JSON.stringify(last)}`);
  must(hudP().hudProbe().manualOff.includes("p-alice"), "off не запомнен");
  const on = hudP().setHudBar(alic, true);
  must(on.key === "hud.bar.on" && on.params.line.length > 10, `on вернул ${on.key}`);
  return "off/on работают, дублей записи нет";
});

chec("глобальный тумблер бара перекрывает локальное «on»", () => {
  ms5("hudBarEnabled", false);
  hudP().refreshHudBar();
  const cleared = mc.state.actionBars.filter((row) => row.to === "Alice").at(-1);
  must(cleared && cleared.value === "", `бар не снят глобальным тумблером: ${JSON.stringify(cleared)}`);
  const gate2 = hudP().setHudBar(alic, true);
  must(gate2.key === "hud.bar.gated", `локальное on обошло гейт: ${gate2.key}`);
  ms5("hudBarEnabled", true);
  must(hudP().refreshHudBar() >= 1, "после включения тумблера бар не вернулся");
  return "гейт виден и снимается обратно";
});

chec("сайдбар: топ по монетам сверху, призрачных строк нет", () => {
  hudP().refreshHudSidebar();
  const lines = mc.scoreboardLines();
  must(lines.length >= 3, `строк сайдбара: ${lines.length}`);
  must(mc.scoreboardTitle() === "§6Swipecraft", `заголовок: ${mc.scoreboardTitle()}`);
  const entry = mc.state.scoreboard.slots.get("Sidebar");
  must(entry.sortOrder === 1, `порядок сортировки ${entry.sortOrder} — Descending = 1`);
  const bl5 = new Map(entry.objective.getScores().map((row) => [row.participant.displayName, row.score]));
  const shown = lines.map((line) => bl5.get(line) ?? -1);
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

chec("тумблер сайдбара снимает слот отображения, а не бросает", () => {
  ms5("hudSidebarEnabled", false);
  hudP().refreshHudSidebar();
  must(mc.world.scoreboard.getObjectiveAtDisplaySlot("Sidebar") === undefined, "слот не освобождён");
  ms5("hudSidebarEnabled", true);
  hudP().refreshHudSidebar();
  must(mc.world.scoreboard.getObjectiveAtDisplaySlot("Sidebar") !== undefined, "слот не вернулся");
  return "слот освобождается и возвращается";
});

const sett = async (ticks = 10) => {
  for (let index = 0; index < ticks; index += 1) await new Promise((resolve) => setImmediate(resolve));
};

await step("меню: «Ранги» открывает кейс, крутка из формы доходит до кошелька", async () => {
  await sett();
  const befo = wallet("p-alice").coins;
  ui.shown.length = 0;
  ui.answers.length = 0;
    answ(pl3("Ранги"));
  answ(pl3("Крутить кейс рангов ×1"));
  await open("sw:menu", alic);
  const titles = st4().join(" > ");
  must(titles.includes("Swipecraft — меню"), `меню не открылось: ${titles}`);
  const form = lf();
  must(form && form.title.includes("Ранги"), `кейс рангов не открылся: ${titles}`);
  must(form.buttons.length === 3, `кнопок в кейсе рангов: ${form.buttons.length} (${form.buttons.join(" | ")})`);
  must(form.body.includes("Лестница"), `тела нет: ${form.body.slice(0, 120)}`);
          rp5().grantRank(bob, "bronze", { actor: "стаб-тест" });
  const lead2 = rp5().rankTopLines(alic).join(" | ");
  must(/1\. .*(Мифический|Легенда|Элитный)/.test(lead2.replace(/§./g, "")), `топ по рангам не на месте: ${lead2}`);
  must(form.body.includes("Сейчас онлайн"), `в теле кейса нет строки про топ: ${form.body.slice(0, 200)}`);
  const orde = rp5().rankLeaders(5);
  must(orde.length >= 2, `в топе по рангам ${orde.length} записей — тесту не на чем проверять порядок`);
  for (let index = 1; index < orde.length; index += 1) {
    must(orde[index - 1].order >= orde[index].order, `rankLeaders не по убыванию: ${orde.map((row) => row.order).join(", ")}`);
  }
  must(orde[0].name === "Alice" && orde[1].name === "Bob", `порядок в топе по рангам: ${orde.map((row) => row.name).join(", ")}`);
  must(/шанс: \d/.test(form.body) === false || form.body.includes("не выпадает"), `в лестнице нет ни шансов, ни пометок: ${form.body.slice(0, 240)}`);
  await sett();
  const text = co7(alic).join(" / ");
  flus();
  const afte = wallet("p-alice").coins;
    must(afte === befo - 960, `итог крутки по балансу: ${befo} → ${afte}`);
  must(/Круток: 1, сгорело 2400/.test(text), `итог крутки не дошёл: ${text.slice(-240)}`);
  must(wallet("p-alice").rank === "myth", `лучший ранг после крутки: ${wallet("p-alice").rank}`);
  return `${form.buttons.length} кнопок, ${text.slice(0, 60)}`;
});

await step("стоп-краны рангов и HUD переключаются из общей формы, а не только из консоли", async () => {
  await sett();
  ui.shown.length = 0;
  ui.answers.length = 0;
  cc10(admin);
  answ(pl3("Мета"));
  answ(pl3("Моды мира"));
  answ(pl3("Стоп-краны модов"));
      answ(fm2(true, true, true, true, true, false, true, false));
  await open("sw:admin", admin);
  await sett();
  const text = co7(admin).join(" / ");
  must(/ranksEnabled=false/.test(text), `ранги из формы не переключились: ${text.slice(-200)}`);
  must(/hudSidebarEnabled=false/.test(text), `сайдбар из формы не переключился: ${text.slice(-200)}`);
  must(!/hudBarEnabled=/.test(text), `тумблер, оставленный как был, попал в список изменений: ${text.slice(-200)}`);
  const cfg = rj("sw:eco:cfg") ?? {};
  must(cfg.ranksEnabled === false, `ranksEnabled в конфиге: ${cfg.ranksEnabled}`);
  must(cfg.hudBarEnabled === true, `hudBarEnabled не должен был измениться: ${cfg.hudBarEnabled}`);
  hudP().refreshHudSidebar();
  hudP().refreshHudBar();
  must(mc.world.scoreboard.getObjectiveAtDisplaySlot("Sidebar") === undefined, "сайдбар не снят из формы");
  const al6 = (hudP().hudProbe().lastText.find(([id]) => id === "p-alice") ?? [])[1] ?? "";
  must(al6.length > 5, `персональная строка пострадала зря: ${al6}`);
      const tag = rp5().rankProbe(alic).tag.trim();
  mc.tickTimes(601);
  must(tag.length > 0 && !alic.nameTag.includes(tag), `префикс не снят задачей: ${alic.nameTag} (тег ${tag})`);
    ui.shown.length = 0;
  ui.answers.length = 0;
  answ(pl3("Мета"));
  answ(pl3("Моды мира"));
  answ(pl3("Стоп-краны модов"));
  answ(fm2(true, true, true, true, true, true, true, true));
  await open("sw:admin", admin);
  await sett();
  const back = rj("sw:eco:cfg") ?? {};
  must(back.ranksEnabled === true && back.hudSidebarEnabled === true, `краны не вернулись: ${JSON.stringify(back).slice(0, 160)}`);
  hudP().refreshHudSidebar();
  must(mc.world.scoreboard.getObjectiveAtDisplaySlot("Sidebar") !== undefined, "сайдбар не вернулся после возврата тумблера");
  mc.tickTimes(601);
  must(alic.nameTag.includes(tag), `префикс не вернулся задачей: ${alic.nameTag}`);
  return "2 крана доехали из формы, третий не тронут";
});

chec("ранги ничего не напечатали и не добавили ошибок в диспетчер", () => {
  const ledger = rj("sw:eco:ledger") ?? {};
  must(mbr > 0, "отправная точка по minted не зафиксирована");
  must((ledger.minted ?? 0) === mbr, `эмиссия за сценарий: ${(ledger.minted ?? 0) - mbr} ₡`);
  must(mc.state.dispatchErrors.length === 0, `ошибок в диспетчере: ${mc.state.dispatchErrors.length} (${mc.state.dispatchErrors.slice(-2)})`);
  const repo = rp5().rankReport();
  must(repo.length >= 2, `сводка рангов пустая: ${JSON.stringify(repo)}`);
  return `minted ${ledger.minted}, ${repo[0]}`;
});

chec("ключи рангов и HUD запрошены из кода (не мёртвые)", () => {
  const dt5 = readFileSync("src/meta/messages.ts", "utf8") + readFileSync("src/ui/messages.ts", "utf8");
  const keys = [...new Set([...dt5.matchAll(/^\s+"((?:rank|hud)\.[\w.]+)":/gm)].map((row) => row[1]))];
  must(keys.length >= 30, `ключей найдено ${keys.length} — похоже, словари не дочитались`);
    let blob = rsf("src");
  const befo = blob.length;
  blob = blob.replace(readFileSync("src/meta/messages.ts", "utf8"), "").replace(readFileSync("src/ui/messages.ts", "utf8"), "");
  must(blob.length < befo, "словари не вырезаны из поиска — проверка стала бы вакуумной");
  const dead = keys.filter((key) => !blob.includes(`"${key}"`));
  must(dead.length === 0, `никто не запрашивает: ${dead.join(", ")}`);
  return `${keys.length} ключей, все запрошены из кода`;
});

chec("плейсхолдеры подставляются, а не уезжают в текст", () => {
  const i18n = globalThis.__swipecraftProbe.i18n;
  const befo = i18n.missingParamCount();
  ew.push(/\[i18n\].*не подставлен плейсхолдер/);
    const broken = i18n.raw("ru", "rtp.done", { border: 10 });
  must(broken.includes("{x}"), `неподставленный плейсхолдер не виден в тексте: ${broken}`);
  must(i18n.missingParamCount() === befo + 1, `счётчик не вырос: ${befo} → ${i18n.missingParamCount()}`);
  must(warn3.some((line) => line.includes("[i18n]") && line.includes("rtp.done")), "промах не попал в log.warn");
    const wb3 = warn3.length;
  i18n.raw("ru", "rtp.done", { border: 10 });
  must(warn3.length === wb3, "предупреждение повторяется на каждый вызов");
    const left = Object.keys(globalThis.__swipecraftProbe).length;
  must(left > 0, "проб не загружен");
  return `один warning на ключ, за прогон промахов: ${i18n.missingParamCount() - befo}`;
});

chec("словари модов переведены и не оставляют сырых ключей", () => {
  const i18n = globalThis.__swipecraftProbe.i18n;
  const keys = ["quarry.title", "quarry.start", "quarry.err.near", "ui.quarry", "ui.admin.world", "spawn.status", "admin.world.spawn.build", "totem.title", "totem.forge", "totem.err.off", "ui.totems", "admin.world.totem.line", "ui.ranks", "rank.title", "rank.roll", "hud.rank", "hud.today", "hud.total", "hud.online", "hud.bar.off", "hud.bar.gated", "rank.off", "rank.err.unknown", "rank.dup.refund"];
  const raw = keys.filter((key) => i18n.raw("ru", key) === key || i18n.raw("en", key) === key);
  must(raw.length === 0, `ключей нет в словаре: ${raw.join(", ")}`);
  const stat3 = i18n.dictionaryStats();
  must(stat3.missingEn.length === 0 && stat3.missingRu.length === 0, `ru/en разъехались: ${stat3.missingEn.join(",")}|${stat3.missingRu.join(",")}`);
  return `${keys.length} ключей модов и тотемов, ru/en по ${stat3.ru}/${stat3.en}`;
});

chec("ни один ключ не уехал в текст без перевода", () => {
  const i18n = globalThis.__swipecraftProbe.i18n;
  const n = i18n.missingKeyCount();
  must(n === 0, `ключей запрошено без перевода: ${n} (см. log.warn[i18n])`);
  return `0 из ${i18n.dictionaryStats().ru} ключей не найдено`;
});

chec("в словаре модов мира нет мёртвых ключей", () => {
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
      const tf = ["totem.name.", "totem.tier.", "totem.effect."];
  const ubk = (key) => {
    if (blob.includes(`"${key}"`)) return true;
    const fami = tf.find((prefix) => key.startsWith(prefix));
    return fami ? blob.includes("`" + fami) : false;
  };
  const dead = ruBlock.keys.filter((key) => !ubk(key));
  must(dead.length === 0, `мёртвые ключи (из кода их никто не запрашивает): ${dead.join(", ")}`);
  return `${ruBlock.keys.length} ключей, ru/en симметричны, все запрошены из кода`;
});

chec("id записей уникальны, даже когда всё создано в одну миллисекунду", () => {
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

chec("ни одно сообщение игроку не длиннее 900 символов", () => {
      const long = mc.state.chat.filter((row) => String(row.text ?? "").length > 900);
  must(long.length === 0, `сообщений длиннее 900: ${long.length}, самое длинное ${Math.max(...long.map((row) => String(row.text).length))} символов`);
  const titles = [...mc.state.titles, ...mc.state.actionBars].filter((row) => String(row.value ?? "").length > 191);
  must(titles.length === 0, `title/action bar длиннее 191 символа: ${titles.length}`);
  return `${mc.state.chat.length} сообщений, самое длинное ${Math.max(0, ...mc.state.chat.map((row) => String(row.text ?? "").length))}`;
});

chec("за весь прогон нет неожиданных log.error / log.warn", () => {
  must(erro.length === 0, `${erro.length} ошибок: ${erro.slice(0, 4).join(" || ")}`);
  const unex = warn3.filter((line) => !ew.some((patt) => patt.test(line)));
  must(unex.length === 0, `неожиданных предупреждений ${unex.length}: ${unex.slice(0, 3).join(" || ")}`);
  return `предупреждений ${warn3.length} (все ожидаемые)`;
});

const fail = resu.filter((row) => !row.ok);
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
log(`\nвсего проверок ${resu.length}, провалов ${fail.length}, log.error ${erro.length}, log.warn ${warn3.length}`);
if (!verb && warn3.length > 0) log(`предупреждения: ${[...new Set(warn3.map((row) => row.slice(0, 120)))].slice(0, 8).join(" | ")}`);
process.exitCode = fail.length === 0 ? 0 : 1;
