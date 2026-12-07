// V5.0: direction A, drawn in Compositions' shell. Static wireframes for the record, not an implementation.
// v50.html#scene=<name>&steps=<n>&sel=<k>  — the scenes are listed in SCENES below; shoot-v50.cjs captures them.
"use strict";

// One journey, cut to 3, 9, 12 or 20 steps. Its first three steps are the V4 review's "Bring a teammate on board".
const STEPS = [
  { t: "Invite a teammate", d: "A dialog for inviting teammates to the workspace.", k: "dialog", acts: [["send_invitations", ["Send invitations"]]], on: ["send_invitations"] },
  { t: "Notification settings", d: "A settings panel for notification preferences.", k: "settings", acts: [["save_preferences", ["Save preferences"]], ["restore_defaults", ["Restore defaults"]]], on: ["save_preferences"] },
  { t: "The project", d: "A project workspace with tabs for overview, activity and access.", k: "tabs", acts: [], on: [] },
  { t: "Sign up", d: "A sign-up form asking for a name and an email, with a clear call to action.", k: "form", acts: [["create_account", ["Create account"]]], on: ["create_account"] },
  { t: "Verify your email", d: "Tell them a link is on its way, and let them send it again.", k: "message", acts: [["resend_email", ["Resend email"]]], on: [] },
  { t: "Create a workspace", d: "Name the workspace and choose its address.", k: "form", acts: [["create_workspace", ["Create workspace"]]], on: ["create_workspace"] },
  { t: "Choose a plan", d: "Compare the plans and choose one.", k: "cols", acts: [["choose", ["Choose Basic", "Choose Team", "Choose Business"]]], on: ["choose"] },
  { t: "Billing details", d: "Collect a billing address and a payment method.", k: "form", acts: [["save_billing_details", ["Save billing details"]]], on: ["save_billing_details"] },
  { t: "Confirm payment", d: "Confirm the amount before paying.", k: "dialog", acts: [["pay_now", ["Pay now"]]], on: ["pay_now"] },
  { t: "Import customers", d: "Upload a file of customers to start with.", k: "form", acts: [["start_import", ["Start import"]]], on: ["start_import"] },
  { t: "Import status", d: "A panel showing the status of a running customer import.", k: "status", acts: [["pause_import", ["Pause import"]], ["retry_rejected_rows", ["Retry rejected rows"]]], on: [] },
  { t: "Review the import", d: "The imported customers, with the rows that were rejected.", k: "table", acts: [["looks_right", ["Looks right"]]], on: ["looks_right"] },
  { t: "Order detail", d: "The detail view for a single customer order.", k: "detail", acts: [["download_invoice", ["Download invoice"]], ["start_a_return", ["Start a return"]]], on: ["start_a_return"] },
  { t: "Customer context", d: "A side panel showing customer context next to a support ticket.", k: "detail", acts: [["open_full_profile", ["Open full profile"]]], on: [] },
  { t: "Support tickets", d: "The tickets that are still open, newest first.", k: "table", acts: [], on: [] },
  { t: "Reply to a ticket", d: "Write a reply and send it.", k: "form", acts: [["send_reply", ["Send reply"]]], on: ["send_reply"] },
  { t: "Book a call", d: "A screen to book a consultation time.", k: "cols", acts: [["confirm", ["Confirm booking"]], ["cancel", ["Start over"]]], on: ["confirm"] },
  { t: "Expense report", d: "Fill in an expense report and submit it for approval.", k: "form", acts: [["save_draft", ["Save draft"]], ["submit_for_approval", ["Submit for approval"]]], on: ["submit_for_approval"] },
  { t: "Team access", d: "Who can see the project, and their roles.", k: "table", acts: [["change_role", ["Change role"]]], on: [] },
  { t: "Delete the project", d: "A danger zone panel for deleting a project, with a confirmation step.", k: "danger", acts: [["delete_project_and_all_data", ["Delete project and all data"]]], on: ["delete_project_and_all_data"], inert: ["Delete project", "Keep project"] },
];

const P = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
const scene = P.scene || "storyboard";
const N = Number(P.steps || 3);
const W = window.innerWidth;
const layout = W >= 1440 ? "wide" : W >= 900 ? "medium" : "narrow";
const steps = STEPS.slice(0, N).map((s, i) => ({ ...s, n: i + 1 }));
const sel = Math.min(N, Number(P.sel || (N <= 3 ? 2 : Math.ceil(N * 0.6))));
// Scene-specific step states.
if (scene === "states" || scene === "removed" || scene === "refused") {
  steps[1].state = "waiting"; // its screen is not built yet
  steps[2].state = "removed"; // its screen was removed
  if (steps[3]) steps[3].state = "refused"; // its screen does not pass the rules now
}
if (scene === "outline") steps.forEach((s, i) => { if (i >= 2) s.state = "waiting"; });

const h = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const icon = {
  list: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="1.5" y="2" width="13" height="12" rx="2"/><path d="M6 2v12"/></svg>',
  insp: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="1.5" y="2" width="13" height="12" rx="2"/><path d="M10 2v12"/></svg>',
  over: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="1.5" y="2" width="5" height="5" rx="1"/><rect x="9.5" y="2" width="5" height="5" rx="1"/><rect x="1.5" y="9" width="5" height="5" rx="1"/><rect x="9.5" y="9" width="5" height="5" rx="1"/></svg>',
  story: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2.5" y="1.5" width="11" height="8" rx="1"/><path d="M1.5 12.5h3M6.5 12.5h3M11.5 12.5h3"/></svg>',
  screen: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="1.5" width="12" height="13" rx="1.5"/></svg>',
  outline: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2 3h1M5 3h9M2 8h1M5 8h9M2 13h1M5 13h9"/></svg>',
  prev: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M10 3 5 8l5 5"/></svg>',
  next: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m6 3 5 5-5 5"/></svg>',
};

// A screen's small picture, by kind. The real workspace draws these live and inert with its registry (criterion 11).
function mini(kind) {
  const m = {
    dialog: '<div class="mp dialog"><i class="h"></i><i class="t"></i><i class="f"></i><i class="b"></i></div>',
    settings: '<div class="mp"><i class="h"></i><i class="s"></i><i class="s"></i><i class="s"></i><i class="b"></i></div>',
    tabs: '<div class="mp"><i class="h"></i><i class="t" style="width:80%"></i><i class="f" style="height:34px"></i></div>',
    form: '<div class="mp"><i class="h"></i><i class="f"></i><i class="f"></i><i class="b"></i></div>',
    message: '<div class="mp"><i class="h"></i><i></i><i class="s"></i><i class="b" style="width:36%"></i></div>',
    cols: '<div class="mp cols"><i class="h"></i><i></i><i></i><i></i></div>',
    status: '<div class="mp"><i class="h"></i><i class="f" style="height:8px"></i><i class="s"></i><i class="b"></i></div>',
    table: '<div class="mp"><i class="h"></i><i></i><i></i><i></i><i></i></div>',
    detail: '<div class="mp"><i class="h"></i><i class="s"></i><i></i><i class="s"></i><i class="b"></i></div>',
    danger: '<div class="mp dialog"><i class="h"></i><i class="t"></i><i class="b" style="background:#dc2626"></i></div>',
  };
  return m[kind] || m.form;
}

// A screen at full size on the artboard (hand-drawn: the real artboard is the canvas, drawn by the registry).
function full(s) {
  const btns = s.acts.flatMap(([, w]) => w);
  const body = {
    dialog: `<p>${esc(s.d)}</p><div class="s-label">Email addresses</div><div class="s-area"></div>`,
    settings: '<div class="s-row"><span class="s-sw"></span>Email me a weekly summary</div><div class="s-row"><span class="s-sw off"></span>Mentions only</div><div class="s-row"><span class="s-sw"></span>Include weekends</div>',
    tabs: '<div class="s-row" style="gap:18px;border-bottom:1px solid #e4e4e7;padding-bottom:8px"><b>Overview</b><span>Activity</span><span>Access</span></div><div class="s-area" style="height:110px"></div>',
    form: '<div class="s-label">Name</div><div class="s-input"></div><div class="s-label">Email</div><div class="s-input"></div>',
    message: `<p>${esc(s.d)}</p>`,
    cols: '<div class="s-row" style="align-items:stretch"><div class="s-area" style="flex:1;height:96px"></div><div class="s-area" style="flex:1;height:96px"></div><div class="s-area" style="flex:1;height:96px"></div></div>',
    status: '<div class="s-input" style="height:10px"></div><p>1,284 of 2,000 rows imported · 16 rejected</p>',
    table: '<div class="s-input"></div><div class="s-input"></div><div class="s-input"></div><div class="s-input"></div>',
    detail: '<p>Order 10432 · placed 3 December · 3 items</p><div class="s-area"></div>',
    danger: '<p>Deleting removes the project, its screens and its journeys.</p><div class="s-btn" style="background:#dc2626">Delete project</div><div style="border:1px solid #e4e4e7;border-radius:8px;padding:14px;display:grid;gap:8px;box-shadow:0 6px 18px rgba(0,0,0,.14)"><b style="font-size:14px;font-weight:600">Delete this project?</b><p>This can\'t be undone.</p><div class="s-btn" style="background:#dc2626">Delete project and all data</div><div class="s-btn ghost">Keep project</div></div>',
  }[s.k];
  if (s.k === "danger") return `<div class="paper screen"><h3>${esc(s.t)}</h3>${body}</div>`;
  return `<div class="paper screen"><h3>${esc(s.t)}</h3>${body}${btns.map((w, i) => `<div class="s-btn${i && btns.length > 1 ? " ghost" : ""}">${esc(w)}</div>`).join("")}</div>`;
}

const wordsOf = (s) => s.on.map((name) => s.acts.find(([n]) => n === name)).filter(Boolean).flatMap(([, w]) => w);
function card(s, extra = "") {
  const cur = s.n === sel ? ' aria-current="true"' : "";
  if (s.state === "waiting") return `<div class="card waiting"${cur} data-step="${s.n}"><div class="pic">${esc(s.d)}<span class="flag wait">Waiting</span></div><div class="t"><i>${s.n}</i>${esc(s.t)}</div><div class="w">Its screen isn't built yet</div>${extra}</div>`;
  if (s.state === "removed") return `<div class="card removed"${cur} data-step="${s.n}"><div class="pic">Its screen was removed.<span class="flag">Fix</span></div><div class="t"><i>${s.n}</i>${esc(s.t)}</div><div class="w">Choose another screen</div>${extra}</div>`;
  if (s.state === "refused") return `<div class="card refused"${cur} data-step="${s.n}"><div class="pic">This screen doesn't pass the design system's rules now.<span class="flag">Fix</span></div><div class="t"><i>${s.n}</i>${esc(s.t)}</div><div class="w">Open it to see why</div>${extra}</div>`;
  const w = wordsOf(s);
  return `<div class="card"${cur} data-step="${s.n}"><div class="pic">${mini(s.k)}</div><div class="t"><i>${s.n}</i>${esc(s.t)}</div><div class="w">${w.length ? `Moves on: <q>${esc(w[0])}</q>${w.length > 1 ? ` +${w.length - 1}` : ""}` : "Next moves on"}</div>${extra}</div>`;
}

// ---------------------------------------------------------------- the frame
function appBar() {
  const narrow = layout === "narrow";
  return `<header class="bar"><span class="mark"><i></i>${narrow ? "" : "Composer"}</span>${narrow ? "" : '<span class="crumb">Projects /</span>'}<span class="chip"><b>Northwind onboarding</b>${narrow ? "" : "<span>This device only · shadcn/ui</span>"}</span><nav class="places"><a aria-current="page">Build</a><a>Compositions</a>${narrow ? "" : "<a>Design system</a>"}</nav><div class="util">${narrow ? "" : "<span>Export</span><span>Settings</span>"}</div></header>`;
}

function toolbar({ name, focus, walk, panels = true, hasInsp = true }) {
  const narrow = layout === "narrow";
  const lab = (t) => (narrow ? `<span class="sr">${t}</span>` : t);
  const focusSeg = focus ? `<div class="seg" role="group" aria-label="Focus"><button aria-pressed="${focus === "overview"}" title="Overview (1)">${icon.over}${lab("Overview")}</button><button aria-pressed="${focus === "storyboard"}" title="Storyboard (2)">${icon.story}${lab("Storyboard")}</button><button aria-pressed="${focus === "screen"}" title="Screen (3)">${icon.screen}${lab("Screen")}</button></div>` : "";
  const mode = walk ? `<div class="seg" role="group" aria-label="Mode"><button aria-pressed="false">Edit</button><button aria-pressed="true">Walk through</button></div><span class="walklabel">${narrow ? "Nothing is sent" : "Walkthrough · nothing is sent"}</span>` : focus ? '<div class="seg" role="group" aria-label="Mode"><button aria-pressed="true">Edit</button><button aria-pressed="false">Walk through</button></div>' : "";
  const listOpen = P.list === "1" || (layout === "wide" && !walk && P.list !== "0");
  const inspOpen = hasInsp && P.insp !== "0" && layout !== "narrow";
  return `<div class="tb"><h1>${esc(name)}</h1><span class="brk"></span>${mode}<span class="spacer"></span>${focusSeg}${panels ? `<button class="tog" aria-pressed="${listOpen}" title="Journeys and screens">${icon.list}</button><button class="tog" aria-pressed="${inspOpen}" title="Inspector">${icon.insp}</button>` : ""}</div>`;
}

function listPanel({ empty = false, current = "j1" } = {}) {
  if (empty) {
    return `<aside class="list"><button class="btn btn--primary newbtn">New…</button><h2>This project</h2><div class="empty-def"><span>Nothing kept yet.</span><span><b>A screen</b> is one design you keep from Build.</span><span><b>A journey</b> puts screens in order, to walk through them.</span><span><b>A composition</b> is a screen an agent fills with data. It lives in Compositions, and each version is approved before agents use it.</span></div><details><summary>The design system's examples (11)</summary></details></aside>`;
  }
  const jr = [["j1", "Bring a new customer on board", `${N} steps`], ["j2", "Bring a teammate on board", "3 steps"], ["j3", "Bring a teammate on board", "2 steps · starts at Sign up"]];
  const sc = [["Invite a teammate", "dialog"], ["Notification settings", "settings"], ["Sign up", "form"], ["Choose a plan", "cols"], ["Order detail", "detail"]];
  return `<aside class="list"><button class="btn btn--primary newbtn">New…</button><h2>Journeys</h2>${jr.map(([id, t, c]) => `<div class="item"${id === current ? ' aria-current="true"' : ""}><span>${esc(t)}<small>${esc(c)}</small></span></div>`).join("")}<h2>Screens</h2>${sc.map(([t, k]) => `<div class="item"${current === t ? ' aria-current="true"' : ""}><span class="tiny" style="background:#fff;position:relative;overflow:hidden">${mini(k)}</span><span>${esc(t)}</span></div>`).join("")}<details><summary>The design system's examples (11)</summary></details></aside>`;
}

function stepInspector(s) {
  const head = `<h3>Step ${s.n}</h3><div class="sub">${esc(s.t)} · in “Bring a new customer on board”</div>`;
  if (s.state === "waiting") {
    return `<aside class="insp">${head}<div class="field"><label>Title</label><div class="input">${esc(s.t)}</div></div><div class="field"><label>What happens here</label><div class="input area">${esc(s.d)}</div></div><div class="field"><label>Screen</label><div class="note">Waiting for its screen. Build it from this sentence, or choose one you've kept.</div><div class="fix"><button class="btn btn--primary">Build this screen</button><button class="btn">Choose a screen…</button></div></div><details class="tech"><summary>Technical details</summary></details></aside>`;
  }
  if (s.state === "removed") {
    return `<aside class="insp">${head}<div class="field"><label>Title</label><div class="input">${esc(s.t)}</div></div><div class="field"><label>What happens here</label><div class="input area">${esc(s.d)}</div></div><div class="field"><label>Screen</label><div class="note" style="border-color:var(--warn)">Its screen was removed from this project. The step keeps its title and sentence.</div><div class="fix"><button class="btn btn--primary">Choose another screen…</button><button class="btn">Wait for a new one</button></div></div><details class="tech"><summary>Technical details</summary></details></aside>`;
  }
  if (s.state === "refused") {
    return `<aside class="insp">${head}<div class="field"><label>Screen</label><div class="scr"><span class="pic">${mini(s.k)}</span><span>${esc(s.t)}<small>Kept 5 Dec</small></span></div><div class="note" style="border-color:var(--warn);margin-top:8px">It doesn't pass the design system's rules now: it uses Breadcrumb, which this design system can't show. Walk through shows the step without it.</div><div class="fix"><button class="btn">Open this screen</button><button class="btn">Choose another screen…</button></div></div><details class="tech"><summary>Technical details</summary></details></aside>`;
  }
  const rows = s.acts.map(([name, words]) => `<div class="check"><i class="${s.on.includes(name) ? "on" : ""}"></i><span>${words.map((w) => `“${esc(w)}”`).join(" or ")}${s.on.includes(name) ? ` <small style="color:var(--fg-3)">· ${s.n === N ? "ends the journey" : `goes to step ${s.n + 1}`}</small>` : ""}</span></div>`).join("");
  const none = s.acts.length === 0 ? '<p class="nomove">Nothing on this screen sends anything, so only Next moves on.</p>' : "";
  const inertNote = s.inert ? `<p class="nomove">${s.inert.map((w) => `“${esc(w)}”`).join(" and ")} open and close a dialog on this screen, so they can't move on.</p>` : "";
  const stale = P.stale === "1" ? '<div class="stale"><span>“Continue” is no longer on this screen.</span><button class="btn">Remove</button></div>' : "";
  return `<aside class="insp">${head}<div class="field"><label>Title</label><div class="input ph">Same as its screen</div></div><div class="field"><label>What happens here</label><div class="input area">${esc(s.d)}</div></div><div class="field"><label>Screen</label><div class="scr"><span class="pic">${mini(s.k)}</span><span>${esc(s.t)}<small>Kept 5 Dec · used in 2 journeys</small></span></div><button class="btn" style="margin-top:6px">Choose another screen…</button></div><div class="field"><label>Moves on when someone presses</label><div class="moves">${rows}${none}${inertNote}${stale}</div></div><details class="tech"><summary>Technical details</summary></details></aside>`;
}

function screenInspector() {
  return `<aside class="insp"><h3>Screen</h3><div class="sub">Notification settings · kept 5 Dec</div><div class="field"><label>Name</label><div class="input">Notification settings</div></div><div class="field"><label>Used in</label><ul class="uses"><li>Bring a new customer on board · step 2</li><li>Bring a teammate on board · step 2</li></ul></div><div class="field"><label>Reuse it with other data</label><p class="nomove" style="margin:0">Start a composition for it: an agent fills it with different data, and each version is approved before agents use it. <a style="color:var(--accent)">Open Compositions</a></p></div><div class="fix"><button class="btn">Add to a journey…</button><button class="btn">Remove…</button></div><details class="tech"><summary>Technical details</summary></details></aside>`;
}

// ---------------------------------------------------------------- the stage
function strip() {
  return `<div class="strip"><div class="strip-head"><span class="pos">Step ${sel} of ${N}</span><span class="spacer"></span><span class="arr">${icon.prev}</span><span class="arr">${icon.next}</span></div><div class="strip-row" role="listbox" tabindex="0" aria-label="Steps" aria-activedescendant="s${sel}">${steps.map((s) => card(s)).join("")}<div class="card add">+ Add a step</div></div></div>`;
}
function above(s) {
  return `<div class="above"><span class="n">Step ${s.n} · ${esc(s.t)}</span><span class="says">${esc(s.d)}</span></div>`;
}
function artboard(s, art) {
  let inner;
  if (s.state === "waiting") inner = `<div class="state-box"><h3>Waiting for its screen</h3><p>${esc(s.d)}</p><div class="row"><button class="btn btn--primary">Build this screen</button><button class="btn">Choose a screen…</button></div></div>`;
  else if (s.state === "removed") inner = '<div class="state-box warn"><h3>Its screen was removed</h3><p>This step keeps its title and sentence. Choose another screen, or let it wait for a new one.</p><div class="row"><button class="btn btn--primary">Choose another screen…</button><button class="btn">Wait for a new one</button></div></div>';
  else if (s.state === "refused") inner = '<div class="state-box warn"><h3>This screen doesn\'t pass the rules now</h3><p>It uses Breadcrumb, which this design system can\'t show, so nothing is drawn.</p><div class="row"><button class="btn">Open this screen</button><button class="btn">Choose another screen…</button></div></div>';
  else inner = full(s);
  return `<div class="board" style="--art:${art}px">${inner}</div>`;
}

function stageFor(focus, { walk = false } = {}) {
  const s = steps[sel - 1];
  if (focus === "overview") {
    return `<main class="stage"><div class="over"><h2>${N} steps · select one to edit it, or open it on the storyboard</h2><div class="over-grid">${steps.map((x) => card(x, `<div class="d">${esc(x.d)}</div>`)).join("")}<div class="card add">+ Add a step</div></div></div></main>`;
  }
  if (focus === "screen") {
    const dots = steps.map((x) => `<i class="${x.n === sel ? "on" : ""}"></i>`).join("");
    return `<main class="stage">${above(s)}${artboard(s, 760)}<div class="mini"><span class="arr">${icon.prev}</span><span>Step ${sel} of ${N}</span><span class="dots">${dots}</span><span class="spacer"></span><span class="arr">${icon.next}</span></div></main>`;
  }
  if (focus === "outline") {
    return `<main class="stage"><div class="outline"><ol>${steps.map((x) => `<li${x.n === sel ? ' aria-current="true"' : ""}><span class="num">${x.n}</span><span><span class="ttl">${esc(x.t)}</span><br><span class="sent">${esc(x.d)}</span></span><span class="st${x.state === "waiting" ? " wait" : ""}">${x.state === "waiting" ? "Waiting · <a style='color:var(--accent)'>Build this screen</a>" : "Screen kept"}</span></li>`).join("")}</ol></div></main>`;
  }
  if (walk) {
    return `<main class="stage">${above(s)}${artboard(s, 560)}<div class="walkbar"><button class="btn">${icon.prev} Previous</button><span class="pos">Step ${sel} of ${N}</span><button class="btn">Next ${icon.next}</button><span class="spacer"></span><button class="btn">Start over</button></div></main>`;
  }
  return `<main class="stage">${above(s)}${artboard(s, layout === "narrow" ? 560 : 520)}${strip()}</main>`;
}

// ---------------------------------------------------------------- scenes
function cols(listOpen, inspOpen) {
  if (layout === "narrow") return "minmax(0,1fr)";
  if (layout === "medium") return listOpen ? "260px minmax(0,1fr)" : inspOpen ? "minmax(0,1fr) 320px" : "minmax(0,1fr)";
  return [listOpen ? "260px" : "", "minmax(0,1fr)", inspOpen ? "320px" : ""].filter(Boolean).join(" ");
}

function workspace({ name, focus, walk = false, list, insp, stage }) {
  const listOpen = layout === "wide" ? (walk ? P.list === "1" : P.list !== "0") : layout === "medium" ? P.list === "1" : false;
  const inspOpen = !insp || layout === "narrow" ? false : layout === "medium" ? !listOpen && P.insp !== "0" : P.insp !== "0";
  document.body.append(h(appBar()), h(toolbar({ name, focus, walk, hasInsp: !!insp })));
  const shell = h(`<div class="shell" style="--cols:${cols(listOpen, inspOpen)}"></div>`);
  if (listOpen) shell.append(h(list));
  shell.append(h(stage));
  if (inspOpen && insp) shell.append(h(insp));
  document.body.append(shell);
  if (layout === "narrow" && P.sheet === "insp" && insp) document.body.append(h('<div class="scrim"></div>'), h(`<div class="sheet right" role="dialog" aria-modal="true" aria-label="Inspector"><div class="sh-head"><b>Inspector</b><button class="btn">Close</button></div>${insp.replace(/^<aside class="insp">/, '<div class="insp" style="border:0">').replace(/<\/aside>$/, "</div>")}</div>`));
  if (layout === "narrow" && P.sheet === "list") document.body.append(h('<div class="scrim"></div>'), h(`<div class="sheet left" role="dialog" aria-modal="true" aria-label="Journeys and screens"><div class="sh-head"><b>Journeys and screens</b><button class="btn">Close</button></div>${list.replace(/^<aside class="list">/, '<div class="list">').replace(/<\/aside>$/, "</div>")}</div>`));
}

const JOURNEY = "Bring a new customer on board";
const SCENES = {
  // A new project's Build opens on its starting points (K3), with the list's one-sentence definitions.
  "new-project": () => {
    // V4.1 kept: availability first, the request with its two kinds, then examples and an outline. A3: an empty Build says why.
    const starts = [["Invite a teammate", "A dialog", "dialog"], ["Notification settings", "A settings panel", "settings"], ["Sign up", "A form", "form"], ["Order detail", "A record", "detail"], ["Import status", "A status panel", "status"], ["Choose a plan", "Three columns", "cols"]];
    workspace({ name: "Build", list: listPanel({ empty: true }), insp: null, stage: `<main class="stage"><div class="first"><div class="note">No model is connected, so your own words build an example. <a style="color:var(--accent)">Connect a local model in Settings</a></div><div class="ask"><div class="seg" role="group" aria-label="What to build"><button aria-pressed="true">A screen</button><button aria-pressed="false">A journey</button></div><div class="input ph">Describe the screen you need</div><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><button class="btn btn--primary" aria-disabled="true" style="opacity:.55">Build</button><span style="color:var(--fg-3);font-size:13px">Say what the screen is for first, or start from an example below.</span></div></div><div><h2 style="font-size:16px;margin:0 0 10px">Start from an example</h2><div class="starts">${starts.map(([t, d, k]) => `<div class="start"><div class="pic">${mini(k)}</div><b>${esc(t)}</b><small>${esc(d)}</small></div>`).join("")}</div></div><div><h2 style="font-size:16px;margin:0 0 10px">Or outline a journey</h2><div class="start" style="max-width:420px"><b>Bring a teammate on board</b><small>Invite a teammate, set their notifications, show them the project. Three steps, outlined first; their screens come later.</small></div></div></div></main>` });
  },
  // One screen selected: the artboard alone, and the Inspector for a screen, which says where it is used.
  screen: () => {
    const s = STEPS[1];
    workspace({ name: "Notification settings", list: listPanel({ current: "Notification settings" }), insp: screenInspector(), stage: `<main class="stage"><div class="above"><span class="n">Screen</span><span class="says">${esc(s.d)}</span></div>${artboard({ ...s, n: 2 }, 560)}</main>` });
  },
  // New…: one menu for the three things a designer makes here.
  new: () => {
    SCENES.screen();
    const list = document.querySelector(".list .newbtn") || document.querySelector(".tb h1");
    const r = list.getBoundingClientRect();
    const m = h('<div class="menu" role="menu"><div class="mi"><b>Screen</b><small>Describe it, or start from an example</small></div><hr><div class="mi"><b>Journey from an outline</b><small>Write the steps first; their screens come later</small></div><div class="mi"><b>Journey from screens you\'ve kept</b><small>Choose them in order</small></div><div class="mi"><b>Blank journey</b><small>Add steps one at a time</small></div></div>');
    m.style.left = `${Math.max(8, Math.min(r.left, W - 330))}px`;
    m.style.top = `${r.bottom + 6}px`;
    document.body.append(m);
  },
  overview: () => workspace({ name: JOURNEY, focus: "overview", list: listPanel(), insp: stepInspector(steps[sel - 1]), stage: stageFor("overview") }),
  storyboard: () => workspace({ name: JOURNEY, focus: "storyboard", list: listPanel(), insp: stepInspector(steps[sel - 1]), stage: stageFor("storyboard") }),
  screen3: () => workspace({ name: JOURNEY, focus: "screen", list: listPanel(), insp: stepInspector(steps[sel - 1]), stage: stageFor("screen") }),
  outline: () => workspace({ name: "Bring a teammate on board", focus: "overview", list: listPanel(), insp: stepInspector(steps[sel - 1]), stage: stageFor("outline") }),
  states: () => workspace({ name: JOURNEY, focus: "storyboard", list: listPanel(), insp: stepInspector(steps[sel - 1]), stage: stageFor("storyboard") }),
  walk: () => workspace({ name: JOURNEY, focus: null, walk: true, list: listPanel(), insp: null, stage: stageFor("storyboard", { walk: true }) }),
  "walk-end": () => workspace({ name: JOURNEY, focus: null, walk: true, list: listPanel(), insp: null, stage: `<main class="stage"><div class="board" style="align-items:center"><div class="endcard"><h2>End of the journey</h2><p>You walked all ${N} steps. Nothing was sent, and nothing was kept between steps.</p><ol style="columns:${N > 6 ? 2 : 1}">${steps.map((s) => `<li>${esc(s.t)}</li>`).join("")}</ol><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><button class="btn btn--primary">Start over</button><button class="btn">Back to editing step ${N}</button></div></div></div></main>` }),
  // Focus exploration: two alternatives to the recommended stops, drawn at 12 steps.
  "cmp-zoom": () => {
    // Each artboard is drawn at full size and scaled down as a whole, as a zoom would.
    workspace({ name: JOURNEY, focus: "overview", list: listPanel(), insp: stepInspector(steps[sel - 1]), stage: `<main class="stage"><div class="zoomrow">${steps.map((s) => `<div class="z"><div class="frame">${full(s)}</div><small>${s.n} ${esc(s.t)}</small></div>`).join("")}</div></main>` });
    for (const f of document.querySelectorAll(".zoomrow .frame")) f.style.setProperty("--k", String(f.clientWidth / 520));
    const k = document.querySelector(".zoomrow .frame").clientWidth;
    document.body.append(h(`<div class="cmp-note">Alternative: continuous zoom, “fit the journey”. Every artboard shrinks to the same scale: at ${N} steps each is ${k} px wide, about ${Math.round((k / 520) * 100)}% of its size, and nothing on it can be read.</div>`));
  },
  "cmp-views": () => {
    document.body.append(h(appBar()), h(`<div class="tb"><h1>Journeys</h1><span class="spacer"></span><button class="btn">Open the editor</button></div>`), h(`<div class="shell" style="--cols:minmax(0,1fr)"><main class="stage"><div class="over"><h2>${esc(JOURNEY)} · ${N} steps</h2><div class="over-grid">${steps.map((x) => card(x, `<div class="d">${esc(x.d)}</div>`)).join("")}</div></div></main></div>`));
    document.body.append(h('<div class="cmp-note">Alternative: a separate Overview page. It has room, but no Inspector and no list: to change a step you leave it, and find the step again in the editor.</div>'));
  },
};

(SCENES[scene] || SCENES.storyboard)();
// Keep the selected card in view (criterion 12), as the workspace would on selection.
document.querySelector(".strip-row .card[aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" });
document.querySelector(".over-grid .card[aria-current]")?.scrollIntoView({ block: "nearest" });
document.title = `V5.0 · ${scene} · ${N} steps`;
