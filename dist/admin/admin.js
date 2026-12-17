// Careers admin editor. Talks to /api/admin. No secrets live in this file.
const API = "/api/admin";
const $ = id => document.getElementById(id);
const esc = s =>
  String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const state = { content: null, dirty: false, busy: false };

function nextTarget() {
  const raw = new URLSearchParams(location.search).get("next");
  if (!raw || raw.startsWith("//") || raw.includes("\\")) return "";
  try {
    const u = new URL(raw, location.origin);
    return u.origin === location.origin && /^\/admin\//.test(u.pathname) ? u.pathname + u.search + u.hash : "";
  } catch { return ""; }
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROW_WORD = { roles: "role", steps: "step", cards: "card" };
const ROW_MAX = { roles: 20, steps: 8, cards: 12 };
const WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
let toastTimer = 0;

async function api(action, body) {
  const res = await fetch(API + "?action=" + action, {
    method: body ? "POST" : "GET",
    credentials: "same-origin",
    headers: body ? { "content-type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || "Request failed");
    err.status = res.status;
    throw err;
  }
  return data;
}

function setBusy(btn, busy, busyText, idleText) {
  btn.classList.toggle("is-busy", !!busy);
  btn.disabled = !!busy;
  const label = btn.querySelector(".btn-label");
  if (label) label.textContent = busy && busyText ? busyText : idleText || label.textContent;
}

function toast(text) {
  const el = $("toast");
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  requestAnimationFrame(() => el.classList.add("show"));
  toastTimer = setTimeout(() => {
    el.classList.remove("show");
    setTimeout(() => { el.hidden = true; }, 360);
  }, 4200);
}

const ROWS = {
  roles: [
    { k: "title", label: "Job title", max: 90, ph: "e.g. Site electrical engineer" },
    { k: "meta", label: "Short details", max: 120, ph: "e.g. 2+ years · Bengaluru" }
  ],
  steps: [
    { k: "title", label: "Step title", max: 60, ph: "e.g. Email your CV" },
    { k: "text", label: "Step text", max: 220, ta: true }
  ],
  cards: [
    { k: "title", label: "Card title", max: 40, ph: "e.g. Training" },
    { k: "text", label: "Card text", max: 180, ta: true }
  ]
};

const rowHtml = (kind, item = {}, i = 0, enter = false) => {
  const fields = ROWS[kind].map(d =>
    d.ta
      ? `<label>${esc(d.label)}<textarea data-k="${d.k}" maxlength="${d.max}" placeholder="${esc(d.ph || "")}">${esc(item[d.k] || "")}</textarea></label>`
      : `<label>${esc(d.label)}<input data-k="${d.k}" maxlength="${d.max}" placeholder="${esc(d.ph || "")}" value="${esc(item[d.k] || "")}"></label>`
  ).join("");
  const inner = kind === "roles" ? `<div class="two">${fields}</div>` : fields;
  return `<div class="row${enter ? " row--enter" : ""}" data-row style="--i:${i}">
      <span class="row-num" aria-hidden="true"></span>
      <div class="row-fields">${inner}<p class="row-warn" hidden></p></div>
      <div class="row-btns">
        <button type="button" data-act="up" title="Move up" aria-label="Move up">↑</button>
        <button type="button" data-act="down" title="Move down" aria-label="Move down">↓</button>
        <button type="button" data-act="remove" title="Remove" aria-label="Remove">✕</button>
      </div>
      <div class="confirm"><span>Remove this ${ROW_WORD[kind]}?</span><button type="button" data-act="cancel">Keep it</button><button type="button" data-act="confirm">Yes, remove</button></div>
    </div>`;
};

const listHtml = (kind, items, addLabel) =>
  `<div class="list" data-list="${kind}">${(items || []).map((it, i) => rowHtml(kind, it, i)).join("")}</div>
   <button class="add" type="button" data-add="${kind}"><span aria-hidden="true">＋</span> ${esc(addLabel)}</button>`;

const fld = (name, label, value, max, ta = false) =>
  `<label class="fld"><span>${esc(label)}</span>${ta
    ? `<textarea name="${name}" maxlength="${max}">${esc(value)}</textarea>`
    : `<input name="${name}" maxlength="${max}" value="${esc(value)}">`}</label>`;

const mini = (title, hint, body) =>
  `<section class="group"><h2>${esc(title)}</h2><p class="hint">${esc(hint)}</p>${body}</section>`;

function render(c) {
  $("edit-form").innerHTML = `
  <section class="group">
    <div class="group-head"><span class="card-num">1</span><h2>Where applications go</h2></div>
    <p class="hint">People send their CV to this email address.</p>
    <div class="email-wrap">
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 7 9-7"/></svg>
      <input name="email" type="email" inputmode="email" autocomplete="off" spellcheck="false" maxlength="120" placeholder="careers@yourcompany.com" aria-label="Application email address" value="${esc(c.email)}">
    </div>
    <p class="check" id="email-check" aria-live="polite"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 4 4L19 7"/></svg><span id="email-check-text"></span></p>
  </section>
  <section class="group">
    <div class="group-head"><span class="card-num">2</span><h2>Open roles on the careers page</h2></div>
    <p class="hint">Add each job you are hiring for. Use the arrows to change the order.</p>
    <div class="roles-top">
      <p class="preview-line">The site will say: <b id="site-says"></b></p>
      <span class="count-pill" id="role-count"></span>
    </div>
    <p class="roles-empty" id="roles-empty" hidden>Add at least one role so people can apply.</p>
    ${listHtml("roles", c.openings.roles, "Add a role")}
  </section>
  <div class="more" id="more">
    <button class="more-toggle" type="button" data-more aria-expanded="false" aria-controls="more-body">
      <span>More page text<small>You can skip this. These words are already written.</small></span>
      <span class="chevron" aria-hidden="true">▾</span>
    </button>
    <div class="more-body" id="more-body">
      <div class="more-inner"><div class="more-pad">
        <p class="more-note">You do not need to change these. Open this only if you want to edit the rest of the page.</p>
        ${mini("Top of the page", "The big heading and the short line under it.",
          fld("hero.heading", "Heading", c.hero.heading, 80) +
          fld("hero.intro", "Intro text (also the search description)", c.hero.intro, 300, true))}
        ${mini("Open roles labels", "Small words around the roles list.",
          `<div class="two">${fld("openings.eyebrow", "Small label", c.openings.eyebrow, 40)}${fld("openings.teamLine", "Second heading line", c.openings.teamLine, 60)}</div>` +
          fld("openings.intro", "Text next to the heading", c.openings.intro, 240) +
          fld("openings.note", "Text after the email line", c.openings.note, 160))}
        ${mini("How to apply", "The steps shown after the roles.",
          `<div class="two">${fld("steps.eyebrow", "Small label", c.steps.eyebrow, 40)}${fld("steps.heading", "Heading", c.steps.heading, 80)}</div>` +
          listHtml("steps", c.steps.items, "Add a step"))}
        ${mini("Why join", "The small cards about working with us.",
          `<div class="two">${fld("whyJoin.eyebrow", "Small label", c.whyJoin.eyebrow, 40)}${fld("whyJoin.heading", "Heading", c.whyJoin.heading, 80)}</div>` +
          listHtml("cards", c.whyJoin.cards, "Add a card"))}
        ${mini("Final call to action", "The last block at the bottom of the page.",
          `<div class="two">${fld("cta.eyebrow", "Small label", c.cta.eyebrow, 40)}${fld("cta.heading", "Heading (Enter makes a new line)", c.cta.heading, 120, true)}</div>`)}
      </div></div>
    </div>
  </div>`;
  state.dirty = false;
  renumber();
  updateEmailCheck();
  updateSaveBar();
}

function renumber() {
  document.querySelectorAll("#edit-form [data-list]").forEach(list => {
    const rows = [...list.querySelectorAll("[data-row]")];
    rows.forEach((row, i) => {
      row.querySelector(".row-num").textContent = String(i + 1).padStart(2, "0");
      row.style.setProperty("--i", i);
      const up = row.querySelector('[data-act="up"]');
      const down = row.querySelector('[data-act="down"]');
      if (up) up.disabled = i === 0;
      if (down) down.disabled = i === rows.length - 1;
    });
  });
  updateRolesMeta();
}

function updateRolesMeta() {
  const list = document.querySelector('#edit-form [data-list="roles"]');
  if (!list) return;
  const n = list.querySelectorAll("[data-row]").length;
  const word = WORDS[n] || n;
  const say = $("site-says");
  if (say) say.textContent = word + " role" + (n === 1 ? "" : "s") + ".";
  const pill = $("role-count");
  if (pill && pill.textContent !== n + (n === 1 ? " role" : " roles")) {
    pill.textContent = n + (n === 1 ? " role" : " roles");
    pill.classList.remove("bump");
    void pill.offsetWidth;
    pill.classList.add("bump");
  }
  const empty = $("roles-empty");
  if (empty) empty.hidden = n > 0;
}

function updateEmailCheck() {
  const input = document.querySelector('#edit-form [name="email"]');
  const box = $("email-check");
  const text = $("email-check-text");
  if (!input || !box || !text) return;
  const v = input.value.trim();
  box.classList.remove("ok", "err");
  if (!v) { text.textContent = ""; return; }
  if (EMAIL_RE.test(v) && v.length <= 120) {
    box.classList.add("ok");
    text.textContent = "Looks good. CVs will come to this address.";
  } else {
    box.classList.add("err");
    text.textContent = "That does not look like an email address.";
  }
}

function setRowWarn(row, text) {
  const el = row.querySelector(".row-warn");
  if (!el) return;
  el.textContent = text || "";
  el.hidden = !text;
}

function updateRowWarn(row) {
  const kind = row.closest("[data-list]").dataset.list;
  const get = k => (row.querySelector(`[data-k="${k}"]`) || { value: "" }).value.trim();
  if (kind === "roles") {
    const miss = [];
    if (!get("title")) miss.push("a job title");
    if (!get("meta")) miss.push("short details");
    setRowWarn(row, miss.length ? "Please add " + miss.join(" and ") + "." : "");
  } else {
    const label = kind === "steps" ? ["a step title", "the step text"] : ["a card title", "the card text"];
    const miss = [];
    if (!get("title")) miss.push(label[0]);
    if (!get("text")) miss.push(label[1]);
    setRowWarn(row, miss.length ? "Please add " + miss.join(" and ") + "." : "");
  }
}

function setSaveMsg(text, kind) {
  const el = $("save-msg");
  el.textContent = text || "";
  el.dataset.kind = kind || "";
  el.classList.toggle("ok", kind === "ok");
  el.classList.toggle("warn", kind === "warn");
}

function markDirty() {
  if (!state.dirty) {
    state.dirty = true;
    updateSaveBar();
  }
}

function updateSaveBar() {
  const btn = $("save");
  if (!btn) return;
  btn.disabled = state.busy || !state.dirty;
  if (state.busy) return;
  const el = $("save-msg");
  if (state.dirty) setSaveMsg("You have unsaved changes.", "warn");
  else if (el.dataset.kind !== "err") setSaveMsg("", "");
}

$("edit-form").addEventListener("click", e => {
  const moreBtn = e.target.closest("[data-more]");
  if (moreBtn) {
    const more = moreBtn.closest(".more");
    const open = !more.classList.contains("open");
    more.classList.toggle("open", open);
    moreBtn.setAttribute("aria-expanded", String(open));
    return;
  }
  const add = e.target.closest("[data-add]");
  if (add) {
    const kind = add.dataset.add;
    const list = document.querySelector(`#edit-form [data-list="${kind}"]`);
    const count = list.querySelectorAll("[data-row]").length;
    if (count >= ROW_MAX[kind]) {
      setSaveMsg("You can add up to " + ROW_MAX[kind] + " " + kind + ".", "err");
      return;
    }
    list.insertAdjacentHTML("beforeend", rowHtml(kind, {}, count, true));
    const row = list.lastElementChild;
    const first = row.querySelector("[data-k]");
    if (first) first.focus();
    markDirty();
    renumber();
    updateSaveBar();
    return;
  }
  const btn = e.target.closest("[data-act]");
  if (!btn) return;
  const row = btn.closest("[data-row]");
  const list = row.parentNode;
  const act = btn.dataset.act;
  if (act === "up" || act === "down") {
    const sib = act === "up" ? row.previousElementSibling : row.nextElementSibling;
    if (!sib) return;
    if (act === "up") list.insertBefore(row, sib);
    else list.insertBefore(sib, row);
    row.classList.remove("row--enter");
    void row.offsetWidth;
    row.classList.add("row--enter");
    markDirty();
    renumber();
    updateSaveBar();
    return;
  }
  if (act === "remove") { row.classList.add("row--ask"); return; }
  if (act === "cancel") { row.classList.remove("row--ask"); return; }
  if (act === "confirm") {
    const kind = list.dataset.list;
    if (list.querySelectorAll("[data-row]").length <= 1) {
      row.classList.remove("row--ask");
      setSaveMsg("Keep at least one " + ROW_WORD[kind] + ". The page needs it.", "err");
      return;
    }
    row.classList.remove("row--ask");
    row.classList.add("row--leave");
    const done = () => { row.remove(); markDirty(); renumber(); updateSaveBar(); };
    if (reduceMotion()) done();
    else setTimeout(done, 250);
  }
});

$("edit-form").addEventListener("input", e => {
  const t = e.target;
  markDirty();
  if (t.name === "email") updateEmailCheck();
  const row = t.closest("[data-row]");
  if (row) updateRowWarn(row);
  updateSaveBar();
});

function collect() {
  const root = $("edit-form");
  const val = name => (root.querySelector(`[name="${name}"]`) || { value: "" }).value;
  const rows = kind =>
    [...root.querySelectorAll(`[data-list="${kind}"] [data-row]`)].map(row => {
      const item = {};
      row.querySelectorAll("[data-k]").forEach(el => { item[el.dataset.k] = el.value; });
      return item;
    });
  return {
    email: val("email").trim(),
    hero: { heading: val("hero.heading"), intro: val("hero.intro") },
    openings: {
      eyebrow: val("openings.eyebrow"),
      intro: val("openings.intro"),
      teamLine: val("openings.teamLine"),
      note: val("openings.note"),
      roles: rows("roles")
    },
    steps: { eyebrow: val("steps.eyebrow"), heading: val("steps.heading"), items: rows("steps") },
    whyJoin: { eyebrow: val("whyJoin.eyebrow"), heading: val("whyJoin.heading"), cards: rows("cards") },
    cta: { eyebrow: val("cta.eyebrow"), heading: val("cta.heading") }
  };
}

function scrollTo(el) {
  if (!el) return;
  if (el.focus) el.focus({ preventScroll: true });
  el.scrollIntoView({ block: "center", behavior: reduceMotion() ? "auto" : "smooth" });
}

function validateClient(c) {
  if (!EMAIL_RE.test(c.email) || c.email.length > 120) {
    scrollTo(document.querySelector('#edit-form [name="email"]'));
    return "Enter a valid email address, like careers@yourcompany.com.";
  }
  const checks = [
    ["roles", c.openings.roles, "role", "Role"],
    ["steps", c.steps.items, "step", "Step"],
    ["cards", c.whyJoin.cards, "card", "Card"]
  ];
  for (const [kind, items, word, Word] of checks) {
    if (!items.length) return "Add at least one " + word + ".";
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const missing = kind === "roles"
        ? !it.title.trim() || !it.meta.trim()
        : !it.title.trim() || !it.text.trim();
      if (missing) {
        const row = document.querySelectorAll(`#edit-form [data-list="${kind}"] [data-row]`)[i];
        if (row) {
          updateRowWarn(row);
          scrollTo(row.querySelector("[data-k]") || row);
        }
        return Word + " " + (i + 1) + " needs more text. Look for the red note.";
      }
    }
  }
  return "";
}

$("save").addEventListener("click", async () => {
  if (state.busy) return;
  const content = collect();
  const problem = validateClient(content);
  if (problem) { setSaveMsg(problem, "err"); return; }
  state.busy = true;
  const btn = $("save");
  setBusy(btn, true, "Saving…", "Save changes");
  updateSaveBar();
  setSaveMsg("Saving changes…", "");
  try {
    const data = await api("save", { content });
    state.content = data.content;
    render(data.content);
    toast(data.local ? "Saved. The page is updated. Open View page to check it." : "Saved. The site updates in about 1 minute.");
  } catch (err) {
    if (err.status === 401) {
      state.busy = false;
      setBusy(btn, false, "", "Save changes");
      return showLogin("Please log in again.");
    }
    setSaveMsg(err.message || "Could not save. Try again.", "err");
  } finally {
    state.busy = false;
    setBusy(btn, false, "", "Save changes");
    updateSaveBar();
  }
});

$("toggle-pw").addEventListener("click", () => {
  const input = $("password");
  const show = input.type === "password";
  input.type = show ? "text" : "password";
  const btn = $("toggle-pw");
  btn.setAttribute("aria-pressed", String(show));
  btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
  input.focus();
});

function setLoginMsg(text) { $("login-msg").textContent = text || ""; }

function shakeCard() {
  const card = $("login-card");
  card.classList.remove("shake", "is-out");
  void card.offsetWidth;
  card.classList.add("shake");
}

function enterEditor() {
  const card = $("login-card");
  const lv = $("login-view");
  card.classList.remove("shake", "is-out");
  $("editor-view").hidden = false;
  window.scrollTo(0, 0);
  if (reduceMotion()) { lv.hidden = true; return; }
  card.classList.add("is-out");
  setTimeout(() => { lv.hidden = true; card.classList.remove("is-out"); }, 270);
}

function showLogin(msg) {
  const card = $("login-card");
  card.classList.remove("is-out", "shake");
  state.dirty = false;
  state.busy = false;
  $("editor-view").hidden = true;
  $("login-view").hidden = false;
  setLoginMsg(msg);
  updateSaveBar();
  setTimeout(() => $("username").focus(), 30);
}

$("username").addEventListener("input", () => setLoginMsg(""));
$("password").addEventListener("input", () => setLoginMsg(""));

$("login-form").addEventListener("submit", async e => {
  e.preventDefault();
  if (state.busy) return;
  const username = $("username").value.trim();
  const password = $("password").value;
  if (!username || !password) {
    setLoginMsg("Enter your username and password.");
    shakeCard();
    (username ? $("password") : $("username")).focus();
    return;
  }
  state.busy = true;
  const btn = $("login-btn");
  setBusy(btn, true, "Logging in…", "Log in");
  setLoginMsg("");
  try {
    await api("login", { username, password });
    $("password").value = "";
    const next = nextTarget();
    if (next) { location.href = next; return; }
    const data = await api("get");
    if (!data.content) throw new Error("The careers text file was not found.");
    state.content = data.content;
    render(data.content);
    $("who").textContent = "Signed in as " + data.user;
    state.busy = false;
    setBusy(btn, false, "", "Log in");
    enterEditor();
  } catch (err) {
    const msg = err.status === 401 ? "Wrong username or password. Try again." : (err.message || "Could not log in. Try again.");
    setLoginMsg(msg);
    shakeCard();
    $("password").select();
  } finally {
    state.busy = false;
    setBusy(btn, false, "", "Log in");
  }
});

$("logout").addEventListener("click", async () => {
  if (state.dirty && !window.confirm("You have unsaved changes. Log out and lose them?")) return;
  try { await api("logout", {}); } catch {}
  state.content = null;
  $("password").value = "";
  showLogin("");
});

window.addEventListener("beforeunload", e => {
  if (state.dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});

(async function load() {
  try {
    const data = await api("get");
    const next = nextTarget();
    if (next) { location.replace(next); return; }
    if (!data.content) throw new Error("The careers text file was not found.");
    state.content = data.content;
    render(data.content);
    $("who").textContent = "Signed in as " + data.user;
    $("login-view").hidden = true;
    $("editor-view").hidden = false;
  } catch (err) {
    showLogin(err.status === 401 ? "" : (err.message || ""));
  }
})();
