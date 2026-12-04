// The independent agent's renderer (S3). Upstream A2UI only: the message processor and catalog loader from
// @a2ui/web_core and the surface from @a2ui/react, at the versions this repository pins. The catalog is the one the
// authority serves (GET /agent/v1/catalogs/{version}), loaded with upstream's own `Catalog.fromJson`. Each component
// the catalog declares is drawn by a minimal adapter written here, as plain semantic HTML: nothing of Composer's
// renderer, registry, catalog builder or styles is used.
//
// The page renders what the agent gives it and reports what the user would see (`inspect`). Every action message the
// upstream processor emits is kept as emitted (`outbound`); the agent relays it, unaltered.
//
// `fault` draws a deliberately wrong rendering, for the agent's negative controls only: values moved to the wrong
// labels, a detail hidden, the dialog's buttons swapped, or a value changed. Nothing drawn with a fault is ever relayed.
import { createElement as h, Fragment, useId, useState } from "react";
import { createRoot } from "react-dom/client";
import { Catalog, MessageProcessor } from "@a2ui/web_core";
import { A2uiSurface, createComponentImplementation } from "@a2ui/react";

const children = (list, buildChild) =>
  (Array.isArray(list) ? list : []).map((c, i) => h(Fragment, { key: i }, typeof c === "string" ? buildChild(c) : buildChild(c.id, c.basePath)));

const text = (v) => (v === undefined || v === null ? "" : String(v));

/** One adapter per component name, given the fault this rendering draws. */
function adapters(fault) {
  return {
    Card: ({ props, buildChild }) => h("section", { className: "card" }, props.child ? buildChild(props.child) : null),
    Column: ({ props, buildChild }) => h("div", { className: "column" }, children(props.children, buildChild)),
    List: ({ props, buildChild }) => h("ul", { className: "list" }, children(props.children, buildChild).map((c, i) => h("li", { key: i }, c))),
    SelectableCard: ({ props, buildChild }) => h("article", { className: "selectable", "aria-label": text(props.label) }, h("h3", null, text(props.label)), children(props.children, buildChild)),
    Text: ({ props }) => {
      const tag = { h1: "h1", h2: "h2", h3: "h3" }[props.variant] ?? "p";
      return h(tag, null, text(props.text));
    },
    TextField: ({ props, accessibilityRef }) => {
      const [own, setOwn] = useState("");
      const value = props.setValue ? text(props.value) : own;
      return h(
        "label",
        { className: "field" },
        h("span", null, text(props.label)),
        h("input", { ref: accessibilityRef, value, placeholder: text(props.placeholder), onChange: (e) => (props.setValue ? props.setValue(e.target.value) : setOwn(e.target.value)) }),
      );
    },
    Button: ({ props }) => h("button", { type: "button", className: `button ${text(props.variant)}`, onClick: () => props.action?.() }, text(props.label)),
    Badge: ({ props }) => h("span", { className: "badge" }, text(props.label ?? props.text)),
    MetadataList: ({ props }) => {
      let items = Array.isArray(props.items) ? props.items.map((x) => ({ label: text(x.label), value: text(x.value) })) : [];
      if (fault === "swap-values" && items.length > 1) items = items.map((x, i) => ({ label: x.label, value: items[(i + 1) % items.length].value }));
      if (fault === "alter-value") items = items.map((x, i) => (i === items.length - 1 ? { ...x, value: `${x.value}0` } : x));
      return h(
        "dl",
        { className: "metadata" },
        // hide-item: the last pair is in the page but not shown (not the `hidden` attribute, which a stylesheet can override).
        items.map((x, i) => h("div", { key: i, className: "pair", ...(fault === "hide-item" && i === items.length - 1 ? { style: { display: "none" } } : {}) }, h("dt", null, x.label), h("dd", null, x.value))),
      );
    },
    AlertDialog: ({ props }) => {
      const [dismissed, setDismissed] = useState(false);
      const id = useId();
      if (dismissed) return h("p", { role: "status" }, "Dismissed");
      // swap-buttons: each button keeps its effect but shows the other's label, so the confirm label dismisses.
      const swap = fault === "swap-buttons";
      const confirm = h("button", { type: "button", key: "confirm", onClick: () => props.action?.() }, text(swap ? props.cancelLabel : props.actionLabel));
      const cancel = h("button", { type: "button", key: "cancel", onClick: () => setDismissed(true) }, text(swap ? props.actionLabel : props.cancelLabel));
      return h(
        "section",
        { role: "alertdialog", "aria-modal": "false", "aria-labelledby": `${id}-title`, "aria-describedby": `${id}-description`, className: "dialog" },
        h("h2", { id: `${id}-title` }, text(props.title)),
        h("p", { id: `${id}-description` }, text(props.description)),
        h("div", { className: "dialog-actions" }, confirm, cancel),
      );
    },
  };
}

/** The catalog the authority served, with this page's adapters; a component without one is drawn as unsupported. */
function catalogFor(document, protocol, fault) {
  const loaded = Catalog.fromJson(document, protocol === "1.0" ? "1.0" : "v0.9.1");
  const own = adapters(fault);
  const entries = [...loaded.components.values()].map((api) => createComponentImplementation(api, own[api.name] ?? (() => h("div", { "data-unsupported": api.name }, `Unsupported component: ${api.name}`))));
  return { catalog: loaded.withEntries(entries, [...loaded.functions.values()]), drawn: Object.keys(own), declared: [...loaded.components.keys()] };
}

const mounted = new Map();

/** Render a surface's messages into a new container; resolves with what was loaded. */
window.renderSurface = ({ container, protocol, catalog, messages, fault = null }) => {
  const host = document.createElement("div");
  host.setAttribute("data-render", container);
  document.getElementById("root").appendChild(host);
  const outbound = [];
  const errors = [];
  const built = catalogFor(catalog, protocol, fault);
  const processor = new MessageProcessor([built.catalog], undefined, {
    outboundListener: (m) => {
      if (m && typeof m === "object" && "action" in m) outbound.push(JSON.parse(JSON.stringify(m)));
    },
    unifiedOutbound: true,
    errorHandler: (e) => errors.push(e),
    reportErrorsOnly: true,
  });
  processor.processMessages(JSON.parse(JSON.stringify(messages)));
  const surfaces = [...processor.model.surfacesMap.values()].map((s) => processor.model.getSurface(s.id)).filter(Boolean);
  createRoot(host).render(h(Fragment, null, surfaces.map((surface) => h("div", { key: surface.id, "data-surface": surface.id }, h(A2uiSurface, { surface })))));
  mounted.set(container, { outbound, errors, processor });
  return { declared: built.declared, drawn: built.drawn, surfaces: surfaces.map((s) => s.id) };
};

/** The action messages the upstream processor emitted for a container, as emitted. */
window.outbound = (container) => mounted.get(container)?.outbound ?? [];
window.renderErrors = (container) => (mounted.get(container)?.errors ?? []).map((e) => JSON.parse(JSON.stringify(e)));

/** What a person sees in a container: visible text, label–value pairs, the dialog, buttons and fields. */
window.inspect = (container) => {
  const root = document.querySelector(`[data-render="${container}"]`);
  const visible = (el) => !!el && el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0;
  const t = (el) => (el?.textContent ?? "").trim();
  const dialog = root.querySelector('[role="alertdialog"]');
  return {
    text: root.innerText,
    pairs: [...root.querySelectorAll("dl .pair")].map((p) => ({ label: t(p.querySelector("dt")), value: t(p.querySelector("dd")), visible: visible(p.querySelector("dt")) && visible(p.querySelector("dd")) })),
    dialog: dialog ? { visible: visible(dialog), title: t(document.getElementById(dialog.getAttribute("aria-labelledby"))), description: t(document.getElementById(dialog.getAttribute("aria-describedby"))), buttons: [...dialog.querySelectorAll("button")].map((b) => ({ text: t(b), visible: visible(b) })) } : null,
    buttons: [...root.querySelectorAll("button")].map((b) => ({ text: t(b), visible: visible(b) })),
    fields: [...root.querySelectorAll("label.field")].map((l) => ({ label: t(l.querySelector("span")), visible: visible(l.querySelector("input")) })),
    unsupported: [...root.querySelectorAll("[data-unsupported]")].map((x) => x.getAttribute("data-unsupported")),
  };
};

window.__ready = true;
