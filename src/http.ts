/**
 * Client axios preconfigure pour l'API Laravel. Toutes les requetes ajoutent
 * automatiquement le Bearer + gerent les erreurs de facon standardisee pour
 * que les tools MCP renvoient un message lisible par l'IA.
 *
 * Jeton : en local (stdio), celui de XLAB_MCP_TOKEN. En ligne (src/remote),
 * chaque requete MCP porte le jeton de SA connexion : il est pose dans
 * `requestContext` le temps de l'appel, jamais dans un etat partage, si bien
 * qu'un client ne peut pas voir passer le jeton d'un autre.
 */

import { AsyncLocalStorage } from 'node:async_hooks';
import axios, { AxiosError } from 'axios';
import { config } from './config.js';

export type RequestContext = {
    /** Jeton xlab_mcp_ de la connexion en cours. */
    token: string;
    /** Racine de l'API (sans / final), si differente de la config. */
    apiBaseUrl?: string;
    /** Nom de l'action lancee, transmis au back pour son journal. */
    tool?: string;
};

export const requestContext = new AsyncLocalStorage<RequestContext>();

export const http = axios.create({
    baseURL: config.apiBaseUrl,
    timeout: config.timeoutMs,
    headers: {
        Accept: 'application/json',
    },
});

http.interceptors.request.use((request) => {
    const ctx = requestContext.getStore();
    const token = ctx?.token ?? config.mcpToken;
    if (ctx?.apiBaseUrl) request.baseURL = ctx.apiBaseUrl;
    request.headers.set('Authorization', `Bearer ${token}`);
    if (ctx?.tool) request.headers.set('X-Mcp-Tool', ctx.tool);
    return request;
});

/**
 * Normalise une erreur axios en message compact que l'IA peut relire.
 * Retourne toujours un string court prefixe par le status.
 */
export function formatApiError(err: unknown): string {
    if (err instanceof AxiosError) {
        const status = err.response?.status ?? 'network';
        const body = err.response?.data;
        const msg = (typeof body === 'object' && body && 'message' in body)
            ? String((body as { message: unknown }).message)
            : err.message;
        return `[HTTP ${status}] ${msg}`;
    }
    return `[erreur] ${(err as Error).message ?? String(err)}`;
}
