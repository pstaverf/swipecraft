import { Player } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { conf3 } from "../config";
import { sra } from "../kernel/guard";
import { t } from "../kernel/i18n";
import { mcp } from "../meta/index";
import { curr } from "../meta/config";
import { getTunables } from "../meta/economy";
import {
  cpq,
  cq4,
  cq2,
  cq3,
  findQuarry,
  lq,
  qal,
  qc2,
  ql,
  qi,
  quarryShape,
  quarrySummary,
  rq,
  ttq,
} from "../world/quarry";
import { checkSpawnIntegrity, spawnBlueprint, spl, spawnStatus, startSpawnBuild, ssl, ssp } from "../world/spawnbuild";
import { spl2 } from "../world/spawn";
import { ral } from "../meta/ranks";
import { hal } from "./hud";
import {
  cft,
  ft2,
  revokeTotem,
  tal,
  thl,
  tml,
  totemRows,
  totemSummary,
  totemTierCost,
  totemTiers,
} from "../world/totems";
import type { tti2 } from "../types/domain";
import { om4 } from "./menu";
import { bn, repo } from "./common";
import "../world/messages";

type entr = { readonly key: string; readonly action: string; readonly params?: Record<string, string | number> };

const qoe: readonly entr[] = [
  { key: "quarry.collect", action: "collect" },
  { key: "quarry.go", action: "go" },
  { key: "quarry.close", action: "close" },
  { key: "quarry.how", action: "how" },
];
const qfe: readonly entr[] = [{ key: "quarry.how", action: "how" }];
const se2 = (player: Player): entr => ({
  key: "quarry.start",
  action: "start",
  params: { cost: conf3.quarry.setupCost, symbol: curr.symbol },
});
const be4: entr = { key: "ui.menu", action: "back" };
const btw: entr = { key: "common.back", action: "back" };
const ce: readonly entr[] = [
  { key: "ui.confirm", action: "yes" },
  { key: "common.back", action: "back" },
];

const qb = (player: Player): string => {
  const clai2 = findQuarry(player.id);
  if (clai2) return ql(player).join("\n");
  const shap2 = quarryShape();
  const can = cpq(player);
  const lines = [
    t(player, "quarry.body.none", {
      side: shap2.side,
      depth: shap2.depth,
      cells: qc2(),
      cost: conf3.quarry.setupCost,
      symbol: curr.symbol,
      stacks: conf3.quarry.bufferStacks,
    }),
  ];
  if (can.ok) lines.push(t(player, "quarry.ready", can.params));
  else lines.push(`§c${t(player, can.key, can.params)}`);
  return lines.join("\n");
};

const cl4 = async (player: Player): Promise<void> => {
  const can = cpq(player);
  if (!can.ok) {
    repo(player, { ok: false, key: can.key, params: can.params });
    return;
  }
  const form = new ActionFormData().title(t(player, "quarry.title")).body(t(player, "quarry.ready", can.params).slice(0, 1800));
  for (const entry of ce) form.button(t(player, entry.key));
  const response = await form.show(player);
  if (response.canceled || response.selection === undefined) {
    bn(player, response);
    return;
  }
  if (ce[response.selection]?.action === "yes") repo(player, cq3(player));
};

export const oq = async (player: Player): Promise<void> => {
  await sra("ui:quarry", async () => {
    const clai2 = findQuarry(player.id);
    const entries = [...(clai2 ? qoe : [se2(player), ...qfe]), be4];
    const form = new ActionFormData().title(t(player, "quarry.title")).body(qb(player).slice(0, 1800));
    for (const entry of entries) {
      const params = entry.action === "collect" && clai2 ? { items: qi(clai2) } : entry.params;
      form.button(t(player, entry.key, params));
    }
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    switch (entries[response.selection]?.action) {
      case "collect":
        repo(player, cq2(player));
        return;
      case "go":
        repo(player, ttq(player));
        return;
      case "close":
        repo(player, cq4(player));
        return;
      case "start":
        await cl4(player);
        return;
      case "how":
        player.sendMessage(t(player, "quarry.info", { cost: conf3.quarry.setupCost, symbol: curr.symbol, stacks: conf3.quarry.bufferStacks }));
        return;
      default:
        await om4(player);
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
    const body = [...ssl(player), `blueprint: ${spawnBlueprint().length} ячеек, за проход ≤ ${conf3.spawn.blocksPerRun}`];
    const form = new ActionFormData().title(t(player, "ui.admin.world.spawn")).body(body.join("\n").slice(0, 1800));
    for (const entry of entries) form.button(t(player, entry.key));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const action = entries[response.selection]?.action;
    if (action === "preview") {
      player.sendMessage(spl().join("\n").slice(0, 1800));
      return;
    }
    if (action === "check") {
      const chec = checkSpawnIntegrity(true);
      player.sendMessage(
        t(player, "spawn.status", {
          done: spawnStatus().built,
          total: spawnStatus().total,
          cursor: spawnStatus().cursor,
          mode: t(player, spawnStatus().mode === "repair" ? "spawn.mode.repair" : "spawn.mode.build"),
          state: t(player, spawnStatus().running ? "spawn.state.running" : "spawn.state.idle"),
          missing: chec.missing,
        }),
      );
      return;
    }
    if (action === "repair" || action === "build") {
      repo(player, startSpawnBuild(player.name, action, { sweep: action === "repair" }));
      return;
    }
    if (action === "point") {
      ssp();
      repo(player, { ok: true, key: "common.raw", params: { text: t(player, "spawn.point.set", { x: conf3.lobby.x, y: conf3.lobby.y, z: conf3.lobby.z }) } });
      return;
    }
    await owm(player);
  });
};

const qab: entr = btw;

const mt: readonly {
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

const omt = async (player: Player): Promise<void> => {
  await sra("ui:admin:mods", async () => {
    const tunables = getTunables();
    const form = new ModalFormData().title(t(player, "ui.admin.world.mods"));
    for (const toggle of mt) form.toggle(t(player, toggle.key), { defaultValue: Boolean(tunables[toggle.path]) });
    form.submitButton(t(player, "ui.confirm"));
    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      bn(player, response);
      return;
    }
    const values = response.formValues;
    const appl: string[] = [];
    const refu2: string[] = [];
    mt.forEach((toggle, index) => {
      const raw = values[index];
                  if (raw === undefined) return;
      const next = raw === true || raw === "true";
      if (Boolean(tunables[toggle.path]) === next) return;
      const result = mcp(toggle.path, next ? "true" : "false");
      if (result.ok) appl.push(result.message);
      else refu2.push(`${toggle.path}: ${result.message}`);
    });
    if (appl.length > 0) {
      for (const line of appl) repo(player, { ok: true, key: "common.raw", params: { text: line } });
    } else if (refu2.length === 0) {
      player.sendMessage(t(player, "admin.world.mods.none"));
    }
    if (refu2.length > 0) player.sendMessage(t(player, "admin.world.mods.partial", { count: refu2.length, detail: refu2.join("; ") }));
  });
};

const oqa = async (player: Player): Promise<void> => {
  await sra("ui:admin:quarry", async () => {
    const rows = lq();
    const entries: entr[] = rows.map((clai2) => ({
      key: "admin.quarry.release",
      action: `release:${clai2.id}`,
      params: { id: clai2.id, owner: clai2.ownerName },
    }));
    entries.push(qab);
    const form = new ActionFormData()
      .title(t(player, "ui.admin.world.quarry"))
      .body((rows.length === 0 ? t(player, "admin.quarry.none") : qal().join("\n")).slice(0, 1800));
    for (const entry of entries) form.button(t(player, entry.key, entry.params));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const action = entries[response.selection]?.action;
    if (action?.startsWith("release:")) {
      repo(player, rq(player.name, action.slice("release:".length)));
      return;
    }
    await owm(player);
  });
};

const te: readonly entr[] = [
  { key: "totem.forge", action: "forge" },
  { key: "totem.how", action: "how" },
];

const cf = async (player: Player, tier: tti2): Promise<void> => {
  const can = cft(player, tier);
  if (!can.ok) {
    repo(player, can);
    return;
  }
  const form = new ActionFormData().title(t(player, "totem.title")).body(t(player, can.key, can.params).slice(0, 1800));
  for (const entry of ce) form.button(t(player, entry.key));
  const response = await form.show(player);
  if (response.canceled || response.selection === undefined) {
    bn(player, response);
    return;
  }
  if (ce[response.selection]?.action === "yes") repo(player, ft2(player, tier));
};

const otp = async (player: Player): Promise<void> => {
  await sra("ui:totems:pick", async () => {
    const entries: entr[] = totemTiers().map((tier) => ({
      key: "totem.tier.pick",
      action: `forge:${tier.id}`,
      params: { name: t(player, `totem.tier.${tier.id}`), charges: tier.charges, cost: totemTierCost(tier.id).total, symbol: curr.symbol },
    }));
    entries.push({ key: "common.back", action: "back" });
    const form = new ActionFormData().title(t(player, "totem.forge.pick")).body(tml(player).join("\n").slice(0, 1800));
    for (const entry of entries) form.button(t(player, entry.key, entry.params));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const action = entries[response.selection]?.action ?? "";
    if (action.startsWith("forge:")) {
      await cf(player, action.slice("forge:".length) as tti2);
      return;
    }
    await ot(player);
  });
};

export const ot = async (player: Player): Promise<void> => {
  await sra("ui:totems", async () => {
    const entries = [...te, be4];
    const form = new ActionFormData().title(t(player, "totem.title")).body(tml(player).join("\n").slice(0, 1800));
    for (const entry of entries) form.button(t(player, entry.key));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    switch (entries[response.selection]?.action) {
      case "forge":
        await otp(player);
        return;
      case "how":
        player.sendMessage(thl(player).join("\n").slice(0, 1800));
        return;
      default:
        await om4(player);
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
      bn(player, response);
      return;
    }
    const action = entries[response.selection]?.action;
    if (action?.startsWith("revoke:")) {
      repo(player, revokeTotem(player.name, action.slice("revoke:".length)));
      return;
    }
    await owm(player);
  });
};

const wae: readonly entr[] = [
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
      t(player, "admin.world.quarry.shape", { cells: qc2(), cost: conf3.quarry.setupCost, symbol: curr.symbol, max: conf3.quarry.maxClaims }),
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
      spl2(player),
      ral(player),
      hal(player),
    ].join("\n");
    const form = new ActionFormData().title(t(player, "ui.admin.world")).body(body.slice(0, 1800));
    for (const entry of wae) form.button(t(player, entry.key));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    switch (wae[response.selection]?.action) {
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
        await omt(player);
        return;
      default:
        await om4(player);
    }
  });
};
