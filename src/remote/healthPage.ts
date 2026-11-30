/**
 * Page d'état du serveur MCP en ligne (/health ouvert dans un navigateur).
 * Les outils automatiques gardent le JSON : la page n'est servie qu'à un
 * navigateur (Accept: text/html), jamais avec ?format=json.
 */

/** Logo XLab (le favicon de l'app). */
const LOGO = 'https://connectxlab.io/favicon.png?v=4';

type Lang = 'fr' | 'en';

const TEXT: Record<Lang, Record<string, string>> = {
    fr: {
        title: 'Serveur MCP ConnectXLab',
        status: 'En ligne',
        statusDesc: 'Le serveur répond normalement.',
        version: 'Version',
        tools: 'Outils disponibles',
        url: 'Adresse de connexion',
        copy: 'Copier',
        copied: 'Copié',
        checked: 'Vérifié le',
        howTitle: 'Comment l’utiliser',
        how: 'Ajoute cette adresse comme connecteur dans Claude (Paramètres → Connecteurs), puis connecte-toi avec ton compte ConnectXLab.',
        restart: 'Avec le paquet npm (Claude Desktop, Cursor…), redémarre ton client pour charger la dernière version.',
        json: 'Version technique (JSON)',
    },
    en: {
        title: 'ConnectXLab MCP server',
        status: 'Online',
        statusDesc: 'The server is responding normally.',
        version: 'Version',
        tools: 'Available tools',
        url: 'Connection address',
        copy: 'Copy',
        copied: 'Copied',
        checked: 'Checked on',
        howTitle: 'How to use it',
        how: 'Add this address as a connector in Claude (Settings → Connectors), then sign in with your ConnectXLab account.',
        restart: 'With the npm package (Claude Desktop, Cursor…), restart your client to load the latest version.',
        json: 'Technical version (JSON)',
    },
};

/** Navigateur qui demande une page (et pas un outil qui attend du JSON). */
export function wantsHtml(req: Request): boolean {
    const url = new URL(req.url);
    if (url.searchParams.get('format') === 'json') return false;
    return (req.headers.get('Accept') ?? '').includes('text/html');
}

function langOf(req: Request): Lang {
    return /^en\b/i.test(req.headers.get('Accept-Language') ?? '') ? 'en' : 'fr';
}

const escape = (v: string) => v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

export function healthPage(req: Request, info: { version: string; tools: number; connectUrl: string }): Response {
    const lang = langOf(req);
    const t = TEXT[lang];
    const now = new Date().toLocaleString(lang === 'en' ? 'en-GB' : 'fr-FR', {
        timeZone: 'Europe/Paris', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
    const jsonUrl = new URL(req.url);
    jsonUrl.search = '?format=json';

    const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escape(t.title)}</title>
<link rel="icon" type="image/png" href="${LOGO}">
<style>
  :root { --bg:#F5F6F9; --card:#FFFFFF; --text:#1B1D29; --muted:#6B7083; --line:#ECEEF3; --accent:#18B3C7; --ok:#16A34A; --ok-soft:#E8F7EE; }
  * { box-sizing:border-box; }
  body { margin:0; min-height:100vh; background:var(--bg); color:var(--text);
    font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
    display:flex; align-items:center; justify-content:center; padding:24px 16px; }
  main { width:100%; max-width:520px; }
  .card { background:var(--card); border-radius:16px; box-shadow:0 1px 2px rgba(0,0,0,.05),0 8px 24px rgba(27,29,41,.06); overflow:hidden; }
  header { padding:24px 24px 20px; border-bottom:1px solid var(--line); display:flex; align-items:center; gap:14px; }
  .logo { width:44px; height:44px; border-radius:12px; background:var(--bg); border:1px solid var(--line); display:flex; align-items:center; justify-content:center; flex-shrink:0; }
  .logo img { width:30px; height:30px; display:block; }
  h1 { margin:0; font-size:18px; line-height:1.3; }
  .sub { margin:2px 0 0; color:var(--muted); font-size:13px; }
  .status { margin:20px 24px 0; padding:14px 16px; border-radius:12px; background:var(--ok-soft); display:flex; align-items:center; gap:12px; }
  .dot { width:12px; height:12px; border-radius:50%; background:var(--ok); box-shadow:0 0 0 0 rgba(22,163,74,.5); animation:pulse 2s infinite; flex-shrink:0; }
  @keyframes pulse { 0%{box-shadow:0 0 0 0 rgba(22,163,74,.45)} 70%{box-shadow:0 0 0 10px rgba(22,163,74,0)} 100%{box-shadow:0 0 0 0 rgba(22,163,74,0)} }
  @media (prefers-reduced-motion: reduce) { .dot { animation:none; } }
  .status strong { display:block; color:var(--ok); font-size:15px; }
  .status span { color:#2F5A3E; font-size:13px; }
  .grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; padding:16px 24px 0; }
  .stat { border:1px solid var(--line); border-radius:12px; padding:12px 14px; }
  .label { color:var(--muted); font-size:12px; }
  .value { margin-top:4px; font-size:22px; font-weight:700; }
  .url { margin:16px 24px 0; }
  .row { margin-top:6px; display:flex; gap:8px; }
  code { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; background:var(--bg); border-radius:10px; padding:11px 12px; font-size:13px; font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; }
  button { border:0; border-radius:10px; background:var(--text); color:#fff; font-weight:600; font-size:13px; padding:0 14px; min-height:42px; cursor:pointer; }
  button:focus-visible, a:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
  .how { margin:20px 24px 0; padding-top:16px; border-top:1px solid var(--line); }
  .how h2 { margin:0 0 6px; font-size:14px; }
  .how p { margin:0 0 6px; color:var(--muted); font-size:13px; line-height:1.5; }
  footer { padding:16px 24px 22px; display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap; color:var(--muted); font-size:12px; }
  footer a { color:var(--muted); }
</style>
</head>
<body>
<main>
  <div class="card">
    <header>
      <div class="logo" aria-hidden="true"><img src="${LOGO}" alt="" width="30" height="30"></div>
      <div>
        <h1>${escape(t.title)}</h1>
        <p class="sub">mcp.connectxlab.io</p>
      </div>
    </header>
    <div class="status" role="status">
      <div class="dot" aria-hidden="true"></div>
      <div><strong>${escape(t.status)}</strong><span>${escape(t.statusDesc)}</span></div>
    </div>
    <div class="grid">
      <div class="stat"><div class="label">${escape(t.version)}</div><div class="value">${escape(info.version)}</div></div>
      <div class="stat"><div class="label">${escape(t.tools)}</div><div class="value">${info.tools}</div></div>
    </div>
    <div class="url">
      <div class="label">${escape(t.url)}</div>
      <div class="row">
        <code id="u">${escape(info.connectUrl)}</code>
        <button type="button" id="c" data-done="${escape(t.copied)}">${escape(t.copy)}</button>
      </div>
    </div>
    <div class="how">
      <h2>${escape(t.howTitle)}</h2>
      <p>${escape(t.how)}</p>
      <p>${escape(t.restart)}</p>
    </div>
    <footer>
      <span>${escape(t.checked)} ${escape(now)}</span>
      <a href="${escape(jsonUrl.toString())}">${escape(t.json)}</a>
    </footer>
  </div>
</main>
<script>
  document.getElementById('c').addEventListener('click', function () {
    var b = this, label = b.textContent;
    navigator.clipboard.writeText(document.getElementById('u').textContent).then(function () {
      b.textContent = b.getAttribute('data-done');
      setTimeout(function () { b.textContent = label; }, 1500);
    });
  });
</script>
</body>
</html>`;

    return new Response(html, {
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
    });
}
