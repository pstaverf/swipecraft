export const ui = {
  shown: [],
  answers: [],
    policy: undefined,
    thrown: 0,
};

export const answer = (value) => {
  ui.answers.push(value);
};

export const reset = () => {
  ui.shown.length = 0;
  ui.answers.length = 0;
};

export const FormCancelationReason = { UserBusy: "UserBusy", UserClosed: "UserClosed" };
export const frm = { Modal: "modal", Action: "buttons", Message: "message" };

const fill = (record, values) =>
  values.map((value, index) => {
    const con4 = record.controls[index];
    if (!con4) return value;
    if (con4.type === "dropdown" && typeof value === "number") return (con4.options ?? [])[value] ?? String(value);
    if (con4.type === "slider" && typeof value === "string" && value.length > 0) return Number(value);
    return value;
  });

const shp = (value) => {
  if (typeof value === "function") return value;
  return value;
};

const resp = (record, value) => {
  if (value === undefined || value === null || value === "cancel") return { canceled: true, cancelationReason: FormCancelationReason.UserClosed };
  if (typeof value === "number") return { canceled: false, selection: value, response: undefined };
  if (Array.isArray(value)) return { canceled: false, formValues: fill(record, value), selection: undefined };
  return { canceled: false, ...value };
};

const next = (record) => {
  ui.shown.push(record);
  if (ui.answers.length === 0) {
        if (!ui.policy) return { canceled: true, cancelationReason: FormCancelationReason.UserClosed };
    let value;
    try {
      value = ui.policy(record);
    } catch (error) {
      ui.thrown += 1;
      record.policyError = String(error?.message ?? error);
      value = "cancel";
    }
    return resp(record, value === undefined ? "cancel" : shp(value));
  }
  let value = ui.answers.shift();
  if (typeof value === "function") value = value(record);
  return resp(record, value);
};

class bf {
  constructor(kind) {
    this.kind = kind;
    this.titleText = "";
    this.bodyText = "";
    this.buttons = [];
    this.controls = [];
    this.submitLabel = "";
  }
  title(value) {
    this.titleText = String(value ?? "");
    return this;
  }
  body(value) {
    this.bodyText = String(value ?? "");
    return this;
  }
  button(label) {
    this.buttons.push(String(label ?? ""));
    return this;
  }
  textField(label, placeholder, options) {
    this.controls.push({ type: "textField", label: String(label ?? ""), placeholder, options });
    return this;
  }
  dropdown(label, options, config) {
    this.controls.push({ type: "dropdown", label: String(label ?? ""), options: [...(options ?? [])], config });
    return this;
  }
  slider(label, min, max, config) {
    this.controls.push({ type: "slider", label: String(label ?? ""), min, max, config });
    return this;
  }
  toggle(label, config) {
    this.controls.push({ type: "toggle", label: String(label ?? ""), config });
    return this;
  }
  submitButton(label) {
    this.submitLabel = String(label ?? "");
    return this;
  }
  footer(value) {
    this.footerText = String(value ?? "");
    return this;
  }
  async show(player) {
    const record = {
      kind: this.kind,
      player: player?.name,
      title: this.titleText,
      body: this.bodyText,
      buttons: [...this.buttons],
      controls: this.controls.map((row) => ({ ...row })),
    };
    const response = next(record);
    if (process.env.UI_TRACE) console.log(`[ui] ${record.kind} «${record.title}» -> sel=${response.selection} vals=${JSON.stringify(response.formValues ?? null)}`);
    return {
      ...response,
      display: () => response,
    };
  }
}

export class ActionFormData extends bf {
  constructor() {
    super("action");
  }
}

export class ModalFormData extends bf {
  constructor() {
    super("modal");
  }
}

export class mfd extends bf {
  constructor() {
    super("message");
  }
  button1(label) {
    this.buttons[0] = String(label ?? "");
    return this;
  }
  button2(label) {
    this.buttons[1] = String(label ?? "");
    return this;
  }
}

export const lsts = () => ui.shown[ui.shown.length - 1];
export const shwn = () => ui.shown.map((row) => `${row.kind}:${row.title}`);
