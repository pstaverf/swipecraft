const regi2 = new Map();

const sign = (name) => {
  let entry = regi2.get(name);
  if (entry) return entry;
  entry = {
    handlers: [],
    subscribe: (call) => {
      entry.handlers.push(call);
      return call;
    },
    unsubscribe: (call) => {
      const index = entry.handlers.indexOf(call);
      if (index >= 0) entry.handlers.splice(index, 1);
    },
    dispatch: (event) => {
      for (const call of [...entry.handlers]) {
        try {
          call(event);
        } catch (error) {
          state.dispatchErrors.push(`${name}: ${String(error?.message ?? error)}`);
        }
      }
      if (name === "after:entityDie") reap(event?.deadEntity);
    },
  };
  regi2.set(name, entry);
  return entry;
};

const name2 = (prefix) =>
  new Proxy(
    {},
    {
      get: (tar, name) => sign(`${prefix}:${String(name)}`),
    },
  );

const reap = (entity) => {
  if (!entity || typeof entity !== "object") return;
  entity._removed = true;
  entity.isValid = false;
  const index = state.entities.indexOf(entity);
  if (index >= 0) state.entities.splice(index, 1);
};

export const state = {
  tick: 0,
  clock: 1_700_000_000_000,
  props: new Map(),
  players: [],
  entities: [],
  items: [],
  particles: [],
  sounds: [],
  chat: [],
  titles: [],
  actionBars: [],
  intervals: [],
  timeouts: [],
  runQueue: [],
  commands: [],
  sentMessages: [],
  hazardAt: new Set(),
  blockContainers: new Map(),
    blockOverrides: new Map(),
    scoreboard: { objectives: new Map(), nextId: 1, slots: new Map() },
  defaultSpawn: undefined,
  groundY: 70,
  nextId: 1,
  dimensionId: "minecraft:overworld",
  failures: [],
  dispatchErrors: [],
  byteOverride: undefined,
  timeOfDay: 6000,
  kicked: [],
};

export const sc4 = (value) => {
  state.clock = value;
};

export const advance = (ms) => {
  state.clock += ms;
};

Date.now = () => state.clock;

const bo3 = (key) => {
  const value = state.props.get(key);
  if (typeof value === "string") return value.length;
  if (typeof value === "number" || typeof value === "boolean") return 8;
  return 0;
};

const bcf = (x, y, z) => {
  const key = `${x}:${y}:${z}`;
  let container = state.blockContainers.get(key);
  if (container) return container;
  const holder = {};
  container = mc2(holder, 27).container;
  holder.container = container;
  state.blockContainers.set(key, holder);
  return container;
};

const ba2 = (location) => {
  const y = Math.floor(location?.y ?? state.groundY);
  const x = Math.floor(location?.x ?? 0);
  const z = Math.floor(location?.z ?? 0);
  const bc = bcf(x, y, z);
  const bi2 = { container: bc, size: 27 };
  const key = `${x}:${y}:${z}`;
  const haza = state.hazardAt.has(key);
  const override = state.blockOverrides.get(key);
  const air = override !== undefined ? override === "minecraft:air" : y > state.groundY;
  const typeId = haza ? "minecraft:lava" : (override ?? (air ? "minecraft:air" : y === state.groundY ? "minecraft:grass" : "minecraft:stone"));
  return {
    x,
    y,
    z,
    location: { x, y, z },
    isAir: air && !haza,
    isLiquid: haza,
    isSolidBlocking: !air && !haza,
    typeId,
    type: { id: typeId },
    above: () => ba2({ x, y: y + 1, z }),
    below: () => ba2({ x, y: y - 1, z }),
    setPermutation: (perm) => {
                  const id = perm?.type ?? perm?.id ?? perm;
      state.blockOverrides.set(key, typeof id === "string" ? id : "minecraft:air");
    },
    getPermutation: () => ({ typeId, getState: () => ({}), getAllStates: () => ({}) }),
    getState: () => ({}),
    setState: () => {},
    getComponent: (id) => (id === "minecraft:inventory" ? bi2 : undefined),
    getContainer: () => bc,
    dimension: da(state.dimensionId),
  };
};

const ho = (entity, max) => {
  const heal2 = {
    currentValue: max,
    defaultValue: max,
    effectiveMax: max,
    effectiveMin: 0,
    resetToDefaultValue: () => {
      heal2.currentValue = max;
    },
    resetToMaxValue: () => {
      heal2.currentValue = max;
    },
    setCurrentValue: (value) => {
      heal2.currentValue = Math.max(0, Math.min(max, value));
    },
  };
  return heal2;
};

const bc2 = (entity) => (id) => {
  if (id === "minecraft:health") return entity._health;
  if (id === "minecraft:inventory") return entity._inventory;
  if (id === "minecraft:nameable") return { allowNameTagging: true };
  if (id === "minecraft:equatable") return { isEquatable: () => true };
  if (id === "minecraft:translatable") return { value: entity.nameTag };
  return undefined;
};

const mc2 = (entity, size = 36) => {
  const slots = new Array(size).fill(undefined);
  const container = {
    size,
    emptySlots: () => slots.filter((row) => row === undefined).length,
    getItem: (index) => slots[index],
    setItem: (index, stack) => {
      slots[index] = stack;
    },
    addItem: (stack) => {
      for (let index = 0; index < size; index += 1) {
        const curr2 = slots[index];
        if (!curr2) {
          slots[index] = stack;
          return undefined;
        }
        if (curr2.typeId === stack.typeId && curr2.amount + stack.amount <= curr2.maxAmount) {
          curr2.amount += stack.amount;
          return undefined;
        }
      }
      return stack;
    },
    removeItem: (index) => {
      const remo = slots[index];
      slots[index] = undefined;
      return remo ?? new isa("minecraft:air", 0);
    },
    getSlot: (index) => slots[index],
    _slots: slots,
  };
  entity._inventory = { container, selectedSlotIndex: 0 };
  return container;
};

export class isa {
  constructor(typeId, amount = 1) {
    this.typeId = typeId;
    this.amount = amount;
    this.maxAmount = 64;
    this.nameTag = "";
    this._lore = [];
    this._enchants = [];
    this.isStackable = true;
    this.keepOnDeath = false;
    this.lockMode = "unlocked";
  }
  getLore() {
    return [...this._lore];
  }
  setLore(lines) {
    this._lore = [...lines];
  }
  getComponent(id) {
    if (id === "minecraft:enchantable") {
      const list = this._enchants;
      return {
        getEnchantments: () => [...list],
        addEnchantment: (entry) => {
          list.push(entry);
        },
        getLevel: () => list.reduce((sum, entry) => sum + entry.level, 0),
        maxLevel: 5,
      };
    }
    if (id === "minecraft:display") {
      return {
        setName: (value) => {
          this.nameTag = value;
        },
        setLore: (lines) => {
          this._lore = [...lines];
        },
      };
    }
    return undefined;
  }
  clone() {
    const copy = new isa(this.typeId, this.amount);
    copy.nameTag = this.nameTag;
    copy._lore = [...this._lore];
    copy._enchants = [...this._enchants];
    return copy;
  }
}

export class EnchantmentType {
  constructor(id) {
    this.id = id;
    this.maxLevel = 5;
    this.type = id;
  }
}

export const mvs = {};
export const gm = { survival: "survival", creative: "creative", adventure: "adventure", spectator: "spectator" };
export const InputPermissionCategory = { Camera: "Camera", Movement: "Movement", LateralMovement: "LateralMovement" };
export const CommandPermissionLevel = { Any: 0, GameDirectors: 1, Admin: 2, Host: 3, Owner: 4 };
export const CustomCommandStatus = { Success: 0, Failure: 1 };
export const CustomCommandParamType = { String: "String", Integer: "Integer", Float: "Float", Boolean: "Boolean", Enum: "Enum" };
export const dos = { Android: 2, iOS: 3, Windows: 1 };
export const gt = { Survival: 0, Creative: 1, Adventure: 2, Spectator: 6 };
export const ect = { Health: "minecraft:health", Inventory: "minecraft:inventory" };
export const ict = { Enchantable: "minecraft:enchantable", Display: "minecraft:display" };
export const bpa = { resolve: (id) => ({ id }) };

const me3 = (typeId, location, dimension, hm = 20, prototype = ea3.prototype) => {
  const entity = Object.assign(Object.create(prototype), {
    id: `e${state.nextId}`,
    typeId,
    type: { id: typeId },
    location: { ...location },
    velocity: { x: 0, y: 0, z: 0 },
    nameTag: "",
    dimension,
    isValid: true,
    isOnGround: true,
    _tags: new Set(),
    _effects: new Map(),
    _removed: false,
    teleport: (target, options) => {
      entity.location = { ...target };
      if (options?.dimension) entity.dimension = options.dimension;
      return true;
    },
    runCommand: () => ({ successCount: 0, result: 0 }),
    sendMessage: (text) => state.chat.push({ to: entity.name, text: String(text) }),
    addTag: (tag) => {
      entity._tags.add(tag);
      return true;
    },
    removeTag: (tag) => {
      entity._tags.delete(tag);
      return true;
    },
    hasTag: (tag) => entity._tags.has(tag),
    getTags: () => [...entity._tags],
    addEffect: (id, seconds, options) => {
      entity._effects.set(id, { duration: seconds, ...options });
    },
    getEffect: (id) => entity._effects.get(id),
    removeEffect: (id) => entity._effects.delete(id),
    applyDamage: (amount, options) => {
            const befo = {
        hurtEntity: entity,
        damage: amount,
        damageSource: options?.damageSource ?? { cause: "entityAttack" },
        cancel: false,
      };
      regi2.get("before:entityHurt")?.dispatch(befo);
      if (befo.cancel) return false;
      entity._health.currentValue = Math.max(0, entity._health.currentValue - amount);
      if (entity._health.currentValue === 0) {
        regi2.get("after:entityDie")?.dispatch({
          deadEntity: entity,
          damageSource: options?.damageSource ?? { cause: "entityAttack" },
        });
        entity._removed = true;
        entity.isValid = false;
        const index = state.entities.indexOf(entity);
        if (index >= 0) state.entities.splice(index, 1);
      }
      regi2.get("after:entityHurt")?.dispatch({ hurtEntity: entity, damage: amount, damageSource: options?.damageSource ?? { cause: "entityAttack" } });
      return entity._health.currentValue === 0;
    },
    setHealth: (value) => {
      entity._health.currentValue = Math.max(0, Math.min(entity._health.effectiveMax, value));
    },
    applyKnockback: () => {},
    playSound: (id, options) => state.sounds.push({ id, entity: entity.name ?? typeId, options }),
    spawnParticle: (id, options) => state.particles.push({ id, entity: typeId, options }),
    getComponent: (_id) => undefined,
    remove: () => {
      entity._removed = true;
      entity.isValid = false;
      const index = state.entities.indexOf(entity);
      if (index >= 0) state.entities.splice(index, 1);
    },
  });
  entity.getComponent = bc2(entity);
  state.nextId += 1;
  entity._health = ho(entity, hm);
  mc2(entity);
  state.entities.push(entity);
  return entity;
};

export class ea3 {}
export class pa2 extends ea3 {}

export const bca = (x, y, z) => bcf(Math.floor(x), Math.floor(y), Math.floor(z));

export const makePlayer = (id, name, location = { x: 0, y: 71, z: 0 }) => {
  const dimension = da(state.dimensionId);
  const player = me3("minecraft:player", location, dimension, 20, pa2.prototype);
  player.id = id;
  player.name = name;
  player.nameTag = name;
  player.isPlayer = true;
  player.selectedSlotIndex = 0;
  player.viewRange = 8;
  player.spawnPoint = location;
  player.spawnDimension = dimension;
  player.clientSystemInfo = { platformType: "Android", maxRenderDistance: 12, locale: "ru_RU", deviceId: id };
  player.inputPermissions = { setPermissionCategory: () => {} };
  player.onScreenDisplay = {
    setTitle: (value, options) => state.titles.push({ to: name, value, options }),
    setActionBar: (value) => state.actionBars.push({ to: name, value }),
    clearTitle: () => {},
    fadeOutTitle: () => {},
  };
  player.sendMessage = (text) => state.chat.push({ to: name, text: String(text) });
  player.clearTitle = () => {};
  player.setDynamicProperty = (key, value) => {
    if (value === undefined) player._props?.delete(key);
    else (player._props ??= new Map()).set(key, value);
  };
  player.getDynamicProperty = (key) => player._props?.get(key);
  player.runCommand = (command) => {
    state.kicked.push({ player: name, command });
    if (command.startsWith("kick ")) return { successCount: 1, result: 1 };
    return { successCount: 0, result: 0 };
  };
  player.dimension = dimension;
  player.isFlying = false;
  player.isSneaking = false;
  player.isSprinting = false;
  player.isSwimming = false;
  player.isJumping = false;
  player.isGliding = false;
  player.isInWater = false;
  player.isUnderwater = false;
  player.isOutOfControl = false;
  player.isSleeping = false;
  player.headLocation = { ...location, y: location.y + 1.6 };
  player.getBlockFromViewDirection = () => undefined;
  player.getEntitiesFromViewDirection = () => [];
  player.applyExhaustion = () => {};
  player.setRespawnPosition = () => {};
  player.teleport = (target, options) => {
    player.location = { ...target };
    if (options?.dimension) player.dimension = options.dimension;
    return true;
  };
  state.players.push(player);
  regi2.get("after:playerSpawn")?.dispatch({ player, initialSpawn: true });
  return player;
};

export const removePlayer = (player) => {
  const index = state.players.indexOf(player);
  if (index >= 0) state.players.splice(index, 1);
  regi2.get("after:playerLeave")?.dispatch({ playerId: player.id, playerName: player.name, isClientLeft: true });
};

const da = (id) => ({
  id,
  getBlock: (location) => ba2(location),
  getTopmostBlock: (location) => ba2({ x: location.x, y: state.groundY, z: location.z }),
  getEntities: (quer) => {
    const tags = quer?.tags ?? [];
    return state.entities.filter((entity) => {
      if (entity._removed) return false;
      if (tags.length > 0 && !tags.some((tag) => entity._tags.has(tag))) return false;
      if (quer?.location && quer.maxDistance !== undefined) {
        const dx = entity.location.x - quer.location.x;
        const dy = entity.location.y - quer.location.y;
        const dz = entity.location.z - quer.location.z;
        if (Math.sqrt(dx * dx + dy * dy + dz * dz) > quer.maxDistance) return false;
      }
      if (quer?.type && entity.typeId !== quer.type) return false;
      if (quer?.closest) return true;
      return true;
    });
  },
  getEntity: (entityId) => state.entities.find((entity) => entity.id === entityId),
  getPlayers: () => state.players.slice(),
  spawnEntity: (type, location) => me3(type, location ?? { x: 0, y: 71, z: 0 }, da(id), type === "swipecraft:war_boss" ? 520 : 20),
  spawnItem: (stack, location) => {
    state.items.push({ stack, location: { ...location }, dimension: id });
    return { id: `i${state.nextId++}` };
  },
  runCommand: (command) => {
    state.kicked.push({ player: "console", command });
    return { successCount: 1, result: 1, message: "" };
  },
  spawnParticle: (pi2, location) => {
    state.particles.push({ id: String(pi2), at: location, dimension: id });
  },
  applyExplosion: () => {},
  setTimeOfDay: (value) => {
    state.timeOfDay = value;
  },
  getTimeOfDay: () => state.timeOfDay,
  createExplosion: () => {},
  setBlockPermutation: (location, perm) => {
    const x = Math.floor(location?.x ?? 0);
    const y = Math.floor(location?.y ?? 0);
    const z = Math.floor(location?.z ?? 0);
    state.blockOverrides.set(`${x}:${y}:${z}`, perm?.id ?? "minecraft:air");
  },
  setWeather: () => {},
  clearWeather: () => {},
});

const si4 = (participant) => {
  if (typeof participant === "string") return { displayName: participant, id: 0, isValid: true, getEntity: () => undefined };
  if (participant && typeof participant === "object" && "name" in participant) {
    return { displayName: participant.name, id: 0, isValid: true, getEntity: () => participant };
  }
  return { displayName: String(participant?.id ?? participant), id: 0, isValid: true, getEntity: () => participant };
};

const mo = (id, displayName) => {
  const objective = {
    id,
    displayName: displayName ?? id,
    isValid: true,
    scores: new Map(),
    setScore(participant, score) {
      const iden = si4(participant);
      objective.scores.set(iden.displayName, Math.trunc(score));
    },
    addScore(participant, delt) {
      const iden = si4(participant);
      const next = (objective.scores.get(iden.displayName) ?? 0) + Math.trunc(delt);
      objective.scores.set(iden.displayName, next);
      return next;
    },
    getScore(participant) {
      return objective.scores.get(si4(participant).displayName);
    },
    getScores() {
      return [...objective.scores.entries()].map(([participant, score]) => ({ participant: si4(participant), score }));
    },
    getParticipants() {
      return [...objective.scores.keys()].map((name) => si4(name));
    },
    hasParticipant(participant) {
      return objective.scores.has(si4(participant).displayName);
    },
    removeParticipant(participant) {
      return objective.scores.delete(si4(participant).displayName);
    },
  };
  return objective;
};

const sa = () => ({
  addObjective(oi2, displayName) {
    if (state.scoreboard.objectives.has(oi2)) throw new Error(`mock: объектив ${oi2} уже есть`);
    const objective = mo(oi2, displayName);
    state.scoreboard.objectives.set(oi2, objective);
    return objective;
  },
  getObjective(oi2) {
    return state.scoreboard.objectives.get(typeof oi2 === "string" ? oi2 : oi2?.id);
  },
  getObjectives: () => [...state.scoreboard.objectives.values()],
  getParticipants: () => [...new Set([...state.scoreboard.objectives.values()].flatMap((objective) => [...objective.scores.keys()]))].map((name) => si4(name)),
  removeObjective(oi2) {
    const id = typeof oi2 === "string" ? oi2 : oi2?.id;
    for (const [slot, entry] of state.scoreboard.slots) {
      if (entry.objective.id === id) state.scoreboard.slots.delete(slot);
    }
    return state.scoreboard.objectives.delete(id);
  },
  getObjectiveAtDisplaySlot(dsi) {
    return state.scoreboard.slots.get(dsi);
  },
  setObjectiveAtDisplaySlot(dsi, options) {
    const prev = state.scoreboard.slots.get(dsi)?.objective;
    state.scoreboard.slots.set(dsi, { objective: options.objective, sortOrder: options.sortOrder ?? 0 });
    return prev;
  },
  clearObjectiveAtDisplaySlot(dsi) {
    const prev = state.scoreboard.slots.get(dsi)?.objective;
    state.scoreboard.slots.delete(dsi);
    return prev;
  },
});

export const scoreboardLines = (dsi = "Sidebar") => {
  const entry = state.scoreboard.slots.get(dsi);
  if (!entry) return [];
  const rows = entry.objective.getScores();
  rows.sort((left, righ) => (entry.sortOrder === 0 ? left.score - righ.score : righ.score - left.score));
  return rows.map((row) => row.participant.displayName);
};

export const scoreboardTitle = (dsi = "Sidebar") => state.scoreboard.slots.get(dsi)?.objective?.displayName;

export const breakBlock = (player, location) => {
  const block = ba2(location);
  const befo = { block, dimension: player.dimension, player, itemStack: undefined, cancel: false };
  regi2.get("before:playerBreakBlock")?.dispatch(befo);
  if (befo.cancel) return { cancelled: true, placed: block.typeId };
  state.blockOverrides.set(`${block.x}:${block.y}:${block.z}`, "minecraft:air");
  regi2.get("after:playerBreakBlock")?.dispatch({
    block,
    dimension: player.dimension,
    player,
        brokenBlockPermutation: { typeId: block.typeId, type: { id: block.typeId } },
    initialBlockPermutation: { typeId: block.typeId, type: { id: block.typeId } },
    experienceDropped: true,
  });
  return { cancelled: false, placed: "minecraft:air" };
};

export const placeBlock = (player, location, typeId = "minecraft:cobblestone") => {
  const key = `${Math.floor(location.x)}:${Math.floor(location.y)}:${Math.floor(location.z)}`;
  state.blockOverrides.set(key, typeId);
  const block = ba2(location);
  regi2.get("after:playerPlaceBlock")?.dispatch({ block, dimension: player.dimension, player, headLocation: { ...location } });
  return { placed: ba2(location).typeId };
};

export const explode = (at, options = {}) => {
  const coords = options.blocks ?? [
    { x: Math.floor(at.x), y: Math.floor(at.y), z: Math.floor(at.z) },
    { x: Math.floor(at.x) + 1, y: Math.floor(at.y), z: Math.floor(at.z) },
    { x: Math.floor(at.x) - 1, y: Math.floor(at.y), z: Math.floor(at.z) },
  ];
  let impa = coords.map((spot) => ba2(spot));
  const event = {
    dimension: da(options.dimensionId ?? state.dimensionId),
    source: options.source,
    getImpactedBlocks: () => impa,
    setImpactedBlocks: (blocks) => {
      impa = [...blocks];
    },
    cancel: false,
  };
  regi2.get("before:explosion")?.dispatch(event);
  const surv = event.cancel ? [] : impa;
  for (const block of surv) state.blockOverrides.set(`${block.x}:${block.y}:${block.z}`, "minecraft:air");
  return { cancelled: event.cancel, destroyed: surv.map((block) => ({ x: block.x, y: block.y, z: block.z })) };
};

export const useItem = (player, itemStack) => {
  const event = { source: player, itemStack, cancel: false };
  regi2.get("before:itemUse")?.dispatch(event);
  return { cancelled: event.cancel };
};

export const DisplaySlotId = { BelowName: "BelowName", List: "List", Sidebar: "Sidebar" };
export const ObjectiveSortOrder = { Ascending: 0, Descending: 1 };

export const world = {
  beforeEvents: name2("before"),
  afterEvents: name2("after"),
  get scoreboard() {
    return sa();
  },
  setDefaultSpawnLocation: (location) => {
    state.defaultSpawn = { x: location?.x, y: location?.y, z: location?.z };
  },
  getDefaultSpawnLocation: () => state.defaultSpawn ?? { x: 0.5, y: state.groundY + 1, z: 0.5 },
  getDimension: (id) => da(id ?? state.dimensionId),
  getAllPlayers: () => state.players.slice(),
  getPlayers: () => state.players.slice(),
  getEntities: (quer) => da(state.dimensionId).getEntities(quer),
  getEntity: (id) => state.entities.find((entity) => entity.id === id),
  sendMessage: (text) => state.sentMessages.push(String(text)),
  getDynamicProperty: (key) => state.props.get(key),
  setDynamicProperty: (key, value) => {
    if (value === undefined) state.props.delete(key);
    else state.props.set(key, value);
  },
  getDynamicPropertyIds: () => [...state.props.keys()],
  getDynamicPropertyTotalByteCount: () =>
    state.byteOverride ?? [...state.props.keys()].reduce((sum, key) => sum + bo3(key), 0),
  setWeather: () => {},
  clearWeather: () => {},
  getTimeOfDay: () => state.timeOfDay,
  setTimeOfDay: (value) => {
    state.timeOfDay = value;
  },
  getDimensionIds: () => ["minecraft:overworld", "minecraft:nether", "minecraft:the_end"],
  gameRules: {
    keepInventory: true,
    doDayLightCycle: true,
    doWeatherCycle: true,
    doFireTick: true,
    doMobSpawning: true,
    doMobLoot: true,
    doEntityDrops: true,
    doInsomnia: true,
    naturalRegeneration: true,
    mobGriefing: true,
    fallDamage: true,
    fireDamage: true,
    drowningDamage: true,
    freezeDamage: true,
    maxCommandChainLength: 0,
    randomTickSpeed: 1,
    commandBlockOutput: false,
    sendCommandFeedback: false,
    showCoordinates: false,
    showDeathMessages: true,
    spawnRadius: 0,
  },
};

export const system = {
  get currentTick() {
    return state.tick;
  },
  beforeEvents: name2("system:before"),
  afterEvents: name2("system:after"),
  run: (fn) => {
    state.runQueue.push(fn);
    return state.runQueue.length;
  },
  runInterval: (fn, ticks) => {
    state.intervals.push({ fn, ticks: Math.max(1, ticks ?? 1), last: 0, id: state.intervals.length + 1 });
    return state.intervals.length;
  },
  runTimeout: (fn, ticks) => {
    state.timeouts.push({ fn, ticks: Math.max(1, ticks ?? 1), at: state.tick + Math.max(1, ticks ?? 1) });
    return state.timeouts.length;
  },
  runJob: (fn) => {
    state.runQueue.push(fn);
    return 1;
  },
  clearRun: (id) => {
    const interval = state.intervals.find((row) => row.id === id);
    if (interval) state.intervals.splice(state.intervals.indexOf(interval), 1);
  },
  sendScriptEvent: () => {},
};

export const tickOnce = () => {
  state.tick += 1;
  for (const fn of state.runQueue.splice(0)) fn();
  for (const interval of [...state.intervals]) {
    if (state.tick - interval.last >= interval.ticks) {
      interval.last = state.tick;
      interval.fn();
    }
  }
  for (const time2 of [...state.timeouts]) {
    if (state.tick >= time2.at) {
      state.timeouts.splice(state.timeouts.indexOf(time2), 1);
      time2.fn();
    }
  }
};

export const tickTimes = (count) => {
  for (let index = 0; index < count; index += 1) tickOnce();
};

export const dispatch = (name, event) => {
  regi2.get(name)?.dispatch(event);
};

export const fire = (kind, name, event) => {
  regi2.get(`${kind}:${name}`)?.dispatch(event);
};

export const Block = class {};
export const BlockPermutation = bpa;
export const ItemStack = isa;
export const Player = pa2;
export const Entity = ea3;
export const Dimension = {};
export const Vector3 = (x, y, z) => ({ x, y, z });
export const es3 = { Head: "Head", Chest: "Chest", Legs: "Legs", Feet: "Feet", Mainhand: "Mainhand", Offhand: "Offhand" };
export const et2 = { get: (id) => ({ id }) };
export const md = { overworld: "minecraft:overworld" };
