import { Player } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { sra } from "../kernel/guard";
import { t } from "../kernel/i18n";
import { DONATIONS } from "../meta/config";
import { metaOf as metaOfRef } from "../meta/economy";
import type { dt2 } from "../types/domain";
import { sendPaged, busyNote, labelIndex, no, op, report } from "./common";
import {
  applyTier,
  cata,
  clearDispute,
  deci,
  disputeLines,
  ddl,
  dono,
  dnrt,
  glln,
  glst,
  gl,
  markDispute,
  pnrq,
  queueReport,
  releaseAll,
  requ,
  revokeTier,
  setGoal,
  submitRequest,
  ti,
  tierOf,
} from "../meta/donations";
import { cc, csmt, grantCosmetic, purchaseHistory, rece } from "../meta/cosmetics";
import { rr, resetBinding, topr } from "../meta/referrals";
import { pnmt } from "./admin-meta";
import { openMenu } from "./menu";

const idt = (value: string | undefined): value is dt2 =>
  value !== undefined && (dnrt() as string[]).includes(value);

const text = (value: string): { ok: boolean; key: string; params: Record<string, string> } => ({
  ok: true,
  key: "common.raw",
  params: { text: value },
});

const oa = async (player: Player, tier: dt2): Promise<void> => {
  await sra("ui:donate:apply", async () => {
    const info = ti(tier);
    const form = new ModalFormData()
      .title(`${t(player, "ui.donate.apply")} · ${info.price} ${DONATIONS.currency}`)
      .textField(`${t(player, "ui.donate.days")} · ${DONATIONS.minDays}…${DONATIONS.maxDays}`, String(info.days), {
        defaultValue: String(info.days),
      })
      .textField(t(player, "ui.note"), "Discord / ID", { defaultValue: "" })
      .submitButton(t(player, "ui.confirm"));

    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      busyNote(player, response);
      return;
    }
    const days = Math.min(DONATIONS.maxDays, Math.max(DONATIONS.minDays, no(response.formValues[0], info.days)));
    player.sendMessage(submitRequest(player, tier, days, String(response.formValues[1] ?? "").slice(0, 90)));
  });
};

export const od = async (player: Player): Promise<void> => {
  await sra("ui:donate", async () => {
    const tiers = dnrt().filter((row) => row !== "none");
    const actions = [...tiers, "log", "history", "menu"];
    const myre = pnrq().filter((row) => row.playerId === player.id);
    const form = new ActionFormData()
      .title(t(player, "ui.donate"))
      .body([...cata(player), `${t(player, "ui.donate.my")}: ${myre.length}`].join("\n").slice(0, 1800));
    for (const tier of tiers) {
      const info = ti(tier);
      form.button(`${tier} · ${info.price} ${DONATIONS.currency} · ${info.days} ${t(player, "ui.days")}`);
    }
    form.button(t(player, "ui.donate.log"));
    form.button(t(player, "cos.history.button"));
    form.button(t(player, "ui.menu"));

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const action = actions[response.selection];
    if (action === "log") {
      const lines = myre.map((row) => `#${row.id} · ${row.tier} · ${row.days} ${t(player, "ui.days")} · ${row.status}`);
      if (lines.length === 0) lines.push(t(player, "ui.pick.none"));
      lines.push(t(player, "don.you", { tier: tierOf(player), days: ddl(player), rolls: csmt(player).rolls }));
      sendPaged(player, lines);
      return;
    }
    if (action === "history") {
      player.sendMessage([...purchaseHistory(player), ...glln(player)].join("\n").slice(0, 900));
      return;
    }
    if (action === "menu" || action === undefined) {
      await openMenu(player);
      return;
    }
    if (idt(action)) await oa(player, action);
  });
};

const odd = async (player: Player, rqst: string): Promise<void> => {
  await sra("ui:don:decision", async () => {
    const actions = ["approve", "decline", "back"];
    const form = new ActionFormData()
      .title(`#${rqst}`)
      .body(requ().join("\n").slice(0, 1200))
      .button(t(player, "ui.admin.don.approve"))
      .button(t(player, "ui.admin.don.decline"))
      .button(t(player, "ui.admin.don"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const action = actions[response.selection];
    if (action === "back") {
      await odr(player);
      return;
    }
    player.sendMessage(deci(player.name, rqst, action === "approve"));
  });
};

export const odr = async (player: Player): Promise<void> => {
  await sra("ui:don:requests", async () => {
    const open = pnrq();
    const actions: string[] = [];
    const form = new ActionFormData().title(t(player, "ui.admin.don")).body(requ().join("\n").slice(0, 1800));
    for (const row of open) {
      form.button(`${t(player, "ui.admin.don.approve")}/${t(player, "ui.admin.don.decline")} · #${row.id} ${row.player} · ${row.tier}`);
      actions.push(row.id);
    }
    form.button(t(player, "ui.admin.don.log"));
    actions.push("log");
    form.button(t(player, "ui.admin.don"));
    actions.push("back");

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const action = actions[response.selection];
    if (action === "log") {
      sendPaged(player, gl(20));
      return;
    }
    if (action === "back" || action === undefined) {
      await oda(player);
      return;
    }
    await odd(player, action);
  });
};

const pckr = async (player: Player): Promise<Player | undefined> => {
  const cand = op().filter((row) => tierOf(row) !== "none");
  if (cand.length === 0) {
    player.sendMessage(t(player, "ui.pick.none"));
    return undefined;
  }
  const form = new ActionFormData().title(t(player, "ui.admin.don.revoke"));
  for (const row of cand) form.button(`${row.name} · ${tierOf(row)}`);
  const response = await form.show(player);
  if (response.canceled || response.selection === undefined) {
    busyNote(player, response);
    return undefined;
  }
  return cand[response.selection];
};

const odg = async (player: Player): Promise<void> => {
  await sra("ui:don:grant", async () => {
    const cand = op();
    const tiers = dnrt();
    if (cand.length === 0) {
      player.sendMessage(t(player, "ui.err.noPlayer"));
      return;
    }
    const form = new ModalFormData()
      .title(t(player, "ui.admin.don.grant"))
      .dropdown(t(player, "ui.pick.player"), cand.map((row) => row.name), { defaultValueIndex: 0 })
      .dropdown(t(player, "ui.donate.tier"), tiers, { defaultValueIndex: 1 })
      .textField(`${t(player, "ui.donate.days")} · ${DONATIONS.minDays}…${DONATIONS.maxDays}`, String(ti("bronze").days), {
        defaultValue: String(ti("bronze").days),
      })
      .textField(t(player, "ui.note"), "manual", { defaultValue: "manual" })
      .submitButton(t(player, "ui.confirm"));

    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      busyNote(player, response);
      return;
    }
    const values = response.formValues;
    const target = cand.find((row) => row.name === String(values[0] ?? ""));
    const chos = tiers[labelIndex(tiers as unknown as string[], values[1])];
    if (!target || chos === undefined) {
      player.sendMessage(t(player, "ui.errInput"));
      return;
    }
    const days = no(values[2], ti(chos).days);
    const note = String(values[3] ?? "").slice(0, 90);
    report(player, text(applyTier(player.name, target.id, target.name, chos, days, note)));
  });
};

type daa = "requests" | "grant" | "revoke" | "log" | "queue" | "release" | "goal" | "dispute" | "cosmetic" | "referrals" | "resetBind" | "metaAdmin";
type dae = { readonly key: string; readonly action: daa; readonly counter?: () => number };

const DON_ADMIN_ENTRIES: readonly dae[] = [
  { key: "ui.admin.don", action: "requests", counter: () => pnrq().length },
  { key: "ui.admin.don.grant", action: "grant" },
  { key: "ui.admin.don.revoke", action: "revoke" },
  { key: "ui.admin.don.log", action: "log" },
  { key: "ui.admin.queue", action: "queue" },
  { key: "ui.admin.queue.release", action: "release" },
  { key: "cos.goal.button", action: "goal" },
  { key: "cos.dispute.button", action: "dispute" },
  { key: "cos.grant.button", action: "cosmetic" },
  { key: "cos.log.button", action: "referrals" },
  { key: "ui.admin.don.resetBind", action: "resetBind" },
  { key: "ui.admin.meta", action: "metaAdmin" },
];

export const oda = async (player: Player): Promise<void> => {
  await sra("ui:don:admin", async () => {
    const form = new ActionFormData()
      .title(t(player, "ui.admin.don"))
      .body([...dono(), ...queueReport()].join("\n").slice(0, 1800));
    for (const entry of DON_ADMIN_ENTRIES) {
      const label = t(player, entry.key);
      form.button(entry.counter ? `${label} · ${entry.counter()}` : label);
    }
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    switch (DON_ADMIN_ENTRIES[response.selection]?.action) {
      case "requests":
        await odr(player);
        return;
      case "grant":
        await odg(player);
        return;
      case "revoke": {
        const target = await pckr(player);
        if (target) report(player, text(revokeTier(player.name, target)));
        return;
      }
      case "log":
        sendPaged(player, gl(24));
        return;
      case "queue":
        sendPaged(player, [...queueReport(), ...dono()]);
        return;
      case "release":
        player.sendMessage(t(player, "ui.admin.queue.released", { count: releaseAll() }));
        return;
      case "goal":
        await odg2(player);
        return;
      case "dispute":
        await pndn(player);
        return;
      case "cosmetic":
        await ocg(player);
        return;
      case "referrals":
        player.sendMessage([...rr(), ...topr()].join("\n").slice(0, 1500));
        return;
      case "resetBind":
        await orr(player);
        return;
      default:
        await pnmt(player);
        return;
    }
  });
};

const odg2 = async (player: Player): Promise<void> => {
  await sra("ui:don:goal", async () => {
    const actions = ["set", "close", "back"];
    const state = glst();
    const form = new ActionFormData()
      .title(t(player, "cos.goal.button"))
      .body([...glln(player), `поднято: ${state.raised} ${DONATIONS.currency}`, `чеков: ${rece()}`].join("\n"))
      .button(t(player, "cos.goal.set"))
      .button(t(player, "cos.goal.close"))
      .button(t(player, "common.back"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const action = actions[response.selection];
    if (action === "close") {
      player.sendMessage(setGoal(player.name, "", 0, 0));
      return;
    }
    if (action === "back") {
      await oda(player);
      return;
    }
    const moda = new ModalFormData()
      .title(t(player, "cos.goal.set"))
      .textField(t(player, "cos.goal.label"), "Хостинг на месяц", { defaultValue: "" })
      .textField(t(player, "cos.goal.target"), "3000", { defaultValue: "3000" })
      .textField(t(player, "cos.goal.days"), "30", { defaultValue: "30" })
      .submitButton(t(player, "ui.confirm"));
    const filled = await moda.show(player);
    if (filled.canceled || !filled.formValues) {
      busyNote(player, filled);
      return;
    }
    const values = filled.formValues as unknown[];
    const label = String(values[0] ?? "").slice(0, 60);
    const target = no(values[1], 0);
    const days = no(values[2], 30);
    player.sendMessage(setGoal(player.name, label, target, days));
  });
};

const pndn = async (player: Player): Promise<void> => {
  await sra("ui:don:dispute", async () => {
    const cand = op();
    if (cand.length === 0) {
      player.sendMessage(t(player, "ui.pick.none"));
      return;
    }
    const form = new ActionFormData()
      .title(t(player, "cos.dispute.button"))
      .body(disputeLines().join("\n").slice(0, 1200));
    for (const row of cand) form.button(`${row.name} · ${tierOf(row)}`);
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const target = cand[response.selection];
    if (!target) return;
    const moda = new ModalFormData()
      .title(`${t(player, "cos.dispute.button")}: ${target.name}`)
      .textField(t(player, "cos.dispute.reason"), "chargeback / ID платежа", { defaultValue: "" })
      .toggle(t(player, "cos.dispute.clear"), { defaultValue: false })
      .submitButton(t(player, "ui.confirm"));
    const filled = await moda.show(player);
    if (filled.canceled || !filled.formValues) {
      busyNote(player, filled);
      return;
    }
    const values = filled.formValues as unknown[];
    const reason = String(values[0] ?? "").slice(0, 80);
    const clear = values[1] === true;
    player.sendMessage(clear ? clearDispute(player.name, target) : markDispute(player.name, target, reason));
  });
};

const ocg = async (player: Player): Promise<void> => {
  await sra("ui:don:cosmetic", async () => {
    const cand = op();
    if (cand.length === 0) {
      player.sendMessage(t(player, "ui.pick.none"));
      return;
    }
    const who = new ActionFormData().title(t(player, "cos.grant.button"));
    for (const row of cand) who.button(row.name);
    const first = await who.show(player);
    if (first.canceled || first.selection === undefined) {
      busyNote(player, first);
      return;
    }
    const target = cand[first.selection];
    if (!target) return;
    const ctlg = cc();
    const what = new ActionFormData().title(`${t(player, "cos.grant.button")}: ${target.name}`);
    for (const row of ctlg) what.button(`${row.label} · ${row.rarity}`);
    const seco = await what.show(player);
    if (seco.canceled || seco.selection === undefined) {
      busyNote(player, seco);
      return;
    }
    const def = ctlg[seco.selection];
    if (!def) return;
    report(player, grantCosmetic(player.name, target, def.id));
  });
};

const orr = async (player: Player): Promise<void> => {
  await sra("ui:don:resetbind", async () => {
    const boun = op().filter((row) => metaOfRef(row).refBy.length > 0);
    if (boun.length === 0) {
      player.sendMessage(t(player, "ui.pick.none"));
      return;
    }
    const form = new ActionFormData().title(t(player, "ui.admin.don.resetBind"));
    for (const row of boun) form.button(`${row.name} · ${metaOfRef(row).refBy.slice(0, 8)}`);
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const target = boun[response.selection];
    if (!target) return;
    const moda = new ModalFormData()
      .title(`${t(player, "ui.admin.don.resetBind")}: ${target.name}`)
      .textField(t(player, "ui.admin.don.resetBind.reason"), "manual", { defaultValue: "" })
      .submitButton(t(player, "ui.confirm"));
    const filled = await moda.show(player);
    if (filled.canceled || !filled.formValues) {
      busyNote(player, filled);
      return;
    }
    player.sendMessage(resetBinding(player.name, target, String(filled.formValues[0] ?? "").slice(0, 80)));
  });
};
