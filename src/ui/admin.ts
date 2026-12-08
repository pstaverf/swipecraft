import { InputPermissionCategory, Player, world } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { sra } from "../kernel/guard";
import { t } from "../kernel/i18n";
import { brea } from "../kernel/guard";
import { log } from "../kernel/logger";
import { tckr } from "../kernel/ticker";
import { clrb, getp, setb } from "../meta/profiles";
import { chan, acRuntimeSummary, acScores, getAcConfig, rac } from "../security/anticheat";
import { dtct } from "../security/anticheat/config";
import { audit, audi, ra } from "../security/audit";
import { bi2, bord } from "../world/border";
import { armw, dsrm, gets, seas } from "../world/season";
import { labelIndex } from "./common";
import { isAdmin, openMenu } from "./menu";
import { pnmt } from "./admin-meta";
import "./messages";
import { vnt, vntn, even, strt, stpv } from "../events/manager";

const det2 = dtct;

const kp = (player: Player, reason: string): void => {
  try {
    player.runCommand(`kick @s ${reason}`.slice(0, 250));
    return;
  } catch {
    try {
      player.remove();
    } catch {
      return;
    }
  }
};

const frzp = (player: Player): void => {
  try {
    player.inputPermissions.setPermissionCategory(InputPermissionCategory.Movement, false);
    player.inputPermissions.setPermissionCategory(InputPermissionCategory.Camera, false);
    audit("admin", "freeze", player.name, "ввод отключён");
  } catch (error) {
    log.error("admin", `freeze: ${String(error)}`);
  }
};

const up = (player: Player): void => {
  try {
    player.inputPermissions.setPermissionCategory(InputPermissionCategory.Movement, true);
    player.inputPermissions.setPermissionCategory(InputPermissionCategory.Camera, true);
  } catch {
    return;
  }
};

export const oap = async (player: Player): Promise<void> => {
  if (!isAdmin(player)) {
    player.sendMessage(t(player, "admin.noPermission"));
    return;
  }
  await sra("ui:admin", async () => {
    const form = new ActionFormData()
      .title(t(player, "admin.title"))
      .body(seas())
      .button(t(player, "admin.anticheat"))
      .button(t(player, "admin.config"))
      .button(t(player, "admin.audit"))
      .button(t(player, "admin.sanctions"))
      .button(t(player, "admin.season"))
      .button(t(player, "admin.border"))
      .button(t(player, "admin.events"))
      .button(t(player, "ui.admin.meta"))
      .button(t(player, "admin.modules"))
      .button(t(player, "common.back"));

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) return;

    switch (response.selection) {
      case 0:
        await pnsc(player);
        return;
      case 1:
        await pncn(player);
        return;
      case 2:
        await pndt(player);
        return;
      case 3:
        await os(player);
        return;
      case 4:
        await pnss(player);
        return;
      case 5:
        await ob(player);
        return;
      case 6:
        await oe(player);
        return;
      case 7:
        await pnmt(player);
        return;
      case 8:
        await pnmd(player);
        return;
      default:
        await openMenu(player);
    }
  });
};

const pnsc = async (player: Player): Promise<void> => {
  await sra("ui:admin:scores", async () => {
    const scores = acScores();
    if (scores.length === 0) {
      player.sendMessage(t(player, "admin.noScores"));
      return;
    }
    const form = new ActionFormData().title(t(player, "admin.anticheat"));
    for (const row of scores) form.button(`${row.name} — ${row.score}\n${row.flags}`);
    form.button(t(player, "common.back"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) return;
    if (response.selection >= scores.length) {
      await oap(player);
      return;
    }
    const sele = scores[response.selection];
    if (!sele) return;
    const target = world.getAllPlayers().find((cndd) => cndd.name === sele.name);
    if (!target) return;
    await opa(player, target);
  });
};

const opa = async (admin: Player, target: Player): Promise<void> => {
  const pro2 = getp(target);
  await sra("ui:admin:player", async () => {
    const form = new ActionFormData()
      .title(target.name)
      .body(
        `скор: ${Math.round(pro2.acScore)}\nфлаги: ${Object.entries(pro2.flags)
          .map(([key, value]) => `${key}:${value}`)
          .join(" ")}`,
      )
      .button(t(admin, "admin.kick"))
      .button(t(admin, "admin.ban"))
      .button(t(admin, "admin.freeze"))
      .button(t(admin, "admin.unban"))
      .button(t(admin, "common.back"));

    const response = await form.show(admin);
    if (response.canceled || response.selection === undefined) return;
    switch (response.selection) {
      case 0:
        kp(target, "manual moderation");
        audit(admin.name, "kick", target.name, "вручную из админ-меню");
        break;
      case 1:
        setb(target, "manual moderation", 0);
        audit(admin.name, "ban", target.name, "вручную из админ-меню");
        kp(target, "banned");
        break;
      case 2:
        frzp(target);
        break;
      case 3:
        clrb(target);
        audit(admin.name, "unban", target.name, "вручную из админ-меню");
        break;
      default:
        await oap(admin);
        return;
    }
    admin.sendMessage(t(admin, "admin.done"));
  });
};

const pncn = async (player: Player): Promise<void> => {
  const config = getAcConfig();
  await sra("ui:admin:config", async () => {
    const form = new ModalFormData()
      .title(t(player, "admin.config"))
      .slider(t(player, "admin.ac.threshold"), 10, 200, { defaultValue: config.threshold, valueStep: 5 })
      .slider(t(player, "admin.ac.decay"), 0, 20, { defaultValue: config.decayPerMinute, valueStep: 1 })
      .slider(t(player, "admin.ac.cooldown"), 30, 1800, { defaultValue: Math.round(config.alertCooldownMs / 1000), valueStep: 30 })
      .dropdown(t(player, "admin.ac.detector"), [...det2], { defaultValueIndex: 0 })
      .slider(t(player, "admin.ac.weight"), 1, 50, { defaultValue: 12, valueStep: 1 })
      .slider(t(player, "admin.ac.hits"), 1, 40, { defaultValue: 3, valueStep: 1 })
      .slider(t(player, "admin.ac.tolerance"), 0, 40, { defaultValue: 12, valueStep: 1 })
      .toggle(t(player, "admin.ac.enabled"), { defaultValue: true })
      .submitButton(t(player, "admin.done"));

    const response = await form.show(player);
    if (response.canceled || !response.formValues) return;

    const values = response.formValues;
    const appl = [
      chan("threshold", String(values[0])),
      chan("decayPerMinute", String(values[1])),
      chan("alertCooldownMs", String(Number(values[2]) * 1000)),
    ];
    const detector = det2[labelIndex(det2, values[3])];
    if (detector !== undefined) {
      appl.push(
        chan(`detectors.${detector}.weight`, String(values[4])),
        chan(`detectors.${detector}.hits`, String(values[5])),
        chan(`detectors.${detector}.tolerance`, String(Number(values[6]) / 10)),
        chan(`detectors.${detector}.enabled`, values[7] ? "true" : "false"),
      );
    }
            const failed = appl.filter((row) => !row.ok);
    player.sendMessage(
      failed.length === 0
        ? t(player, "admin.saved")
        : t(player, "admin.ac.partial", { count: failed.length, detail: failed.map((row) => row.message).join("; ").slice(0, 240) }),
    );
    player.sendMessage(acRuntimeSummary().slice(0, 4).join("\n"));
  });
};

const pndt = async (player: Player): Promise<void> => {
  await sra("ui:admin:audit", async () => {
    const entries = ra(12);
    const body = entries.length === 0 ? t(player, "admin.auditEmpty") : audi(12).join("\n");
    const form = new ActionFormData().title(t(player, "admin.audit")).body(body).button(t(player, "common.back"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) return;
    await oap(player);
  });
};

const os = async (player: Player): Promise<void> => {
  await sra("ui:admin:sanctions", async () => {
    const players = world.getAllPlayers();
    if (players.length === 0) {
      player.sendMessage(t(player, "admin.playerNotFound"));
      return;
    }
    const form = new ActionFormData().title(t(player, "admin.sanctions"));
    for (const target of players) form.button(`${target.name}\nскор ${getp(target).acScore}`);
    form.button(t(player, "common.back"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) return;
    if (response.selection >= players.length) {
      await oap(player);
      return;
    }
    await opa(player, players[response.selection]);
  });
};

const pnss = async (player: Player): Promise<void> => {
  const season = gets();
  await sra("ui:admin:season", async () => {
    const form = new ActionFormData()
      .title(t(player, "admin.season"))
      .body(`${seas()}\nкод: ${season.code || "-"}`)
      .button(t(player, "admin.armed"))
      .button(t(player, "admin.disarm"))
      .button(t(player, "common.back"));

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) return;
    if (response.selection === 0) {
      const moda = new ModalFormData()
        .title(t(player, "admin.confirmCode"))
        .textField("Введи WIPE для подтверждения", "WIPE", { defaultValue: "" })
        .submitButton(t(player, "admin.done"));
      const mr = await moda.show(player);
      if (mr.canceled || !mr.formValues) return;
      const con2 = String(mr.formValues[0] ?? "");
      const result = armw(player, con2);
      player.sendMessage(result.ok ? `${t(player, "admin.armed")}\nкод: ${result.code}` : "нужно ввести WIPE");
      return;
    }
    if (response.selection === 1) {
      dsrm(player, "manual");
      player.sendMessage(t(player, "season.disarmed"));
      return;
    }
    await oap(player);
  });
};

const ob = async (player: Player): Promise<void> => {
  const info = bi2();
  await sra("ui:admin:border", async () => {
    const form = new ActionFormData()
      .title(t(player, "admin.border"))
      .body(
        `радиус: ${bord()}\nнеделя: ${info.week}\nобновлено: ${new Date(info.updatedAt).toISOString().slice(0, 16).replace("T", " ")}`,
      )
      .button(t(player, "common.back"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) return;
    await oap(player);
  });
};

const oe = async (player: Player): Promise<void> => {
  await sra("ui:admin:events", async () => {
    const form = new ActionFormData().title(t(player, "admin.events")).body(even().join("\n"));
    for (const id of vnt) form.button(`▶ ${vntn(id)}`);
    form.button(t(player, "admin.eventStop"));
    form.button(t(player, "common.back"));

    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) return;
    if (response.selection < vnt.length) {
      const id = vnt[response.selection];
      const message = strt(id, true, player.name);
      player.sendMessage(message);
      audit(player.name, "event-start-ui", id, "из админ-меню");
      return;
    }
    if (response.selection === vnt.length) {
      player.sendMessage(stpv(player.name));
      return;
    }
    await oap(player);
  });
};

const pnmd = async (player: Player): Promise<void> => {
  await sra("ui:admin:modules", async () => {
    const body = [...tckr(), ...brea()].join("\n").slice(0, 900);
    const form = new ActionFormData().title(t(player, "admin.modules")).body(body || "-").button(t(player, "common.back"));
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) return;
    await oap(player);
  });
};

export const arac = (): void => {
  rac();
};

export const fbt = (tag: string): Player[] => world.getAllPlayers().filter((cndd) => cndd.hasTag(tag));
