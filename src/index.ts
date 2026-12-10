#!/usr/bin/env node
/**
 * Serveur MCP ConnectXLab — expose les tools qui appellent l'API Laravel
 * xlab-back. Se branche a Claude Desktop / Cursor / n'importe quel client
 * MCP via stdio.
 *
 * Config attendue (env) :
 *   XLAB_MCP_TOKEN  (requis)  ton token cote ConnectXLab, prefixe xlab_mcp_
 *   XLAB_API_URL    (defaut https://v1.connectxlab.io/api/v1)
 *   XLAB_TIMEOUT_MS (defaut 15000)
 *
 * Distribution :
 *   npx -y @connect-xlab/mcp-server  (via config Claude Desktop, env transmis)
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
    CallToolRequestSchema,
    ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { config } from './config.js';
import { COMPACT_INSTRUCTIONS, SERVER_INSTRUCTIONS, compactTools, lightSchema, runTool, shortDescription, type Tool } from './compact.js';
import { catalog } from './catalog.js';

// Le jeton est obligatoire en local (stdio) : il vient de la config du client MCP.
if (!config.mcpToken) {
    console.error('[connectxlab-mcp] env var manquante : XLAB_MCP_TOKEN');
    process.exit(1);
}

const [searchTool, describeTool, executeTool] = compactTools(catalog);
const compact = config.mode === 'compact';

const server = new Server(
    { name: 'connectxlab', version: '0.4.10' },
    {
        capabilities: { tools: {} },
        instructions: SERVER_INSTRUCTIONS + (compact ? COMPACT_INSTRUCTIONS : ''),
    },
);

// Mode compact : 3 tools. Mode complet : tous les tools (descriptions courtes) + describe_tool.
const exposed: Tool[] = compact ? [searchTool, describeTool, executeTool] : [...catalog, describeTool];

server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: exposed.map(t => compact || t === describeTool
        ? { name: t.name, description: t.description, inputSchema: t.inputSchema }
        : { name: t.name, description: shortDescription(t), inputSchema: lightSchema(t) }),
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    const tool = exposed.find(t => t.name === name);
    if (!tool) {
        return {
            isError: true,
            content: [{ type: 'text' as const, text: `Tool inconnu : ${name}` }],
        };
    }
    // Les tools du mode compact gerent eux-memes l'appel ; les autres passent par runTool.
    if (tool === searchTool || tool === describeTool || tool === executeTool) {
        return await tool.handler(args ?? {});
    }
    return await runTool(tool, args ?? {});
});

const transport = new StdioServerTransport();
await server.connect(transport);

// Log stderr pour debug (Claude Desktop l'affiche dans les logs).
console.error(`[connectxlab-mcp] ready — mode ${config.mode}, ${catalog.length} actions, ${exposed.length} tools exposes`);
