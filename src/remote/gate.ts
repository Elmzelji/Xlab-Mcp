import type { RemoteConfig } from './config.js';
import { unauthorized } from './oauth.js';

/** xlab_mcp_ + 48 caracteres alphanumeriques : la seule forme delivree par XLab. Verifie ici pour ne pas solliciter le back pour rien. */
const TOKEN_RE = /^xlab_mcp_[A-Za-z0-9]{48}$/;

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

export type GateResult = { ok: true; token: string } | { ok: false; response: Response };

const hostname = (hostHeader: string) => hostHeader.toLowerCase().replace(/:\d+$/, '');

function forbidden(message: string): Response {
    return new Response(JSON.stringify({ jsonrpc: '2.0', error: { code: -32000, message }, id: null }), {
        status: 403,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
}

/**
 * Tout ce qui doit etre vrai avant que la requete atteigne le serveur MCP :
 * Host et Origin connus (protection contre le DNS rebinding), puis un jeton
 * Bearer XLab bien forme. Sa validite reelle est decidee par le back (voir
 * checkToken). Un jeton absent ou mal forme recoit le 401 + WWW-Authenticate
 * qui lance la connexion OAuth du client.
 */
export function gate(cfg: RemoteConfig, req: Request): GateResult {
    if (cfg.allowedHosts.length) {
        const host = hostname(req.headers.get('host') ?? new URL(req.url).host);
        const allowed = [...cfg.allowedHosts.map((h) => h.toLowerCase()), ...LOCAL_HOSTS];
        if (!allowed.includes(host)) return { ok: false, response: forbidden('Hote non autorise.') };
    }

    // Les assistants heberges (Claude, ChatGPT) n'envoient pas d'Origin ; un navigateur, si.
    const origin = req.headers.get('origin');
    if (origin) {
        let originHost = '';
        try {
            originHost = new URL(origin).hostname.toLowerCase();
        } catch {
            return { ok: false, response: forbidden('Origine non autorisee.') };
        }
        const allowed = [...cfg.allowedOrigins.map((h) => h.toLowerCase()), 'localhost', '127.0.0.1', '[::1]', '::1'];
        if (!allowed.includes(originHost)) return { ok: false, response: forbidden('Origine non autorisee.') };
    }

    const header = req.headers.get('authorization') ?? '';
    const token = /^Bearer\s+(\S+)$/i.exec(header)?.[1];

    if (!token) {
        return {
            ok: false,
            response: unauthorized(
                cfg,
                'Connexion requise. Connecte-toi avec OAuth, ou envoie une cle ConnectXLab en "Authorization: Bearer <cle>" (a creer dans Parametres > Plug-ins > Serveur MCP).',
            ),
        };
    }

    if (!TOKEN_RE.test(token)) {
        return { ok: false, response: unauthorized(cfg, 'Jeton mal forme.', 'Le jeton d\'acces n\'est pas valide.') };
    }

    return { ok: true, token };
}
