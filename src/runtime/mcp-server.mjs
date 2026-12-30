#!/usr/bin/env node
/**
 * Zero-dependency MCP stdio server for the lightweight Four Seasons Composer
 * control panel (MCP App, SEP-1865 / Antigravity aux_pane entrypoint).
 *
 * Exposes:
 *   - Tool `open_season_panel`      (model + app, opens side-pane / inline UI)
 *   - Tool `update_season_settings` (app-only, persists settings & syncs auto themes)
 *   - Resource `ui://agy-seasons/panel.html` (text/html;profile=mcp-app)
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import {
  CALENDARS,
  HEMISPHERES,
  OVERRIDES,
  applySeasonSettings,
  getDefaultPluginRoot,
  getSeasonStatus,
} from './sync-season.mjs';

export const MCP_SERVER_NAME = 'agy-seasons-panel';
export const PANEL_RESOURCE_URI = 'ui://agy-seasons/panel.html';
export const PANEL_MIME_TYPE = 'text/html;profile=mcp-app';

const DEFAULT_PROTOCOL_VERSION = '2025-03-26';
const INITIAL_STATE_TOKEN = '/*__AGY_SEASONS_INITIAL_STATE__*/null';

const SEASON_LABELS = Object.freeze({
  spring: 'Spring',
  summer: 'Summer',
  autumn: 'Autumn',
  winter: 'Winter',
});

const CALENDAR_LABELS = Object.freeze({
  meteorological: 'Meteorological',
  'solar-terms': '24 Solar Terms',
  astronomical: 'Astronomical',
});

function serializeInlineState(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function resolvePluginRoot(explicitRoot) {
  if (explicitRoot && explicitRoot !== '${PLUGIN_ROOT}') {
    return path.resolve(explicitRoot);
  }
  const envRoot = process.env.PLUGIN_ROOT;
  if (envRoot && envRoot !== '${PLUGIN_ROOT}' && fs.existsSync(path.join(envRoot, 'themes'))) {
    return path.resolve(envRoot);
  }
  return getDefaultPluginRoot();
}

function readPluginVersion(pluginRoot) {
  try {
    const manifestPath = path.join(pluginRoot, 'plugin.json');
    if (fs.existsSync(manifestPath)) {
      const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      if (typeof parsed.version === 'string' && parsed.version.trim().length > 0) {
        return parsed.version.trim();
      }
    }
  } catch {
    // Fallback below
  }
  return '0.0.0';
}

function readPanelHtml(pluginRoot) {
  const overridePath = process.env.AGY_SEASONS_PANEL_HTML;
  const htmlPath =
    overridePath && overridePath.trim().length > 0
      ? path.resolve(overridePath)
      : path.join(pluginRoot, 'assets', 'panel.html');

  if (!fs.existsSync(htmlPath)) {
    throw new Error(`Panel HTML asset not found: ${htmlPath}`);
  }
  return fs.readFileSync(htmlPath, 'utf8');
}

function buildPanelPayload(status, version, applyResult = null) {
  return {
    version,
    config: status.config,
    resolved: status.resolved,
    autoPresetOnDisk: status.autoPresetOnDisk,
    changed: applyResult ? Boolean(applyResult.sync?.changed) : false,
    updatedFiles: applyResult ? applyResult.sync?.updated ?? [] : [],
  };
}

function formatSummaryText(payload, wasUpdated = false) {
  const seasonName = SEASON_LABELS[payload.resolved.season] ?? payload.resolved.season;
  const calName = CALENDAR_LABELS[payload.config.calendar] ?? payload.config.calendar;
  const modeDesc =
    payload.config.override === 'auto'
      ? `Auto (${calName}, ${payload.config.hemisphere === 'south' ? 'Southern' : 'Northern'} hemisphere)`
      : `Pinned to ${seasonName}`;
  const prefix = wasUpdated ? 'Updated Four Seasons Composer' : 'Four Seasons Composer status';
  const syncNote = payload.autoPresetOnDisk.inSync ? 'in sync' : 'pending sync';
  return `${prefix}: active season ${seasonName} (${modeDesc}, ${payload.resolved.dateIso}, solar term: ${payload.resolved.solarTerm.name}, Auto preset ${syncNote}).`;
}

/**
 * Create a JSON-RPC request handler bound to `pluginRoot`.
 * Exported for direct unit testing as well as stdio transport.
 *
 * @param {{ pluginRoot?: string }} [options]
 */
export function createMcpHandler(options = {}) {
  const pluginRoot = resolvePluginRoot(options.pluginRoot);
  const pluginVersion = readPluginVersion(pluginRoot);
  let cachedPanelTemplate = null;

  function getPanelHtmlWithInitialState() {
    const overridePath = process.env.AGY_SEASONS_PANEL_HTML;
    let template;
    if (overridePath && overridePath.trim().length > 0) {
      template = readPanelHtml(pluginRoot);
    } else {
      if (cachedPanelTemplate === null) {
        cachedPanelTemplate = readPanelHtml(pluginRoot);
      }
      template = cachedPanelTemplate;
    }

    if (!template.includes(INITIAL_STATE_TOKEN)) {
      return template;
    }

    try {
      const status = getSeasonStatus({ pluginRoot });
      const payload = buildPanelPayload(status, pluginVersion);
      return template.replace(INITIAL_STATE_TOKEN, () => serializeInlineState(payload));
    } catch {
      return template;
    }
  }

  const tools = [
    {
      name: 'open_season_panel',
      title: 'Four Seasons',
      description:
        'Open the lightweight Four Seasons Composer control panel to view and switch seasonal themes, calendar rules, and hemisphere.',
      inputSchema: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
      _meta: {
        ui: {
          resourceUri: PANEL_RESOURCE_URI,
        },
        'ui/resourceUri': PANEL_RESOURCE_URI,
        'com.google.antigravity/ui': {
          entrypoints: [{ type: 'aux_pane', title: 'Four Seasons' }],
        },
      },
    },
    {
      name: 'update_season_settings',
      title: 'Update Season Settings',
      description:
        'Persist Four Seasons Composer settings (override, calendar, hemisphere) and sync the Four Seasons (Auto) theme.',
      inputSchema: {
        type: 'object',
        properties: {
          override: {
            type: 'string',
            enum: [...OVERRIDES],
            description: 'Manual season override or auto date-based switching.',
          },
          calendar: {
            type: 'string',
            enum: [...CALENDARS],
            description: 'Calendar system used in auto mode.',
          },
          hemisphere: {
            type: 'string',
            enum: [...HEMISPHERES],
            description: 'Hemisphere used in auto mode.',
          },
        },
        additionalProperties: false,
      },
      _meta: {
        ui: {
          visibility: ['app'],
        },
      },
    },
  ];

  const resources = [
    {
      uri: PANEL_RESOURCE_URI,
      name: 'Four Seasons Control Panel',
      description: 'Lightweight UI control panel for Four Seasons Composer.',
      mimeType: PANEL_MIME_TYPE,
      _meta: {
        ui: { prefersBorder: false },
        'com.google.antigravity/ui': { scrollable: false },
      },
    },
  ];

  return function handleMessage(message) {
    if (!message || typeof message !== 'object') {
      return {
        jsonrpc: '2.0',
        id: null,
        error: { code: -32600, message: 'Invalid Request' },
      };
    }

    const hasId = Object.prototype.hasOwnProperty.call(message, 'id') && message.id !== undefined;
    const { id, method, params = {} } = message;

    // Notifications (no id) require no response
    if (!hasId) {
      return null;
    }

    if (typeof method !== 'string') {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32600, message: 'Invalid Request: missing method' },
      };
    }

    try {
      switch (method) {
        case 'initialize': {
          const requestedVersion =
            typeof params?.protocolVersion === 'string' && params.protocolVersion.trim().length > 0
              ? params.protocolVersion.trim()
              : DEFAULT_PROTOCOL_VERSION;
          return {
            jsonrpc: '2.0',
            id,
            result: {
              protocolVersion: requestedVersion,
              capabilities: {
                tools: {},
                resources: {},
              },
              serverInfo: {
                name: MCP_SERVER_NAME,
                version: pluginVersion,
              },
            },
          };
        }

        case 'ping':
          return { jsonrpc: '2.0', id, result: {} };

        case 'tools/list':
          return { jsonrpc: '2.0', id, result: { tools } };

        case 'tools/call': {
          const toolName = params?.name;
          const args = params?.arguments && typeof params.arguments === 'object' ? params.arguments : {};

          if (toolName === 'open_season_panel') {
            const status = getSeasonStatus({ pluginRoot });
            const payload = buildPanelPayload(status, pluginVersion);
            return {
              jsonrpc: '2.0',
              id,
              result: {
                content: [{ type: 'text', text: formatSummaryText(payload, false) }],
                structuredContent: payload,
              },
            };
          }

          if (toolName === 'update_season_settings') {
            try {
              const applyResult = applySeasonSettings({
                pluginRoot,
                setSeason: args.override,
                calendar: args.calendar,
                hemisphere: args.hemisphere,
              });
              const status = getSeasonStatus({ pluginRoot });
              const payload = buildPanelPayload(status, pluginVersion, applyResult);
              return {
                jsonrpc: '2.0',
                id,
                result: {
                  content: [{ type: 'text', text: formatSummaryText(payload, true) }],
                  structuredContent: payload,
                },
              };
            } catch (err) {
              return {
                jsonrpc: '2.0',
                id,
                result: {
                  isError: true,
                  content: [{ type: 'text', text: err.message }],
                },
              };
            }
          }

          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32602, message: `Unknown tool: ${String(toolName)}` },
          };
        }

        case 'resources/list':
          return { jsonrpc: '2.0', id, result: { resources } };

        case 'resources/templates/list':
          return { jsonrpc: '2.0', id, result: { resourceTemplates: [] } };

        case 'resources/read': {
          const uri = params?.uri;
          if (uri !== PANEL_RESOURCE_URI) {
            return {
              jsonrpc: '2.0',
              id,
              error: { code: -32002, message: `Resource not found: ${String(uri)}` },
            };
          }
          const html = getPanelHtmlWithInitialState();
          return {
            jsonrpc: '2.0',
            id,
            result: {
              contents: [
                {
                  uri: PANEL_RESOURCE_URI,
                  mimeType: PANEL_MIME_TYPE,
                  text: html,
                  _meta: {
                    ui: { prefersBorder: false },
                    'com.google.antigravity/ui': { scrollable: false },
                  },
                },
              ],
            },
          };
        }

        default:
          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32601, message: `Method not found: ${method}` },
          };
      }
    } catch (err) {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32603, message: err instanceof Error ? err.message : String(err) },
      };
    }
  };
}

function startStdioServer() {
  const handleMessage = createMcpHandler();
  let buffer = '';

  const writeResponse = (resp) => {
    if (!resp) return;
    process.stdout.write(JSON.stringify(resp) + '\n');
  };

  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    buffer += chunk;
    let newlineIdx;
    while ((newlineIdx = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, newlineIdx).trim();
      buffer = buffer.slice(newlineIdx + 1);
      if (!line) continue;
      let parsed;
      try {
        parsed = JSON.parse(line);
      } catch {
        writeResponse({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: 'Parse error' },
        });
        continue;
      }
      const response = handleMessage(parsed);
      writeResponse(response);
    }
  });

  process.stdin.on('end', () => {
    const trailing = buffer.trim();
    if (trailing) {
      try {
        const parsed = JSON.parse(trailing);
        writeResponse(handleMessage(parsed));
      } catch {
        // Ignore trailing garbage on EOF
      }
    }
  });
}

function isDirectScriptExecution() {
  if (!process.argv[1]) return false;
  const currentFile = fileURLToPath(import.meta.url);
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(currentFile);
  } catch {
    return path.resolve(process.argv[1]) === path.resolve(currentFile);
  }
}

if (isDirectScriptExecution()) {
  startStdioServer();
}
