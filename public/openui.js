"use strict";
/* Sahbi visual cards ("sahbi-ui" fences): the agent may emit ONE fenced
   JSON block describing simple cards, and Sahbi renders it with its own
   tiny allowlist renderer. Pattern only, inspired by the generative-UI
   idea in thesysdev/openui (MIT) — no code copied, no dependency, no
   telemetry, no cloud. Model data is never innerHTML: every string goes
   through textContent, links are https-only, unknown component types or
   extra fields reject the whole block (caller falls back to code). */
const SahbiOpenUi = (() => {
  const MAX_COMPONENTS = 30;
  const MAX_CHILDREN = 10;
  const MAX_ITEMS = 20;
  const MAX_SPEC_CHARS = 20000;
  const FIELDS = {
    heading: ["type", "text"],
    text: ["type", "text"],
    stat: ["type", "label", "value"],
    list: ["type", "items"],
    link: ["type", "label", "url"],
    card: ["type", "title", "children"],
  };

  function str(value, max) {
    return typeof value === "string" && value.trim() !== "" && value.length <= max
      ? value : null;
  }

  function validComponent(raw, counter, inCard) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const allowed = FIELDS[raw.type];
    if (!allowed) return null;
    if (Object.keys(raw).some((key) => !allowed.includes(key))) return null;
    counter.count += 1;
    if (counter.count > MAX_COMPONENTS) return null;
    switch (raw.type) {
      case "heading": {
        const text = str(raw.text, 200);
        return text ? { type: "heading", text } : null;
      }
      case "text": {
        const text = str(raw.text, 2000);
        return text ? { type: "text", text } : null;
      }
      case "stat": {
        const label = str(raw.label, 100);
        const value = typeof raw.value === "number" && Number.isFinite(raw.value)
          ? String(raw.value) : str(raw.value, 100);
        return label && value ? { type: "stat", label, value } : null;
      }
      case "list": {
        if (!Array.isArray(raw.items) || raw.items.length < 1 || raw.items.length > MAX_ITEMS) return null;
        const items = raw.items.map((item) => str(item, 500));
        return items.every(Boolean) ? { type: "list", items } : null;
      }
      case "link": {
        const label = str(raw.label, 100);
        const url = str(raw.url, 2048);
        if (!label || !url) return null;
        let parsed;
        try { parsed = new URL(url); } catch { return null; }
        if (parsed.protocol !== "https:" || !parsed.hostname ||
            parsed.username || parsed.password) return null;
        return { type: "link", label, url: parsed.toString() };
      }
      case "card": {
        if (inCard) return null; // flat only: no card inside a card
        const title = str(raw.title, 200);
        if (!title) return null;
        if (raw.children === undefined) return { type: "card", title, children: [] };
        if (!Array.isArray(raw.children) || raw.children.length > MAX_CHILDREN) return null;
        const children = raw.children.map((child) => validComponent(child, counter, true));
        return children.every(Boolean) ? { type: "card", title, children } : null;
      }
      default:
        return null;
    }
  }

  // Accepts the fence body (JSON text) or an already-parsed object.
  // Returns a clean { components } spec, or null when anything is off.
  function parseSpec(input) {
    let raw = input;
    if (typeof input === "string") {
      if (input.length > MAX_SPEC_CHARS) return null;
      try { raw = JSON.parse(input); } catch { return null; }
    }
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    if (Object.keys(raw).some((key) => key !== "components")) return null;
    if (!Array.isArray(raw.components) || raw.components.length < 1 ||
        raw.components.length > MAX_COMPONENTS) return null;
    const counter = { count: 0 };
    const components = raw.components.map((c) => validComponent(c, counter, false));
    return components.every(Boolean) ? { components } : null;
  }

  function build(doc, component) {
    const el = (tag, className, text) => {
      const node = doc.createElement(tag);
      if (className) node.className = className;
      if (typeof text === "string") node.textContent = text;
      node.setAttribute("dir", "auto");
      return node;
    };
    switch (component.type) {
      case "heading": return el("h4", "sahbi-ui-heading", component.text);
      case "text": return el("p", "sahbi-ui-text", component.text);
      case "stat": {
        const box = el("div", "sahbi-ui-stat");
        box.appendChild(el("span", "sahbi-ui-stat-label", component.label));
        box.appendChild(el("strong", "sahbi-ui-stat-value", component.value));
        return box;
      }
      case "list": {
        const list = el("ul", "sahbi-ui-list");
        component.items.forEach((item) => list.appendChild(el("li", "", item)));
        return list;
      }
      case "link": {
        const a = el("a", "sahbi-ui-link", component.label);
        a.href = component.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        return a;
      }
      case "card": {
        const box = el("section", "sahbi-ui-card");
        box.appendChild(el("h4", "sahbi-ui-heading", component.title));
        component.children.forEach((child) => box.appendChild(build(doc, child)));
        return box;
      }
      default:
        return el("p", "sahbi-ui-text", "");
    }
  }

  // spec must come from parseSpec. Returns a DOM element, or null
  // outside a browser / for an invalid spec.
  function render(spec, doc) {
    const clean = parseSpec(spec);
    const documentRef = doc || (typeof document !== "undefined" ? document : null);
    if (!clean || !documentRef) return null;
    const root = documentRef.createElement("div");
    root.className = "sahbi-ui";
    clean.components.forEach((component) => root.appendChild(build(documentRef, component)));
    return root;
  }

  return { MAX_COMPONENTS, MAX_ITEMS, parseSpec, render };
})();
if (typeof module !== "undefined" && module.exports) module.exports = SahbiOpenUi;
if (typeof window !== "undefined") window.SahbiOpenUi = SahbiOpenUi;
