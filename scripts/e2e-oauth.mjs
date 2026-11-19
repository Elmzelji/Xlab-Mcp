/**
 * Test de bout en bout du MCP en ligne avec OAuth (adapte de Wapify-MCP) :
 * le vrai client MCP du SDK (decouverte, enregistrement dynamique, PKCE,
 * `resource`, verification de `iss`, refresh) -> ce service -> l'API XLab.
 *
 *   MCP_URL=http://127.0.0.1:8788/mcp \
 *   XLAB_ROOT=http://127.0.0.1:8099 \
 *   OWNER_SANCTUM_TOKEN=<jeton Sanctum d'un owner de test> \
 *   LAB_ID=<id d'un Lab de cet owner> \
 *   npm run e2e:oauth
 *
 * Le script joue le navigateur de l'utilisateur : il ouvre l'adresse
 * d'autorisation puis accepte la demande via l'API de la page de consentement.
 * Code de sortie non nul au premier controle rate.
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { UnauthorizedError } from '@modelcontextprotocol/sdk/client/auth.js';

const MCP_URL = process.env.MCP_URL ?? 'http://127.0.0.1:8788/mcp';
const ROOT = (process.env.XLAB_ROOT ?? 'http://127.0.0.1:8099').replace(/\/+$/, '');
const OWNER = process.env.OWNER_SANCTUM_TOKEN ?? '';
const LAB_ID = Number(process.env.LAB_ID ?? 0);

let failed = 0;
const check = (name, ok, detail) => {
    if (!ok) failed++;
    console.log(`${ok ? 'OK   ' : 'ECHEC'}  ${name}${ok ? '' : `   -> ${typeof detail === 'string' ? detail : JSON.stringify(detail)?.slice(0, 400)}`}`);
};

class MemoryProvider {
    redirectUrl = 'http://localhost:8790/callback';
    clientMetadata = {
        client_name: 'Assistant E2E',
        redirect_uris: [this.redirectUrl],
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        token_endpoint_auth_method: 'none',
    };
    info; saved; verifier = ''; lastState = ''; authUrl = null; redirects = 0; refreshes = 0; discovery;

    state() { this.lastState = crypto.randomUUID(); return this.lastState; }
    clientInformation() { return this.info; }
    saveClientInformation(i) { this.info = i; }
    tokens() { return this.saved; }
    saveTokens(t) { if (this.saved?.access_token && t.access_token !== this.saved.access_token) this.refreshes++; this.saved = t; }
    redirectToAuthorization(u) { this.authUrl = u; this.redirects++; }
    invalidateCredentials(scope) {
        if (scope === 'all' || scope === 'tokens') this.saved = undefined;
        if (scope === 'all' || scope === 'client') this.info = undefined;
    }
    saveDiscoveryState(s) { this.discovery = s; }
    discoveryState() { return this.discovery; }
    saveCodeVerifier(v) { this.verifier = v; }
    codeVerifier() { return this.verifier; }
}

const api = async (method, path, body) => {
    const res = await fetch(`${ROOT}${path}`, {
        method,
        redirect: 'manual',
        headers: { Authorization: `Bearer ${OWNER}`, Accept: 'application/json', 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, json: await res.json().catch(() => null) };
};

/** Ce que font le navigateur et l'owner : ouvrir l'adresse d'autorisation, arriver sur le consentement, accepter. */
const approveInBrowser = async (provider, scopes) => {
    const authorize = await fetch(provider.authUrl, { redirect: 'manual' });
    const consent = new URL(authorize.headers.get('location') ?? 'http://x/');
    const requestId = consent.searchParams.get('request');
    check('authorize renvoie le navigateur vers la page de consentement avec un identifiant opaque', authorize.status === 302 && !!requestId && !consent.search.includes('code_challenge'), authorize.headers.get('location'));

    const details = await api('GET', `/api/v1/mcp-oauth/requests/${requestId}`);
    check('la page de consentement dit qui demande (nom, appli locale non verifiee)', details.json?.data?.client?.name === 'Assistant E2E' && details.json.data.client.is_local === true && details.json.data.client.verified === false, details.json);
    const writeScope = details.json?.data?.scopes?.find((x) => x.name === 'write');
    check('la permission de modification est proposee comme case facultative', !!writeScope && writeScope.optional === true, details.json?.data?.scopes);

    const approved = await api('POST', `/api/v1/mcp-oauth/requests/${requestId}/approve`, { lab_id: LAB_ID, ...(scopes ? { scopes } : {}) });
    const cb = new URL(approved.json?.data?.redirect_to ?? 'http://x/');
    check('l\'accord renvoie au client avec code + state + iss', !!cb.searchParams.get('code') && cb.searchParams.get('state') === provider.lastState && !!cb.searchParams.get('iss'), approved.json);
    return cb;
};

const newClient = (provider, url = MCP_URL) => ({
    client: new Client({ name: 'oauth-e2e', version: '1.0.0' }),
    transport: new StreamableHTTPClientTransport(new URL(url), { authProvider: provider }),
});

async function main() {
    if (!OWNER || !LAB_ID) throw new Error('OWNER_SANCTUM_TOKEN et LAB_ID sont requis.');

    // ---- documents de decouverte, vus par un client sans jeton ----
    const noToken = await fetch(MCP_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'x', version: '1' } } }),
    });
    const www = noToken.headers.get('www-authenticate') ?? '';
    check('sans jeton -> 401 avec resource_metadata', noToken.status === 401 && /resource_metadata="[^"]+"/.test(www) && www.includes('scope="read write"') && !www.includes('error='), www);

    const prmUrl = /resource_metadata="([^"]+)"/.exec(www)?.[1] ?? '';
    const prm = await (await fetch(prmUrl)).json();
    check('metadonnees de la ressource : resource + serveur d\'autorisation + scopes', prm.resource === MCP_URL && prm.authorization_servers?.length === 1 && prm.scopes_supported?.[0] === 'read', prm);
    const pre = await fetch(prmUrl, { method: 'OPTIONS' });
    check('les metadonnees repondent au pre-vol CORS', pre.status === 204 && pre.headers.get('access-control-allow-origin') === '*');

    const asMeta = await (await fetch(`${prm.authorization_servers[0]}/.well-known/oauth-authorization-server`)).json();
    check('metadonnees du serveur d\'autorisation : issuer, S256, iss, enregistrement', asMeta.issuer === prm.authorization_servers[0] && asMeta.code_challenge_methods_supported?.[0] === 'S256' && asMeta.authorization_response_iss_parameter_supported === true && !!asMeta.registration_endpoint, asMeta);

    const catalog = await (await fetch(new URL('/tools', MCP_URL))).json();
    check(`catalogue public /tools : ${catalog.tools?.length} actions`, (catalog.tools?.length ?? 0) > 150);

    // ---- 1. premiere connexion : parcours complet avec le vrai SDK ----
    const provider = new MemoryProvider();
    let a = newClient(provider);
    let threw;
    try { await a.client.connect(a.transport); } catch (e) { threw = e; }
    check('premiere connexion : decouverte, enregistrement, redirection (UnauthorizedError)', threw instanceof UnauthorizedError && !!provider.authUrl && !!provider.info?.client_id, String(threw));

    const u = provider.authUrl;
    check('demande d\'autorisation : PKCE S256, resource liee a ce serveur, read ET write', u.searchParams.get('code_challenge_method') === 'S256' && (u.searchParams.get('resource') ?? '').replace(/\/$/, '') === MCP_URL && (u.searchParams.get('scope') ?? '').includes('write'), Object.fromEntries(u.searchParams));

    const cb = await approveInBrowser(provider);
    await a.transport.finishAuth(cb.searchParams.get('code'));
    check('code echange : jetons d\'acces et de refresh enregistres', provider.saved?.access_token?.startsWith('xlab_mcp_') && provider.saved?.refresh_token?.startsWith('xlab_mcr_'), provider.saved && Object.keys(provider.saved));

    a = newClient(provider);
    await a.client.connect(a.transport);
    const tools = (await a.client.listTools()).tools;
    check('connecte : les 3 outils du mode compact, execute annonce l\'ecriture', tools.length === 3 && tools.some((t) => t.name === 'execute' && t.annotations?.readOnlyHint === false), tools.map((t) => [t.name, t.annotations]));
    const labs = await a.client.callTool({ name: 'execute', arguments: { name: 'list_labs' } });
    const labsData = JSON.parse(labs.content[0].text);
    check('un appel avec le jeton OAuth renvoie le Lab accepte', !labs.isError && Array.isArray(labsData) && labsData.length === 1 && labsData[0].id === LAB_ID, labs.content?.[0]?.text?.slice(0, 200));

    // ---- 2. le jeton d'acces ne vaut plus rien -> 401 -> le SDK rafraichit seul ----
    const goodAccess = provider.saved.access_token;
    provider.saved = { ...provider.saved, access_token: 'xlab_mcp_' + 'x'.repeat(48) };
    const before = provider.refreshes;
    const after = await a.client.callTool({ name: 'execute', arguments: { name: 'list_labs' } });
    check('jeton expire : le SDK voit un 401, rafraichit et rejoue', !after.isError && provider.refreshes === before + 1 && provider.saved.access_token !== goodAccess && provider.redirects === 1, { refreshes: provider.refreshes, redirects: provider.redirects, err: after.content?.[0]?.text });
    const oldRefresh = provider.saved.refresh_token;

    // ---- 3. l'owner deconnecte l'assistant dans le plug-in ----
    const list = await api('GET', '/api/v1/mcp-tokens');
    const mine = (list.json?.data ?? []).find((t) => t.kind === 'oauth' && t.name === 'Assistant E2E');
    check('la connexion apparait dans le plug-in, sans jeton en clair', !!mine && mine.token === null && mine.can_write === true, list.json?.data);
    const revoke = await api('DELETE', `/api/v1/mcp-tokens/${mine?.id}`);
    check('l\'owner la deconnecte', revoke.status === 200, revoke.json);

    const redirectsBefore = provider.redirects;
    const immediate = await a.client.callTool({ name: 'execute', arguments: { name: 'list_labs' } }).then((r) => r, (e) => e);
    check('juste apres la deconnexion, aucune donnee ne revient', immediate instanceof UnauthorizedError || immediate?.isError === true, immediate?.content?.[0]?.text ?? String(immediate));
    await new Promise((r) => setTimeout(r, 3500));
    let after2;
    try { await a.client.callTool({ name: 'execute', arguments: { name: 'list_labs' } }); } catch (e) { after2 = e; }
    check('un instant plus tard : refresh refuse, le client est renvoye a la connexion', after2 instanceof UnauthorizedError && provider.redirects > redirectsBefore, { err: String(after2), redirects: provider.redirects, before: redirectsBefore });

    // ---- 4. l'owner se reconnecte en DECOCHANT les modifications ----
    const cb2 = await approveInBrowser(provider, []);
    await a.transport.finishAuth(cb2.searchParams.get('code'));
    const ro = newClient(provider);
    await ro.client.connect(ro.transport);
    const roTools = (await ro.client.listTools()).tools;
    check('lecture seule : execute est annonce en lecture', roTools.every((t) => t.annotations?.readOnlyHint === true), roTools.map((t) => [t.name, t.annotations]));
    const search = await ro.client.callTool({ name: 'search_tools', arguments: { query: 'supprimer formation' } });
    check('lecture seule : la recherche ne propose aucune action d\'ecriture', !/delete_class/.test(search.content[0].text), search.content[0].text.slice(0, 300));
    const refused = await ro.client.callTool({ name: 'execute', arguments: { name: 'create_post', arguments: { lab: String(LAB_ID), content: 'non' } } });
    check('lecture seule : une action d\'ecriture est refusee avant tout appel', refused.isError === true && /lecture seule/.test(refused.content[0].text), refused.content?.[0]?.text);
    const roLabs = await ro.client.callTool({ name: 'execute', arguments: { name: 'list_labs' } });
    check('lecture seule : la lecture marche', !roLabs.isError, roLabs.content?.[0]?.text?.slice(0, 200));
    const second = (await api('GET', '/api/v1/mcp-tokens')).json?.data?.find((t) => t.kind === 'oauth' && t.name === 'Assistant E2E');
    if (second) await api('DELETE', `/api/v1/mcp-tokens/${second.id}`);

    // ---- 5. l'ancien refresh token est mort ----
    const dead = await fetch(asMeta.token_endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: oldRefresh, client_id: provider.info.client_id }),
    });
    check('la connexion revoquee ne peut plus rafraichir (invalid_grant)', dead.status === 400 && (await dead.json()).error === 'invalid_grant');

    // ---- 6. une cle manuelle marche toujours sur la meme adresse ----
    const manual = await api('POST', '/api/v1/mcp-tokens', { name: 'e2e-manuelle', group_id: LAB_ID, scopes: ['labs.read'] });
    const plain = manual.json?.data?.token;
    if (plain) {
        const c = new Client({ name: 'manuelle', version: '1' });
        await c.connect(new StreamableHTTPClientTransport(new URL(MCP_URL), { requestInit: { headers: { Authorization: `Bearer ${plain}` } } }));
        const r = await c.callTool({ name: 'execute', arguments: { name: 'list_labs' } });
        check('une cle creee a la main (en-tete fixe) marche aussi en ligne', !r.isError, r.content?.[0]?.text?.slice(0, 200));
        await c.close();
        await api('DELETE', `/api/v1/mcp-tokens/${manual.json.data.id}`);
    } else {
        check('creation d\'une cle manuelle pour le controle', false, manual.json);
    }

    console.log(failed ? `\n${failed} ECHEC(S)` : '\ntout est passe');
    process.exit(failed ? 1 : 0);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
