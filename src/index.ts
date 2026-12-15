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
import { SELMA_INSTRUCTIONS, selmaTools } from './selma.js';

// Le jeton est obligatoire en local (stdio) : il vient de la config du client MCP.
if (!config.mcpToken) {
    console.error('[connectxlab-mcp] env var manquante : XLAB_MCP_TOKEN');
    process.exit(1);
}

// Cle d'un membre (Acces IA des membres) : seulement ses 6 actions de lecture des formations.
// Cle d'un marchand : les actions de sa Selma (lecture seule si la cle n'a pas le droit de modifier).
let door: { label: string; tools: Tool[]; instructions: string } | null = null;
try {
    const { data } = await http.get('/mcp/token-status');
    const status = data?.data ?? data;
    if (status?.kind === 'member') door = { label: 'membre (lecture des formations)', tools: memberTools, instructions: MEMBER_INSTRUCTIONS };
    if (status?.kind === 'selma') {
        const canWrite = status.scopes?.includes('write') === true;
        door = { label: `Selma${canWrite ? '' : ' (lecture seule)'}`, tools: selmaTools.filter((t) => canWrite || t.readOnly), instructions: SELMA_INSTRUCTIONS };
    }
} catch {
    // Back injoignable : on demarre en mode owner, chaque appel signalera l'erreur.
}

const [searchTool, describeTool, executeTool] = compactTools(catalog);
const compact = config.mode === 'compact' && !door;

const server = new Server(
    { name: 'connectxlab', version: '0.4.17' },
    {
        capabilities: { tools: {} },
        instructions: door ? door.instructions : SERVER_INSTRUCTIONS + (compact ? COMPACT_INSTRUCTIONS : ''),
    },
);

// Membre ou marchand Selma : ses actions. Owner, mode compact : 3 tools. Mode complet : tous les tools (descriptions courtes) + describe_tool.
const exposed: Tool[] = door ? door.tools : compact ? [searchTool, describeTool, executeTool] : [...catalog, describeTool];

server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: exposed.map(t => door || compact || t === describeTool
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
    // Les tools du mode compact (et ceux d'un membre ou de Selma) gerent eux-memes l'appel ; les autres passent par runTool.
    if (door || tool === searchTool || tool === describeTool || tool === executeTool) {
        return await tool.handler(args ?? {});
    }
    return await runTool(tool, args ?? {});
});

const transport = new StdioServerTransport();
await server.connect(transport);

// Log stderr pour debug (Claude Desktop l'affiche dans les logs).
console.error(`[connectxlab-mcp] ready — ${door ? door.label : `mode ${config.mode}, ${catalog.length} actions`}, ${exposed.length} tools exposes`);
