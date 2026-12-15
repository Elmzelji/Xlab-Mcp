import { alertOps, type Ops } from './alert.js';
import type { RemoteConfig } from './config.js';

/**
 * Cote « serveur de ressources » OAuth 2.1 du MCP en ligne.
 *
 * Le back Laravel est le serveur d'autorisation : il enregistre les clients,
 * affiche le consentement (page connectxlab.io/oauth/authorize) et delivre
 * les jetons. Ce service ne fait que :
 *  1. dire aux clients ou se trouve ce serveur (Protected Resource Metadata, RFC 9728) ;
 *  2. repondre a un jeton absent, expire ou revoque par un vrai 401 avec
 *     WWW-Authenticate, ce qui fait rafraichir ou reconnecter un client OAuth ;
 *  3. refuser un jeton emis pour une autre ressource (RFC 8707).
 *
 * Il ne voit ni ne stocke aucun secret : le jeton est valide par le back.
 */

export const METADATA_PATH = '/.well-known/oauth-protected-resource';

export const SCOPES = ['read', 'write'] as const;

function metadataPathWithResource(cfg: RemoteConfig): string {
    const path = new URL(cfg.resourceUrl).pathname;
    return `${METADATA_PATH}${path === '/' ? '' : path}`;
}

export function metadataUrl(cfg: RemoteConfig): string {
    return `${new URL(cfg.resourceUrl).origin}${metadataPathWithResource(cfg)}`;
}

export function isMetadataPath(cfg: RemoteConfig, pathname: string): boolean {
    return pathname === METADATA_PATH || pathname === metadataPathWithResource(cfg);
}

/** GET (et pre-requete CORS, pour les clients navigateur comme l'inspecteur MCP) du document de metadonnees. */
export function protectedResourceResponse(cfg: RemoteConfig, req: Request): Response {
    const cors = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, MCP-Protocol-Version',
    };

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        return new Response('Method not allowed', { status: 405, headers: { ...cors, Allow: 'GET, HEAD, OPTIONS' } });
    }

    return new Response(
        JSON.stringify({
            resource: cfg.resourceUrl,
            authorization_servers: [cfg.authServerUrl],
            scopes_supported: [...SCOPES],
            bearer_methods_supported: ['header'],
            resource_name: 'ConnectXLab',
            resource_documentation: cfg.docsUrl,
        }),
        { status: 200, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' } },
    );
}

/**
 * Valeur WWW-Authenticate d'un 401. `resource_metadata` permet a un client
 * sans jeton de trouver ou se connecter ; `error` n'est mis que si un jeton
 * a ete presente puis refuse (RFC 6750 3.1), ce qui dit au client de le
 * rafraichir plutot que de tout recommencer.
 */
export function challenge(cfg: RemoteConfig, rejected?: string): string {
    const parts = [`Bearer realm="connectxlab-mcp"`, `resource_metadata="${metadataUrl(cfg)}"`, `scope="read write"`];
    if (rejected) {
        parts.push(`error="invalid_token"`, `error_description="${rejected.replace(/[\\"]/g, '')}"`);
    }
    return parts.join(', ');
}

export function unauthorized(cfg: RemoteConfig, message: string, rejected?: string): Response {
    return new Response(JSON.stringify({ jsonrpc: '2.0', error: { code: -32001, message }, id: null }), {
        status: 401,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'WWW-Authenticate': challenge(cfg, rejected) },
    });
}

/**
 * `scopes` : ce que le back dit que le jeton peut faire. Quand le back ne
 * repond pas (panne), ils sont inconnus (null) et on se limite a la lecture :
 * une panne ne doit jamais elargir ce qu'un jeton peut faire.
 */
export type TokenKind = 'owner' | 'member' | 'selma';

export type TokenCheck =
    | { ok: true; scopes: string[] | null; lab: { id: number; name: string } | null; kind?: TokenKind | null }
    | { ok: false; reason: string };

// Petit cache par instance : il evite au back une verification pour la rafale
// d'une session (initialize, tools/list, tools/call). Il n'accorde rien : chaque
// appel de donnees est re-authentifie par le back, donc un jeton revoque ne
// renvoie plus rien des l'appel suivant ; il retarde seulement le 401 de 3 s.
const CACHE_MS = 3_000;
const CACHE_MAX = 500;
const cache = new Map<string, { until: number; result: TokenCheck }>();

const canonical = (u: string) => u.replace(/\/+$/, '');

async function sha256(text: string): Promise<string> {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Demande au back si le jeton est bon et emis pour ce serveur. Ouvert en cas
 * d'erreur reseau ou de reponse inattendue : une panne du back ne doit pas
 * ressembler a « ton jeton est mauvais » (les clients jetteraient des jetons
 * valides) ; les appels d'outils signalent la panne eux-memes.
 */
export async function checkToken(ops: Ops, token: string): Promise<TokenCheck> {
    const key = await sha256(token);
    const hit = cache.get(key);
    if (hit && hit.until > Date.now()) return hit.result;

    const cfg = ops.cfg;
    let res: Response;
    try {
        res = await fetch(`${cfg.apiBase}/mcp/token-status`, {
            headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'User-Agent': cfg.userAgent },
            signal: AbortSignal.timeout(cfg.requestTimeoutMs),
        });
    } catch (err) {
        const timedOut = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
        await alertOps(ops, timedOut ? 'API XLab trop lente' : 'API XLab injoignable', `token-status : ${timedOut ? 'pas de reponse a temps' : 'connexion impossible'} vers ${new URL(cfg.apiBase).host}.`);
        return { ok: true, scopes: null, lab: null };
    }

    let body: any = null;
    try {
        body = await res.json();
    } catch {
        // Corps non JSON (page de pare-feu) : traite plus bas.
    }

    let result: TokenCheck;
    if (res.ok && body?.status !== false) {
        const data = body?.data ?? body;
        if (data?.resource && canonical(String(data.resource)) !== canonical(cfg.resourceUrl)) {
            result = { ok: false, reason: 'Le jeton a ete emis pour un autre serveur.' };
        } else {
            result = {
                ok: true,
                scopes: Array.isArray(data?.scopes) ? data.scopes.filter((x: unknown): x is string => typeof x === 'string') : null,
                lab: data?.lab && typeof data.lab.id === 'number' ? { id: data.lab.id, name: String(data.lab.name ?? '') } : null,
                kind: ['owner', 'member', 'selma'].includes(data?.kind) ? (data.kind as TokenKind) : null,
            };
        }
    } else if (res.status === 401 && ['invalid_token', 'token_expired', 'token_revoked', 'user_inactive'].includes(body?.code ?? '')) {
        result = {
            ok: false,
            reason: body.code === 'token_expired' ? 'Le jeton d\'acces a expire.' : body.code === 'token_revoked' ? 'Le jeton d\'acces a ete revoque.' : 'Le jeton d\'acces n\'est pas valide.',
        };
    } else {
        if (body === null) {
            await alertOps(ops, 'API XLab bloquee ou en erreur', `token-status : HTTP ${res.status} avec un corps non JSON (pare-feu devant l'API ? autoriser le User-Agent ${cfg.userAgent}).`);
        } else if (res.status >= 500) {
            await alertOps(ops, 'API XLab en erreur', `token-status : HTTP ${res.status}.`);
        }
        return { ok: true, scopes: null, lab: null }; // 5xx, 403, reseau : l'appel d'outil expliquera ; pas de cache
    }

    if (cache.size >= CACHE_MAX) cache.clear();
    cache.set(key, { until: Date.now() + CACHE_MS, result });
    return result;
}
