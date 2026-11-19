import type { RemoteConfig } from './config.js';

/**
 * Previent un humain quand le service lui-meme a un souci, via un webhook
 * Slack entrant. Desactive tant que SLACK_WEBHOOK_URL n'est pas defini.
 *
 * Merite une alerte : API XLab injoignable, trop lente, en erreur 5xx ou
 * cachee derriere une page de pare-feu (corps non JSON), et un plantage du
 * handler. Un jeton refuse, un quota ou une limite de debit ne sont PAS des
 * soucis du service et ne declenchent rien.
 *
 * Une alerte par type toutes les 10 minutes et par instance. L'envoi ne
 * bloque jamais la reponse (waitUntil sur Cloudflare) et le texte ne contient
 * jamais de jeton.
 */

const WINDOW_MS = 10 * 60_000;
const SEND_TIMEOUT_MS = 2_500;
const lastSent = new Map<string, number>();

/** Remplacable dans les tests. */
export const transport = {
    async send(url: string, text: string): Promise<void> {
        await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
            signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
        });
    },
};

/** Un jeton ne doit jamais sortir du service, meme dans un message d'erreur ecrit par un autre. */
export const scrub = (text: string) =>
    text.replace(/\bxlab_mc[a-z]?_[A-Za-z0-9]+/g, '[jeton]').replace(/Bearer\s+\S+/gi, 'Bearer [jeton]');

export function resetAlertThrottle(): void {
    lastSent.clear();
}

export type Ops = {
    cfg: RemoteConfig;
    /** Cloudflare : laisse l'envoi se terminer apres la reponse. */
    waitUntil?: (promise: Promise<unknown>) => void;
};

export function alertOps(ops: Ops, kind: string, detail: string): Promise<void> {
    const url = ops.cfg.slackWebhookUrl;
    if (!url) return Promise.resolve();

    // Uniquement vers Slack : une valeur mal tapee ou hostile ne doit pas viser une autre adresse.
    if (!url.startsWith('https://hooks.slack.com/')) return Promise.resolve();

    const now = Date.now();
    if (now - (lastSent.get(kind) ?? 0) < WINDOW_MS) return Promise.resolve();
    lastSent.set(kind, now);

    const env = ops.cfg.environment ? ` (${ops.cfg.environment})` : '';
    const text = `:rotating_light: *MCP ConnectXLab${env}* : ${kind}\n${scrub(detail)}`.slice(0, 2500);

    const sending = transport.send(url, text).catch(() => undefined);
    if (ops.waitUntil) {
        ops.waitUntil(sending);
        return Promise.resolve();
    }
    return sending;
}
