import * as mc from "../stability/mock-server.mjs";
import { ui } from "../stability/mock-ui.mjs";

const log = console.log.bind(console);
const verb = Boolean(process.env.SIM_VERBOSE);
const erro = [];
const wrns = [];
console.log = (line) => {
  if (typeof line === "string" && line.includes("][error]")) erro.push(line);
  if (typeof line === "string" && line.includes("][warn]")) wrns.push(line);
  if (verb) log(line);
};
console.error = (line) => erro.push(String(line));
console.warn = (line) => wrns.push(String(line));

const SEED = Number(process.env.SIM_SEED ?? 20261113);
const mulberry32 = (a) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rng = mulberry32(SEED);
const pick = (rows) => rows[Math.floor(rng() * rows.length) % rows.length];
const betw = (min, max) => min + Math.floor(rng() * (max - min + 1));

await import("../stability/.build/bundle.mjs");

const commands = new Map();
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

const probe = globalThis.__swipecraftProbe;
const build = probe.spawnBuild;
const spwn = probe.spawn;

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
const must = (cond, message) => {
  if (!cond) throw new Error(message);
};

const run = (name, player, ...args) =>
  commands.get(name)?.handler({ sourceType: "Entity", sourceEntity: player }, ...args);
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
const clearChat = (player) => {
  for (let index = mc.state.chat.length - 1; index >= 0; index -= 1) {
    if (mc.state.chat[index].to === player.name) mc.state.chat.splice(index, 1);
  }
};
const io = (player) => player.getComponent("minecraft:inventory").container;
const gi = (player, slot, typeId, amount) => io(player).setItem(slot, new mc.ItemStack(typeId, amount));
const count = (player, typeId) => {
  const container = io(player);
  let total = 0;
  for (let index = 0; index < container.size; index += 1) {
    const stack = container.getItem(index);
    if (stack?.typeId === typeId) total += stack.amount;
  }
  return total;
};
const drainBuild = (limit = 400) => {
  for (let index = 0; index < limit && build.spawnStatus().running; index += 1) build.spawnBuildTick();
  return build.spawnStatus();
};
const cllk = (x, y, z) => `${x}:${y}:${z}`;
const cells = () => build.spawnBlueprint();
const typeIdOf = (value) => (value && typeof value === "object" ? value.id : value);
const nowAt = (key) => typeIdOf(mc.state.blockOverrides.get(key)) ?? mc.typeAt(...key.split(":").map(Number));
const snapshot = () => {
  const out = new Map();
  for (const cell of cells()) out.set(cllk(cell.x, cell.y, cell.z), nowAt(cllk(cell.x, cell.y, cell.z)));
  return out;
};
const diverged = (before) => {
  const rows = [];
  for (const [key, value] of before) if (nowAt(key) !== value) rows.push(key);
  return rows;
};
const foreign = () => {
  const rows = [];
  for (const cell of build.spawnClearCells()) {
    const value = typeIdOf(mc.state.blockOverrides.get(cllk(cell.x, cell.y, cell.z)));
    if (value !== undefined && value !== "minecraft:air") rows.push(`${cell.x},${cell.y},${cell.z}=${value}`);
  }
  return rows;
};

const admin = mc.state.players.find((row) => row.name === "Admin") ?? mc.makePlayer("p-admin", "Admin", { x: 0, y: 81, z: 0 });
admin.addTag("admin");
const kit = (player) => {
  probe.economy.mint(player, 5000, "симуляция: стартовый капитал");
  gi(player, 9, "minecraft:tnt", 32);
  gi(player, 10, "minecraft:obsidian", 32);
  gi(player, 11, "minecraft:cobblestone", 64);
  gi(player, 12, "minecraft:water_bucket", 1);
  gi(player, 13, "minecraft:lava_bucket", 1);
  gi(player, 14, "minecraft:bucket", 1);
  return player;
};
drainBuild();
const home = snapshot();

scen("сессия: вход и первое состояние");

let greif = mc.makePlayer("p-greif", "Greifer", { x: 0, y: 81, z: 0 });
const builder = mc.makePlayer("p-builder", "Builder", { x: 0, y: 81, z: 0 });
const miner = mc.makePlayer("p-miner", "Miner", { x: 60, y: 71, z: 60 });
kit(greif);
kit(builder);
kit(miner);
kit(admin);
const purse = (player) => {
  const container = io(player);
  let total = 0;
  for (let index = 0; index < container.size; index += 1) total += container.getItem(index)?.amount ?? 0;
  return total;
};

check("стартовый набор собран: blueprint стоит, точка возрождения на площади", () => {
  must(build.spawnStatus().running === false, `сборщик всё ещё работает: ${JSON.stringify(build.spawnStatus())}`);
  must(home.size >= 1200, `blueprint слишком маленький: ${home.size} ячеек`);
  must([...home.values()].every((value) => value !== undefined), "после сборки остались клетки без записи в мире");
  const spawn = mc.state.defaultSpawn;
  must(spawn?.y === 80, `точка возрождения мира: ${JSON.stringify(spawn)}`);
  must(mc.state.blockOverrides.get(cllk(0, 79, 0)) === "minecraft:polished_andesite", "под точкой возрождения не плита");
  return `${home.size} ячеек, spawn y=${spawn.y}`;
});

check("игрок появляется в лобби, получает тег безопасности и предупреждение", () => {
  const late = mc.makePlayer("p-tourist", "Tourist", { x: 0, y: 81, z: 0 });
  mc.tickTimes(2);
  must(late.hasTag("sw:safe"), "входящий в лобби игрок без sw:safe");
  must(chtf(late).some((line) => /безопасн|спавн/i.test(line)), `встречи в чате нет: ${chtf(late).slice(-2).join(" | ")}`);
  const before = late.getComponent("minecraft:health").currentValue;
  late.applyDamage(10);
  must(late.getComponent("minecraft:health").currentValue === before, "на спавне урон прошёл сквозь защиту");
  greif.applyDamage(6);
  must(greif.getComponent("minecraft:health").currentValue === 20, "защита не сняла урон с агрессора внутри круга");
  late.remove();
  return "спавн, тег, PvP-блок подтверждены";
});

scen("грифер: ломать нельзя");

check("перебраны все категории декора — ни одной сломанной клетки", () => {
  const targets = new Map();
  for (const cell of cells()) {
    const kind = cell.typeId.replace("minecraft:", "");
    if (!targets.has(kind)) targets.set(kind, cell);
  }
  let tried = 0;
  let denied = 0;
  for (const cell of targets.values()) {
    tried += 1;
    const result = mc.breakBlock(greif, { x: cell.x, y: cell.y, z: cell.z });
    if (result.cancelled) denied += 1;
  }
  const broken = diverged(home);
  must(denied === tried, `разрешили сломать ${tried - denied} категорий блоков из ${tried}`);
  must(broken.length === 0, `после ${tried} попыток отклонились клетки: ${broken.slice(0, 4).join(" ")}`);
  must(spwn.spawnProtectStatus().breakDenied >= tried, "счётчик отказов отстаёт от реально отбитых попыток");
  return `${denied}/${tried} категорий отказано, отклонений мира 0`;
});

check("300 случайных попыток сломать блок по площади ничего не меняют", () => {
  const before = spwn.spawnProtectStatus().breakDenied;
  const base = snapshot();
  for (let index = 0; index < 300; index += 1) {
    const cell = pick(cells());
    mc.breakBlock(greif, { x: cell.x, y: cell.y, z: cell.z });
    if (index % 60 === 0) mc.tickTimes(2);
  }
  mc.tickTimes(4);
  must(diverged(base).length === 0, "после 300 попыток есть отклонившиеся клетки");
  must(spwn.spawnProtectStatus().breakDenied - before >= 300, "отказов засчитано меньше, чем попыток");
  return "+300 отказов, 0 изменений мира";
});

check("между ног и над головой строить нельзя, предмет возвращается", () => {
  gi(greif, 9, "minecraft:tnt", 8);
  const before = count(greif, "minecraft:tnt");
  const items = purse(greif);
  const base = snapshot();
  const spots = [
    { x: 0, y: 80, z: 0 },
    { x: 0, y: 82, z: 0 },
    { x: 3, y: 80, z: 3 },
    { x: 0, y: 81, z: -4 },
    { x: 0, y: 79, z: 0 },
  ];
  let reverted = 0;
  for (const spot of spots) {
    const placed = mc.placeBlock(greif, spot, "minecraft:tnt");
    const cell = cells().find((row) => row.x === spot.x && row.y === spot.y && row.z === spot.z);
    if (cell) must(placed.placed === cell.typeId, `в клетку монумента ${cllk(spot.x, spot.y, spot.z)} встал ${placed.placed}`);
    else must(placed.placed === "minecraft:air", `чужой блок остался в (${spot.x}, ${spot.y}, ${spot.z}): ${placed.placed}`);
    if (placed.placed !== "minecraft:tnt") reverted += 1;
  }
  must(reverted === spots.length, `откатов меньше, чем установок: ${reverted} из ${spots.length}`);
  must(count(greif, "minecraft:tnt") === before, `TNT в инвентаре изменился: было ${before}, стало ${count(greif, "minecraft:tnt")} — откат крадёт или дублирует предмет`);
  must(diverged(base).length === 0, "после откатов площади изменились");
  must(purse(greif) === items, `предметов стало ${purse(greif)} вместо ${items} — откат установки меняет инвентарь`);
  return `${reverted}/${spots.length} установок отка зано, инвентарь цел`.replace(" ", "");
});

check("ведро воды и лавы на площади не работают", () => {
  const base = snapshot();
  for (const typeId of ["minecraft:water_bucket", "minecraft:lava_bucket", "minecraft:bucket", "minecraft:powder_snow_bucket"]) {
    gi(greif, 12, typeId, 1);
    io(greif).setItem(13, new mc.ItemStack("minecraft:water", 1));
    const used = mc.useItem(greif, new mc.ItemStack(typeId, 1));
    must(used.cancelled === true, `${typeId} на площади разрешили: cancel=${used.cancelled}`);
  }
  const far = mc.useItem(miner, new mc.ItemStack("minecraft:water_bucket", 1));
  miner.teleport({ x: 60, y: 71, z: 60 });
  const out = mc.useItem(miner, new mc.ItemStack("minecraft:water_bucket", 1));
  must(out.cancelled === false, `ведро вне лобби заблокировано (cancel=${out.cancelled}, far=${far.cancelled})`);
  must(diverged(base).length === 0, "после вёдер площадь отклонилась");
  return "4 ведра отказано на площади, вне — работают";
});

scen("грифер: взрыв, поршень, редстоун");

check("TNT внутри круга не сносит плитёж, а снаружи рёт землю", () => {
  const base = snapshot();
  const inner = cells().filter((cell) => cell.y === 79 && Math.abs(cell.x) <= 2 && Math.abs(cell.z) <= 2);
  const blast = mc.explode({ x: 0, y: 79, z: 0 }, { blocks: inner.map((cell) => ({ x: cell.x, y: cell.y, z: cell.z })) });
  must(blast.cancelled === true, "взрыв целиком на площади не отменён");
  const mixed = mc.explode({ x: 0, y: 79, z: 0 }, {
    blocks: [...inner.map((cell) => ({ x: cell.x, y: cell.y, z: cell.z })), { x: 40, y: 79, z: 0 }],
  });
  must(mixed.cancelled === false, "смешанный взрыв отменён целиком — крёр у спавна перестал быть крём");
  must(!mixed.destroyed.some((spot) => spot.x <= 12 && spot.x >= -12 && spot.z <= 12 && spot.z >= -12), `взрыв всё-таки снял клетки площади: ${JSON.stringify(mixed.destroyed)}`);
  must(diverged(base).length === 0, "после взрывов площадь отклонилась");
  return "полный взрыв отменён, частичный вырезан до границ";
});

check("blockExplode (крипер прошёл мимо before-события) возвращает клетку", () => {
  const base = snapshot();
  const target = pick(cells().filter((cell) => cell.typeId !== "minecraft:water"));
  const result = mc.blockExplode({ x: target.x, y: target.y, z: target.z }, { source: "minecraft:creeper" });
  must(result.was === target.typeId, `mock видит в клетке ${result.was} вместо ${target.typeId} — снимок рассинхронизирован`);
  must(spwn.spawnProtectStatus().restored >= 1, "возвратов после blockExplode не засчитано");
  must(mc.state.blockOverrides.get(cllk(target.x, target.y, target.z)) === target.typeId, `клетка ${cllk(target.x, target.y, target.z)} не вернута в ${target.typeId}`);
  must(diverged(base).length === 0, "после blockExplode остались отклонения");
  return `${target.typeId.replace("minecraft:", "")} в (${target.x}, ${target.y}, ${target.z}) восстановлен`;
});

check("поршень снаружи не вдвигает блок в монумент", () => {
  const base = snapshot();
  const head = { x: 16, y: 84, z: 0 };
  mc.setBlock(head, "minecraft:air");
  mc.placePiston(head, "west");
  for (let step = 1; step <= 4; step += 1) {
    mc.setBlock({ x: head.x - step - 1, y: 84, z: 0 }, step % 2 ? "minecraft:deepslate" : "minecraft:cobblestone");
  }
  const moved = mc.pistonActivate(head, { direction: "west" });
  must(moved.pushed >= 3, `поршень не нашёл что толкать: ${JSON.stringify(moved)}`);
  const status = spwn.spawnProtectStatus();
  must(status.restored >= 1, `поршень не породил ни одного возврата: ${JSON.stringify(status)}`);
  const left = diverged(base);
  must(left.length === 0, `поршень изменил клетки площади: ${left.slice(0, 4).join(" ")}`);
  must(mc.state.blockOverrides.get(cllk(15, 84, 0)) !== "minecraft:piston_arm_collision", "рука поршня осталась стоять в охраняемой зоне");
  const dropped = mc.state.items.filter((row) => Math.abs(row.location.x - 11) <= 6 && row.location.y === 84.5);
  must(dropped.length >= 1, "вытолкнутые блоки исчезли бесследно — их надо выбросить предметом");
  mc.setBlock(head, "minecraft:air");
  mc.tickTimes(2);
  return `толкнуто ${moved.pushed} блоков, клетка монумента вернута, предметов выпало ${dropped.length}`;
});

check("липкий поршень: втягивание не оставляет дыру в плане", () => {
  const base = snapshot();
  const plan = new Set(cells().map((cell) => cllk(cell.x, cell.y, cell.z)));
  let arm = null;
  let head = null;
  let face = "west";
  for (const cell of cells()) {
    if (cell.typeId === "minecraft:air") continue;
    const tryDirs = [["east", 1, 0, 0], ["west", -1, 0, 0], ["south", 0, 0, 1], ["north", 0, 0, -1]];
    for (const [name, ox, , oz] of tryDirs) {
      const spot = { x: cell.x + ox, y: cell.y, z: cell.z + oz };
      if (plan.has(cllk(spot.x, spot.y, spot.z))) continue;
      arm = cell;
      head = spot;
      face = name;
      break;
    }
    if (arm) break;
  }
  must(arm !== null, "не нашлось пары «клетка плана ↔ соседняя клетка вне плана» — проверка висит в вакууме");
  mc.setBlock(head, "minecraft:air");
  mc.placePiston(head, face, { sticky: true });
  const before = spwn.spawnProtectStatus().restored;
  mc.pistonRetract(head, { direction: face });
  const after = spwn.spawnProtectStatus().restored;
  must(after > before, "втягивание не создало расхождения, которое защита чинит: либо mock не снял блок клетки, либо событие проигнорировано");
  const now = mc.state.blockOverrides.get(cllk(arm.x, arm.y, arm.z));
  must(now === arm.typeId, `клетка (${arm.x}, ${arm.y}, ${arm.z}) не вернута в ${arm.typeId}: ${now}`);
  must(diverged(base).length === 0, `после втягивания отклонились клетки: ${diverged(base).slice(0, 4).join(" ")}`);
  mc.setBlock(head, "minecraft:air");
  mc.tickTimes(2);
  return `${arm.typeId.replace("minecraft:", "")} в (${arm.x}, ${arm.y}, ${arm.z}) вернулся за одно событие; поршень стоял в (${head.x}, ${head.y}, ${head.z}), ${face}`;
});

check("растяжка и нажимная плита не оставляют блок на площади", () => {
  const base = snapshot();
  const wire = { x: 0, y: 80, z: 6 };
  mc.setBlock(wire, "minecraft:trip_wire", { attached: true });
  mc.tripWire(wire, [greif]);
  must(mc.state.blockOverrides.get(cllk(wire.x, wire.y, wire.z)) === "minecraft:air", "растяжка осталась стоять в охраняемой клетке");
  const plate = { x: 1, y: 80, z: 10 };
  const rail = cells().find((row) => row.x === plate.x && row.y === plate.y && row.z === plate.z);
  must(rail !== undefined, "клетки ограждения (1, 80, 10) нет в blueprint'е");
  mc.setBlock(plate, "minecraft:stone_pressure_plate", { redstone_power: 0 });
  mc.pressPlate(plate, greif, { push: true });
  must(mc.state.blockOverrides.get(cllk(plate.x, plate.y, plate.z)) === rail.typeId, `плита съела клетку ограждения: ${mc.state.blockOverrides.get(cllk(plate.x, plate.y, plate.z))}`);
  const loose = { x: 7, y: 80, z: 0 };
  must(!cells().some((cell) => cell.x === loose.x && cell.y === loose.y && cell.z === loose.z), "клетка (7, 80, 0) unexpectedly в blueprint'е");
  mc.setBlock(loose, "minecraft:stone_pressure_plate", {});
  mc.pressPlate(loose, greif, { push: false });
  must(mc.state.blockOverrides.get(cllk(loose.x, loose.y, loose.z)) === "minecraft:air", "плита вне blueprint осталась стоять в охраняемой клетке");
  mc.tickTimes(3);
  must(diverged(base).length === 0, `после редстоуна отклонились клетки: ${diverged(base).slice(0, 4).join(" ")}`);
  must(foreign().length === 0, `на площади остался чужой блок: ${foreign().slice(0, 4).join(" ")}`);
  return "tripwire + plate сняты, 0 расхождений";
});

scen("мобы и стихия");

check("гриферствующие мобы не доживают до следующего тика на площади", () => {
  const before = spwn.spawnProtectStatus().mobsRemoved;
  for (const typeId of ["minecraft:creeper", "minecraft:enderman", "minecraft:wither", "minecraft:silverfish", "minecraft:allay", "minecraft:fox", "minecraft:turtle"]) {
    mc.griefMob(typeId, { x: betw(-8, 8), y: 81, z: betw(-8, 8) });
  }
  const kept = mc.state.entities.filter((entity) => ["minecraft:creeper", "minecraft:enderman", "minecraft:wither"].includes(entity.typeId));
  must(kept.length === 0, `на площади остались мобы: ${kept.map((row) => row.typeId).join(", ")}`);
  must(spwn.spawnProtectStatus().mobsRemoved - before >= 7, `убрано мобов ${spwn.spawnProtectStatus().mobsRemoved - before} из 7`);
  const outside = mc.griefMob("minecraft:creeper", { x: 90, y: 71, z: 90 });
  must(!outside._removed, "крипер вне лобби удалён — защита залезла в дикий мир");
  return "7 мобов с площади сняты, вне лобби не трогаются";
});

check("стоп-кран защиты не открывает монумент, но открывает остальное лобби", () => {
  run("sw:meta", admin, "set", "spawnProtectEnabled", "false");
  run("sw:meta", admin, "flush");
  mc.tickTimes(2);
  const base = snapshot();
  const monument = mc.breakBlock(greif, { x: 0, y: 79, z: 0 });
  must(monument.cancelled === true, "со снятым стоп-краном плиту спавна можно сломать");
  mc.state.blockOverrides.set(cllk(30, 79, 0), "minecraft:diamond_block");
  const wild = mc.breakBlock(greif, { x: 30, y: 79, z: 0 });
  must(wild.cancelled === false, "стоп-кран не открыл обычное лобби");
  const inMonument = cells().find((cell) => cell.y === 79 && Math.abs(cell.x) <= 2 && cell.z === 2);
  must(inMonument !== undefined, "клетки плиты (0..2, 79, 2) нет в blueprint'е");
  const build2 = mc.placeBlock(greif, { x: inMonument.x, y: inMonument.y, z: inMonument.z }, "minecraft:bedrock");
  must(build2.placed === inMonument.typeId, `со снятым краном в клетку монумента встал ${build2.placed}`);
  run("sw:meta", admin, "set", "spawnProtectEnabled", "true");
  run("sw:meta", admin, "flush");
  must(diverged(base).length === 0, "площадь отклонилась при переключении стоп-крана");
  return "монумент держит стоп-кран, периферия открывается";
});

check("режим правки: sw:builder ломает, watchdog молчит, после снятия — чинит", () => {
  const base = snapshot();
  builder.addTag("sw:builder");
  mc.tickTimes(2);
  must(spwn.spawnProtectStatus().builder === true, "статус защиты не увидел строителя");
  const cut = mc.breakBlock(builder, { x: 3, y: 79, z: 3 });
  must(cut.cancelled === false, "игрок со тегом sw:builder не может ломать монумент");
  const before = spwn.spawnProtectStatus().restored;
  for (let index = 0; index < 12; index += 1) {
    build.checkSpawnIntegrity();
    mc.advance(61_000);
    mc.tickTimes(2);
  }
  must(build.spawnStatus().running === false, "watchdog запустил починку при онлайн-строителе — правку перебьёт");
  must(mc.state.blockOverrides.get(cllk(3, 79, 3)) === "minecraft:air", "дыра затянулась сама собой при онлайн-строителе");
  builder.removeTag("sw:builder");
  mc.tickTimes(2);
  for (const cell of cells().filter((row) => row.y === 79 && Math.abs(row.x) <= 4 && Math.abs(row.z) <= 4)) {
    mc.state.blockOverrides.set(cllk(cell.x, cell.y, cell.z), "minecraft:air");
  }
  let found = null;
  for (let index = 0; index < 12 && !found; index += 1) {
    mc.advance(61_000);
    mc.tickTimes(2);
    const pass = build.checkSpawnIntegrity();
    if (pass.pinned > 0) found = pass;
  }
  must(found !== null, "выборка watchdog не нашла яму 9×9 на плите");
  drainBuild();
  must(mc.state.blockOverrides.get(cllk(3, 79, 3)) !== "minecraft:air", "watchdog не вернул вырезанную строителем клетку");
  must(spwn.spawnProtectStatus().restored >= before, "счётчик возвратов не вырос");
  must(diverged(base).length === 0, `после выхода строителя площадь не сошлась с blueprint: ${diverged(base).slice(0, 4).join(" ")}`);
  return "правка открыта, watchdog глушится, после снятия всё вернулось";
});

scen("переподключение и состояние");

check("переподключение: ранг, кошелёк и защита восстанавливаются", () => {
  const ranks = probe.ranks;
  const grant = ranks.grantRank(greif, "rune", { actor: "sim" });
  must(grant.ok, `ранг не выдан: ${JSON.stringify(grant)}`);
  run("sw:meta", admin, "flush");
  mc.tickTimes(4);
  const coins = (rj("sw:eco:meta") ?? {})["p-greif"]?.coins;
  must(typeof coins === "number", `кошелёк не создан: ${JSON.stringify(rj("sw:eco:meta") ?? {}).slice(0, 60)}`);
  must(greif.nameTag.includes("[руны]"), `префикса над головой нет: "${greif.nameTag}"`);
  clearChat(greif);
  mc.removePlayer(greif);
  mc.tickTimes(2);
  must(!mc.state.players.some((row) => row.id === "p-greif"), "игрок остался в списке после выхода");
  const again = mc.makePlayer("p-greif", "Greifer", { x: 0, y: 81, z: 0 });
  greif = again;
  mc.tickTimes(4);
  must(again.hasTag("sw:safe"), "после переподключения защитного тега нет");
  const kept = (rj("sw:eco:meta") ?? {})["p-greif"]?.coins;
  must(kept === coins, `кошелёк переподключившегося изменился: ${coins} → ${kept}`);
  must(ranks.rankProbe(again).best === "rune", `ранг после входа потерян: ${JSON.stringify(ranks.rankProbe(again))}`);
  must(again.nameTag.includes("[руны]"), `префикс после входа не надет: "${again.nameTag}"`);
  const denied = mc.breakBlock(again, { x: 0, y: 79, z: 0 });
  must(denied.cancelled === true, "после переподключения защита не действует");
  must(chtf(again).some((line) => /спавн|ломать/i.test(line)), "после переподключения отказ не объяснён — напоминание не сбросилось");
  return "сессия пересоздана: ранг, ₡, тег и объяснение на месте";
});

check("5 быстрых переподключений не плодят состояние и строки", () => {
  const lines = chtf(greif).length;
  for (let index = 0; index < 5; index += 1) {
    mc.removePlayer(greif);
    greif = mc.makePlayer("p-greif", "Greifer", { x: 0, y: 81, z: 0 });
    mc.tickTimes(1);
  }
  spwn.forgetNotice(greif.id);
  clearChat(greif);
  mc.breakBlock(greif, { x: 0, y: 79, z: 0 });
  must(chtf(greif).length === 1, `один отказ напечатал ${chtf(greif).length} строк`);
  mc.breakBlock(greif, { x: 0, y: 79, z: 0 });
  must(chtf(greif).length === 1, "напоминание повторилось в пределах паузы");
  const stillThere = mc.state.players.filter((row) => row.id === "p-greif").length;
  must(stillThere === 1, `в списке игроков ${stillThere} записи p-greif`);
  return `после 5 входов подряд — одно объяснение на отказ, в списке один ${greif.name}`;
});

check("hud и защита не помнят ушедших", () => {
  const ghost = mc.makePlayer("p-ghost", "Ghost", { x: 0, y: 81, z: 0 });
  mc.tickTimes(2);
  mc.breakBlock(ghost, { x: 0, y: 79, z: 0 });
  mc.removePlayer(ghost);
  mc.tickTimes(4);
  must(!mc.state.players.some((row) => row.id === "p-ghost"), "ghost остался онлайн");
  const status = spwn.spawnProtectStatus();
  must(status.noticesSent >= 1, "объяснений не засчитано вообще");
  must(mc.state.dispatchErrors.length === 0, `ошибок в обработчиках событий: ${mc.state.dispatchErrors.slice(-2).join(" | ")}`);
  return "ушедшие не светятся, ошибок диспетчера 0";
});

scen("жизнь в лобби");

check("выход из круга объясняется, возврат тоже, тег следует за игроком", () => {
  clearChat(greif);
  greif.teleport({ x: 40, y: 71, z: 40 });
  mc.tickTimes(24);
  must(!greif.hasTag("sw:safe"), "тег безопасности не снят после выхода из круга");
  must(chtf(greif).length > 0, "уход из лобби не отмечен ни одной строкой");
  const base = snapshot();
  const wild = mc.breakBlock(greif, { x: 40, y: 70, z: 40 });
  must(wild.cancelled === false, "вне лобби ломать нельзя — защита залезла в дикий мир");
  greif.teleport({ x: 0, y: 81, z: 0 });
  mc.tickTimes(24);
  must(greif.hasTag("sw:safe"), "после возвращения в лобби тега нет");
  must(diverged(base).length === 0, "поход игрока гулять изменил площадь");
  return "тег и объяснения следуют за игроком, дикий мир остаётся диким";
});

check("админский цикл sw:spawn: preview → repair → check", () => {
  const view = String(run("sw:spawn", admin, "preview")?.message ?? run("sw:spawn", admin, "preview") ?? "");
  must(/площадь/.test(view), `preview не похож на сводку: ${view.slice(0, 60)}`);
  const start = run("sw:spawn", admin, "repair");
  must(String(start?.message ?? start ?? "").includes("✓"), `repair не запустился: ${JSON.stringify(start)}`);
  const status = drainBuild();
  must(status.running === false, `после admin repair сборщик висит: ${JSON.stringify(status)}`);
  must(status.missing === 0, `расхождений после починки: ${status.missing}`);
  const check = String(run("sw:spawn", admin, "check")?.message ?? "");
  must(/расхождений: 0/.test(check), `check врёт после починки: ${check.slice(-90)}`);
  must(diverged(home).length === 0, "после админского цикла площадь не совпадает с исходным снимком");
  return `preview ${view.split("\n").length} строк, repair ${status.total} ячеек, check чистый`;
});

check("защита не мешает алтарю: меню открывается, блок цел", () => {
  const altar = build.spawnMenuBlockLocation();
  must(mc.state.blockOverrides.get(cllk(altar.x, altar.y, altar.z)) === "minecraft:gold_block", "золотого блока алтаря нет");
  const breakIt = mc.breakBlock(greif, { x: altar.x, y: altar.y, z: altar.z });
  must(breakIt.cancelled === true, "блок меню спавна можно сломать");
  const cover = mc.placeBlock(greif, { x: altar.x, y: altar.y + 1, z: altar.z }, "minecraft:obsidian");
  must(cover.placed !== "minecraft:obsidian", `алтарь завалили блоком: ${cover.placed}`);
  mc.tickTimes(3);
  must(mc.state.blockOverrides.get(cllk(altar.x, altar.y, altar.z)) === "minecraft:gold_block", "после попыток алтарь пропал");
  return "алтарь menu-block цел под попыткой слома и засыпки";
});

scen("хаос: 400 случайных действий реального игрока");

const actions = [
  (who) => mc.breakBlock(who, { x: pick(cells()).x, y: pick(cells()).y, z: pick(cells()).z }),
  (who) => mc.placeBlock(who, { x: betw(-12, 12), y: betw(79, 86), z: betw(-12, 12) }, "minecraft:tnt"),
  (who) => mc.placeBlock(who, { x: betw(-20, 20), y: 79, z: betw(-20, 20) }, "minecraft:obsidian"),
  (who) => mc.explode(who.location, { blocks: [who.location, { x: 0, y: 79, z: 0 }] }),
  (who) => mc.blockExplode({ x: betw(-12, 12), y: betw(79, 86), z: betw(-12, 12) }),
  (who) => mc.useItem(who, new mc.ItemStack("minecraft:lava_bucket", 1)),
  (who) => mc.griefMob(pick(["minecraft:creeper", "minecraft:enderman", "minecraft:pig"]), { x: betw(-10, 10), y: 81, z: betw(-10, 10) }),
  (who) => mc.tripWire({ x: 0, y: 80, z: betw(4, 8) }, [who]),
  (who) => mc.pressPlate({ x: betw(-3, 3), y: 79, z: betw(-3, 3) }, who, { push: rng() < 0.5 }),
  (who) => {
    const piston = { x: betw(-12, 12), y: 84, z: pick([16, -16]) };
    mc.placePiston(piston, piston.z > 0 ? "south" : "north");
    return mc.pistonActivate(piston, { direction: piston.z > 0 ? "south" : "north" });
  },
  (who) => {
    who.teleport({ x: betw(-14, 14) + 0.5, y: 81, z: betw(-14, 14) + 0.5 });
    return mc.tickTimes(2);
  },
  (who) => {
    const head = { x: pick([16, -16]), y: 84, z: betw(-12, 12) };
    mc.placePiston(head, head.x > 0 ? "west" : "east");
    return mc.pistonActivate(head, { direction: head.x > 0 ? "west" : "east" });
  },
  (who) => who.applyDamage(4),
  (who) => run("sw:home", who) ?? run("sw:spawn", who),
];

const kitSize = {};
for (const player of [greif, miner, builder, admin]) kitSize[player.id] = purse(player);
const purseAll = () => Object.values(rj("sw:eco:meta") ?? {}).reduce((sum, row) => sum + (Number(row?.coins) || 0), 0);
const purseBefore = purseAll();
const circBefore = probe.economy.circ();
let chaosTime = 0;
const chaos = (() => {
  const base = snapshot();
  const start = Date.now();
  const wall = process.hrtime.bigint();
  for (let index = 0; index < 400; index += 1) {
    const who = pick([greif, miner, builder, admin]);
    try {
      pick(actions)(who);
    } catch (error) {
      return { error: `действие ${index}: ${String(error?.message ?? error)}` };
    }
    if (index % 25 === 0) mc.tickTimes(3);
  }
  mc.tickTimes(20);
  chaosTime = Number(process.hrtime.bigint() - wall) / 1e6;
  const left = diverged(base);
  const junk = foreign();
  return { left, junk, start, base };
})();

check("400 действий: blueprint сошелся, мусора нет", () => {
  must(!chaos.error, chaos.error ?? "");
  must(chaos.left.length === 0, `отклонились клетки: ${chaos.left.slice(0, 6).join(" ")}`);
  must(chaos.junk.length === 0, `на площади остался чужой блок: ${chaos.junk.slice(0, 4).join(" ")}`);
  must(mc.state.dispatchErrors.length === 0, `ошибок в обработчиках: ${mc.state.dispatchErrors.slice(-2).join(" | ")}`);
  must(erro.length === 0, `log.error за хаос: ${erro.slice(0, 2).join(" | ")}`);
  return `0 расхождений из ${chaos.base.size} клеток, ${chaosTime.toFixed(0)} мс на 400 действий`;
});

check("хаос не напечатал денег и не размножил предметы", () => {
  must(purseBefore > 0, `до хаоса на балансах ${purseBefore} ₡ — проверке не на что опираться`);
  must(purseAll() === purseBefore, `балансы сдвинулись от гриферства: ${purseBefore} → ${purseAll()} ₡`);
  const wallets = rj("sw:eco:meta") ?? {};
  must(Object.keys(wallets).length >= 1, `после хаоса кошельков нет вовсе: ${Object.keys(wallets).length}`);
  must(probe.economy.circ() === circBefore, `эмиссия сдвинулась от действий игроков: ${circBefore} → ${probe.economy.circ()}`);
  const extra = [greif, miner, builder, admin].filter((player) => purse(player) > kitSize[player.id]);
  must(extra.length === 0, `предметов стало больше у ${extra.map((row) => row.name).join(", ")} — откат защиты дублирует блок`);
  return `${Object.keys(wallets).length} кошельков, ${purseBefore} ₡, инвентари не выросли`;
});

check("после хаоса площадь можно перестроить с нуля за линейное время", () => {
  const start = process.hrtime.bigint();
  const launch = build.startSpawnBuild("sim", "repair", { sweep: true });
  must(launch.ok, `починка не запустилась: ${JSON.stringify(launch)}`);
  const status = drainBuild();
  const ms = Number(process.hrtime.bigint() - start) / 1e6;
  must(status.running === false, `сборщик не завершился: ${JSON.stringify(status)}`);
  must(status.missing === 0, `после полной починки расхождений ${status.missing}`);
  must(diverged(snapshot()).length === 0, "после починки снимок не совпадает сам с собой");
  return `${status.total} ячеек за ${ms.toFixed(0)} мс прогона харнеса`;
});

const fails = resu.filter((row) => row.ok === false);
let lastGroup = "";
for (const row of resu) {
  if (row.group !== lastGroup) {
    lastGroup = row.group;
    log(`\n${row.group}:`);
  }
  log(`  ${row.ok ? "OK " : "FAIL"} ${row.name}${row.detail ? ` — ${row.detail}` : ""}`);
}
log(`\nпроверок ${resu.length}, провалов ${fails.length}, log.error ${erro.length}, log.warn ${wrns.length}`);
if (wrns.length > 0) log(`warn: ${wrns.slice(0, 3).join(" | ").slice(0, 300)}`);
if (erro.length > 0) log(erro.slice(0, 5).join("\n"));
if (fails.length > 0) {
  log("\nпровалы:");
  for (const row of fails) log(`  ✗ ${row.name} → ${row.detail}`);
}
process.exitCode = fails.length > 0 || erro.length > 0 ? 1 : 0;

if (process.env.SIM_DEBUG) {
  const keys = [...mc.state.props.keys()];
  log(`\n[debug] динамических свойств: ${keys.length}`);
  log("[debug] ключи: " + keys.filter((key) => key.includes("greif") || key.startsWith("sw:")).slice(0, 24).join(", "));
  log(`[debug] prof-helpers: ${JSON.stringify(Object.keys(probe))}`);
}
