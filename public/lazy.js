"use strict";
/* Lazy loader for drawer-only tools (tools/passkeys/files/rag/mcp/
   coding/google): ~110 KB that first-screen chat does not need.
   Loads in original order on first drawer interaction, or when the
   browser is idle after load — whichever comes first. Every button
   keeps working: modules bind their listeners when they arrive, and
   the drawer trigger starts loading before the user reaches a tool. */
(function () {
  var MODULES = [
    "/tools.js?v=skills1", "/passkeys.js?v=passkeys1", "/files.js?v=files2",
    "/rag.js?v=rag1", "/mcp.js?v=mcp2", "/coding.js?v=coding1", "/google.js?v=google1",
  ];
  var pending = null;
  function loadOne(src) {
    return new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = src;
      script.onload = resolve;
      script.onerror = function () { reject(new Error("Could not load " + src)); };
      document.body.appendChild(script);
    });
  }
  window.SahbiLazyLoad = function () {
    if (!pending) {
      pending = MODULES.reduce(function (chain, src) {
        return chain.then(function () { return loadOne(src); });
      }, Promise.resolve()).then(function () {
        // Passkeys module hooks loadAccount; refresh once so its list
        // is populated if the account panel is already visible.
        var controls = document.getElementById("account-controls");
        if (controls && !controls.hidden && typeof window.loadAccount === "function") {
          return window.loadAccount();
        }
      }).catch(function (err) {
        pending = null; // allow retry on next interaction
        throw err;
      });
    }
    return pending;
  };
  function trigger() { window.SahbiLazyLoad().catch(function () {}); }
  var toggle = document.getElementById("drawer-toggle");
  if (toggle) {
    toggle.addEventListener("pointerdown", trigger, { once: true });
    toggle.addEventListener("click", trigger, { once: true });
  }
  if ("requestIdleCallback" in window) {
    window.addEventListener("load", function () {
      requestIdleCallback(trigger, { timeout: 4000 });
    }, { once: true });
  } else {
    window.addEventListener("load", function () { setTimeout(trigger, 2000); }, { once: true });
  }
})();
