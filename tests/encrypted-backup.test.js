"use strict";
/* Encrypted backup: real WebCrypto roundtrip, secrets excluded. */
const fs = require("fs"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "public/index.html"), "utf8");
const app = fs.readFileSync(path.join(root, "public/app.js"), "utf8");
const i18n = fs.readFileSync(path.join(root, "public/i18n.js"), "utf8");
const privacy = fs.readFileSync(path.join(root, "public/legal/privacy.html"), "utf8");
let n = 0; const ok = (c, m) => { assert(c, m); n++; console.log("ok", n, "-", m); };

// Extract the real backup module (pure + crypto parts) and run it.
const start = app.indexOf("const BACKUP_KEYS = [");
const end = app.indexOf("window.SahbiBackup =");
ok(start > 0 && end > start, "backup module present");
const sandbox = { window: {} };
const factory = new Function("window", app.slice(start, end) +
  "\nreturn { BACKUP_KEYS, collectBackupData, stripBackupSecrets, encryptBackup, decryptBackup };");
const B = factory(sandbox.window);

(async () => {
  const store = new Map([
    ["sahbi-ai-history-v1", JSON.stringify([{ prompt: "سلام", result: "وعليكم" }])],
    ["sahbi-ai-theme", "dark"],
    ["sahbi-mcp-servers-v1", JSON.stringify([{ name: "x", url: "https://example.com", token: "should-not-export" }])],
    ["unrelated-key", "nope"],
  ]);
  const storage = { getItem: (k) => (store.has(k) ? store.get(k) : null) };
  const data = B.collectBackupData(storage);
  ok(data["sahbi-ai-history-v1"][0].prompt === "سلام", "collects history");
  ok(!("unrelated-key" in data), "allowlist only, unrelated keys excluded");
  ok(!JSON.stringify(data).includes("should-not-export"), "secret-named fields stripped");

  const file = await B.encryptBackup("correct horse battery", data);
  ok(file.app === "sahbi-ai" && file.kdf === "PBKDF2-SHA256" && file.iterations === 600000, "file header + strong KDF");
  ok(!JSON.stringify(file).includes("سلام"), "ciphertext does not leak plain data");
  const back = await B.decryptBackup("correct horse battery", file);
  ok(back["sahbi-ai-theme"] === "dark" && back["sahbi-ai-history-v1"][0].result === "وعليكم", "roundtrip restores data");
  await assert.rejects(() => B.decryptBackup("wrong password here", file));
  ok(true, "wrong password rejected");
  const tampered = { ...file, data: file.data.slice(0, -4) + "AAAA" };
  await assert.rejects(() => B.decryptBackup("correct horse battery", tampered));
  ok(true, "tampered file rejected");
  await assert.rejects(() => B.decryptBackup("correct horse battery", { app: "other" }));
  ok(true, "foreign file rejected");

  ok(html.includes('id="backup-export"') && html.includes('id="backup-import"') && html.includes('id="backup-password"'), "backup UI present");
  ok(app.includes("password.length < 10"), "minimum backup password enforced");
  ok(app.indexOf("await decryptBackup") < app.indexOf("localStorage.setItem(key"), "decrypts before writing anything");
  ok(i18n.includes("نسخة مشفرة") && i18n.includes("ما يتحلش"), "Darija strings present");
  ok(privacy.includes("Encrypted backup") && privacy.includes("unrecoverable"), "privacy page honest about backup");
  console.log(n + " encrypted-backup assertions passed");
})().catch((err) => { console.error(err); process.exit(1); });
