const rgst = new Map();

const sign = (name) => {
  let entry = rgst.get(name);
  if (entry) return entry;
  entry = {
    handlers: [],
    subscribe: (callback) => {
      entry.handlers.push(callback);
      return callback;
    },
    unsubscribe: (callback) => {
      const index = entry.handlers.indexOf(callback);
      if (index >= 0) entry.handlers.splice(index, 1);
    },
    dispatch: (event) => {
      for (const callback of [...entry.handlers]) {
        try {
          callback(event);
        } catch (error) {
          state.dispatchErrors.push(`${name}: ${String(error?.message ?? error)}`);
        }
      }
      if (name === "after:entityDie") reap(event?.deadEntity);
    },
  };
  rgst.set(name, entry);
  return entry;
};

const nmsp = (prefix) =>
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

export const setc = (value) => {
  state.clock = value;
};

export const advance = (ms) => {
  state.clock += ms;
};

Date.now = () => state.clock;

const byte = (key) => {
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
  container = make(holder, 27).container;
  holder.container = container;
  state.blockContainers.set(key, holder);
  return container;
};

const blockAt = (location) => {
  const y = Math.floor(location?.y ?? state.groundY);
  const x = Math.floor(location?.x ?? 0);
  const z = Math.floor(location?.z ?? 0);
  const bc = bcf(x, y, z);
  const bloc = { container: bc, size: 27 };
  const key = `${x}:${y}:${z}`;
  const haza = state.hazardAt.has(key);
  const raw = state.blockOverrides.get(key);
  const over = raw && typeof raw === "object" ? raw.id : raw;
  const air = over !== undefined ? over === "minecraft:air" : y > state.groundY;
  const typeId = haza ? "minecraft:lava" : (over ?? (air ? "minecraft:air" : y === state.groundY ? "minecraft:grass" : "minecraft:stone"));
  const states = raw && typeof raw === "object" ? raw.states : undefined;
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
    above: () => blockAt({ x, y: y + 1, z }),
    below: () => blockAt({ x, y: y - 1, z }),
    setPermutation: (perm) => {
                  const id = perm?.type ?? perm?.id ?? perm;
      state.blockOverrides.set(key, typeof id === "string" ? id : "minecraft:air");
    },
    getPermutation: () => ({ typeId, getState: (name) => states?.[name], getAllStates: () => ({ ...states }) }),
    permutation: { typeId, getState: (name) => states?.[name], getAllStates: () => ({ ...states }) },
    getState: (name) => states?.[name],
    setState: (name, value) => {
      if (!states) return;
      states[name] = value;
    },
    getComponent: (id) => (id === "minecraft:inventory" ? bloc : undefined),
    getContainer: () => bc,
    dimension: da(state.dimensionId),
  };
};

const ho = (entity, max) => {
  const health = {
    currentValue: max,
    defaultValue: max,
    effectiveMax: max,
    effectiveMin: 0,
    resetToDefaultValue: () => {
      health.currentValue = max;
    },
    resetToMaxValue: () => {
      health.currentValue = max;
    },
    setCurrentValue: (value) => {
      health.currentValue = Math.max(0, Math.min(max, value));
    },
  };
  return health;
};

const bscm = (entity) => (id) => {
  if (id === "minecraft:health") return entity._health;
  if (id === "minecraft:inventory") return entity._inventory;
  if (id === "minecraft:nameable") return { allowNameTagging: true };
  if (id === "minecraft:equatable") return { isEquatable: () => true };
  if (id === "minecraft:translatable") return { value: entity.nameTag };
  return undefined;
};

const make = (entity, size = 36) => {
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
        const current = slots[index];
        if (!current) {
          slots[index] = stack;
          return undefined;
        }
        if (current.typeId === stack.typeId && current.amount + stack.amount <= current.maxAmount) {
          current.amount += stack.amount;
          return undefined;
        }
      }
      return stack;
    },
    removeItem: (index) => {
      const rmvd = slots[index];
      slots[index] = undefined;
      return rmvd ?? new isa("minecraft:air", 0);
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
export const dvcs = { Android: 2, iOS: 3, Windows: 1 };
export const gt = { Survival: 0, Creative: 1, Adventure: 2, Spectator: 6 };
export const ect = { Health: "minecraft:health", Inventory: "minecraft:inventory" };
export const ict = { Enchantable: "minecraft:enchantable", Display: "minecraft:display" };
export const bpa = { resolve: (id) => ({ id }) };

const me = (typeId, location, dimension, hm = 20, prototype = enti.prototype) => {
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
            const before = {
        hurtEntity: entity,
        damage: amount,
        damageSource: options?.damageSource ?? { cause: "entityAttack" },
        cancel: false,
      };
      rgst.get("before:entityHurt")?.dispatch(before);
      if (before.cancel) return false;
      entity._health.currentValue = Math.max(0, entity._health.currentValue - amount);
      if (entity._health.currentValue === 0) {
        rgst.get("after:entityDie")?.dispatch({
          deadEntity: entity,
          damageSource: options?.damageSource ?? { cause: "entityAttack" },
        });
        entity._removed = true;
        entity.isValid = false;
        const index = state.entities.indexOf(entity);
        if (index >= 0) state.entities.splice(index, 1);
      }
      rgst.get("after:entityHurt")?.dispatch({ hurtEntity: entity, damage: amount, damageSource: options?.damageSource ?? { cause: "entityAttack" } });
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
  entity.getComponent = bscm(entity);
  state.nextId += 1;
  entity._health = ho(entity, hm);
  make(entity);
  state.entities.push(entity);
  rgst.get("after:entitySpawn")?.dispatch({ entity, cause: entity._cause ?? "spawned" });
  return entity;
};

export class enti {}
export class plrp extends enti {}

export const bca = (x, y, z) => bcf(Math.floor(x), Math.floor(y), Math.floor(z));

export const makePlayer = (id, name, location = { x: 0, y: 71, z: 0 }) => {
  const dimension = da(state.dimensionId);
  const player = me("minecraft:player", location, dimension, 20, plrp.prototype);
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
  rgst.get("after:playerSpawn")?.dispatch({ player, initialSpawn: true });
  return player;
};

export const removePlayer = (player) => {
  for (let index = state.players.length - 1; index >= 0; index -= 1) {
    if (state.players[index] === player || state.players[index]?.id === player?.id) state.players.splice(index, 1);
  }
  rgst.get("after:playerLeave")?.dispatch({ playerId: player.id, playerName: player.name, isClientLeft: true });
};

const da = (id) => ({
  id,
  getBlock: (location) => blockAt(location),
  getTopmostBlock: (location) => blockAt({ x: location.x, y: state.groundY, z: location.z }),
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
  spawnEntity: (type, location) => me(type, location ?? { x: 0, y: 71, z: 0 }, da(id), type === "swipecraft:war_boss" ? 520 : 20),
  spawnItem: (stack, location) => {
    state.items.push({ stack, location: { ...location }, dimension: id });
    return { id: `i${state.nextId++}` };
  },
  runCommand: (command) => {
    state.kicked.push({ player: "console", command });
    return { successCount: 1, result: 1, message: "" };
  },
  spawnParticle: (prtc, location) => {
    state.particles.push({ id: String(prtc), at: location, dimension: id });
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

const sbIdentity = (participant) => {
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
      const iden = sbIdentity(participant);
      objective.scores.set(iden.displayName, Math.trunc(score));
    },
    addScore(participant, delt) {
      const iden = sbIdentity(participant);
      const next = (objective.scores.get(iden.displayName) ?? 0) + Math.trunc(delt);
      objective.scores.set(iden.displayName, next);
      return next;
    },
    getScore(participant) {
      return objective.scores.get(sbIdentity(participant).displayName);
    },
    getScores() {
      return [...objective.scores.entries()].map(([participant, score]) => ({ participant: sbIdentity(participant), score }));
    },
    getParticipants() {
      return [...objective.scores.keys()].map((name) => sbIdentity(name));
    },
    hasParticipant(participant) {
      return objective.scores.has(sbIdentity(participant).displayName);
    },
    removeParticipant(participant) {
      return objective.scores.delete(sbIdentity(participant).displayName);
    },
  };
  return objective;
};

const sa = () => ({
  addObjective(obje, displayName) {
    if (state.scoreboard.objectives.has(obje)) throw new Error(`mock: объектив ${obje} уже есть`);
    const objective = mo(obje, displayName);
    state.scoreboard.objectives.set(obje, objective);
    return objective;
  },
  getObjective(obje) {
    return state.scoreboard.objectives.get(typeof obje === "string" ? obje : obje?.id);
  },
  getObjectives: () => [...state.scoreboard.objectives.values()],
  getParticipants: () => [...new Set([...state.scoreboard.objectives.values()].flatMap((objective) => [...objective.scores.keys()]))].map((name) => sbIdentity(name)),
  removeObjective(obje) {
    const id = typeof obje === "string" ? obje : obje?.id;
    for (const [slot, entry] of state.scoreboard.slots) {
      if (entry.objective.id === id) state.scoreboard.slots.delete(slot);
    }
    return state.scoreboard.objectives.delete(id);
  },
  getObjectiveAtDisplaySlot(dsi) {
    return state.scoreboard.slots.get(dsi);
  },
  setObjectiveAtDisplaySlot(dsi, options) {
    const previous = state.scoreboard.slots.get(dsi)?.objective;
    state.scoreboard.slots.set(dsi, { objective: options.objective, sortOrder: options.sortOrder ?? 0 });
    return previous;
  },
  clearObjectiveAtDisplaySlot(dsi) {
    const previous = state.scoreboard.slots.get(dsi)?.objective;
    state.scoreboard.slots.delete(dsi);
    return previous;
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
  const block = blockAt(location);
  const before = { block, dimension: player.dimension, player, itemStack: undefined, cancel: false };
  rgst.get("before:playerBreakBlock")?.dispatch(before);
  if (before.cancel) return { cancelled: true, placed: block.typeId };
  state.blockOverrides.set(`${block.x}:${block.y}:${block.z}`, "minecraft:air");
  rgst.get("after:playerBreakBlock")?.dispatch({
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
  const container = player?.getComponent?.("minecraft:inventory")?.container;
  let took = -1;
  if (container) {
    for (let index = 0; index < container.size; index += 1) {
      if (container.getItem(index)?.typeId === typeId) {
        took = index;
        break;
      }
    }
  }
  const creative = player?.gameMode === "creative" || player?.gameMode === 1;
  if (container && took < 0 && !creative) return { placed: blockAt(location).typeId, skipped: "no-item" };
  if (took >= 0) {
    const stack = container.getItem(took);
    if (stack.amount > 1) container.setItem(took, new isa(stack.typeId, stack.amount - 1));
    else container.setItem(took, undefined);
  }
  state.blockOverrides.set(key, typeId);
  const block = blockAt(location);
  rgst.get("after:playerPlaceBlock")?.dispatch({ block, dimension: player.dimension, player, headLocation: { ...location } });
  return { placed: blockAt(location).typeId };
};

export const explode = (at, options = {}) => {
  const coords = options.blocks ?? [
    { x: Math.floor(at.x), y: Math.floor(at.y), z: Math.floor(at.z) },
    { x: Math.floor(at.x) + 1, y: Math.floor(at.y), z: Math.floor(at.z) },
    { x: Math.floor(at.x) - 1, y: Math.floor(at.y), z: Math.floor(at.z) },
  ];
  let impa = coords.map((spot) => blockAt(spot));
  const event = {
    dimension: da(options.dimensionId ?? state.dimensionId),
    source: options.source,
    getImpactedBlocks: () => impa,
    setImpactedBlocks: (blocks) => {
      impa = [...blocks];
    },
    cancel: false,
  };
  rgst.get("before:explosion")?.dispatch(event);
  const surv = event.cancel ? [] : impa;
  for (const block of surv) state.blockOverrides.set(`${block.x}:${block.y}:${block.z}`, "minecraft:air");
  return { cancelled: event.cancel, destroyed: surv.map((block) => ({ x: block.x, y: block.y, z: block.z })) };
};

const bky = (x, y, z) => `${Math.floor(x)}:${Math.floor(y)}:${Math.floor(z)}`;

export const setBlock = (location, typeId, states) => {
  const key = bky(location.x, location.y, location.z);
  state.blockOverrides.set(key, states ? { id: typeId, states: { ...states } } : typeId);
  return blockAt({ x: Math.floor(location.x), y: Math.floor(location.y), z: Math.floor(location.z) });
};

export const typeAt = (location) => blockAt(location).typeId;

export const blockAtWorld = blockAt;

const DIRECTIONS = {
  up: [0, 1, 0],
  down: [0, -1, 0],
  north: [0, 0, -1],
  south: [0, 0, 1],
  west: [-1, 0, 0],
  east: [1, 0, 0],
};

const faceOf = (cell) => {
  const raw = state.blockOverrides.get(bky(cell.x, cell.y, cell.z));
  const facing = raw && typeof raw === "object" ? raw.states?.facing : undefined;
  return DIRECTIONS[facing] ?? null;
};

export const placePiston = (location, facing = "up", options = {}) =>
  setBlock({ x: Math.floor(location.x), y: Math.floor(location.y), z: Math.floor(location.z) },
    options.sticky ? "minecraft:sticky_piston" : "minecraft:piston", { facing });

export const pistonActivate = (location, options = {}) => {
  const head = { x: Math.floor(location.x), y: Math.floor(location.y), z: Math.floor(location.z) };
  const dir = options.direction ? DIRECTIONS[options.direction] : faceOf(head);
  const piston = blockAt(head);
  if (!dir) return { pushed: 0, error: "no-facing" };
  const arm = { x: head.x + dir[0], y: head.y + dir[1], z: head.z + dir[2] };
  const column = [];
  for (let step = 1; step <= 12; step += 1) {
    const cell = { x: arm.x + dir[0] * step, y: arm.y + dir[1] * step, z: arm.z + dir[2] * step };
    const key = bky(cell.x, cell.y, cell.z);
    const raw = state.blockOverrides.get(key);
    const over = raw && typeof raw === "object" ? raw.id : raw;
    const solid = over !== undefined ? over !== "minecraft:air" : cell.y <= state.groundY;
    if (!solid) break;
    column.push(cell);
  }
  const moved = column.length;
  const destroyed = column[moved - 1];
  for (let index = moved - 1; index >= 0; index -= 1) {
    const src = column[index];
    const dst = { x: src.x + dir[0], y: src.y + dir[1], z: src.z + dir[2] };
    const raw = state.blockOverrides.get(bky(src.x, src.y, src.z));
    const over = raw && typeof raw === "object" ? raw.id : raw;
    state.blockOverrides.set(bky(dst.x, dst.y, dst.z), over ?? typeAt(src));
    state.blockOverrides.set(bky(src.x, src.y, src.z), "minecraft:air");
  }
  state.blockOverrides.set(bky(arm.x, arm.y, arm.z), { id: "minecraft:piston_arm_collision", states: { facing: options.direction ?? null } });
  rgst.get("after:pistonActivate")?.dispatch({
    block: piston,
    dimension: da(state.dimensionId),
    isExpanding: true,
    piston: {
      isMoving: false,
      state: "extended",
      getAttachedBlocks: () => column.map((cell) => blockAt(cell)),
      getAttachedBlocksLocations: () => column.map((cell) => ({ ...cell })),
    },
  });
  return { pushed: moved, arm, destroyed: destroyed ? { ...destroyed } : undefined };
};

export const pistonRetract = (location, options = {}) => {
  const head = { x: Math.floor(location.x), y: Math.floor(location.y), z: Math.floor(location.z) };
  const dir = options.direction ? DIRECTIONS[options.direction] : faceOf(head);
  const piston = blockAt(head);
  if (dir) {
    const arm = { x: head.x + dir[0], y: head.y + dir[1], z: head.z + dir[2] };
    state.blockOverrides.set(bky(arm.x, arm.y, arm.z), "minecraft:air");
  }
  rgst.get("after:pistonActivate")?.dispatch({
    block: piston,
    dimension: da(state.dimensionId),
    isExpanding: false,
    piston: { isMoving: false, state: "retracted", getAttachedBlocks: () => [], getAttachedBlocksLocations: () => [] },
  });
  return { retracted: true };
};

export const blockExplode = (location, options = {}) => {
  const cell = { x: Math.floor(location.x), y: Math.floor(location.y), z: Math.floor(location.z) };
  const block = blockAt(cell);
  const was = block.typeId;
  state.blockOverrides.set(bky(cell.x, cell.y, cell.z), "minecraft:air");
  rgst.get("after:blockExplode")?.dispatch({
    block,
    dimension: da(options.dimensionId ?? state.dimensionId),
    explodedBlockPermutation: { typeId: was, type: { id: was } },
    source: options.source,
  });
  return { was, now: blockAt(cell).typeId };
};

export const tripWire = (location, entities = [], options = {}) => {
  const cell = { x: Math.floor(location.x), y: Math.floor(location.y), z: Math.floor(location.z) };
  const block = blockAt(cell);
  setBlock(cell, "minecraft:trip_wire", { attached: true, powered: options.powered === true });
  rgst.get("after:tripWireTrip")?.dispatch({
    block,
    dimension: da(state.dimensionId),
    sources: entities,
    isPowered: options.powered === true,
  });
  return { tripped: entities.length > 0, powered: options.powered === true };
};

export const pressPlate = (location, entity, options = {}) => {
  const cell = { x: Math.floor(location.x), y: Math.floor(location.y), z: Math.floor(location.z) };
  const block = blockAt(cell);
  const power = options.push === false ? 0 : 15;
  setBlock(cell, block.typeId === "minecraft:air" ? "minecraft:stone_pressure_plate" : block.typeId, {
    redstone_power: power,
  });
  rgst.get(options.push === false ? "after:pressurePlatePop" : "after:pressurePlatePush")?.dispatch({
    block,
    dimension: da(state.dimensionId),
    source: entity,
    redstonePower: power,
    previousRedstonePower: options.push === false ? 15 : 0,
  });
  return { power };
};

export const griefMob = (typeId, location, cause = "spawned") => {
  const entity = me(typeId, { x: Math.floor(location.x), y: Math.floor(location.y), z: Math.floor(location.z) }, da(state.dimensionId), 20);
  entity._cause = cause;
  return entity;
};

export const useItem = (player, itemStack) => {
  const event = { source: player, itemStack, cancel: false };
  rgst.get("before:itemUse")?.dispatch(event);
  return { cancelled: event.cancel };
};

export const DisplaySlotId = { BelowName: "BelowName", List: "List", Sidebar: "Sidebar" };
export const ObjectiveSortOrder = { Ascending: 0, Descending: 1 };

export const world = {
  beforeEvents: nmsp("before"),
  afterEvents: nmsp("after"),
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
    state.byteOverride ?? [...state.props.keys()].reduce((sum, key) => sum + byte(key), 0),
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
  beforeEvents: nmsp("system:before"),
  afterEvents: nmsp("system:after"),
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
  for (const tmt of [...state.timeouts]) {
    if (state.tick >= tmt.at) {
      state.timeouts.splice(state.timeouts.indexOf(tmt), 1);
      tmt.fn();
    }
  }
};

export const tickTimes = (count) => {
  for (let index = 0; index < count; index += 1) tickOnce();
};

export const dispatch = (name, event) => {
  rgst.get(name)?.dispatch(event);
};

export const fire = (kind, name, event) => {
  rgst.get(`${kind}:${name}`)?.dispatch(event);
};

export const Block = class {};
export const BlockPermutation = bpa;
export const ItemStack = isa;
export const Player = plrp;
export const Entity = enti;
export const Dimension = {};
export const Vector3 = (x, y, z) => ({ x, y, z });
export const equi = { Head: "Head", Chest: "Chest", Legs: "Legs", Feet: "Feet", Mainhand: "Mainhand", Offhand: "Offhand" };
export const et = { get: (id) => ({ id }) };
export const md = { overworld: "minecraft:overworld" };
