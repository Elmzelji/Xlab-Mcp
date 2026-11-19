/**
 * Config du serveur MCP. Toutes les valeurs viennent de l'environnement,
 * poussees par Claude Desktop (via env dans claude_desktop_config.json)
 * ou par ton shell si tu lances en dev.
 *
 * En local (stdio), XLAB_MCP_TOKEN est obligatoire : index.ts le verifie au
 * demarrage. En ligne (src/remote), il n'y a pas de jeton global : chaque
 * requete apporte le sien (voir requestContext dans http.ts).
 */

const env = (key: string): string | undefined =>
    typeof process !== 'undefined' && process.env ? process.env[key] : undefined;

export const config = {
    apiBaseUrl: env('XLAB_API_URL') || 'https://v1.connectxlab.io/api/v1',
    mcpToken: env('XLAB_MCP_TOKEN')?.trim() || '',
    timeoutMs: parseInt(env('XLAB_TIMEOUT_MS') || '15000', 10),
    // compact (defaut) : 3 tools search_tools / describe_tool / execute ;
    // full : les ~190 tools exposes directement (descriptions courtes).
    mode: env('XLAB_MCP_MODE') === 'full' ? 'full' as const : 'compact' as const,
};
