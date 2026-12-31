"use strict";
/* Encrypted backup: real WebCrypto roundtrip, secrets excluded. */
const fs = require("fs"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "public/index.html"), "utf8");
const app = fs.readFileSync(path.join(root, "public/app.js"), "utf8");
const i18n = fs.readFileSync(path.join(root, "public/i18n-dz.js"), "utf8") + fs.readFileSync(path.join(root, "public/i18n-ar.js"), "utf8");
const privacy = fs.readFileSync(path.join(root, "public/legal/privacy.html"), "utf8");
let n = 0; const ok = (c, m) => { assert(c, m); n++; console.log("ok", n, "-", m); };

// Extract the real backup module (pure + crypto parts) and run it.
const start = app.indexOf("const BACKUP_KEYS = [");
const end = app.indexOf("window.SahbiBackup =");
ok(start > 0 && end > start, "backup module present");
const sandbox = { window: {} };
const factory = new Function("window", app.slice(start, end) +
  "\nreturn { BACKUP_KEYS, BACKUP_MAX_FILE_BYTES, collectBackupData, stripBackupSecrets, encryptBackup, decryptBackup, restoreBackupData };");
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

  // Import validation: hostile KDF parameters rejected before deriving.
  await assert.rejects(() => B.decryptBackup("correct horse battery", { ...file, iterations: 2000000000 }));
  ok(true, "absurd PBKDF2 iterations rejected");
  await assert.rejects(() => B.decryptBackup("correct horse battery", { ...file, iterations: 1000 }));
  ok(true, "weak PBKDF2 iterations rejected");
  await assert.rejects(() => B.decryptBackup("correct horse battery", { ...file, salt: btoa("short") }));
  ok(true, "wrong salt length rejected");
  await assert.rejects(() => B.decryptBackup("correct horse battery", { ...file, iv: btoa("short") }));
  ok(true, "wrong IV length rejected");
  ok(app.includes("chosen.size > BACKUP_MAX_FILE_BYTES"), "file size capped before reading");

  // Atomic restore: quota failure mid-write rolls everything back.
  const mem = new Map([["sahbi-ai-theme", "dark"], ["sahbi-ui-lang", "dz"]]);
  let writes = 0;
  const flaky = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => { writes++; if (writes === 2) throw new Error("quota"); mem.set(k, v); },
    removeItem: (k) => mem.delete(k),
  };
  assert.throws(() => B.restoreBackupData(flaky, { "sahbi-ai-theme": "light", "sahbi-ui-lang": "fr", "evil-key": "x" }),
    (e) => e.rolledBack === true);
  ok(mem.get("sahbi-ai-theme") === "dark" && mem.get("sahbi-ui-lang") === "dz" && !mem.has("evil-key"),
    "partial restore rolled back, unknown keys never written");
  B.restoreBackupData(flaky, { "sahbi-ai-theme": "light" });
  ok(mem.get("sahbi-ai-theme") === "light", "clean restore writes");

  ok(html.includes('id="backup-export"') && html.includes('id="backup-import"') && html.includes('id="backup-password"'), "backup UI present");
  ok(app.includes("password.length < 10"), "minimum backup password enforced");
  ok(app.indexOf("await decryptBackup") < app.indexOf("restoreBackupData(localStorage"), "decrypts before writing anything");
  ok(i18n.includes("نسخة مشفرة") && i18n.includes("ما يتحلش"), "Darija strings present");
  ok(privacy.includes("Encrypted backup") && privacy.includes("unrecoverable"), "privacy page honest about backup");
  console.log(n + " encrypted-backup assertions passed");
})().catch((err) => { console.error(err); process.exit(1); });
