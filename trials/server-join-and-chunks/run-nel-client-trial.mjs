#!/usr/bin/env node
// Ready-to-run NEL MCP client script for A·5 (pack-policy) and C·19 (join-time).
// Node 22+, zero external npm dependencies.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { setTimeout as delay } from 'node:timers/promises';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const USAGE = `Usage:
  node run-nel-client-trial.mjs --case pack-policy|join-time [options]

Options:
  --url <url>           NEL MCP endpoint (default: http://127.0.0.1:18766/mcp)
  --token-file <path>   File containing Bearer token (fallback: env NEL_MCP_TOKEN)
  --out-dir <path>      Output directory for PNG screenshots & JSON (default: ./screenshots)
  --case <name>         Scenario: pack-policy (A·5) or join-time (C·19)
  --label <text>        Run label (e.g. req-on-cold, pack-10mb)
  --server <text>       Optional server identifier recorded in output JSON
  --action <mode>       For pack-policy: observe | accept | decline (default: observe)
  --join-button <x,y>   Optional click coordinate to trigger server join in join-time
  --runs <n>            Number of repetitions for join-time (default: 3)
  --timeout-ms <ms>     Max wait per transition (default: 60000)
  --poll-ms <ms>        Poll interval for state checks (default: 500)
  --dry-run             Validate CLI options and print MCP request plan without connecting
  --help                Show this help text
`;

function parsePoint(raw) {
  if (!raw) return null;
  const match = /^(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)$/.exec(raw.trim());
  if (!match) throw new Error(`Invalid --join-button coordinate "${raw}". Expected "x,y".`);
  return { x: Number(match[1]), y: Number(match[2]) };
}

function parsePositiveInt(raw, fallback, flagName) {
  if (raw === undefined) return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) {
    throw new Error(`Invalid ${flagName} "${raw}". Expected a positive integer.`);
  }
  return n;
}

function sanitizeLabel(text) {
  return text.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'run';
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

async function loadToken(tokenFile) {
  if (tokenFile) {
    const content = (await fs.readFile(tokenFile, 'utf8')).trim();
    if (!content) throw new Error(`Token file is empty: ${tokenFile}`);
    return content;
  }
  return process.env.NEL_MCP_TOKEN ? process.env.NEL_MCP_TOKEN.trim() : '';
}

class NelMcpClient {
  constructor(url, token) {
    this.url = url;
    this.token = token;
    this.sessionId = null;
    this.nextId = 1;
  }

  headers() {
    const h = {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    };
    if (this.token) h.authorization = `Bearer ${this.token}`;
    if (this.sessionId) h['mcp-session-id'] = this.sessionId;
    return h;
  }

  buildRequest(method, params = {}, isNotification = false) {
    const payload = { jsonrpc: '2.0', method, params };
    if (!isNotification) payload.id = this.nextId++;
    return payload;
  }

  async send(method, params = {}, isNotification = false) {
    const payload = this.buildRequest(method, params, isNotification);
    const res = await fetch(this.url, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    const sid = res.headers.get('mcp-session-id');
    if (sid) this.sessionId = sid;

    if (isNotification) {
      if (!res.ok && res.status !== 202 && res.status !== 204) {
        throw new Error(`MCP notification ${method} failed: HTTP ${res.status}`);
      }
      return null;
    }

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`MCP ${method} failed: HTTP ${res.status} ${body.slice(0, 240)}`);
    }

    const ct = (res.headers.get('content-type') || '').toLowerCase();
    const raw = await res.text();
    let msg;
    if (ct.includes('text/event-stream')) {
      const dataLines = raw
        .split(/\r?\n/)
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trim())
        .filter(Boolean);
      if (!dataLines.length) throw new Error(`Empty SSE stream for ${method}`);
      msg = JSON.parse(dataLines[dataLines.length - 1]);
    } else {
      msg = JSON.parse(raw);
    }
    if (msg.error) {
      throw new Error(`MCP error in ${method}: ${JSON.stringify(msg.error)}`);
    }
    return msg.result;
  }

  async initialize() {
    await this.send('initialize', {
      protocolVersion: '2025-03-26',
      capabilities: {},
      clientInfo: { name: 'mcbe-dev-wiki-nel-trial', version: '1.0.0' },
    });
    await this.send('notifications/initialized', {}, true);
  }

  callTool(name, args = {}) {
    return this.send('tools/call', { name, arguments: args });
  }

  state() {
    return this.callTool('state', {});
  }

  screenshot() {
    return this.callTool('screenshot', { format: 'png' });
  }

  contentLogTail(lines = 50) {
    return this.callTool('content_log_tail', { lines });
  }

  key(code, durationMs = 80) {
    return this.callTool('key', { key: code, duration_ms: durationMs });
  }

  click(x, y, button = 'left') {
    return this.callTool('click', { x, y, button });
  }

  wait(ms) {
    return this.callTool('wait', { ms });
  }

  async close() {
    if (!this.sessionId) return;
    await fetch(this.url, {
      method: 'DELETE',
      headers: this.headers(),
    }).catch(() => {});
    this.sessionId = null;
  }
}

function extractText(result) {
  const parts = Array.isArray(result?.content) ? result.content : [];
  return parts
    .filter((p) => p?.type === 'text' && typeof p.text === 'string')
    .map((p) => p.text)
    .join('\n');
}

function extractPngBuffer(result) {
  const parts = Array.isArray(result?.content) ? result.content : [];
  const img = parts.find((p) => p?.type === 'image' && typeof p.data === 'string');
  if (img) return Buffer.from(img.data, 'base64');

  const text = extractText(result).trim();
  const b64Match = /^data:image\/png;base64,(.+)$/s.exec(text);
  if (b64Match) return Buffer.from(b64Match[1], 'base64');
  if (text && /^[A-Za-z0-9+/=\r\n]+$/.test(text) && text.length > 64) {
    return Buffer.from(text, 'base64');
  }
  throw new Error('screenshot tool did not return PNG image data');
}

async function saveScreenshot(client, outDir, fileName) {
  const res = await client.screenshot();
  const buf = extractPngBuffer(res);
  const fullPath = path.join(outDir, fileName);
  await fs.writeFile(fullPath, buf);
  return { fileName, bytes: buf.length };
}

function buildPlan(cfg) {
  const basePayloads = {
    initialize: {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-03-26',
        capabilities: {},
        clientInfo: { name: 'mcbe-dev-wiki-nel-trial', version: '1.0.0' },
      },
    },
    state: {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: { name: 'state', arguments: {} },
    },
    screenshot: {
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'screenshot', arguments: { format: 'png' } },
    },
    content_log_tail: {
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: { name: 'content_log_tail', arguments: { lines: 80 } },
    },
    key: {
      jsonrpc: '2.0',
      id: 5,
      method: 'tools/call',
      params: { name: 'key', arguments: { key: 'Escape', duration_ms: 80 } },
    },
    click: {
      jsonrpc: '2.0',
      id: 6,
      method: 'tools/call',
      params: {
        name: 'click',
        arguments: {
          x: cfg.joinButton ? cfg.joinButton.x : 640,
          y: cfg.joinButton ? cfg.joinButton.y : 360,
          button: 'left',
        },
      },
    },
    wait: {
      jsonrpc: '2.0',
      id: 7,
      method: 'tools/call',
      params: { name: 'wait', arguments: { ms: cfg.pollMs } },
    },
  };

  const steps =
    cfg.caseName === 'pack-policy'
      ? [
          '1. Capture initial state() and content_log_tail(80)',
          `2. Save PNG screenshot: ${cfg.label}-01-initial.png`,
          '3. Poll state()/wait() until pack download modal, disconnect screen, or hud_screen appears',
          `4. Save PNG screenshot: ${cfg.label}-02-transition.png`,
          `5. Action "${cfg.action}" (observe: wait only; accept: key Enter; decline: key Escape)`,
          `6. Save PNG screenshot: ${cfg.label}-03-outcome.png + content_log_tail(120)`,
          `7. Write summary JSON: ${cfg.label}-pack-policy.json`,
        ]
      : [
          `1. Repeat ${cfg.runs} join latency measurements`,
          '2. Record t0 timestamp, optional click(join-button) to initiate join',
          '3. Poll state()/wait() until hud_screen/in-world state is detected, record t1',
          `4. Save PNG screenshot: ${cfg.label}-run-<n>-joined.png and content_log_tail(80)`,
          `5. Compute min/median/max ms and write ${cfg.label}-join-time.json`,
        ];

  return {
    dryRun: true,
    config: {
      url: cfg.url,
      tokenSource: cfg.tokenFile ? `file:${cfg.tokenFile}` : process.env.NEL_MCP_TOKEN ? 'env:NEL_MCP_TOKEN' : 'none',
      outDir: cfg.outDir,
      case: cfg.caseName,
      label: cfg.label,
      server: cfg.server || null,
      action: cfg.action,
      joinButton: cfg.joinButton,
      runs: cfg.runs,
      timeoutMs: cfg.timeoutMs,
      pollMs: cfg.pollMs,
    },
    mcpPayloads: basePayloads,
    steps,
  };
}

function classifyScreen(stateText) {
  const lower = stateText.toLowerCase();
  if (lower.includes('hud_screen') || lower.includes('"inworld":true') || lower.includes('in_world')) {
    return 'in_world';
  }
  if (lower.includes('disconnect') || lower.includes('kicked')) {
    return 'disconnect';
  }
  if (lower.includes('resource_pack') || lower.includes('download') || lower.includes('modal')) {
    return 'pack_modal';
  }
  if (lower.includes('progress')) {
    return 'loading';
  }
  return 'unknown';
}

async function waitForScreen(client, targetKinds, timeoutMs, pollMs) {
  const start = Date.now();
  let lastStateText = '';
  let lastKind = 'unknown';
  while (Date.now() - start < timeoutMs) {
    lastStateText = extractText(await client.state());
    lastKind = classifyScreen(lastStateText);
    if (targetKinds.includes(lastKind)) {
      return { elapsedMs: Date.now() - start, kind: lastKind, stateText: lastStateText, timedOut: false };
    }
    await client.wait(pollMs);
    await delay(Math.min(pollMs, 100));
  }
  return { elapsedMs: Date.now() - start, kind: lastKind, stateText: lastStateText, timedOut: true };
}

async function runPackPolicy(client, cfg) {
  const startedAtUtc = new Date().toISOString();
  const initialState = extractText(await client.state());
  const initialLog = extractText(await client.contentLogTail(80));
  const shots = [];
  shots.push(await saveScreenshot(client, cfg.outDir, `${cfg.label}-01-initial.png`));

  const transition = await waitForScreen(
    client,
    ['pack_modal', 'disconnect', 'in_world'],
    cfg.timeoutMs,
    cfg.pollMs,
  );
  shots.push(await saveScreenshot(client, cfg.outDir, `${cfg.label}-02-transition.png`));

  let actionPerformed = 'observe';
  if (transition.kind === 'pack_modal' && cfg.action === 'accept') {
    await client.key('Enter', 80);
    actionPerformed = 'key:Enter';
  } else if (transition.kind === 'pack_modal' && cfg.action === 'decline') {
    await client.key('Escape', 80);
    actionPerformed = 'key:Escape';
  }

  const outcome =
    actionPerformed === 'observe'
      ? transition
      : await waitForScreen(client, ['in_world', 'disconnect'], cfg.timeoutMs, cfg.pollMs);
  shots.push(await saveScreenshot(client, cfg.outDir, `${cfg.label}-03-outcome.png`));
  const finalLog = extractText(await client.contentLogTail(120));

  const record = {
    schemaVersion: 1,
    case: 'pack-policy',
    label: cfg.label,
    server: cfg.server || null,
    startedAtUtc,
    finishedAtUtc: new Date().toISOString(),
    actionRequested: cfg.action,
    actionPerformed,
    initialScreenKind: classifyScreen(initialState),
    transition,
    outcome,
    screenshots: shots,
    initialLogTail: initialLog,
    finalLogTail: finalLog,
  };
  const outPath = path.join(cfg.outDir, `${cfg.label}-pack-policy.json`);
  await fs.writeFile(outPath, `${JSON.stringify(record, null, 2)}\n`, 'utf8');
  return { outPath, record };
}

async function runJoinTime(client, cfg) {
  const startedAtUtc = new Date().toISOString();
  const samples = [];

  for (let i = 1; i <= cfg.runs; i++) {
    const preLog = extractText(await client.contentLogTail(40));
    const t0 = Date.now();
    if (cfg.joinButton) {
      await client.click(cfg.joinButton.x, cfg.joinButton.y, 'left');
    }
    const waitRes = await waitForScreen(client, ['in_world', 'disconnect'], cfg.timeoutMs, cfg.pollMs);
    const t1 = Date.now();
    const shot = await saveScreenshot(client, cfg.outDir, `${cfg.label}-run-${i}-joined.png`);
    const postLog = extractText(await client.contentLogTail(80));

    samples.push({
      run: i,
      startedAtUtc: new Date(t0).toISOString(),
      finishedAtUtc: new Date(t1).toISOString(),
      elapsedMs: t1 - t0,
      outcomeKind: waitRes.kind,
      timedOut: waitRes.timedOut,
      screenshot: shot,
      preLogTail: preLog,
      postLogTail: postLog,
    });

    if (i < cfg.runs && waitRes.kind === 'in_world') {
      await client.key('Escape', 80);
      await client.wait(500);
    }
  }

  const validMs = samples.filter((s) => !s.timedOut && s.outcomeKind === 'in_world').map((s) => s.elapsedMs);
  const record = {
    schemaVersion: 1,
    case: 'join-time',
    label: cfg.label,
    server: cfg.server || null,
    startedAtUtc,
    finishedAtUtc: new Date().toISOString(),
    runsRequested: cfg.runs,
    summaryMs: {
      count: validMs.length,
      min: validMs.length ? Math.min(...validMs) : null,
      median: median(validMs),
      max: validMs.length ? Math.max(...validMs) : null,
    },
    samples,
  };
  const outPath = path.join(cfg.outDir, `${cfg.label}-join-time.json`);
  await fs.writeFile(outPath, `${JSON.stringify(record, null, 2)}\n`, 'utf8');
  return { outPath, record };
}

async function main() {
  const { values } = parseArgs({
    options: {
      url: { type: 'string', default: 'http://127.0.0.1:18766/mcp' },
      'token-file': { type: 'string' },
      'out-dir': { type: 'string' },
      case: { type: 'string' },
      label: { type: 'string' },
      server: { type: 'string' },
      action: { type: 'string', default: 'observe' },
      'join-button': { type: 'string' },
      runs: { type: 'string' },
      'timeout-ms': { type: 'string' },
      'poll-ms': { type: 'string' },
      'dry-run': { type: 'boolean', default: false },
      help: { type: 'boolean', default: false },
    },
    strict: true,
  });

  if (values.help) {
    process.stdout.write(USAGE);
    return;
  }

  if (!['pack-policy', 'join-time'].includes(values.case || '')) {
    throw new Error('Missing or invalid --case. Expected "pack-policy" or "join-time".');
  }
  if (!['observe', 'accept', 'decline'].includes(values.action)) {
    throw new Error('Invalid --action. Expected "observe", "accept", or "decline".');
  }

  // Validate URL syntax eagerly
  const parsedUrl = new URL(values.url);
  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    throw new Error(`Unsupported URL protocol: ${parsedUrl.protocol}`);
  }

  const cfg = {
    url: parsedUrl.toString(),
    tokenFile: values['token-file'] || '',
    outDir: values['out-dir'] ? path.resolve(values['out-dir']) : path.join(__dirname, 'screenshots'),
    caseName: values.case,
    label: sanitizeLabel(values.label || values.case),
    server: values.server || '',
    action: values.action,
    joinButton: parsePoint(values['join-button']),
    runs: parsePositiveInt(values.runs, 3, '--runs'),
    timeoutMs: parsePositiveInt(values['timeout-ms'], 60000, '--timeout-ms'),
    pollMs: parsePositiveInt(values['poll-ms'], 500, '--poll-ms'),
    dryRun: Boolean(values['dry-run']),
  };

  if (cfg.dryRun) {
    const plan = buildPlan(cfg);
    process.stdout.write(`${JSON.stringify(plan, null, 2)}\n`);
    return;
  }

  const token = await loadToken(cfg.tokenFile);
  await fs.mkdir(cfg.outDir, { recursive: true });

  const client = new NelMcpClient(cfg.url, token);
  try {
    await client.initialize();
    const res =
      cfg.caseName === 'pack-policy'
        ? await runPackPolicy(client, cfg)
        : await runJoinTime(client, cfg);
    process.stdout.write(`${JSON.stringify({ saved: res.outPath, case: cfg.caseName, label: cfg.label }, null, 2)}\n`);
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  process.stderr.write(`Error: ${err.message}\n`);
  process.exitCode = 1;
});
