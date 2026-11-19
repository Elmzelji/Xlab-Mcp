/**
 * Point d'entree Cloudflare Worker du MCP en ligne (mcp.connectxlab.io).
 * Deploiement : `npm run remote:deploy` (wrangler.toml a la racine du projet).
 */

import { http } from '../http.js';
import { handle } from './handler.js';

// Sur Workers il n'y a ni XMLHttpRequest ni module http de Node : axios passe par fetch.
http.defaults.adapter = 'fetch';

type ExecutionContext = { waitUntil(promise: Promise<unknown>): void };

export default {
    async fetch(request: Request, env: Record<string, unknown>, ctx: ExecutionContext): Promise<Response> {
        return handle(request, env, (p) => ctx.waitUntil(p));
    },
};
