/**
 * Generates `mcp_config.json` for the lightweight Four Seasons Composer MCP App panel.
 */

export const MCP_SERVER_NAME = 'agy-seasons-panel';
export const PANEL_RESOURCE_URI = 'ui://agy-seasons/panel.html';
export const PANEL_ASSET_REL_PATH = 'assets/panel.html';

export function buildMcpConfig() {
  return {
    mcpServers: {
      [MCP_SERVER_NAME]: {
        command: 'node',
        args: ['${PLUGIN_ROOT}/scripts/mcp-server.mjs'],
        env: {
          PLUGIN_ROOT: '${PLUGIN_ROOT}',
          PLUGIN_DATA: '${PLUGIN_DATA}',
        },
      },
    },
  };
}
