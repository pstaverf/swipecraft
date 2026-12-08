import { Player } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { CONFIG } from "../config";
import { sra } from "../kernel/guard";
import { t } from "../kernel/i18n";
import { mcp } from "../meta/index";
import { CURRENCY } from "../meta/config";
import { getTunables } from "../meta/economy";
import {
  cpq,
  clsq,
  collectQuarry,
  crtq,
  findQuarry,
  lq,
  quarryAdminLines,
  qrrc,
  ql,
  qi,
  quarryShape,
  quarrySummary,
  rq,
  teleportToQuarry,
} from "../world/quarry";
import { checkSpawnIntegrity, spawnBlueprint, spl, spawnStatus, startSpawnBuild, ssl, ssp } from "../world/spawnbuild";
import { spawnProtectLine } from "../world/spawn";
import { ral } from "../meta/ranks";
import { hal } from "./hud";
import {
  canForgeTotem,
  forgeTotem,
  revokeTotem,
  tal,
  thl,
  tml,
  totemRows,
  totemSummary,
  totemTierCost,
  totemTiers,
} from "../world/totems";
import type { TotemTierId } from "../types/domain";
import { openMenu } from "./menu";
import { busyNote, report } from "./common";
import "../world/messages";

type entr = { readonly key: string; readonly action: string; readonly params?: Record<string, string | number> };

const QUARRY_OWN_ENTRIES: readonly entr[] = [
  { key: "quarry.collect", action: "collect" },
  { key: "quarry.go", action: "go" },
  { key: "quarry.close", action: "close" },
  { key: "quarry.how", action: "how" },
];
const qfe: readonly entr[] = [{ key: "quarry.how", action: "how" }];
const startEntry = (player: Player): entr => ({
  key: "quarry.start",
  action: "start",
  params: { cost: CONFIG.quarry.setupCost, symbol: CURRENCY.symbol },
});
const bck: entr = { key: "ui.menu", action: "back" };
const btw: entr = { key: "common.back", action: "back" };
const CONFIRM_ENTRIES: readonly entr[] = [
  { key: "ui.confirm", action: "yes" },
  { key: "common.back", action: "back" },
];

const qb = (player: Player): string => {
  const clm = findQuarry(player.id);
  if (clm) return ql(player).join("\n");
  const shp = quarryShape();
  const can = cpq(player);
  const lines = [
    t(player, "quarry.body.none", {
      side: shp.side,
      depth: shp.depth,
      cells: qrrc(),
      cost: CONFIG.quarry.setupCost,
      symbol: CURRENCY.symbol,
      stacks: CONFIG.quarry.bufferStacks,
    }),
  ];
  if (can.ok) lines.push(t(player, "quarry.ready", can.params));
  else lines.push(`§c${t(player, can.key, can.params)}`);
  return lines.join("\n");
};

const cnfr = async (player: Player): Promise<void> => {
  const can = cpq(player);
  if (!can.ok) {
    report(player, { ok: false, key: can.key, params: can.params });
    return;
  }
  const form = new ActionFormData().title(t(player, "quarry.title")).body(t(player, "quarry.ready", can.params).slice(0, 1800));
  for (const entry of CONFIRM_ENTRIES) form.button(t(player, entry.key));
  const response = await form.show(player);
  if (response.canceled || response.selection === undefined) {
    busyNote(player, response);
    return;
  }
  if (CONFIRM_ENTRIES[response.selection]?.action === "yes") report(player, crtq(player));
};

export const oq = async (player: Player): Promise<void> => {
  await sra("ui:quarry", async () => {
    const clm = findQuarry(player.id);
    const entries = [...(clm ? QUARRY_OWN_ENTRIES : [startEntry(player), ...qfe]), bck];
    const form = new ActionFormData().title(t(player, "quarry.title")).body(qb(player).slice(0, 1800));
    for (const entry of entries) {
      const params = entry.action === "collect" && clm ? { items: qi(clm) } : entry.params;
      form.button(t(player, entry.key, params));
    }
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    switch (entries[response.selection]?.action) {
      case "collect":
        report(player, collectQuarry(player));
        return;
      case "go":
        report(player, teleportToQuarry(player));
        return;
      case "close":
        report(player, clsq(player));
        return;
      case "start":
        await cnfr(player);
        return;
      case "how":
        player.sendMessage(t(player, "quarry.info", { cost: CONFIG.quarry.setupCost, symbol: CURRENCY.symbol, stacks: CONFIG.quarry.bufferStacks }));
        return;
      default:
        await openMenu(player);
    }
  });
};

const se: readonly entr[] = [
  { key: "admin.world.spawn.preview", action: "preview" },
  { key: "admin.world.spawn.check", action: "check" },
  { key: "admin.world.spawn.repair", action: "repair" },
  { key: "admin.world.spawn.build", action: "build" },
  { key: "admin.world.spawn.point", action: "point" },
];

const osa = async (player: Player): Promise<void> => {
  await sra("ui:admin:spawn", async () => {
    const entries = [...se, btw];
    const body = [...ssl(player), `blueprint: ${spawnBlueprint().length} ячеек, за проход ≤ ${CONFIG.spawn.blocksPerRun}`];
    const form = new ActionFormData().title(t(player, "ui.admin.world.spawn")).body(body.join("\n").slice(0, 1800));
    for (const entry of entries) form.button(t(player, entry.key));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const action = entries[response.selection]?.action;
    if (action === "preview") {
      player.sendMessage(spl().join("\n").slice(0, 1800));
      return;
    }
    if (action === "check") {
      const check = checkSpawnIntegrity(true);
      player.sendMessage(
        t(player, "spawn.status", {
          done: spawnStatus().built,
          total: spawnStatus().total,
          cursor: spawnStatus().cursor,
          mode: t(player, spawnStatus().mode === "repair" ? "spawn.mode.repair" : "spawn.mode.build"),
          state: t(player, spawnStatus().running ? "spawn.state.running" : "spawn.state.idle"),
          missing: check.missing,
        }),
      );
      return;
    }
    if (action === "repair" || action === "build") {
      report(player, startSpawnBuild(player.name, action, { sweep: action === "repair" }));
      return;
    }
    if (action === "point") {
      ssp();
      report(player, { ok: true, key: "common.raw", params: { text: t(player, "spawn.point.set", { x: CONFIG.lobby.x, y: CONFIG.lobby.y, z: CONFIG.lobby.z }) } });
      return;
    }
    await owm(player);
  });
};

const qab: entr = btw;

const MOD_TOGGLES: readonly {
  readonly key: string;
  readonly path:
    | "queueEnabled"
    | "donorTrailsEnabled"
    | "quarryEnabled"
    | "totemsEnabled"
    | "spawnProtectEnabled"
    | "ranksEnabled"
    | "hudBarEnabled"
    | "hudSidebarEnabled";
}[] = [
  { key: "ui.admin.eco.queue", path: "queueEnabled" },
  { key: "ui.admin.eco.trails", path: "donorTrailsEnabled" },
  { key: "admin.world.quarry.toggle", path: "quarryEnabled" },
  { key: "admin.world.totem.toggle", path: "totemsEnabled" },
  { key: "admin.world.protect.toggle", path: "spawnProtectEnabled" },
  { key: "admin.world.ranks.toggle", path: "ranksEnabled" },
  { key: "admin.world.hudbar.toggle", path: "hudBarEnabled" },
  { key: "admin.world.hudsidebar.toggle", path: "hudSidebarEnabled" },
];

const openModToggles = async (player: Player): Promise<void> => {
  await sra("ui:admin:mods", async () => {
    const tunables = getTunables();
    const form = new ModalFormData().title(t(player, "ui.admin.world.mods"));
    for (const toggle of MOD_TOGGLES) form.toggle(t(player, toggle.key), { defaultValue: Boolean(tunables[toggle.path]) });
    form.submitButton(t(player, "ui.confirm"));
    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      busyNote(player, response);
      return;
    }
    const values = response.formValues;
    const appl: string[] = [];
    const rfsd: string[] = [];
    MOD_TOGGLES.forEach((toggle, index) => {
      const raw = values[index];
                  if (raw === undefined) return;
      const next = raw === true || raw === "true";
      if (Boolean(tunables[toggle.path]) === next) return;
      const result = mcp(toggle.path, next ? "true" : "false");
      if (result.ok) appl.push(result.message);
      else rfsd.push(`${toggle.path}: ${result.message}`);
    });
    if (appl.length > 0) {
      for (const line of appl) report(player, { ok: true, key: "common.raw", params: { text: line } });
    } else if (rfsd.length === 0) {
      player.sendMessage(t(player, "admin.world.mods.none"));
    }
    if (rfsd.length > 0) player.sendMessage(t(player, "admin.world.mods.partial", { count: rfsd.length, detail: rfsd.join("; ") }));
  });
};

const oqa = async (player: Player): Promise<void> => {
  await sra("ui:admin:quarry", async () => {
    const rows = lq();
    const entries: entr[] = rows.map((clm) => ({
      key: "admin.quarry.release",
      action: `release:${clm.id}`,
      params: { id: clm.id, owner: clm.ownerName },
    }));
    entries.push(qab);
    const form = new ActionFormData()
      .title(t(player, "ui.admin.world.quarry"))
      .body((rows.length === 0 ? t(player, "admin.quarry.none") : quarryAdminLines().join("\n")).slice(0, 1800));
    for (const entry of entries) form.button(t(player, entry.key, entry.params));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const action = entries[response.selection]?.action;
    if (action?.startsWith("release:")) {
      report(player, rq(player.name, action.slice("release:".length)));
      return;
    }
    await owm(player);
  });
};

const TOTEM_ENTRIES: readonly entr[] = [
  { key: "totem.forge", action: "forge" },
  { key: "totem.how", action: "how" },
];

const cf = async (player: Player, tier: TotemTierId): Promise<void> => {
  const can = canForgeTotem(player, tier);
  if (!can.ok) {
    report(player, can);
    return;
  }
  const form = new ActionFormData().title(t(player, "totem.title")).body(t(player, can.key, can.params).slice(0, 1800));
  for (const entry of CONFIRM_ENTRIES) form.button(t(player, entry.key));
  const response = await form.show(player);
  if (response.canceled || response.selection === undefined) {
    busyNote(player, response);
    return;
  }
  if (CONFIRM_ENTRIES[response.selection]?.action === "yes") report(player, forgeTotem(player, tier));
};

const openTotemPick = async (player: Player): Promise<void> => {
  await sra("ui:totems:pick", async () => {
    const entries: entr[] = totemTiers().map((tier) => ({
      key: "totem.tier.pick",
      action: `forge:${tier.id}`,
      params: { name: t(player, `totem.tier.${tier.id}`), charges: tier.charges, cost: totemTierCost(tier.id).total, symbol: CURRENCY.symbol },
    }));
    entries.push({ key: "common.back", action: "back" });
    const form = new ActionFormData().title(t(player, "totem.forge.pick")).body(tml(player).join("\n").slice(0, 1800));
    for (const entry of entries) form.button(t(player, entry.key, entry.params));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const action = entries[response.selection]?.action ?? "";
    if (action.startsWith("forge:")) {
      await cf(player, action.slice("forge:".length) as TotemTierId);
      return;
    }
    await ot(player);
  });
};

export const ot = async (player: Player): Promise<void> => {
  await sra("ui:totems", async () => {
    const entries = [...TOTEM_ENTRIES, bck];
    const form = new ActionFormData().title(t(player, "totem.title")).body(tml(player).join("\n").slice(0, 1800));
    for (const entry of entries) form.button(t(player, entry.key));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    switch (entries[response.selection]?.action) {
      case "forge":
        await openTotemPick(player);
        return;
      case "how":
        player.sendMessage(thl(player).join("\n").slice(0, 1800));
        return;
      default:
        await openMenu(player);
    }
  });
};

const ota = async (player: Player): Promise<void> => {
  await sra("ui:admin:totems", async () => {
    const rows = totemRows().filter((row) => row.charges > 0);
    const all = totemRows();
    const entries: entr[] = rows.map((row) => ({ key: "totem.revoke", action: `revoke:${row.serial}`, params: { serial: row.serial } }));
    entries.push(btw);
    const form = new ActionFormData()
      .title(t(player, "ui.admin.world.totems"))
      .body((all.length === 0 ? t(player, "totem.admin.none") : tal(player).join("\n")).slice(0, 1800));
    for (const entry of entries) form.button(t(player, entry.key, entry.params));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const action = entries[response.selection]?.action;
    if (action?.startsWith("revoke:")) {
      report(player, revokeTotem(player.name, action.slice("revoke:".length)));
      return;
    }
    await owm(player);
  });
};

const WORLD_ADMIN_ENTRIES: readonly entr[] = [
  { key: "ui.admin.world.quarry", action: "quarry" },
  { key: "ui.admin.world.spawn", action: "spawn" },
  { key: "ui.admin.world.totems", action: "totems" },
  { key: "ui.admin.world.mods", action: "toggles" },
  { key: "ui.menu", action: "back" },
];

export const owm = async (player: Player): Promise<void> => {
  await sra("ui:admin:world", async () => {
    const summ = quarrySummary();
    const status = spawnStatus();
    const body = [
      t(player, "admin.world.quarry.line", {
        claims: summ.claims,
        online: summ.online,
        mined: summ.mined,
        items: summ.items,
        state: summ.enabled ? t(player, "admin.world.on") : t(player, "admin.world.off"),
      }),
      t(player, "admin.world.spawn.line", {
        done: status.built,
        total: status.total,
        mode: t(player, status.mode === "repair" ? "spawn.mode.repair" : "spawn.mode.build"),
        state: t(player, status.running ? "spawn.state.running" : "spawn.state.idle"),
        missing: status.missing,
      }),
      t(player, "admin.world.quarry.shape", { cells: qrrc(), cost: CONFIG.quarry.setupCost, symbol: CURRENCY.symbol, max: CONFIG.quarry.maxClaims }),
      (() => {
        const totems = totemSummary();
        return t(player, "admin.world.totem.line", {
          rows: totems.rows,
          live: totems.live,
          forges: totems.forgesToday,
          saves: totems.savesToday,
          state: totems.enabled ? t(player, "admin.world.on") : t(player, "admin.world.off"),
        });
      })(),
      spawnProtectLine(player),
      ral(player),
      hal(player),
    ].join("\n");
    const form = new ActionFormData().title(t(player, "ui.admin.world")).body(body.slice(0, 1800));
    for (const entry of WORLD_ADMIN_ENTRIES) form.button(t(player, entry.key));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    switch (WORLD_ADMIN_ENTRIES[response.selection]?.action) {
      case "quarry":
        await oqa(player);
        return;
      case "spawn":
        await osa(player);
        return;
      case "totems":
        await ota(player);
        return;
      case "toggles":
        await openModToggles(player);
        return;
      default:
        await openMenu(player);
    }
  });
};
