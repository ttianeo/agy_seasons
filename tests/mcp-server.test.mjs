import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

import { REPO_ROOT, buildPlugin } from '../scripts/build.mjs';
import {
  MCP_SERVER_NAME,
  PANEL_MIME_TYPE,
  PANEL_RESOURCE_URI,
} from '../src/runtime/mcp-server.mjs';

function makeTempBundle(initialDate = '2026-01-15') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-seasons-mcp-test-'));
  const bundleDir = path.join(root, 'agy-seasons');
  const pluginDataDir = path.join(root, 'plugin-data');
  fs.mkdirSync(pluginDataDir, { recursive: true });
  buildPlugin({ outDir: bundleDir, date: initialDate, quiet: true });
  return { root, bundleDir, pluginDataDir };
}

function runStdioSession(bundleDir, messages, env = {}) {
  const serverPath = path.join(bundleDir, 'scripts', 'mcp-server.mjs');
  const input = messages.map((m) => JSON.stringify(m)).join('\n') + '\n';
  const proc = spawnSync(process.execPath, [serverPath], {
    cwd: bundleDir,
    input,
    encoding: 'utf8',
    env: {
      ...process.env,
      PLUGIN_ROOT: bundleDir,
      ...env,
    },
    timeout: 5000,
  });
  assert.equal(proc.status, 0, `MCP server exited with ${proc.status}, stderr=${proc.stderr}`);
  assert.equal(proc.stderr, '', `Unexpected stderr from MCP server: ${proc.stderr}`);
  const lines = proc.stdout
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  return lines.map((line) => JSON.parse(line));
}

test('MCP App server implements initialize, tools/list, resources/list, resources/read, and ping over stdio', () => {
  const { root, bundleDir, pluginDataDir } = makeTempBundle('2026-04-15');
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
    const responses = runStdioSession(
      bundleDir,
      [
        {
          jsonrpc: '2.0',
          id: 1,
          method: 'initialize',
          params: {
            protocolVersion: '2025-03-26',
            capabilities: {},
            clientInfo: { name: 'test-host', version: '1.0.0' },
          },
        },
        // Notification (no id) must not produce a response
        { jsonrpc: '2.0', method: 'notifications/initialized' },
        { jsonrpc: '2.0', id: 2, method: 'ping' },
        { jsonrpc: '2.0', id: 3, method: 'tools/list' },
        { jsonrpc: '2.0', id: 4, method: 'resources/list' },
        { jsonrpc: '2.0', id: 5, method: 'resources/read', params: { uri: PANEL_RESOURCE_URI } },
      ],
      { PLUGIN_DATA: pluginDataDir },
    );

    assert.equal(responses.length, 5, 'Expected exactly 5 responses (notifications emit none)');

    const [initRes, pingRes, toolsRes, listRes, readRes] = responses;

    assert.equal(initRes.id, 1);
    assert.equal(initRes.result.protocolVersion, '2025-03-26');
    assert.equal(initRes.result.serverInfo.name, MCP_SERVER_NAME);
    assert.equal(initRes.result.serverInfo.version, pkg.version);
    assert.ok(initRes.result.capabilities.tools);
    assert.ok(initRes.result.capabilities.resources);

    assert.deepEqual(pingRes, { jsonrpc: '2.0', id: 2, result: {} });

    const tools = toolsRes.result.tools;
    assert.equal(tools.length, 2);

    const openTool = tools.find((t) => t.name === 'open_season_panel');
    assert.ok(openTool, 'Expected open_season_panel tool');
    assert.equal(openTool._meta?.ui?.resourceUri, PANEL_RESOURCE_URI);
    assert.deepEqual(openTool._meta?.['com.google.antigravity/ui']?.entrypoints, [
      { type: 'aux_pane', title: 'Four Seasons' },
    ]);

    const updateTool = tools.find((t) => t.name === 'update_season_settings');
    assert.ok(updateTool, 'Expected update_season_settings tool');
    assert.deepEqual(updateTool._meta?.ui?.visibility, ['app']);

    assert.equal(listRes.result.resources.length, 1);
    assert.equal(listRes.result.resources[0].uri, PANEL_RESOURCE_URI);
    assert.equal(listRes.result.resources[0].mimeType, PANEL_MIME_TYPE);

    const htmlEntry = readRes.result.contents[0];
    assert.equal(htmlEntry.uri, PANEL_RESOURCE_URI);
    assert.equal(htmlEntry.mimeType, PANEL_MIME_TYPE);
    assert.ok(htmlEntry.text.startsWith('<!DOCTYPE html>'));
    assert.ok(
      Buffer.byteLength(htmlEntry.text, 'utf8') < 32 * 1024,
      `Panel HTML must stay lightweight (< 32 KiB), got ${Buffer.byteLength(htmlEntry.text, 'utf8')} bytes`,
    );
    const scriptMatch = /<script>([\s\S]*?)<\/script>/.exec(htmlEntry.text);
    assert.ok(scriptMatch, 'Expected inline <script> block in panel HTML');
    assert.doesNotThrow(() => new Function(scriptMatch[1]), 'Inline panel script must parse cleanly');
    assert.ok(htmlEntry.text.includes('ui/initialize'));
    assert.ok(htmlEntry.text.includes('applyHostFonts'));
    assert.ok(htmlEntry.text.includes('applyHostStyleVariables'));
    assert.ok(htmlEntry.text.includes('update_season_settings'));
    // Live initial state is pre-injected on resources/read for instant frame-0 render
    assert.equal(htmlEntry.text.includes('/*__AGY_SEASONS_INITIAL_STATE__*/null'), false);
    assert.ok(htmlEntry.text.includes('"autoPresetOnDisk"'));
    assert.equal(/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(htmlEntry.text), false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('MCP App tools read state, persist settings, sync auto themes, and handle invalid inputs cleanly', () => {
  const { root, bundleDir, pluginDataDir } = makeTempBundle('2026-04-15');
  try {
    const responses = runStdioSession(
      bundleDir,
      [
        {
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name: 'open_season_panel', arguments: {} },
        },
        {
          jsonrpc: '2.0',
          id: 2,
          method: 'tools/call',
          params: {
            name: 'update_season_settings',
            arguments: { override: 'autumn', calendar: 'solar-terms', hemisphere: 'south' },
          },
        },
        {
          jsonrpc: '2.0',
          id: 3,
          method: 'tools/call',
          params: { name: 'update_season_settings', arguments: { override: 'monsoon' } },
        },
        {
          jsonrpc: '2.0',
          id: 4,
          method: 'tools/call',
          params: { name: 'nonexistent_tool', arguments: {} },
        },
        {
          jsonrpc: '2.0',
          id: 5,
          method: 'resources/read',
          params: { uri: 'ui://agy-seasons/missing.html' },
        },
      ],
      { PLUGIN_DATA: pluginDataDir },
    );

    const [openRes, updateRes, invalidArgRes, unknownToolRes, missingRes] = responses;

    assert.ok(openRes.result.structuredContent.config);
    assert.equal(openRes.result.structuredContent.config.override, 'auto');
    assert.equal(openRes.result.content[0].type, 'text');

    assert.equal(updateRes.result.isError, undefined);
    assert.equal(updateRes.result.structuredContent.config.override, 'autumn');
    assert.equal(updateRes.result.structuredContent.config.calendar, 'solar-terms');
    assert.equal(updateRes.result.structuredContent.config.hemisphere, 'south');
    assert.equal(updateRes.result.structuredContent.resolved.season, 'autumn');
    assert.equal(updateRes.result.structuredContent.autoPresetOnDisk.dark, 'autumn');
    assert.equal(updateRes.result.structuredContent.autoPresetOnDisk.light, 'autumn');
    assert.equal(updateRes.result.structuredContent.autoPresetOnDisk.inSync, true);

    // Verify theme JSON on disk was updated atomically
    const autoDark = JSON.parse(
      fs.readFileSync(path.join(bundleDir, 'themes', 'season-auto-dark.json'), 'utf8'),
    );
    assert.equal(autoDark.wallpapers.home.src, 'assets/autumn-home-dark.svg');

    // Verify persisted config file exists
    const savedCfg = JSON.parse(fs.readFileSync(path.join(pluginDataDir, 'season-config.json'), 'utf8'));
    assert.equal(savedCfg.override, 'autumn');
    assert.equal(savedCfg.calendar, 'solar-terms');
    assert.equal(savedCfg.hemisphere, 'south');

    // Invalid arg returns MCP tool error result
    assert.equal(invalidArgRes.result.isError, true);
    assert.match(invalidArgRes.result.content[0].text, /Invalid --set-season/);

    // Unknown tool & resource return JSON-RPC errors
    assert.equal(unknownToolRes.error.code, -32602);
    assert.equal(missingRes.error.code, -32002);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
