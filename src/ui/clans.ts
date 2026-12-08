import { Player } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { sra } from "../kernel/guard";
import { t } from "../kernel/i18n";
import { CURRENCY, CLANS } from "../meta/config";
import type { cr2 } from "../types/domain";
import { sendPaged, busyNote, labelIndex, no, report } from "./common";
import {
  aw,
  cl,
  cm,
  clnf,
  cs2,
  crtc,
  dw,
  depo,
  disb,
  nvts,
  invi,
  jc,
  km,
  lc,
  stbr,
  setHome,
  setr,
  teleportHome,
  wi,
  wthd,
} from "../meta/clans";
import { getTunables } from "../meta/economy";
import { openMenu } from "./menu";

const mn = (player: Player, amount: number): string => `${amount} ${CURRENCY.symbol}`;

const pncr = async (player: Player): Promise<void> => {
  await sra("ui:clan:create", async () => {
    const form = new ModalFormData()
      .title(`${t(player, "ui.clan.create")} · ${mn(player, CLANS.createCost)}`)
      .textField(`${t(player, "clan.name.invalid")}`, "Night_Watch", { defaultValue: "" })
      .textField(`${t(player, "clan.tag.invalid")}`, "NWT", { defaultValue: "" })
      .submitButton(t(player, "ui.confirm"));
    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      busyNote(player, response);
      return;
    }
    report(player, crtc(player, String(response.formValues[0] ?? ""), String(response.formValues[1] ?? ""), CLANS.createCost));
  });
};

const oma = async (player: Player, targetName: string): Promise<void> => {
  await sra("ui:clan:member", async () => {
    const actions = ["officer", "member", "kick", "back"];
    const form = new ActionFormData()
      .title(targetName)
      .body(cm(player).join("\n").slice(0, 1200))
      .button(t(player, "ui.clan.role.officer"))
      .button(t(player, "ui.clan.role.member"))
      .button(t(player, "ui.clan.kick"))
      .button(t(player, "ui.clan"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    switch (actions[response.selection]) {
      case "officer":
        report(player, setr(player, targetName, "officer" as cr2));
        return;
      case "member":
        report(player, setr(player, targetName, "member" as cr2));
        return;
      case "kick":
        report(player, km(player, targetName));
        return;
      default:
        await om(player);
    }
  });
};

const om = async (player: Player): Promise<void> => {
  await sra("ui:clan:members", async () => {
    const lines = cm(player);
    if (lines.length === 0) {
      player.sendMessage(t(player, "clan.notIn"));
      return;
    }
    const doc = clnf(player.id);
    const names = doc ? doc.members.slice().sort((left, righ) => righ.points - left.points).map((member) => member.name) : [];
    const actions = [...names, "back"];
    const form = new ActionFormData().title(t(player, "ui.clan.members")).body(lines.join("\n").slice(0, 1800));
    for (const name of names) form.button(name);
    form.button(t(player, "ui.clan"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const action = actions[response.selection];
    if (action === "back" || action === undefined) {
      await oc3(player);
      return;
    }
    await oma(player, action);
  });
};

const pnbn = async (player: Player): Promise<void> => {
  await sra("ui:clan:bank", async () => {
    const actions = ["deposit", "withdraw", "back"];
    const form = new ActionFormData()
      .title(t(player, "ui.clan.bank"))
      .body(cs2(player).join("\n").slice(0, 1200))
      .button(t(player, "ui.clan.bank.deposit"))
      .button(t(player, "ui.clan.bank.withdraw"))
      .button(t(player, "ui.clan"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const action = actions[response.selection];
    if (action === "back" || action === undefined) {
      await oc3(player);
      return;
    }
    const moda = new ModalFormData()
      .title(action === "deposit" ? t(player, "ui.clan.bank.deposit") : t(player, "ui.clan.bank.withdraw"))
      .textField(`${t(player, "ui.amount")} ${CURRENCY.symbol}`, "1000", { defaultValue: "1000" })
      .submitButton(t(player, "ui.confirm"));
    const mr = await moda.show(player);
    if (mr.canceled || !mr.formValues) {
      busyNote(player, mr);
      return;
    }
    const amount = no(mr.formValues[0], 0);
    report(player, action === "deposit" ? depo(player, amount) : wthd(player, amount));
  });
};

const oh = async (player: Player): Promise<void> => {
  await sra("ui:clan:home", async () => {
    const actions = ["set", "tp", "back"];
    const form = new ActionFormData()
      .title(t(player, "ui.clan.home"))
      .body(cs2(player).join("\n").slice(0, 1200))
      .button(`${t(player, "ui.clan.home.set")} · ${mn(player, CLANS.homeCost)}`)
      .button(`${t(player, "ui.clan.home.tp")} · ${mn(player, CLANS.homeTeleportCost)}`)
      .button(t(player, "ui.clan"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    const action = actions[response.selection];
    if (action === "set") {
      report(player, setHome(player, CLANS.homeCost));
      return;
    }
    if (action === "tp") {
      report(player, teleportHome(player, CLANS.homeTeleportCost));
      return;
    }
    await oc3(player);
  });
};

const ow2 = async (player: Player): Promise<void> => {
  await sra("ui:clan:war", async () => {
    const doc = clnf(player.id);
    const pending = doc ? doc.wars.filter((war) => !war.matched && war.endsAt > Date.now()) : [];
    const nms = wi().filter((row) => row.id !== (doc ? doc.id : ""));
    const enem = nms.map((row) => `${row.name} · ${row.members} ${t(player, "clan.war.members")}`);
    const actions = ["declare", "accept", "board", "back"];
    const form = new ActionFormData()
      .title(t(player, "ui.clan.war"))
      .body(
        [
          cs2(player).join("\n"),
          `${t(player, "ui.clan.war.range")}: ${mn(player, CLANS.war.stakeMin)}…${mn(player, CLANS.war.stakeMax)}, ${t(player, "ui.clan.war.minMembers")}: ${CLANS.war.minMembers}`,
        ]
          .join("\n")
          .slice(0, 1600),
      )
      .button(t(player, "ui.clan.war.declare"))
      .button(`${t(player, "ui.clan.war.accept")}${pending.length > 0 ? ` (${pending.length})` : ""}`)
      .button(t(player, "ui.clan.board"))
      .button(t(player, "ui.clan"));

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    switch (actions[response.selection]) {
      case "declare": {
        if (enem.length === 0) {
          player.sendMessage(t(player, "clan.enemyNotFound"));
          return;
        }
        const moda = new ModalFormData()
          .title(t(player, "ui.clan.war.declare"))
          .dropdown(t(player, "ui.clan.war.enemy"), enem, { defaultValueIndex: 0 })
          .textField(`${t(player, "ui.clan.war.range")}: ${CLANS.war.stakeMin}…${CLANS.war.stakeMax}`, String(CLANS.war.stakeMin), {
            defaultValue: String(CLANS.war.stakeMin),
          })
          .submitButton(t(player, "ui.confirm"));
        const mr = await moda.show(player);
        if (mr.canceled || !mr.formValues) {
          busyNote(player, mr);
          return;
        }
        const chos = nms[labelIndex(enem, mr.formValues[0])];
        if (!chos) {
          player.sendMessage(t(player, "ui.errInput"));
          return;
        }
        report(player, dw(player, chos.name, no(mr.formValues[1], CLANS.war.stakeMin)));
        return;
      }
      case "accept": {
        const first = pending[0];
        if (!first) {
          player.sendMessage(t(player, "clan.warNotFound"));
          return;
        }
        const enemy = wi().find((row) => row.id === first.clanId);
        if (!enemy) {
          player.sendMessage(t(player, "clan.warNotFound"));
          return;
        }
        report(player, aw(player, enemy.name));
        return;
      }
      case "board": {
        await ob2(player);
        return;
      }
      default:
        await oc3(player);
    }
  });
};

const ob2 = async (player: Player): Promise<void> => {
  await sra("ui:clan:board", async () => {
    const doc = clnf(player.id);
    const form = new ModalFormData()
      .title(t(player, "ui.clan.board"))
      .textField(`${t(player, "ui.clan.board.limit")} · ${CLANS.boardChars}`, "gg wp", { defaultValue: doc?.board ?? "" })
      .submitButton(t(player, "ui.confirm"));
    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      busyNote(player, response);
      return;
    }
    report(player, stbr(player, String(response.formValues[0] ?? "")));
  });
};

const conf = async (player: Player): Promise<void> => {
  const doc = clnf(player.id);
  const actions = ["yes", "no"];
  const form = new ActionFormData()
    .title(t(player, "ui.clan.disband"))
    .body(`${t(player, "clan.disbanded", { name: doc?.name ?? "-", fee: 0 }).split(",")[0]}\n${t(player, "ui.clan.disband.warn")}`)
    .button(t(player, "common.yes"))
    .button(t(player, "common.no"));
  const response = await form.show(player);
  if (response.canceled || response.selection === undefined) {
    busyNote(player, response);
    return;
  }
  if (actions[response.selection] === "yes") report(player, disb(player, false));
};

const pnnv = async (player: Player): Promise<void> => {
  await sra("ui:clan:invite", async () => {
    const form = new ModalFormData()
      .title(t(player, "ui.clan.invite"))
      .textField(t(player, "ui.clan.invite.name"), "Steve", { defaultValue: "" })
      .submitButton(t(player, "ui.confirm"));
    const response = await form.show(player);
    if (response.canceled || !response.formValues) {
      busyNote(player, response);
      return;
    }
    report(player, invi(player, String(response.formValues[0] ?? "")));
  });
};

export const oc3 = async (player: Player): Promise<void> => {
  await sra("ui:clan", async () => {
    const doc = clnf(player.id);
    const tunables = getTunables();
    if (!doc) {
      const invites = nvts(player);
      const actions = ["create", invites.length > 0 ? "join" : "leader", "menu"];
      const form = new ActionFormData()
        .title(t(player, "ui.clan"))
        .body([...cs2(player), `${t(player, "ui.clan.max")}: ${tunables.clanMaxMembers}`].join("\n").slice(0, 1600));
      form.button(`${t(player, "ui.clan.create")} · ${mn(player, CLANS.createCost)}`);
      if (invites.length > 0) {
        form.button(`${t(player, "ui.clan.invites")} (${invites.length})`);
      } else {
        form.button(t(player, "ui.clan.leaderboard"));
      }
      form.button(t(player, "ui.menu"));

      const response = await form.show(player);
      if (response.canceled || response.selection === undefined) {
        busyNote(player, response);
        return;
      }
      const action = actions[response.selection];
      if (action === "create") {
        await pncr(player);
        return;
      }
      if (action === "join") {
        report(player, jc(player));
        return;
      }
      if (action === "leader") {
        sendPaged(player, cl(player, 10));
        return;
      }
      await openMenu(player);
      return;
    }

    const actions = ["members", "invite", "board", "home", "bank", "war", "leader", "leave", "disband", "menu"];
    const form = new ActionFormData().title(t(player, "ui.clan")).body(cs2(player).join("\n").slice(0, 1800));
    for (const label of [
      t(player, "ui.clan.members"),
      t(player, "ui.clan.invite"),
      t(player, "ui.clan.board"),
      t(player, "ui.clan.home"),
      t(player, "ui.clan.bank"),
      t(player, "ui.clan.war"),
      t(player, "ui.clan.leaderboard"),
      t(player, "ui.clan.leave"),
      t(player, "ui.clan.disband"),
      t(player, "ui.menu"),
    ]) {
      form.button(label);
    }

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      busyNote(player, response);
      return;
    }
    switch (actions[response.selection]) {
      case "members":
        await om(player);
        return;
      case "invite":
        await pnnv(player);
        return;
      case "board":
        await ob2(player);
        return;
      case "home":
        await oh(player);
        return;
      case "bank":
        await pnbn(player);
        return;
      case "war":
        await ow2(player);
        return;
      case "leader":
        sendPaged(player, cl(player, 10));
        return;
      case "leave":
        report(player, lc(player));
        return;
      case "disband":
        await conf(player);
        return;
      default:
        await openMenu(player);
    }
  });
};
