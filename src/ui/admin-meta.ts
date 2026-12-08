import { Player } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { sra } from "../kernel/guard";
import { t } from "../kernel/i18n";
import { curr } from "../meta/config";
import { sendPaged, bn, li, no, op, repo } from "./common";
import {
  mal2,
  mcl,
  mcp,
  mf,
  mrc,
  msl,
  mtl,
} from "../meta/index";
import { ar, bala, burn, es6, getTunables, lb2, mint } from "../meta/economy";
import { fd3, pc4, sr2, wi, ccs, fc6, sm4 } from "../meta/clans";
import { mr2, msb, ms3 } from "../meta/market";
import { csl } from "../meta/cases";
import { dr3, qr, ra2 } from "../meta/donations";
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
      bn(player, response);
      return;
    }
    const values = response.formValues;
    const path = ep[li(ep, values[0])];
    if (!path) {
      player.sendMessage(t(player, "ui.errInput"));
      return;
    }
    repo(player, text(mcp(path, String(values[1] ?? "")).message));
    repo(player, text(mcp("queueEnabled", values[2] ? "true" : "false").message));
    repo(player, text(mcp("donorTrailsEnabled", values[3] ? "true" : "false").message));
            if (values[4] !== undefined) repo(player, text(mcp("quarryEnabled", values[4] ? "true" : "false").message));
    if (values[5] !== undefined) repo(player, text(mcp("totemsEnabled", values[5] ? "true" : "false").message));
    player.sendMessage(es6().slice(0, 4).join("\n"));
  });
};

const omb = async (player: Player): Promise<void> => {
  await sra("ui:admin:eco:mint", async () => {
    const cand2 = op();
    if (cand2.length === 0) {
      player.sendMessage(t(player, "ui.err.noPlayer"));
      return;
    }
    const form = new ModalFormData()
      .title(t(player, "ui.admin.eco.mint"))
      .dropdown(t(player, "ui.pick.player"), cand2.map((row) => row.name), { defaultValueIndex: 0 })
      .toggle(t(player, "ui.admin.eco.mintMode"), { defaultValue: true })
      .textField(`${t(player, "ui.amount")} ${curr.symbol}`, "1000", { defaultValue: "1000" })
      .textField(t(player, "ui.note"), "manual", { defaultValue: "manual" })
      .submitButton(t(player, "ui.confirm"));

    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      bn(player, response);
      return;
    }
    const values = response.formValues;
    const target = cand2.find((row) => row.name === String(values[0] ?? ""));
    const amount = no(values[2], 0);
    const note = String(values[3] ?? "manual").slice(0, 60);
    if (!target || amount <= 0) {
      player.sendMessage(t(player, "ui.errInput"));
      return;
    }
    const result = values[1] ? mint(target, amount, `admin:${note}`) : burn(target, amount, `admin:${note}`);
    repo(player, result);
    player.sendMessage(
      t(player, "eco.wallet.balance", { coins: bala(target), locked: lb2(target), symbol: curr.symbol }),
    );
  });
};

const oea = async (player: Player): Promise<void> => {
  await sra("ui:admin:eco", async () => {
    const acti = ["params", "mint", "tx", "accounts", "reset", "back"];
    const form = new ActionFormData()
      .title(t(player, "ui.admin.eco"))
      .body([...es6(), ...ar().slice(0, 6)].join("\n").slice(0, 1800))
      .button(t(player, "ui.admin.eco.params"))
      .button(t(player, "ui.admin.eco.mint"))
      .button(t(player, "ui.admin.eco.tx"))
      .button(t(player, "ui.admin.accounts"))
      .button(t(player, "ui.admin.eco.reset"))
      .button(t(player, "ui.admin.meta"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    switch (acti[response.selection]) {
      case "params":
        await oep(player);
        return;
      case "mint":
        await omb(player);
        return;
      case "tx":
        sendPaged(player, mtl(15));
        return;
      case "accounts":
        sendPaged(player, ar());
        return;
      case "reset":
        repo(player, text(mrc()));
        return;
      default:
        await oma3(player);
    }
  });
};

const oca2 = async (player: Player): Promise<void> => {
  await sra("ui:admin:clans", async () => {
    const rows = wi().slice(0, 12);
    const acti = rows.map((row) => row.id);
    const form = new ActionFormData()
      .title(t(player, "ui.admin.clans"))
      .body(
        [
          ...sr2(),
          `кэш: ${ccs().docs}/${ccs().dirty}`,
          ...rows.map((row) => `${row.name} · ${row.members} · ${row.score} · ${row.bank} ${curr.symbol} · ${row.wars}`),
        ]
          .join("\n")
          .slice(0, 1800),
      );
    for (const row of rows) form.button(`${t(player, "ui.admin.forceDisband")} · ${row.name}`);
    acti.push("prune");
    form.button(t(player, "ui.admin.clans.prune"));
    acti.push("sync");
    form.button(t(player, "ui.admin.clans.sync"));
    acti.push("flush");
    form.button(t(player, "ui.admin.clans.flush"));
    acti.push("back");
    form.button(t(player, "ui.admin.meta"));

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const action = acti[response.selection];
    if (!action) return;
    if (action === "prune") {
      repo(player, text(`${t(player, "ui.admin.clans.prune")}: ${pc4()}`));
      return;
    }
    if (action === "sync") {
      repo(player, text(`${t(player, "ui.admin.clans.sync")}: ${sm4()}`));
      return;
    }
    if (action === "flush") {
      mf();
      repo(player, text(`${t(player, "ui.admin.clans.flush")}: ${fc6()}`));
      return;
    }
    await cd2(player, action);
  });
};

const cd2 = async (player: Player, clanId: string): Promise<void> => {
  const acti = ["yes", "no"];
  const form = new ActionFormData()
    .title(t(player, "ui.admin.forceDisband"))
    .body(`${clanId}\n${t(player, "ui.clan.disband.warn")}`)
    .button(t(player, "common.yes"))
    .button(t(player, "common.no"));
  const response = await form.show(player);
  if (response.canceled || response.selection === undefined) {
    bn(player, response);
    return;
  }
  if (acti[response.selection] === "yes") repo(player, fd3(player.name, clanId));
};

const oma2 = async (player: Player): Promise<void> => {
  await sra("ui:admin:market", async () => {
    const rows = mal(10);
    const acti = rows.map((row) => row.id);
    const form = new ActionFormData()
      .title(t(player, "ui.admin.market"))
      .body(
        [...ms3(), `байт: ${msb()}`, ...rows.map((row) => `${row.id} · ${row.item.typeId.replace("minecraft:", "")} x${row.item.amount} · ${row.price} · ${row.sellerName}`)].join("\n").slice(0, 1800),
      );
    for (const row of rows) form.button(`${t(player, "ui.admin.market.remove")} · ${row.item.typeId.replace("minecraft:", "")} x${row.item.amount}`);
    acti.push("back");
    form.button(t(player, "ui.admin.meta"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const action = acti[response.selection];
    if (!action || action === "back") {
      await oma3(player);
      return;
    }
    repo(player, text(mr2(player.name, action) ? t(player, "mkt.cancelled", { id: action, item: "", amount: 0, price: 0 }) : t(player, "mkt.notFound")));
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
      bn(player, response);
      return;
    }
    await oma3(player);
  });
};

const oqa2 = async (player: Player): Promise<void> => {
  await sra("ui:admin:queue", async () => {
    const acti = ["release", "don", "back"];
    const form = new ActionFormData()
      .title(t(player, "ui.admin.queue"))
      .body([...qr(), ...dr3()].join("\n").slice(0, 1800))
      .button(t(player, "ui.admin.queue.release"))
      .button(t(player, "ui.admin.don"))
      .button(t(player, "ui.admin.meta"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    switch (acti[response.selection]) {
      case "release":
        player.sendMessage(t(player, "ui.admin.queue.released", { count: ra2() }));
        return;
      case "don":
        await oda(player);
        return;
      default:
        await oma3(player);
    }
  });
};

const mae: readonly { readonly key: string; readonly action: string }[] = [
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

export const oma3 = async (player: Player): Promise<void> => {
  await sra("ui:admin:meta", async () => {
    const form = new ActionFormData().title(t(player, "ui.admin.meta")).body(mal2().join("\n").slice(0, 1800));
    for (const entry of mae) form.button(t(player, entry.key));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    switch (mae[response.selection]?.action) {
      case "status":
        sendPaged(player, msl());
        return;
      case "eco":
        await oea(player);
        return;
      case "clans":
        await oca2(player);
        return;
      case "market":
        await oma2(player);
        return;
      case "cases":
        await oca(player);
        return;
      case "don":
        await oda(player);
        return;
      case "queue":
        await oqa2(player);
        return;
      case "world":
        await owm(player);
        return;
      default:
        await oap(player);
    }
  });
};
