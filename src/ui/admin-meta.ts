import { Player } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { sra } from "../kernel/guard";
import { t } from "../kernel/i18n";
import { CURRENCY } from "../meta/config";
import { sendPaged, busyNote, labelIndex, no, op, report } from "./common";
import {
  mtdm,
  mcl,
  mcp,
  mf,
  mrc,
  msl,
  mtl,
} from "../meta/index";
import { ar, bala, burn, ecoSummary, getTunables, lock, mint } from "../meta/economy";
import { forc, prun, stor, wi, ccs, fc4, sync } from "../meta/clans";
import { mrkt, msb, ms3 } from "../meta/market";
import { csl } from "../meta/cases";
import { dono, queueReport, releaseAll } from "../meta/donations";
import { oda } from "./donations";
import { owm } from "./world";
import { oap } from "./admin";
import { mal } from "./market";

const ep = [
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

const text = (value: string): { ok: boolean; key: string; params: Record<string, string> } => ({
  ok: true,
  key: "common.raw",
  params: { text: value },
});

const oep = async (player: Player): Promise<void> => {
  await sra("ui:admin:eco:params", async () => {
    const tunables = getTunables();
    const form = new ModalFormData()
      .title(t(player, "ui.admin.eco.params"))
      .dropdown(t(player, "ui.admin.eco.param"), ep, { defaultValueIndex: 0 })
      .textField(t(player, "ui.value"), "5", { defaultValue: String(tunables.transferFeePercent) })
      .toggle(t(player, "ui.admin.eco.queue"), { defaultValue: tunables.queueEnabled })
      .toggle(t(player, "ui.admin.eco.trails"), { defaultValue: tunables.donorTrailsEnabled })
      .toggle(t(player, "admin.world.quarry.toggle"), { defaultValue: tunables.quarryEnabled })
      .toggle(t(player, "admin.world.totem.toggle"), { defaultValue: tunables.totemsEnabled })
      .submitButton(t(player, "ui.confirm"));

    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      busyNote(player, response);
      return;
    }
    const values = response.formValues;
    const path = ep[labelIndex(ep, values[0])];
    if (!path) {
      player.sendMessage(t(player, "ui.errInput"));
      return;
    }
    report(player, text(mcp(path, String(values[1] ?? "")).message));
    report(player, text(mcp("queueEnabled", values[2] ? "true" : "false").message));
    report(player, text(mcp("donorTrailsEnabled", values[3] ? "true" : "false").message));
            if (values[4] !== undefined) report(player, text(mcp("quarryEnabled", values[4] ? "true" : "false").message));
    if (values[5] !== undefined) report(player, text(mcp("totemsEnabled", values[5] ? "true" : "false").message));
    player.sendMessage(ecoSummary().slice(0, 4).join("\n"));
  });
};

const openMintBurn = async (player: Player): Promise<void> => {
  await sra("ui:admin:eco:mint", async () => {
    const cand = op();
    if (cand.length === 0) {
      player.sendMessage(t(player, "ui.err.noPlayer"));
      return;
    }
    const form = new ModalFormData()
      .title(t(player, "ui.admin.eco.mint"))
      .dropdown(t(player, "ui.pick.player"), cand.map((row) => row.name), { defaultValueIndex: 0 })
      .toggle(t(player, "ui.admin.eco.mintMode"), { defaultValue: true })
      .textField(`${t(player, "ui.amount")} ${CURRENCY.symbol}`, "1000", { defaultValue: "1000" })
      .textField(t(player, "ui.note"), "manual", { defaultValue: "manual" })
      .submitButton(t(player, "ui.confirm"));

    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      busyNote(player, response);
      return;
    }
    const values = response.formValues;
    const target = cand.find((row) => row.name === String(values[0] ?? ""));
    const amount = no(values[2], 0);
    const note = String(values[3] ?? "manual").slice(0, 60);
    if (!target || amount <= 0) {
      player.sendMessage(t(player, "ui.errInput"));
      return;
    }
    const result = values[1] ? mint(target, amount, `admin:${note}`) : burn(target, amount, `admin:${note}`);
    report(player, result);
    player.sendMessage(
      t(player, "eco.wallet.balance", { coins: bala(target), locked: lock(target), symbol: CURRENCY.symbol }),
    );
  });
};

const oea = async (player: Player): Promise<void> => {
  await sra("ui:admin:eco", async () => {
    const actions = ["params", "mint", "tx", "accounts", "reset", "back"];
    const form = new ActionFormData()
      .title(t(player, "ui.admin.eco"))
      .body([...ecoSummary(), ...ar().slice(0, 6)].join("\n").slice(0, 1800))
      .button(t(player, "ui.admin.eco.params"))
      .button(t(player, "ui.admin.eco.mint"))
      .button(t(player, "ui.admin.eco.tx"))
      .button(t(player, "ui.admin.accounts"))
      .button(t(player, "ui.admin.eco.reset"))
      .button(t(player, "ui.admin.meta"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    switch (actions[response.selection]) {
      case "params":
        await oep(player);
        return;
      case "mint":
        await openMintBurn(player);
        return;
      case "tx":
        sendPaged(player, mtl(15));
        return;
      case "accounts":
        sendPaged(player, ar());
        return;
      case "reset":
        report(player, text(mrc()));
        return;
      default:
        await pnmt(player);
    }
  });
};

const pncl = async (player: Player): Promise<void> => {
  await sra("ui:admin:clans", async () => {
    const rows = wi().slice(0, 12);
    const actions = rows.map((row) => row.id);
    const form = new ActionFormData()
      .title(t(player, "ui.admin.clans"))
      .body(
        [
          ...stor(),
          `кэш: ${ccs().docs}/${ccs().dirty}`,
          ...rows.map((row) => `${row.name} · ${row.members} · ${row.score} · ${row.bank} ${CURRENCY.symbol} · ${row.wars}`),
        ]
          .join("\n")
          .slice(0, 1800),
      );
    for (const row of rows) form.button(`${t(player, "ui.admin.forceDisband")} · ${row.name}`);
    actions.push("prune");
    form.button(t(player, "ui.admin.clans.prune"));
    actions.push("sync");
    form.button(t(player, "ui.admin.clans.sync"));
    actions.push("flush");
    form.button(t(player, "ui.admin.clans.flush"));
    actions.push("back");
    form.button(t(player, "ui.admin.meta"));

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const action = actions[response.selection];
    if (!action) return;
    if (action === "prune") {
      report(player, text(`${t(player, "ui.admin.clans.prune")}: ${prun()}`));
      return;
    }
    if (action === "sync") {
      report(player, text(`${t(player, "ui.admin.clans.sync")}: ${sync()}`));
      return;
    }
    if (action === "flush") {
      mf();
      report(player, text(`${t(player, "ui.admin.clans.flush")}: ${fc4()}`));
      return;
    }
    await conf(player, action);
  });
};

const conf = async (player: Player, clanId: string): Promise<void> => {
  const actions = ["yes", "no"];
  const form = new ActionFormData()
    .title(t(player, "ui.admin.forceDisband"))
    .body(`${clanId}\n${t(player, "ui.clan.disband.warn")}`)
    .button(t(player, "common.yes"))
    .button(t(player, "common.no"));
  const response = await form.show(player);
  if (response.canceled || response.selection === undefined) {
    busyNote(player, response);
    return;
  }
  if (actions[response.selection] === "yes") report(player, forc(player.name, clanId));
};

const pnmr = async (player: Player): Promise<void> => {
  await sra("ui:admin:market", async () => {
    const rows = mal(10);
    const actions = rows.map((row) => row.id);
    const form = new ActionFormData()
      .title(t(player, "ui.admin.market"))
      .body(
        [...ms3(), `байт: ${msb()}`, ...rows.map((row) => `${row.id} · ${row.item.typeId.replace("minecraft:", "")} x${row.item.amount} · ${row.price} · ${row.sellerName}`)].join("\n").slice(0, 1800),
      );
    for (const row of rows) form.button(`${t(player, "ui.admin.market.remove")} · ${row.item.typeId.replace("minecraft:", "")} x${row.item.amount}`);
    actions.push("back");
    form.button(t(player, "ui.admin.meta"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const action = actions[response.selection];
    if (!action || action === "back") {
      await pnmt(player);
      return;
    }
    report(player, text(mrkt(player.name, action) ? t(player, "mkt.cancelled", { id: action, item: "", amount: 0, price: 0 }) : t(player, "mkt.notFound")));
  });
};

const oca = async (player: Player): Promise<void> => {
  await sra("ui:admin:cases", async () => {
    const form = new ActionFormData()
      .title(t(player, "ui.admin.cases"))
      .body([...csl(), ...mcl(10)].join("\n").slice(0, 1800))
      .button(t(player, "ui.admin.meta"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    await pnmt(player);
  });
};

const pnqd = async (player: Player): Promise<void> => {
  await sra("ui:admin:queue", async () => {
    const actions = ["release", "don", "back"];
    const form = new ActionFormData()
      .title(t(player, "ui.admin.queue"))
      .body([...queueReport(), ...dono()].join("\n").slice(0, 1800))
      .button(t(player, "ui.admin.queue.release"))
      .button(t(player, "ui.admin.don"))
      .button(t(player, "ui.admin.meta"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    switch (actions[response.selection]) {
      case "release":
        player.sendMessage(t(player, "ui.admin.queue.released", { count: releaseAll() }));
        return;
      case "don":
        await oda(player);
        return;
      default:
        await pnmt(player);
    }
  });
};

const META_ADMIN_ENTRIES: readonly { readonly key: string; readonly action: string }[] = [
  { key: "admin.meta.status", action: "status" },
  { key: "ui.admin.eco", action: "eco" },
  { key: "ui.admin.clans", action: "clans" },
  { key: "ui.admin.market", action: "market" },
  { key: "ui.admin.cases", action: "cases" },
  { key: "ui.admin.don", action: "don" },
  { key: "ui.admin.queue", action: "queue" },
  { key: "ui.admin.world", action: "world" },
  { key: "ui.menu", action: "back" },
];

export const pnmt = async (player: Player): Promise<void> => {
  await sra("ui:admin:meta", async () => {
    const form = new ActionFormData().title(t(player, "ui.admin.meta")).body(mtdm().join("\n").slice(0, 1800));
    for (const entry of META_ADMIN_ENTRIES) form.button(t(player, entry.key));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    switch (META_ADMIN_ENTRIES[response.selection]?.action) {
      case "status":
        sendPaged(player, msl());
        return;
      case "eco":
        await oea(player);
        return;
      case "clans":
        await pncl(player);
        return;
      case "market":
        await pnmr(player);
        return;
      case "cases":
        await oca(player);
        return;
      case "don":
        await oda(player);
        return;
      case "queue":
        await pnqd(player);
        return;
      case "world":
        await owm(player);
        return;
      default:
        await oap(player);
    }
  });
};
