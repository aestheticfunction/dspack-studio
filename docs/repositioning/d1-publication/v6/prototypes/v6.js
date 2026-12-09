// V6.0 exploration: static wireframes for the record, not an implementation.
// v6.html#scene=<name>&theme=light  — SCENES at the foot of this file; shoot-v6.cjs captures them.
"use strict";
const P = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
const scene = P.scene || "b-draft";
if (P.theme === "light") document.documentElement.dataset.theme = "light";
const W = window.innerWidth;
const narrow = W <= 720;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const I = {
  chev: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m4 6 4 4 4-4"/></svg>',
  list: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="1.5" y="2" width="13" height="12" rx="2"/><path d="M6 2v12"/></svg>',
  insp: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="1.5" y="2" width="13" height="12" rx="2"/><path d="M10 2v12"/></svg>',
  over: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="1.5" y="2" width="5" height="5" rx="1"/><rect x="9.5" y="2" width="5" height="5" rx="1"/><rect x="1.5" y="9" width="5" height="5" rx="1"/><rect x="9.5" y="9" width="5" height="5" rx="1"/></svg>',
  story: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2.5" y="1.5" width="11" height="8" rx="1"/><path d="M1.5 12.5h3M6.5 12.5h3M11.5 12.5h3"/></svg>',
  screen: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="1.5" width="12" height="13" rx="1.5"/></svg>',
  outline: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2 3h1M5 3h9M2 8h1M5 8h9M2 13h1M5 13h9"/></svg>',
  more: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><circle cx="3" cy="8" r="1.3"/><circle cx="8" cy="8" r="1.3"/><circle cx="13" cy="8" r="1.3"/></svg>',
  search: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3.5 3.5"/></svg>',
  check: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 8.5 3.2 3L13 4.5"/></svg>',
  x: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m4 4 8 8M12 4l-8 8"/></svg>',
  drag: '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><circle cx="5" cy="4" r="1.2"/><circle cx="11" cy="4" r="1.2"/><circle cx="5" cy="8" r="1.2"/><circle cx="11" cy="8" r="1.2"/><circle cx="5" cy="12" r="1.2"/><circle cx="11" cy="12" r="1.2"/></svg>',
  plus: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 3v10M3 8h10"/></svg>',
  settings: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="8" cy="8" r="2.4"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"/></svg>',
};

// ——— Pictures of the design system's screens (the real workspace draws these live, inert, with its registry). ———
const BIG = {
  expense: () => `<div class="paper screen"><h3>Submit an expense</h3><p>Use the name printed on the receipt, not the parent company.</p>
    <div class="s-label">Merchant</div><div class="s-input"></div><div class="s-label">Amount in USD</div><div class="s-input"></div>
    <div class="s-label">Reimbursement method</div><div class="s-row"><span class="s-radio"></span>Add to the next payroll run</div><div class="s-row"><span class="s-radio"></span>Bank transfer within five working days</div>
    <div class="s-label">Business purpose</div><div class="s-area"></div><div class="s-actions"><span class="s-btn ghost">Save draft</span><span class="s-btn">Submit for approval</span></div></div>`,
  invite: () => `<div class="paper s-dialog-wrap"><div class="s-dialog"><h3 style="margin:0;font-size:17px">Invite people to Northwind</h3><p style="margin:0;color:#71717a;font-size:13px">Each person receives an email invitation that expires in seven days.</p>
    <div class="s-label">Email addresses</div><div class="s-area"></div><div class="s-label">Role</div><div class="s-input"></div><div class="s-actions"><span class="s-btn ghost">Cancel</span><span class="s-btn">Send invitations</span></div></div></div>`,
  notify: () => `<div class="paper screen"><h3>Notifications</h3><p>Changes are saved as you make them.</p><div class="s-hr"></div>
    <div class="s-row"><span class="s-sw"></span>A ticket is assigned to me</div><div class="s-row"><span class="s-sw"></span>A customer replies to a ticket I own</div><div class="s-row"><span class="s-sw off"></span>A production deploy fails</div>
    <div class="s-hr"></div><div class="s-label">Weekly digest</div><div class="s-row"><span class="s-radio"></span>Monday morning</div><div class="s-row"><span class="s-radio"></span>Friday afternoon</div></div>`,
};
const MINI = {
  dialog: '<div class="mp dialog"><i class="h"></i><i class="t"></i><i class="f"></i><i class="b"></i></div>',
  form: '<div class="mp"><i class="h"></i><i class="f"></i><i class="f"></i><i class="s"></i><i class="b"></i></div>',
  settings: '<div class="mp"><i class="h"></i><i class="t"></i><i></i><i class="s"></i><i></i><i class="s"></i></div>',
  table: '<div class="mp"><i class="h"></i><i class="f"></i><i class="t"></i><i class="t"></i><i class="t"></i><i class="t"></i></div>',
  cols: '<div class="mp cols"><i class="h"></i><i></i><i></i><i></i></div>',
  detail: '<div class="mp"><i class="h"></i><i class="s"></i><i></i><i class="t"></i><i class="f"></i></div>',
  danger: '<div class="mp"><i class="h"></i><i class="t"></i><i class="b" style="background:#dc2626"></i></div>',
};
const EXAMPLES = [
  ["Invite teammates dialog", "A short task over the page", "dialog"], ["Expense report submission", "A form to fill in and submit", "form"],
  ["Customer order detail", "One record, shown whole", "detail"], ["Notification preferences", "Settings that apply as you change them", "settings"],
  ["Import run status", "How an operation went", "detail"], ["Orders table loading state", "While content loads", "table"],
  ["Customer context side panel", "Help beside the work", "cols"], ["Danger zone", "Delete with a confirmation", "danger"],
];

// ——— Shell. ———
function bar(o = {}) {
  const sample = o.sample;
  const places = sample ? ["Compositions", "Playground", "Agents"] : ["Build", "Compositions", "Design system"];
  const cur = o.place || (sample ? "Compositions" : "Build");
  const link = (p) => `<a href="#" ${p === cur ? 'aria-current="page"' : ""}>${p}</a>`;
  return `<header class="bar"><span class="mark"><i></i><span>Composer</span></span><span class="crumb">Projects</span><span class="crumb crumb-sep">/</span>
    <button class="chip" aria-haspopup="dialog" aria-expanded="${o.chipOpen ? "true" : "false"}"><span style="min-width:0"><b>${sample ? "Astryx sample" : "Benefits enrollment"}</b><span>${sample ? "Example · not kept" : "This device only · shadcn/ui"}</span></span>${I.chev}</button>
    <nav class="places" aria-label="Places">${places.map(link).join("")}</nav>
    <span class="util"><span class="w">Settings</span><span class="icon" style="display:inline-flex;width:auto" aria-hidden="true">${I.settings}</span></span></header>
    <nav class="places-row" aria-label="Places">${places.map(link).join("")}</nav>`;
}
const tog = (which, on = true) => `<button class="btn icon ${which === "insp" ? "" : ""}" aria-pressed="${on}" aria-label="${which === "list" ? "Screens and journeys" : "Inspector"}">${I[which]}</button>`;
const label = (t) => `<span class="label">Exploration · not built</span>${t ? `<span class="note">${t}</span>` : ""}`;
const tiny = (k = "form", cls = "") => `<span class="tiny ${cls}" aria-hidden="true"></span>`;

function buildList(o = {}) {
  const drafts = o.drafts ?? 0;
  return `<aside class="list" aria-label="Screens and journeys">
    <div class="row" style="margin:2px 2px 10px"><button class="btn btn--primary" style="flex:1;justify-content:center">${I.plus} New…</button></div>
    ${drafts ? `<div class="sec"><span class="dot" style="color:var(--warn)"></span> Drafts · not kept</div>
      <div class="item" ${o.cur === "draft" ? 'aria-current="true"' : ""}>${tiny("form", "draft")}<div><b>Expense report</b><small>From your request · passed every check</small></div></div>` : ""}
    ${o.journeys !== false ? `<div class="sec">Journeys</div>
      <div class="item" ${o.cur === "journey" ? 'aria-current="true"' : ""}>${tiny()}<div><b>${o.long ? "Bring a customer on board" : "Bring a new customer on board"}</b><small>${o.long ? "20 steps" : "3 steps · 1 waiting"}</small></div></div>` : ""}
    ${o.screens !== false ? `<div class="sec">Screens</div>
      <div class="item" ${o.cur === "screen" ? 'aria-current="true"' : ""}>${tiny()}<div><b>Invite a teammate</b><small>In 1 journey</small></div></div>
      <div class="item">${tiny()}<div><b>Notification settings</b><small>In 1 journey</small></div></div>` : ""}
    <div class="sec">From shadcn/ui</div>
    <div class="item" ${o.cur === "example" ? 'aria-current="true"' : ""}><span class="tiny" aria-hidden="true"></span><div><b>Examples</b><small>11 worked examples</small></div><span class="n">11</span></div>
  </aside>`;
}
function toolbar(title, o = {}) {
  return `<div class="tb">${o.left === false ? "" : tog("list")}<h1>${esc(title)}</h1>${o.meta ? `<span class="meta wide">${o.meta}</span>` : ""}${o.pill || ""}
    <span class="spacer"></span>${o.mid || ""}${o.right || ""}${o.insp === false ? "" : tog("insp")}</div>`;
}
const journeyModes = (sel = "story") =>
  `<span class="seg" aria-label="Focus">${["over", "story", "screen"].map((k) => `<button aria-pressed="${k === sel}" aria-label="${k}">${I[k]}</button>`).join("")}</span><span class="seg wide" aria-label="Mode"><button aria-pressed="true">Edit</button><button aria-pressed="false">Walk through</button></span>`;

function app({ barOpts = {}, tb = "", work = "", workClass = "", after = "", note = "" }) {
  document.body.innerHTML = `<div class="app">${bar(barOpts)}${tb}<div class="work ${workClass}">${work}</div></div>${after}${label(note)}`;
}

// ——— Build scenes. ———
const S = {};

// The first visit to a new project, no model: a toast, not a band; examples open directly.
S["b-first"] = () => app({
  tb: toolbar("Benefits enrollment", { meta: "Nothing kept yet" }),
  work: `${buildList({ journeys: false, screens: false })}
  <main class="stage"><div class="page" style="max-width:980px">
    <div><h2 style="font-size:26px">Start with shadcn/ui’s examples</h2>
    <p class="lead">Open one to see it drawn with the real components, then make it yours, or put it straight into a journey. No model is connected, so nothing is generated: every screen here is one shadcn/ui already passes.</p></div>
    <div class="grid">${EXAMPLES.map(([n, d, k]) => `<div class="card"><div class="pic">${MINI[k]}</div><div class="body"><b>${n}</b><small>${d}</small></div></div>`).join("")}</div>
    <div class="box dashed row" style="justify-content:space-between"><div><b>Outline a journey</b><div style="color:var(--fg-3);font-size:13px">Name the steps; each is filled with the closest example, which you can change.</div></div><button class="btn">Outline a journey…</button></div>
  </div></main>
  <aside class="insp"><h2>Benefits enrollment</h2><p class="sub">shadcn/ui · kept on this device only</p>
    <h3>How this project works</h3><p>Screens you keep live here, beside your journeys. When one is worth reusing, it becomes a composition an agent fills with data.</p>
    <p style="font-size:12.5px;color:var(--fg-3)">This guidance goes once you keep a screen. It stays one click away under <b>?</b> in the list.</p></aside>`,
  after: `<div class="toast" role="status">Opened “Benefits enrollment” <button>Project details</button></div>`,
  note: "V6-D: the ‘Opened …’ band becomes a toast; where the project is kept stays on the chip",
});

// A draft result on an artboard: one Keep / Discard bar; the request is the caption; details are in the Inspector.
S["b-draft"] = () => app({
  tb: toolbar("Expense report", { pill: '<span class="pill draft"><span class="dot"></span>Draft · not kept</span>', mid: `<span class="seg wide"><button aria-pressed="true">Desktop</button><button aria-pressed="false">Phone</button></span>` }),
  work: `${buildList({ drafts: 1, cur: "draft" })}
  <main class="stage center"><div class="board">
    <div class="cap"><b>Draft</b><q>a form to submit an expense report for approval</q><span class="pill ok">${I.check} Passed every check</span></div>
    <div class="art draft">${BIG.expense()}</div>
    <div class="proposal" role="group" aria-label="This draft"><p><b>Keep it?</b> It joins the project’s screens. Discard removes it; nothing else changes.</p>
      <button class="btn btn--quiet">Try again</button><button class="btn">Discard</button><button class="btn btn--primary">Keep screen</button></div>
  </div></main>
  <aside class="insp"><h2>Draft</h2><p class="sub">Not kept · lost if you leave this project</p>
    <h3>You asked for</h3><p>“a form to submit an expense report for approval”</p>
    <dl class="kv"><dt>Made by</dt><dd>Example replay (no model)</dd><dt>Purpose</dt><dd>Structured input</dd><dt>Checks</dt><dd>Passed all 14</dd></dl>
    <h3>Keep it as</h3><div class="field"><label>Name</label><div class="input">Expense report</div></div>
    <div class="field"><label>Put it into</label><div class="input ph">No journey</div></div>
    <div class="disc">${I.chev} Technical details</div></aside>`,
  note: "V6-A: a result is a draft artboard with one Keep / Discard; the request is its caption",
});

S["b-draft-refused"] = () => app({
  tb: toolbar("Help article", { pill: '<span class="pill bad"><span class="dot"></span>Draft · did not pass</span>' }),
  work: `${buildList({ drafts: 1, cur: "draft" })}
  <main class="stage center"><div class="board">
    <div class="cap"><b>Draft</b><q>a help article with a breadcrumb trail</q><span class="pill bad">1 rule not met</span></div>
    <div class="art refused paper screen"><h3>Exporting your data</h3><div class="wire">Breadcrumb · shadcn/ui’s A2UI catalog cannot draw this component yet</div><p>Choose a format, then a date range.</p><div class="s-input"></div><div class="s-input"></div></div>
    <div class="proposal"><p><b>This draft can’t be kept.</b> Its breadcrumb is a component shadcn/ui’s catalog can’t represent. Try again without it, or discard it.</p>
      <button class="btn">Discard</button><button class="btn btn--primary">Try again</button></div>
  </div></main>
  <aside class="insp"><h2>Why it can’t be kept</h2><p class="sub">The rule, in plain words</p>
    <div class="box"><b style="font-size:13px">Breadcrumb isn’t drawable</b><p style="margin:4px 0 0">A trail of links needs link semantics the A2UI catalog doesn’t have. It is a declared gap, not your mistake.</p></div>
    <h3>What you can do</h3><p>Try again without a breadcrumb. The rule’s declared alternatives are listed here when the catalog has them; none is invented.</p>
    <div class="disc">${I.chev} Technical details: A3 emit-surface, breadcrumb (cannot-represent)</div></aside>`,
  note: "Refused: the artboard stays honest; Keep is not offered; the reason leads, the rule id follows",
});

// No model: an example opens directly; the designer makes it theirs or uses it in a journey. No replay, no waiting.
S["b-example"] = () => app({
  tb: toolbar("Notification preferences", { pill: '<span class="pill">shadcn/ui example</span>' }),
  work: `${buildList({ cur: "example" })}
  <main class="stage center"><div class="board">
    <div class="example-band"><p><b>One of shadcn/ui’s examples.</b> It already passes every check. Make a copy to rename it and put it in journeys as your own.</p>
      <button class="btn">Use in a journey…</button><button class="btn btn--primary">Make it my screen</button></div>
    <div class="art">${BIG.notify()}</div>
  </div></main>
  <aside class="insp"><h2>Notification preferences</h2><p class="sub">Example · shadcn/ui</p>
    <h3>What it shows</h3><p>Settings that apply as you change them: switches for each notification and a choice of digest.</p>
    <h3>Make it my screen</h3><div class="field"><label>Name</label><div class="input">Notification settings</div></div>
    <p style="font-size:12.5px;color:var(--fg-3)">A copy is a screen of this project. The example itself is unchanged.</p>
    <div class="disc">${I.chev} Technical details</div></aside>`,
  note: "V6-A, no model: an example opens at once; ‘Make it my screen’ replaces the replay that could not be kept",
});

S["b-new"] = () => app({
  tb: toolbar("Benefits enrollment", { meta: "3 screens · 1 journey" }),
  work: `${buildList({})}<main class="stage"></main><aside class="insp"></aside>`,
  after: `<div class="scrim"></div><div class="dlg" role="dialog" aria-label="New"><div class="sh-head"><b>New</b><button class="btn icon btn--quiet" aria-label="Close">${I.x}</button></div>
    <div class="d-body"><div class="tabs" role="tablist"><button role="tab" aria-selected="true">A screen</button><button role="tab" aria-selected="false">A journey</button></div>
    <div class="composer"><div class="ta">Describe the screen, e.g. the detail view for a single customer order</div><div class="row"><span class="pill">Model: Claude (hosted)</span><span class="spacer"></span><button class="btn btn--primary">Make a draft</button></div></div>
    <div class="sec" style="margin:4px 0 0">Or start from an example</div>
    <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">${EXAMPLES.slice(0, 4).map(([n, , k]) => `<div class="card"><div class="pic" style="height:74px">${MINI[k]}</div><div class="body"><b style="font-size:12.5px">${n}</b></div></div>`).join("")}</div></div></div>`,
  note: "New…: one dialog for a screen or a journey; the request is no longer a form that stays above every result",
});

// A journey outlined without a model: each step gets the closest example at once.
S["b-outline"] = () => app({
  tb: toolbar("Bring a new customer on board", { right: journeyModes("outline"), pill: "" }),
  work: `${buildList({ cur: "journey" })}
  <main class="stage"><div class="page" style="max-width:760px">
    <div><h2>Outline</h2><p class="lead">Each step starts with the closest shadcn/ui example. Change any of them; nothing waits for a model.</p></div>
    ${[["Invite a teammate", "Invite teammates dialog", "dialog", "Suggested example"], ["Choose how to hear from us", "Notification preferences", "settings", "Suggested example"], ["Submit the first expense", "Expense report", "form", "Your screen"], ["See the order", "Customer order detail", "detail", "Suggested example"]]
      .map(([t, s, k, w], i) => `<div class="finding" style="grid-template-columns:28px 76px minmax(0,1fr) auto;border:1px solid var(--line-2);border-radius:10px;background:var(--panel)"><b style="color:var(--fg-3)">${i + 1}</b><div class="pic">${MINI[k]}</div><p><b>${t}</b><br>${s} · <span style="color:${w === "Your screen" ? "var(--ok)" : "var(--fg-3)"}">${w}</span></p><button class="btn">Change…</button></div>`).join("")}
    <div class="row"><button class="btn">${I.plus} Add a step</button><span class="spacer"></span><button class="btn btn--primary">Create journey</button></div>
  </div></main>
  <aside class="insp"><h2>Step 1</h2><p class="sub">Invite a teammate</p><h3>Its screen</h3>
    <div class="mini-thumbs"><div class="t"><div class="pic">${MINI.dialog}</div><small>Invite teammates dialog</small></div></div>
    <p style="margin-top:8px">Suggested because the step invites someone. With a model connected, you could ask for a new screen instead.</p></aside>`,
  note: "V6-A, no model: an outline fills every step from examples, so no step waits on a build that cannot happen",
});

// A kept screen: the Inspector's Reuse section holds today's honest path and, later, the conversion.
S["b-screen"] = () => app({
  tb: toolbar("Invite a teammate", { right: `<button class="btn icon btn--quiet" aria-label="More">${I.more}</button>` }),
  work: `${buildList({ cur: "screen" })}
  <main class="stage center"><div class="board"><div class="cap"><b>Invite a teammate</b><span class="pill">Screen</span></div><div class="art">${BIG.invite()}</div></div></main>
  <aside class="insp"><h2>Invite a teammate</h2><p class="sub">Screen · kept 2 days ago</p>
    <div class="field"><label>Name</label><div class="input">Invite a teammate</div></div>
    <h3>Used in</h3><p>Bring a new customer on board · step 1</p>
    <h3>Reuse</h3><div class="box"><p style="margin:0 0 8px">Worth reusing? A composition is a version of this screen an agent fills with data, approved before agents use it.</p>
      <button class="btn">Start a composition…</button><p style="margin:8px 0 0;font-size:12px;color:var(--fg-3)">Opens Compositions with this screen named. Converting the screen itself comes later, here.</p></div>
    <h3>Layers</h3><p>Dialog › Form › Textarea “Email addresses”, Select “Role”, Button “Cancel”, Button “Send invitations” <span style="color:var(--fg-3)">(the dialog’s)</span></p>
    <div class="disc">${I.chev} Technical details</div></aside>`,
  note: "Reuse: the future ‘Make a composition from this screen’ takes this place; today it starts one in Compositions",
});

function stripCards(n, sel, moving, from = 1, to = n) {
  const kinds = ["dialog", "settings", "form", "detail", "table", "cols"];
  let h = from > 1 ? `<small style="align-self:center;color:var(--fg-3);flex:none">${from - 1} earlier ‹</small>` : "";
  for (let i = from; i <= to; i++) {
    if (moving && i === moving.to) h += '<span class="gap" aria-hidden="true"></span>';
    h += `<div class="sc ${moving && i === moving.from ? "moving" : ""}" aria-selected="${i === sel}"><div class="pic">${MINI[kinds[i % 6]]}</div><small>${i} Step ${i} title</small></div>`;
  }
  return h + (to < n ? `<small style="align-self:center;color:var(--fg-3);flex:none">› ${n - to} later</small>` : "");
}
S["b-move"] = () => app({
  tb: toolbar("Bring a customer on board", { meta: "Step 14 of 20", right: journeyModes("story") }),
  work: `${buildList({ cur: "journey", long: true })}
  <main class="stage" style="padding:0;gap:0"><div style="flex:1;display:grid;place-items:center;padding:20px"><div class="board" style="width:min(100%,560px)"><div class="cap"><b>14</b> Step 14 title</div><div class="art">${BIG.notify()}</div></div></div>
    <div class="strip">${stripCards(20, 14, null, narrow ? 13 : 10, narrow ? 15 : 17)}</div></main>
  <aside class="insp"><h2>Step 14</h2><p class="sub">Step 14 title · Notification settings</p>
    <h3>Position</h3><div class="row"><div class="field" style="margin:0"><label>Move to step</label><div class="input" style="width:84px">4 ${I.chev}</div></div><button class="btn" style="align-self:end">Move</button></div>
    <p style="margin-top:8px;font-size:12.5px;color:var(--fg-3)">Or <span class="kbd">Alt</span> <span class="kbd">←</span> <span class="kbd">→</span> in the storyboard; Earlier and Later stay.</p>
    <div class="row" style="margin-top:4px"><button class="btn">Earlier</button><button class="btn">Later</button></div>
    <h3>Screen</h3><div class="mini-thumbs"><div class="t"><div class="pic">${MINI.settings}</div><small>Notification settings</small></div></div></aside>`,
  note: "V6-E: Move to step N in the Inspector; the strip keeps the selected step whole and in view",
});
S["b-overview-move"] = () => {
  const kinds = ["dialog", "settings", "form", "detail", "table", "cols"];
  let cards = "";
  for (let i = 1; i <= 20; i++) {
    if (i === 4) cards += '<div class="slot" aria-hidden="true">Drop here · step 4</div>';
    cards += `<div class="sc ${i === 14 ? "moving" : ""}" aria-selected="${i === 14}"><div class="pic">${MINI[kinds[i % 6]]}</div><small><span style="color:var(--fg-3)">${I.drag}</span>${i} Step ${i} title</small></div>`;
  }
  app({
    tb: toolbar("Bring a customer on board", { meta: "Moving step 14", right: journeyModes("over") }),
    work: `${buildList({ cur: "journey", long: true })}<main class="stage"><div role="status" class="box" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>Moving step 14.</b><span style="color:var(--fg-2)">Arrow keys choose its new place; <span class="kbd">Enter</span> puts it there; <span class="kbd">Esc</span> leaves it where it was.</span></div><div class="over-grid">${cards}</div></main><aside class="insp"><h2>Step 14</h2><p class="sub">Moving to step 4</p><p>Step 14 will be step 4; steps 4 to 13 move one later.</p><div class="row"><button class="btn">Cancel</button><button class="btn btn--primary">Put it here</button></div></aside>`,
    note: "V6-E, option: drag in Overview, with the same move by keyboard (pick up, arrows, Enter, Esc)",
  });
};

S["b-walk-end"] = () => app({
  tb: toolbar("Bring a new customer on board", { left: false, insp: false, right: `<span class="seg" aria-label="Mode"><button aria-pressed="false">Edit</button><button aria-pressed="true">Walk through</button></span>` }),
  workClass: "one",
  work: `<main class="stage" style="padding:0;gap:0"><div style="flex:1;display:grid;place-items:center;padding:20px"><div class="board" style="width:min(100%,560px)"><div class="cap"><b>Step 3 of 3</b> The project</div><div class="art">${BIG.expense()}</div></div></div>
    <div class="walkbar"><button class="btn">Previous</button><span style="color:var(--fg-2);font-size:13px">Last step · Submit for approval moves on</span><span class="spacer"></span><button class="btn btn--primary">Finish the journey</button></div></main>`,
  note: "Refinement 7: on the last step the action says what it does: ‘Finish the journey’, not Next",
});

S["b-project"] = () => app({
  barOpts: { chipOpen: true },
  tb: toolbar("Bring a new customer on board", { right: journeyModes("story") }),
  work: `${buildList({ cur: "journey" })}<main class="stage center"><div class="board"><div class="art">${BIG.invite()}</div></div></main><aside class="insp"></aside>`,
  after: `<div class="pop" role="dialog" aria-label="Benefits enrollment" style="top:52px;left:${narrow ? 12 : 196}px;width:min(340px,calc(100vw - 24px))">
    <b>Benefits enrollment</b><div style="color:var(--fg-3);font-size:12.5px;margin-bottom:8px">shadcn/ui · 3 screens · 1 journey · 0 compositions</div>
    <div class="box" style="font-size:13px;color:var(--fg-2)"><b style="color:var(--fg)">Kept on this device only.</b> It works in your browser. Export it to keep a copy, or connect the local agent to work on real files.</div>
    <hr><div class="mi on">Rename…</div><div class="mi">Export project…</div><div class="mi">Connect the local agent…</div><hr><div class="mi">All projects</div></div>`,
  note: "V6-D: what the ‘Opened …’ band said lives on the project chip, one click away, every place",
});

// ——— Alternatives for Build’s results. ———
S["alt-tray"] = () => app({
  tb: toolbar("Drafts", { meta: "3 drafts from your last two requests" }),
  work: `${buildList({ drafts: 1, cur: "draft" })}
  <main class="stage" style="padding:0;gap:0"><div style="flex:1;display:grid;place-items:center;padding:20px"><div class="board" style="width:min(100%,560px)"><div class="art draft">${BIG.expense()}</div></div></div>
  <div class="strip"><div class="sc" aria-selected="true"><div class="pic">${MINI.form}</div><small>Draft 1 · Keep · Discard</small></div><div class="sc"><div class="pic">${MINI.form}</div><small>Draft 2 · Keep · Discard</small></div><div class="sc"><div class="pic">${MINI.dialog}</div><small>Draft 3 · Keep · Discard</small></div></div></main>
  <aside class="insp"><h2>Draft 1 of 3</h2><p class="sub">Compare, then keep the ones you want</p></aside>`,
  note: "Alternative A2: a tray of drafts under the stage, compared like a storyboard",
});
S["alt-prompt"] = () => app({
  tb: toolbar("Benefits enrollment", {}),
  work: `${buildList({ drafts: 1, cur: "draft" })}
  <main class="stage" style="padding:0;gap:0"><div style="flex:1;overflow:hidden;display:grid;gap:18px;padding:20px;justify-items:center"><div class="board" style="width:min(100%,560px)"><div class="cap"><q>an expense form</q></div><div class="art draft">${BIG.expense()}</div><div class="proposal"><p>Keep it?</p><button class="btn">Discard</button><button class="btn btn--primary">Keep</button></div></div></div>
  <div style="padding:12px 16px;border-top:1px solid var(--line);background:var(--panel)"><div class="composer" style="grid-template-columns:1fr auto;align-items:center"><div class="ta" style="min-height:0">Describe a screen or a change…</div><button class="btn btn--primary">Make a draft</button></div></div></main><aside class="insp"></aside>`,
  note: "Alternative A3: a request bar always docked under the stage, results stacked above it",
});

// ——— Design system (direction B1: a rail, a gallery, a component page). ———
function dsRail(cur) {
  const a = (t, n, c) => `<a href="#" ${c === cur ? 'aria-current="page"' : ""}>${t}${n !== undefined ? `<span class="n">${n}</span>` : ""}</a>`;
  return `<nav class="rail" aria-label="Design system"><div class="search" style="margin-bottom:10px">${I.search} Find a component</div>
    ${a("Components", 34, "components")}<div style="padding-left:12px">${a("Actions", 4, "x")}${a("Inputs", 11, "x")}${a("Overlays", 6, "x")}${a("Layout", 7, "x")}${a("Data display", 6, "x")}</div>
    <hr>${a("Rules", 49, "rules")}${a("Checks", "2 to look at", "checks")}<hr>${a("Export catalog…", undefined, "export")}</nav>`;
}
const COMPONENTS = [
  ["Button", "Actions", '<span class="s-btn sm">Default</span><span class="s-btn second sm">Secondary</span><span class="s-btn ghost sm">Outline</span>', "drawn"],
  ["Alert dialog", "Overlays", '<div class="s-dialog" style="width:78%;padding:10px;gap:6px"><b style="font-size:11px">Delete account?</b><div class="s-actions"><span class="s-btn ghost sm">Cancel</span><span class="s-btn danger sm">Delete</span></div></div>', "drawn"],
  ["Input", "Inputs", '<div style="width:80%;display:grid;gap:4px"><span class="s-label" style="font-size:11px">Email</span><div class="s-input"></div></div>', "drawn"],
  ["Switch", "Inputs", '<span class="s-row" style="font-size:12px"><span class="s-sw"></span>On</span><span class="s-row" style="font-size:12px"><span class="s-sw off"></span>Off</span>', "drawn"],
  ["Badge", "Data display", '<span class="s-badge">Default</span><span class="s-badge second">Secondary</span><span class="s-badge out">Outline</span>', "drawn"],
  ["Table", "Data display", '<div class="mp" style="position:static;width:86%;padding:0"><i class="f"></i><i class="t"></i><i class="t"></i><i class="t"></i></div>', "drawn"],
  ["Tabs", "Layout", '<div class="wire" style="width:84%">Tabs · drawn as a wireframe: its sections, not its panels</div>', "wire"],
  ["Tooltip", "Overlays", "", "gap"],
];
function compCard([n, g, spec, st], cur) {
  const pic = st === "gap" ? `<div class="state" style="background:var(--sunk)"><b>Not drawable yet</b>A2UI has no hover event, so no renderer can show it</div>` : `<div class="specimen">${spec}</div>`;
  const tag = st === "drawn" ? '<span class="pill ok">Drawn</span>' : st === "wire" ? '<span class="pill">Wireframe</span>' : '<span class="pill bad">Gap</span>';
  return `<div class="card" ${cur ? 'aria-current="true"' : ""}><div class="pic ${st === "gap" ? "dark" : ""}">${pic}</div><div class="body"><b>${n}</b><div class="row" style="margin:0"><small>${g}</small><span class="spacer"></span>${tag}</div></div></div>`;
}
S["ds-components"] = () => app({
  barOpts: { place: "Design system" },
  tb: `<div class="tb"><button class="btn icon" aria-pressed="true" aria-label="Design system’s sections">${I.list}</button><h1>Components</h1><span class="meta wide">shadcn/ui v3 · 34 components · 30 drawn · 4 gaps</span><span class="spacer"></span><span class="seg wide"><button aria-pressed="true">All</button><button aria-pressed="false">Drawn</button><button aria-pressed="false">Gaps</button></span></div>`,
  workClass: "two",
  work: `${dsRail("components")}<main class="stage"><div class="page"><div class="grid">${COMPONENTS.map((c) => compCard(c)).join("")}</div>
    <p class="lead" style="font-size:13px;color:var(--fg-3)">Each picture is drawn by shadcn/ui’s renderer from the catalog. A gap is a component the A2UI catalog cannot represent yet; it is never drawn as if it could be.</p></div></main>`,
  note: "V6-B: Design system is one place with its own rail: Components, Rules, Checks; Export is one of its actions",
});
S["ds-component"] = () => app({
  barOpts: { place: "Design system" },
  tb: `<div class="tb"><button class="btn icon" aria-pressed="true" aria-label="Design system’s sections">${I.list}</button><span class="crumb wide">Components /</span><h1>Button</h1><span class="pill ok">Drawn</span><span class="spacer"></span><span class="seg wide"><button aria-pressed="true">Variants</button><button aria-pressed="false">In use · 9</button></span>${tog("insp")}</div>`,
  work: `${dsRail("components")}
  <main class="stage"><div class="page" style="max-width:760px">
    <div class="paper screen" style="gap:16px"><div class="s-row" style="color:#71717a;font-size:12px">variant</div>
      <div class="s-row"><span class="s-btn">Default</span><span class="s-btn danger">Destructive</span><span class="s-btn ghost">Outline</span><span class="s-btn second">Secondary</span><span class="s-btn ghost" style="border-color:transparent">Ghost</span><span class="s-btn link">Link</span></div>
      <div class="s-hr"></div><div class="s-row" style="color:#71717a;font-size:12px">size</div><div class="s-row"><span class="s-btn sm">Small</span><span class="s-btn">Default</span><span class="s-btn lg">Large</span></div>
      <div class="s-hr"></div><div class="s-row" style="color:#71717a;font-size:12px">disabled</div><div class="s-row"><span class="s-btn" style="opacity:.5">Disabled</span></div></div>
    <p style="margin:0;color:var(--fg-3);font-size:12.5px">Specimens: one button per declared value, drawn by the same path as a screen. They show the component, not a checked screen.</p>
  </div></main>
  <aside class="insp"><h2>Button</h2><p class="sub">Actions · shadcn/ui</p>
    <h3>Use it for</h3><p>Primary actions, form submissions, dialog confirmations. Choose the variant by the action’s importance and tone.</p>
    <h3>Not for</h3><p>Moving between pages (use a link) or toggling a setting (use a switch).</p>
    <h3>Rules that apply</h3><p>Destructive actions confirm first · One primary action per screen</p>
    <h3>In use</h3><div class="mini-thumbs"><div class="t"><div class="pic">${MINI.dialog}</div><small>Invite teammates</small></div><div class="t"><div class="pic">${MINI.form}</div><small>Expense report</small></div></div>
    <div class="disc">${I.chev} Properties, A2UI mapping and catalog text</div></aside>`,
  note: "V6-B: a component leads with its picture and its use; properties and mapping are one disclosure away",
});
S["ds-rules"] = () => app({
  barOpts: { place: "Design system" },
  tb: `<div class="tb"><button class="btn icon" aria-pressed="true" aria-label="Design system’s sections">${I.list}</button><h1>Rules</h1><span class="meta wide">11 purposes · 49 rules · every build is checked against these</span><span class="spacer"></span><div class="search wide" style="width:220px">${I.search} Find a rule</div></div>`,
  workClass: "two",
  work: `${dsRail("rules")}<main class="stage"><div class="page" style="max-width:860px">
    <div class="filters"><span class="pill ok">Destructive action · 6</span><span class="pill">Record collection · 5</span><span class="pill">Structured input · 9</span><span class="pill">Preference settings · 4</span><span class="pill">+ 7 more</span></div>
    <div class="rule"><div class="row"><b>Destructive action</b><span class="pill">6 rules</span></div><p>The screen does something hard to undo: deleting records or accounts, revoking access, removing members.</p>
      <div class="row"><span class="pill">Confirm before acting</span><span class="pill">Name what will be lost</span><span class="pill">Destructive button style</span><span class="pill">+3</span></div></div>
    <div class="rule"><div class="row"><b>Structured input</b><span class="pill">9 rules</span></div><p>The screen collects values and commits them on an explicit action: a profile editor, a checkout step, a new record.</p>
      <div class="row"><span class="pill">Every control has a visible label</span><span class="pill">Placeholder is never the name</span><span class="pill">Two to five options: radio group</span><span class="pill">+6</span></div></div>
    <div class="rule"><div class="row"><b>Preference settings</b><span class="pill">4 rules</span></div><p>Settings that take effect as they change, with no Save step.</p><div class="row"><span class="pill">A switch names the setting</span><span class="pill">Risky changes confirm first</span><span class="pill">+2</span></div></div>
  </div></main>`,
  note: "Governance becomes Rules: what each purpose means and the rules it brings, in plain words; edit stays where it is today",
});
S["ds-checks"] = () => app({
  barOpts: { place: "Design system" },
  tb: `<div class="tb"><button class="btn icon" aria-pressed="true" aria-label="Design system’s sections">${I.list}</button><h1>Checks</h1><span class="meta wide">Last run just now, in this browser</span><span class="spacer"></span><button class="btn">Run checks</button></div>`,
  workClass: "two",
  work: `${dsRail("checks")}<main class="stage"><div class="page" style="max-width:900px">
    <div class="stats"><div class="stat"><b style="color:var(--ok)">Pass</b><small>Catalog, both A2UI versions</small></div><div class="stat"><b>11 of 14</b><small>Examples drawn whole</small></div><div class="stat"><b style="color:var(--warn)">3</b><small>Use a known gap</small></div><div class="stat"><b>9</b><small>Notes, nothing to do</small></div></div>
    <div><h2 style="font-size:16px;margin:6px 0 4px">To look at</h2><p class="lead" style="font-size:13px">Examples that use a component the A2UI catalog can’t represent. They are acknowledged gaps: drawn without that part.</p></div>
    <div style="border:1px solid var(--line-2);border-radius:10px;background:var(--panel)">
      ${[["Workspace members directory", "Pagination can’t be drawn: no link vocabulary in A2UI", "table"], ["Help article", "Breadcrumb can’t be drawn: no link vocabulary in A2UI", "detail"], ["Usage help", "Tooltip can’t be drawn: no hover event in A2UI", "cols"]]
        .map(([n, d, k]) => `<div class="finding"><div class="pic">${MINI[k]}</div><p><b>${n}</b><br>${d}</p><button class="btn btn--quiet">Open</button></div>`).join("")}
    </div><div class="disc">${I.chev} All 12 findings as the checks report them (gate, severity, path)</div>
  </div></main>`,
  note: "Checks leads with the outcome and what to look at; the raw findings table is one disclosure away",
});
S["alt-ds-tabs"] = () => app({
  barOpts: { place: "Design system" },
  tb: `<div class="tb"><span class="seg"><button aria-pressed="true">Components</button><button aria-pressed="false">Rules</button><button aria-pressed="false">Checks</button></span><span class="spacer"></span><button class="btn">Export catalog</button></div>`,
  workClass: "one",
  work: `<main class="stage"><div class="page"><div class="grid">${COMPONENTS.map((c) => compCard(c)).join("")}</div></div></main>`,
  note: "Alternative B2: keep today’s tabs, restyle each page; no rail, no categories",
});

// ——— The Sample: Agents and Playground in the same language; the connected Publish panel. ———
S["agents"] = () => app({
  barOpts: { sample: true, place: "Agents" },
  tb: `<div class="tb"><h1>Agents</h1><span class="meta wide">What a simulated agent on this device may use · not published</span><span class="spacer"></span><span class="seg"><button aria-pressed="true">A2UI 0.9.1</button><button aria-pressed="false">1.0</button></span><button class="btn wide">Ask again</button></div>`,
  workClass: "one",
  work: `<main class="stage"><div class="page">
    <div class="sec" style="margin:0">Agents here may use · 4</div>
    <div class="grid">${[["Hotel results", "v1"], ["Hotel results", "v3"], ["Hotel results", "v4"], ["Hotel search", "v2"]].map(([n, v]) => `<div class="card"><div class="pic">${MINI[n === "Hotel search" ? "form" : "cols"]}</div><div class="body"><div class="row" style="margin:0"><b>${n}</b><span class="pill">${v}</span></div><small>Approved in the sample · not published</small><div class="row"><button class="btn">Test in Playground</button><button class="btn icon btn--quiet" aria-label="More">${I.more}</button></div></div></div>`).join("")}</div>
    <div class="sec" style="margin:6px 0 0">Not yet · 4</div>
    <div class="grid">${[["Estimate review", "v1", "A draft: approve it first"], ["Conversion review", "v1", "A draft: approve it first"]].map(([n, v, w]) => `<div class="card"><div class="pic" style="opacity:.6">${MINI.detail}</div><div class="body"><div class="row" style="margin:0"><b>${n}</b><span class="pill draft">${v}</span></div><small>${w}</small></div></div>`).join("")}</div>
  </div></main>`,
  note: "Agents: the versions an agent may use, as pictures, with the reason beside each one that can’t be used",
});
S["playground"] = () => app({
  barOpts: { sample: true, place: "Playground" },
  tb: `<div class="tb">${tog("list")}<h1>Reserve a hotel</h1><span class="pill">Simulated</span><span class="spacer"></span><span class="seg wide"><button aria-pressed="true">Experience</button><button aria-pressed="false">Inspect</button></span>${tog("insp")}</div>`,
  work: `<aside class="list"><div class="sec">Conversation</div><div class="box" style="font-size:13px">You: Reserve a hotel in Lisbon for three nights</div><div class="box dashed" style="font-size:13px;margin-top:8px">Agent: Here are three hotels. Choose one.</div></aside>
  <main class="stage center"><div class="board" style="width:min(100%,560px)"><div class="cap"><b>Hotel results v4</b><span class="pill ok">Approved</span></div><div class="art paper screen"><h3>Hotels in Lisbon</h3><p>3 nights. Compare and choose one.</p><div class="s-input" style="height:54px"></div><div class="s-input" style="height:54px"></div><div class="s-input" style="height:54px"></div></div></div></main>
  <aside class="insp"><h2>Task</h2><p class="sub">Reserve a hotel · step 2 of 3</p><h3>What is real</h3><p>The screens are approved compositions, checked as they are shown.</p><h3>What is simulated</h3><p>The agent and its tools. Nothing is booked.</p></aside>`,
  note: "Playground: the same toolbar, panels and artboard as Build and Compositions; its words do not change",
});
S["publish"] = () => app({
  barOpts: { sample: true, place: "Compositions" },
  tb: `<div class="tb">${tog("list")}<h1>Hotel results</h1><span class="pill">v4</span><span class="pill ok">Approved · published</span><span class="spacer"></span>${tog("insp")}</div>`,
  work: `<aside class="list"><div class="sec">Compositions</div><div class="item" aria-current="true">${tiny()}<div><b>Hotel results</b><small>v1 · v3 · v4</small></div></div><div class="item">${tiny()}<div><b>Hotel search</b><small>v2</small></div></div></aside>
  <main class="stage center"><div class="board" style="width:min(100%,560px)"><div class="art paper screen"><h3>Hotels in Lisbon</h3><p>3 nights.</p><div class="s-input" style="height:54px"></div><div class="s-input" style="height:54px"></div></div></div></main>
  <aside class="insp"><div class="tabs"><button aria-selected="false">Design</button><button aria-selected="false">Examples</button><button aria-selected="true">Publish</button></div>
    <h3>Connected · local runner</h3><dl class="kv"><dt>Status</dt><dd>Published to Support agents</dd><dt>Seen by</dt><dd>2 agents, 4 minutes ago</dd><dt>Version</dt><dd>v4 · approved by you</dd></dl>
    <div class="row" style="margin-top:10px"><button class="btn">See every task</button><button class="btn btn--danger">Stop publishing…</button></div>
    <div class="disc">${I.chev} What the authority records</div></aside>`,
  note: "Connected Publish (local runner only): the same panel grammar; every safeguard and word it has today stays",
});

// ——— The shared thumbnail. ———
S["thumbs"] = () => {
  const fig = (t, d, inner, cls = "") => `<figure><div class="frame ${cls}">${inner}</div><figcaption><b>${t}</b>${d}</figcaption></figure>`;
  const scaled = (html, k, y = 0) => `<div class="inner" style="width:560px;transform:scale(${k}) translateY(${-y}px)">${html}</div>`;
  app({
    tb: `<div class="tb"><h1>One thumbnail, everywhere</h1><span class="meta wide">Build’s list, strip and Overview · Compositions’ gallery · Agents · Design system</span></div>`,
    workClass: "one",
    work: `<main class="stage"><div class="page"><div class="tspec">
      ${fig("Fit width, top", "Most screens: drawn at the frame’s width, scaled, the top kept", scaled(BIG.expense(), 0.41))}
      ${fig("A dialog, framed whole", "The dialog and its actions are shown, the page behind it dimmed", scaled(BIG.invite(), 0.5, 6))}
      ${fig("Partly a wireframe", "A part the renderer can’t draw is a hatched box, labelled", `<div class="inner paper screen" style="width:560px;transform:scale(.41)"><h3>The project</h3><div class="wire" style="height:110px">Tabs · sections only</div><div class="s-input"></div></div>`)}
      ${fig("Drawing", "On demand, when it scrolls into view; a quiet placeholder until then", '<div class="skel"></div>', "dark")}
      ${fig("Refused now", "The design system’s rules refuse it as it is", '<div class="state"><b>Not drawn</b>It no longer passes shadcn/ui’s rules</div>', "dark")}
      ${fig("Unavailable", "The design system can’t be loaded here", '<div class="state"><b>No picture</b>shadcn/ui isn’t available on this device</div>', "dark")}
    </div>
    <div class="box" style="font-size:13px;color:var(--fg-2)"><b style="color:var(--fg)">Every thumbnail:</b> drawn by the real renderer · inert, with nothing focusable inside · hidden from assistive technology, its card names it · live regions silenced · a dialog’s role and modality removed · no stored values inside · at most a few drawing at once.</div></div></main>`,
    note: "V6-C: one Thumbnail for every place; dialogs are framed so their actions show",
  });
};

// ——— Before and after, on a phone. ———
S["phone-before"] = () => {
  document.body.innerHTML = `<div class="app">${bar()}<div style="margin:12px;padding:10px 12px;border:1px solid var(--line-2);border-radius:8px;color:var(--fg-2);font-size:13px">Opened “Benefits enrollment”. This project works in your browser; connect the local agent to work on real files.</div>
    <div class="tb" style="flex-wrap:wrap"><h1 style="flex:1">Bring a new customer on board</h1><span class="seg"><button aria-pressed="true">Edit</button><button aria-pressed="false">Walk through</button></span><div style="flex-basis:100%"></div>${journeyModes("story").split('<span class="seg wide"')[0]}<span class="spacer"></span>${tog("list")}${tog("insp")}</div>
    <main class="stage"><div class="board"><div class="art">${BIG.invite()}</div></div></main></div>${label("Today, measured: the chrome takes 298 of 844 px above the artboard")}`;
};
S["phone-after"] = () => {
  document.body.innerHTML = `<div class="app">${bar()}<div class="tb">${tog("list")}<h1 style="flex:1">Bring a new customer on board</h1>${journeyModes("story").split('<span class="seg wide"')[0]}${tog("insp")}</div>
    <main class="stage"><div class="board"><div class="cap"><b>1 of 3</b> Invite a teammate</div><div class="art">${BIG.invite()}</div></div></main></div>${label("V6-D: one toolbar row; Walk through in the More menu and the Inspector; no notice band")}`;
};

const fn = S[scene];
if (!fn) document.body.textContent = `No scene ${scene}`;
else fn();
// Narrow: the list and Inspector are sheets; scenes that ask for one draw it.
if (narrow && P.sheet) {
  const src = document.querySelector(P.sheet === "insp" ? ".work > .insp" : ".work > .list, .work > .rail");
  if (src) document.body.insertAdjacentHTML("beforeend", `<div class="scrim"></div><div class="sheet ${P.sheet === "insp" ? "right" : "left"}" role="dialog" aria-modal="true"><div class="sh-head"><b>${P.sheet === "insp" ? "Inspector" : "Screens and journeys"}</b><button class="btn icon btn--quiet" aria-label="Close">${I.x}</button></div>${src.outerHTML}</div>`);
}
