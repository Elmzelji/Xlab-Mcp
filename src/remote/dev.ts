/**
 * Serveur local du MCP en ligne, pour le developpement et les tests de bout
 * en bout : adapte node:http au handler web standard.
 *
 *   XLAB_API_URL=http://localhost:8081/api/v1 \
 *   RESOURCE_URL=http://localhost:8788/mcp AUTH_SERVER_URL=http://localhost:8081 \
 *   npm run remote:dev
 */

import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { handle } from './handler.js';

const port = Number(process.env.PORT ?? 8788);

createServer(async (nodeReq, nodeRes) => {
    try {
        const url = `http://${nodeReq.headers.host ?? `localhost:${port}`}${nodeReq.url}`;
        const hasBody = nodeReq.method !== 'GET' && nodeReq.method !== 'HEAD';
        const headers = new Headers();
        for (const [key, value] of Object.entries(nodeReq.headers)) {
            if (typeof value === 'string') headers.set(key, value);
            else if (Array.isArray(value)) headers.set(key, value.join(', '));
        }
        const req = new Request(url, {
            method: nodeReq.method,
            headers,
            body: hasBody ? (Readable.toWeb(nodeReq) as unknown as ReadableStream) : undefined,
            // @ts-expect-error requis par undici pour un corps en flux
            duplex: 'half',
        });
        const res = await handle(req, process.env as Record<string, unknown>);
        nodeRes.writeHead(res.status, Object.fromEntries(res.headers));
        nodeRes.end(Buffer.from(await res.arrayBuffer()));
    } catch (err) {
        nodeRes.writeHead(500, { 'Content-Type': 'text/plain' });
        nodeRes.end(String(err));
    }
}).listen(port, () => console.log(`connectxlab-mcp en ligne (local) : http://localhost:${port}/mcp`));
