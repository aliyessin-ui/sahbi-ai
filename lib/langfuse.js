"use strict";
/* Optional Langfuse tracing — OFF by default, metadata only.
 *
 * Enabled only when the operator sets LANGFUSE_ENABLED=true plus
 * LANGFUSE_BASE_URL, LANGFUSE_PUBLIC_KEY and LANGFUSE_SECRET_KEY.
 * These are operator keys for the operator's own Langfuse project;
 * visitor BYOK calls are never traced (see callAiProvider in
 * server.js) and visitor keys are never read here.
 *
 * What is sent, per LLM call: provider id, model id, HTTP status,
 * latency, token counts when the provider reports them, a tool/operation
 * name, and an opaque hash of a session id if the caller supplies one.
 * Prompt and completion content is NEVER accepted by this module: the
 * record() input is an allowlist, so extra fields (content, messages,
 * keys) are dropped, not forwarded.
 *
 * Transport: OTLP/HTTP JSON POST {base}/api/public/otel/v1/traces with
 * HTTP Basic public:secret and x-langfuse-ingestion-version: 4.
 * Fire-and-forget: bounded queue, short timeout, every failure is
 * swallowed — tracing can never block or break a chat. Zero deps. */
const crypto = require("node:crypto");
const { env, cleanBaseUrl, isValidHttpUrl } = require("./env");

const MAX_QUEUE = 100;
const MAX_BATCH = 20;
const TIMEOUT_MS = 2000;

function langfuseConfig(getEnv = env) {
  const baseUrl = cleanBaseUrl(getEnv("LANGFUSE_BASE_URL") || "");
  const publicKey = getEnv("LANGFUSE_PUBLIC_KEY") || "";
  const secretKey = getEnv("LANGFUSE_SECRET_KEY") || "";
  const enabled = getEnv("LANGFUSE_ENABLED") === "true" &&
    Boolean(baseUrl && publicKey && secretKey) && isValidHttpUrl(baseUrl);
  return { enabled, baseUrl, publicKey, secretKey };
}

function attr(key, value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return { key, value: { intValue: String(Math.trunc(value)) } };
  }
  return { key, value: { stringValue: String(value).slice(0, 200) } };
}

// Allowlist shaping: only these metadata fields can ever leave Sahbi.
function shapeSpan(meta, nowMs) {
  const m = meta && typeof meta === "object" ? meta : {};
  const endMs = nowMs;
  const latencyMs = Number.isFinite(m.latencyMs) && m.latencyMs >= 0 ? m.latencyMs : 0;
  const startMs = Math.max(0, endMs - latencyMs);
  const attributes = [
    attr("sahbi.provider", m.provider || "unknown"),
    attr("gen_ai.request.model", m.model || "unknown"),
    attr("sahbi.status", m.status || "unknown"),
    attr("sahbi.latency_ms", latencyMs),
    attr("sahbi.tool", m.toolName || "chat.completions"),
  ];
  if (Number.isFinite(m.httpStatus)) attributes.push(attr("http.response.status_code", m.httpStatus));
  if (Number.isFinite(m.inputTokens)) attributes.push(attr("gen_ai.usage.input_tokens", m.inputTokens));
  if (Number.isFinite(m.outputTokens)) attributes.push(attr("gen_ai.usage.output_tokens", m.outputTokens));
  if (Number.isFinite(m.totalTokens)) attributes.push(attr("gen_ai.usage.total_tokens", m.totalTokens));
  if (typeof m.sessionId === "string" && m.sessionId) {
    // Opaque only: the raw id never leaves this process.
    const hash = crypto.createHash("sha256").update(m.sessionId).digest("hex").slice(0, 32);
    attributes.push(attr("sahbi.session_hash", hash));
  }
  return {
    traceId: crypto.randomBytes(16).toString("hex"),
    spanId: crypto.randomBytes(8).toString("hex"),
    name: "sahbi.llm_call",
    kind: 3, // SPAN_KIND_CLIENT
    startTimeUnixNano: String(BigInt(Math.trunc(startMs)) * 1000000n),
    endTimeUnixNano: String(BigInt(Math.trunc(endMs)) * 1000000n),
    attributes,
    status: { code: m.status === "error" ? 2 : 1 },
  };
}

function otlpPayload(spans) {
  return {
    resourceSpans: [{
      resource: { attributes: [attr("service.name", "sahbi-ai")] },
      scopeSpans: [{ scope: { name: "sahbi-ai" }, spans }],
    }],
  };
}

function createLangfuseTracer(options = {}) {
  const getEnv = options.getEnv || env;
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const now = options.now || Date.now;
  const queue = [];
  let draining = false;

  async function drain() {
    if (draining) return;
    draining = true;
    try {
      while (queue.length) {
        const config = langfuseConfig(getEnv);
        if (!config.enabled) { queue.length = 0; break; }
        const batch = queue.splice(0, MAX_BATCH);
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
        if (timer.unref) timer.unref();
        try {
          await fetchImpl(`${config.baseUrl}/api/public/otel/v1/traces`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Basic " +
                Buffer.from(`${config.publicKey}:${config.secretKey}`).toString("base64"),
              "x-langfuse-ingestion-version": "4",
            },
            body: JSON.stringify(otlpPayload(batch)),
            signal: controller.signal,
          });
        } catch { /* fail silent: drop the batch, never retry-loop */ }
        finally { clearTimeout(timer); }
      }
    } catch { /* tracing must never throw into a chat */ }
    finally { draining = false; }
  }

  // Fire-and-forget. Returns true only when a span was queued.
  function record(meta) {
    try {
      if (!langfuseConfig(getEnv).enabled) return false;
      if (queue.length >= MAX_QUEUE) return false; // bounded: drop, don't grow
      queue.push(shapeSpan(meta, now()));
      void drain();
      return true;
    } catch { return false; }
  }

  return { record, _queueLength: () => queue.length, _drain: drain };
}

const defaultTracer = createLangfuseTracer();

module.exports = {
  langfuseConfig, shapeSpan, otlpPayload, createLangfuseTracer,
  recordLlmCall: (meta) => defaultTracer.record(meta),
  MAX_QUEUE,
};
