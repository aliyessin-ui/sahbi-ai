"use strict";
/* Sahbi AI UI languages core: English / Arabic (MSA) / Algerian Darija.
   Dictionaries live in per-language packs (i18n-ar.js / i18n-dz.js);
   i18n-boot.js loads only the active pack before this core, so first
   paint is already in the right language and English loads no pack.
   Switching language lazy-loads that pack once. Agent replies are NOT
   translated here. Dynamic user/agent content is excluded. */
(function () {
  var KEY = "sahbi-ui-lang";
  var LANGS = { en: { html: "en", dir: "ltr" }, ar: { html: "ar", dir: "rtl" }, dz: { html: "ar-DZ", dir: "rtl" } };
  var current = "en";
  try {
    var saved = localStorage.getItem(KEY);
    if (saved && LANGS[saved]) current = saved;
    else if ((navigator.language || "").toLowerCase().indexOf("ar") === 0) current = "ar";
  } catch (e) {}
  // Active pack was loaded by i18n-boot.js. If it failed (weak network),
  // fall back to English honestly instead of RTL English strings; the
  // switcher can retry the pack load.
  function pack() { return (window.SahbiI18nPacks || {})[current] || null; }
  if (current !== "en" && !pack()) current = "en";
  var originals = new WeakMap();
  var attrOriginals = new WeakMap();
  var EXCLUDE = "#result-body,#result-prompt,#history-list,#workflow-results,#schedule-inbox,#memory-list,.tool-output,.code-output,#code-output,#google-gmail-text,#google-gmail-results,#google-cal-results,#languages-list,textarea,input,select,code,pre,[dir='ltr']";
  function excluded(node) {
    var el = node.nodeType === 1 ? node : node.parentElement;
    return !el || (el.closest && el.closest(EXCLUDE));
  }
  function translateString(s) {
    if (current === "en" || !s) return s;
    var dict = pack();
    if (!dict) return s;
    if (dict[s]) return dict[s];
    // Interpolated strings: translate known exact fragments at edges.
    var out = s;
    var keys = translateString._keysFor === current && translateString._keys || (translateString._keysFor = current, translateString._keys = Object.keys(dict).filter(function (k) { return k.length >= 12; }).sort(function (a, b) { return b.length - a.length; }));
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (out.indexOf(k) !== -1 && dict[k]) out = out.split(k).join(dict[k]);
    }
    return out;
  }
  function translateNode(node) {
    if (node.nodeType === 3) {
      if (excluded(node)) return;
      var raw = originals.get(node);
      if (raw === undefined) { raw = node.nodeValue; originals.set(node, raw); }
      var trimmed = raw.trim();
      if (!trimmed) return;
      var lead = raw.slice(0, raw.indexOf(trimmed));
      var trail = raw.slice(raw.indexOf(trimmed) + trimmed.length);
      var next = lead + translateString(trimmed) + trail;
      if (node.nodeValue !== next) node.nodeValue = next;
      return;
    }
    if (node.nodeType !== 1) return;
    ["placeholder", "aria-label", "title", "alt"].forEach(function (attr) {
      if (!node.hasAttribute || !node.hasAttribute(attr)) return;
      var store = attrOriginals.get(node) || {};
      if (!(attr in store)) { store[attr] = node.getAttribute(attr); attrOriginals.set(node, store); }
      var val = translateString(store[attr]);
      if (node.getAttribute(attr) !== val) node.setAttribute(attr, val);
    });
    if (node.childNodes) node.childNodes.forEach(translateNode);
  }
  function apply() {
    document.documentElement.lang = LANGS[current].html;
    document.documentElement.dir = LANGS[current].dir;
    document.documentElement.dataset.uiLang = current;
    document.querySelectorAll("[data-ui-lang]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.uiLang === current));
    });
    translateNode(document.body);
    document.title = translateString("Sahbi AI — Your smart sahbi, right in your phone");
  }
  function loadPack(lang) {
    return new Promise(function (resolve, reject) {
      if (lang === "en" || (window.SahbiI18nPacks || {})[lang]) { resolve(); return; }
      var script = document.createElement("script");
      script.src = "/i18n-" + lang + ".js?v=i18n2";
      script.onload = function () { resolve(); };
      script.onerror = function () { reject(new Error("language pack failed")); };
      document.body.appendChild(script);
    });
  }
  function setLang(lang) {
    if (!LANGS[lang]) return;
    loadPack(lang).then(function () {
      current = lang;
      try { localStorage.setItem(KEY, lang); } catch (e) {}
      apply();
    }).catch(function () { /* keep current language; switcher stays usable */ });
  }
  var nativeConfirm = window.confirm.bind(window);
  window.confirm = function (msg) { return nativeConfirm(translateString(String(msg == null ? "" : msg))); };
  window.SahbiI18n = { t: translateString, setLang: setLang, getLang: function () { return current; }, dict: function () { return pack() || {}; } };
  function init() {
    document.querySelectorAll("[data-ui-lang]").forEach(function (b) {
      b.addEventListener("click", function () { setLang(b.dataset.uiLang); });
    });
    apply();
    var pending = false;
    var observer = new MutationObserver(function (mutations) {
      if (pending) return;
      pending = true;
      requestAnimationFrame(function () {
        pending = false;
        mutations.forEach(function (m) {
          m.addedNodes.forEach(translateNode);
          if (m.type === "characterData") translateNode(m.target);
        });
      });
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
