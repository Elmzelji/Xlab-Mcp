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
import { http } from './http.js';
import { MEMBER_INSTRUCTIONS, memberTools } from './member.js';

// Le jeton est obligatoire en local (stdio) : il vient de la config du client MCP.
if (!config.mcpToken) {
    console.error('[connectxlab-mcp] env var manquante : XLAB_MCP_TOKEN');
    process.exit(1);
}

// Cle d'un membre (Acces IA des membres) : seulement ses 6 actions de lecture des formations.
let isMember = false;
try {
    const { data } = await http.get('/mcp/token-status');
    isMember = (data?.data ?? data)?.kind === 'member';
} catch {
    // Back injoignable : on demarre en mode owner, chaque appel signalera l'erreur.
}

const [searchTool, describeTool, executeTool] = compactTools(catalog);
const compact = config.mode === 'compact' && !isMember;

const server = new Server(
    { name: 'connectxlab', version: '0.4.15' },
    {
        capabilities: { tools: {} },
        instructions: isMember ? MEMBER_INSTRUCTIONS : SERVER_INSTRUCTIONS + (compact ? COMPACT_INSTRUCTIONS : ''),
    },
);

// Membre : ses 6 actions. Owner, mode compact : 3 tools. Mode complet : tous les tools (descriptions courtes) + describe_tool.
const exposed: Tool[] = isMember ? memberTools : compact ? [searchTool, describeTool, executeTool] : [...catalog, describeTool];

server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: exposed.map(t => isMember || compact || t === describeTool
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
    // Les tools du mode compact (et ceux d'un membre) gerent eux-memes l'appel ; les autres passent par runTool.
    if (isMember || tool === searchTool || tool === describeTool || tool === executeTool) {
        return await tool.handler(args ?? {});
    }
    return await runTool(tool, args ?? {});
});

const transport = new StdioServerTransport();
await server.connect(transport);

// Log stderr pour debug (Claude Desktop l'affiche dans les logs).
console.error(`[connectxlab-mcp] ready — ${isMember ? 'membre (lecture des formations)' : `mode ${config.mode}, ${catalog.length} actions`}, ${exposed.length} tools exposes`);
