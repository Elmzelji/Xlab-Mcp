/**
 * Reglages du serveur MCP en ligne (Cloudflare Worker `connectxlab-mcp`).
 *
 * Sur Cloudflare, les valeurs viennent des variables du Worker (wrangler.toml
 * [vars] ou tableau de bord) ; en local, de l'environnement du shell (dev.ts).
 * Le service ne garde aucun secret : il transmet le jeton de chaque client au
 * back Laravel, qui decide de tout.
 */

export type RemoteEnv = Record<string, unknown>;

const list = (value: unknown): string[] =>
    (typeof value === 'string' ? value : '').split(',').map((s) => s.trim()).filter(Boolean);

const str = (value: unknown, fallback: string): string =>
    typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback;

export type RemoteConfig = ReturnType<typeof remoteConfig>;

export function remoteConfig(env: RemoteEnv = {}) {
    return {
        /** Racine de l'API XLab, sans / final. */
        apiBase: str(env.XLAB_API_URL, 'https://v1.connectxlab.io/api/v1').replace(/\/+$/, ''),
        /** Adresse canonique de ce serveur : la `resource` des jetons OAuth (RFC 8707) et ce que l'utilisateur colle. */
        resourceUrl: str(env.RESOURCE_URL, 'https://mcp.connectxlab.io/mcp').replace(/\/+$/, ''),
        /** Porte « membre » (Acces IA des membres) : lecture seule des formations, jetons de membre. */
        memberResourceUrl: str(env.MEMBER_RESOURCE_URL, 'https://mcp.connectxlab.io/membre').replace(/\/+$/, ''),
        /** Porte « Selma » : un marchand pilote sa Selma, sans Lab, jetons « selma ». */
        selmaResourceUrl: str(env.SELMA_RESOURCE_URL, 'https://mcp.connectxlab.io/selma').replace(/\/+$/, ''),
        /** Serveur d'autorisation OAuth (le back Laravel), sans / final. */
        authServerUrl: str(env.AUTH_SERVER_URL, 'https://v1.connectxlab.io').replace(/\/+$/, ''),
        /** Webhook Slack facultatif pour les alertes d'exploitation. Vide = pas d'alerte. */
        slackWebhookUrl: str(env.SLACK_WEBHOOK_URL, ''),
        /** Noms d'hote servis (protection DNS rebinding). Vide = tous. */
        allowedHosts: list(env.ALLOWED_HOSTS),
        /** Origines navigateur autorisees (les assistants hebergés n'en envoient pas). */
        allowedOrigins: list(env.ALLOWED_ORIGINS),
        /** Page d'aide affichee dans les metadonnees. */
        docsUrl: str(env.DOCS_URL, 'https://connectxlab.io'),
        environment: str(env.ENVIRONMENT, ''),
        userAgent: 'connectxlab-mcp/1.0',
        requestTimeoutMs: 20_000,
        serverName: 'connectxlab',
        serverVersion: '0.4.17',
    };
}
