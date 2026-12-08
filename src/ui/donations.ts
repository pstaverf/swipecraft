import { Player } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { sra } from "../kernel/guard";
import { t } from "../kernel/i18n";
import { dona } from "../meta/config";
import { metaOf as metaOfRef } from "../meta/economy";
import type { dt4 } from "../types/domain";
import { sendPaged, bn, li, no, op, repo } from "./common";
import {
  at4,
  cl6,
  cd3,
  dr2,
  dl2,
  ddl,
  dr3,
  dt3,
  gl2,
  gs4,
  gl,
  md2,
  or3,
  qr,
  ra2,
  rl4,
  rt4,
  sg3,
  sr3,
  ti,
  to2,
} from "../meta/donations";
import { cc, co3, grantCosmetic, ph, rc2 } from "../meta/cosmetics";
import { rr, rb2, tr3 } from "../meta/referrals";
import { oma3 } from "./admin-meta";
import { om4 } from "./menu";

const idt = (value: string | undefined): value is dt4 =>
  value !== undefined && (dt3() as string[]).includes(value);

const text = (value: string): { ok: boolean; key: string; params: Record<string, string> } => ({
  ok: true,
  key: "common.raw",
  params: { text: value },
});

const oa = async (player: Player, tier: dt4): Promise<void> => {
  await sra("ui:donate:apply", async () => {
    const info = ti(tier);
    const form = new ModalFormData()
      .title(`${t(player, "ui.donate.apply")} · ${info.price} ${dona.currency}`)
      .textField(`${t(player, "ui.donate.days")} · ${dona.minDays}…${dona.maxDays}`, String(info.days), {
        defaultValue: String(info.days),
      })
      .textField(t(player, "ui.note"), "Discord / ID", { defaultValue: "" })
      .submitButton(t(player, "ui.confirm"));

    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      bn(player, response);
      return;
    }
    const days = Math.min(dona.maxDays, Math.max(dona.minDays, no(response.formValues[0], info.days)));
    player.sendMessage(sr3(player, tier, days, String(response.formValues[1] ?? "").slice(0, 90)));
  });
};

export const od = async (player: Player): Promise<void> => {
  await sra("ui:donate", async () => {
    const tiers = dt3().filter((row) => row !== "none");
    const acti = [...tiers, "log", "history", "menu"];
    const mr5 = or3().filter((row) => row.playerId === player.id);
    const form = new ActionFormData()
      .title(t(player, "ui.donate"))
      .body([...cl6(player), `${t(player, "ui.donate.my")}: ${mr5.length}`].join("\n").slice(0, 1800));
    for (const tier of tiers) {
      const info = ti(tier);
      form.button(`${tier} · ${info.price} ${dona.currency} · ${info.days} ${t(player, "ui.days")}`);
    }
    form.button(t(player, "ui.donate.log"));
    form.button(t(player, "cos.history.button"));
    form.button(t(player, "ui.menu"));

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const action = acti[response.selection];
    if (action === "log") {
      const lines = mr5.map((row) => `#${row.id} · ${row.tier} · ${row.days} ${t(player, "ui.days")} · ${row.status}`);
      if (lines.length === 0) lines.push(t(player, "ui.pick.none"));
      lines.push(t(player, "don.you", { tier: to2(player), days: ddl(player), rolls: co3(player).rolls }));
      sendPaged(player, lines);
      return;
    }
    if (action === "history") {
      player.sendMessage([...ph(player), ...gl2(player)].join("\n").slice(0, 900));
      return;
    }
    if (action === "menu" || action === undefined) {
      await om4(player);
      return;
    }
    if (idt(action)) await oa(player, action);
  });
};

const odd = async (player: Player, ri2: string): Promise<void> => {
  await sra("ui:don:decision", async () => {
    const acti = ["approve", "decline", "back"];
    const form = new ActionFormData()
      .title(`#${ri2}`)
      .body(rl4().join("\n").slice(0, 1200))
      .button(t(player, "ui.admin.don.approve"))
      .button(t(player, "ui.admin.don.decline"))
      .button(t(player, "ui.admin.don"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const action = acti[response.selection];
    if (action === "back") {
      await odr(player);
      return;
    }
    player.sendMessage(dr2(player.name, ri2, action === "approve"));
  });
};

export const odr = async (player: Player): Promise<void> => {
  await sra("ui:don:requests", async () => {
    const open = or3();
    const acti: string[] = [];
    const form = new ActionFormData().title(t(player, "ui.admin.don")).body(rl4().join("\n").slice(0, 1800));
    for (const row of open) {
      form.button(`${t(player, "ui.admin.don.approve")}/${t(player, "ui.admin.don.decline")} · #${row.id} ${row.player} · ${row.tier}`);
      acti.push(row.id);
    }
    form.button(t(player, "ui.admin.don.log"));
    acti.push("log");
    form.button(t(player, "ui.admin.don"));
    acti.push("back");

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const action = acti[response.selection];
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

const pr4 = async (player: Player): Promise<Player | undefined> => {
  const cand2 = op().filter((row) => to2(row) !== "none");
  if (cand2.length === 0) {
    player.sendMessage(t(player, "ui.pick.none"));
    return undefined;
  }
  const form = new ActionFormData().title(t(player, "ui.admin.don.revoke"));
  for (const row of cand2) form.button(`${row.name} · ${to2(row)}`);
  const response = await form.show(player);
  if (response.canceled || response.selection === undefined) {
    bn(player, response);
    return undefined;
  }
  return cand2[response.selection];
};

const odg = async (player: Player): Promise<void> => {
  await sra("ui:don:grant", async () => {
    const cand2 = op();
    const tiers = dt3();
    if (cand2.length === 0) {
      player.sendMessage(t(player, "ui.err.noPlayer"));
      return;
    }
    const form = new ModalFormData()
      .title(t(player, "ui.admin.don.grant"))
      .dropdown(t(player, "ui.pick.player"), cand2.map((row) => row.name), { defaultValueIndex: 0 })
      .dropdown(t(player, "ui.donate.tier"), tiers, { defaultValueIndex: 1 })
      .textField(`${t(player, "ui.donate.days")} · ${dona.minDays}…${dona.maxDays}`, String(ti("bronze").days), {
        defaultValue: String(ti("bronze").days),
      })
      .textField(t(player, "ui.note"), "manual", { defaultValue: "manual" })
      .submitButton(t(player, "ui.confirm"));

    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      bn(player, response);
      return;
    }
    const values = response.formValues;
    const target = cand2.find((row) => row.name === String(values[0] ?? ""));
    const chos = tiers[li(tiers as unknown as string[], values[1])];
    if (!target || chos === undefined) {
      player.sendMessage(t(player, "ui.errInput"));
      return;
    }
    const days = no(values[2], ti(chos).days);
    const note = String(values[3] ?? "").slice(0, 90);
    repo(player, text(at4(player.name, target.id, target.name, chos, days, note)));
  });
};

type daa = "requests" | "grant" | "revoke" | "log" | "queue" | "release" | "goal" | "dispute" | "cosmetic" | "referrals" | "resetBind" | "metaAdmin";
type dae2 = { readonly key: string; readonly action: daa; readonly counter?: () => number };

const dae: readonly dae2[] = [
  { key: "ui.admin.don", action: "requests", counter: () => or3().length },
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
      .body([...dr3(), ...qr()].join("\n").slice(0, 1800));
    for (const entry of dae) {
      const label = t(player, entry.key);
      form.button(entry.counter ? `${label} · ${entry.counter()}` : label);
    }
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    switch (dae[response.selection]?.action) {
      case "requests":
        await odr(player);
        return;
      case "grant":
        await odg(player);
        return;
      case "revoke": {
        const target = await pr4(player);
        if (target) repo(player, text(rt4(player.name, target)));
        return;
      }
      case "log":
        sendPaged(player, gl(24));
        return;
      case "queue":
        sendPaged(player, [...qr(), ...dr3()]);
        return;
      case "release":
        player.sendMessage(t(player, "ui.admin.queue.released", { count: ra2() }));
        return;
      case "goal":
        await odg2(player);
        return;
      case "dispute":
        await odd2(player);
        return;
      case "cosmetic":
        await ocg(player);
        return;
      case "referrals":
        player.sendMessage([...rr(), ...tr3()].join("\n").slice(0, 1500));
        return;
      case "resetBind":
        await orr(player);
        return;
      default:
        await oma3(player);
        return;
    }
  });
};

const odg2 = async (player: Player): Promise<void> => {
  await sra("ui:don:goal", async () => {
    const acti = ["set", "close", "back"];
    const state = gs4();
    const form = new ActionFormData()
      .title(t(player, "cos.goal.button"))
      .body([...gl2(player), `поднято: ${state.raised} ${dona.currency}`, `чеков: ${rc2()}`].join("\n"))
      .button(t(player, "cos.goal.set"))
      .button(t(player, "cos.goal.close"))
      .button(t(player, "common.back"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const action = acti[response.selection];
    if (action === "close") {
      player.sendMessage(sg3(player.name, "", 0, 0));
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
    const fill2 = await moda.show(player);
    if (fill2.canceled || !fill2.formValues) {
      bn(player, fill2);
      return;
    }
    const values = fill2.formValues as unknown[];
    const label = String(values[0] ?? "").slice(0, 60);
    const target = no(values[1], 0);
    const days = no(values[2], 30);
    player.sendMessage(sg3(player.name, label, target, days));
  });
};

const odd2 = async (player: Player): Promise<void> => {
  await sra("ui:don:dispute", async () => {
    const cand2 = op();
    if (cand2.length === 0) {
      player.sendMessage(t(player, "ui.pick.none"));
      return;
    }
    const form = new ActionFormData()
      .title(t(player, "cos.dispute.button"))
      .body(dl2().join("\n").slice(0, 1200));
    for (const row of cand2) form.button(`${row.name} · ${to2(row)}`);
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      bn(player, response);
      return;
    }
    const target = cand2[response.selection];
    if (!target) return;
    const moda = new ModalFormData()
      .title(`${t(player, "cos.dispute.button")}: ${target.name}`)
      .textField(t(player, "cos.dispute.reason"), "chargeback / ID платежа", { defaultValue: "" })
      .toggle(t(player, "cos.dispute.clear"), { defaultValue: false })
      .submitButton(t(player, "ui.confirm"));
    const fill2 = await moda.show(player);
    if (fill2.canceled || !fill2.formValues) {
      bn(player, fill2);
      return;
    }
    const values = fill2.formValues as unknown[];
    const reason = String(values[0] ?? "").slice(0, 80);
    const clear = values[1] === true;
    player.sendMessage(clear ? cd3(player.name, target) : md2(player.name, target, reason));
  });
};

const ocg = async (player: Player): Promise<void> => {
  await sra("ui:don:cosmetic", async () => {
    const cand2 = op();
    if (cand2.length === 0) {
      player.sendMessage(t(player, "ui.pick.none"));
      return;
    }
    const who = new ActionFormData().title(t(player, "cos.grant.button"));
    for (const row of cand2) who.button(row.name);
    const firs = await who.show(player);
    if (firs.canceled || firs.selection === undefined) {
      bn(player, firs);
      return;
    }
    const target = cand2[firs.selection];
    if (!target) return;
    const cata = cc();
    const what = new ActionFormData().title(`${t(player, "cos.grant.button")}: ${target.name}`);
    for (const row of cata) what.button(`${row.label} · ${row.rarity}`);
    const seco = await what.show(player);
    if (seco.canceled || seco.selection === undefined) {
      bn(player, seco);
      return;
    }
    const def = cata[seco.selection];
    if (!def) return;
    repo(player, grantCosmetic(player.name, target, def.id));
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
      bn(player, response);
      return;
    }
    const target = boun[response.selection];
    if (!target) return;
    const moda = new ModalFormData()
      .title(`${t(player, "ui.admin.don.resetBind")}: ${target.name}`)
      .textField(t(player, "ui.admin.don.resetBind.reason"), "manual", { defaultValue: "" })
      .submitButton(t(player, "ui.confirm"));
    const fill2 = await moda.show(player);
    if (fill2.canceled || !fill2.formValues) {
      bn(player, fill2);
      return;
    }
    player.sendMessage(rb2(player.name, target, String(fill2.formValues[0] ?? "").slice(0, 80)));
  });
};
