/**
 * Tools « Programmes de coaching », 3e lot (brief 9 features) : copier un jour,
 * notes des athlètes et réponses du coach, vidéos des mouvements.
 *
 * Scopes : coaching.read (lecture), coaching.write (écriture).
 */

import { z } from 'zod';
import { http, formatApiError } from '../http.js';

const base = (lab: string, rest = '') => `/mcp/labs/${encodeURIComponent(lab)}/coaching${rest}`;

async function call(run: () => Promise<{ data: unknown }>) {
    try {
        const { data } = await run();
        return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    } catch (err) {
        return { isError: true, content: [{ type: 'text' as const, text: formatApiError(err) }] };
    }
}

const programId = { type: 'number', description: 'Id de la programmation (list_coaching_programs)' };

export const copyCoachingDayTool = {
    name: 'copy_coaching_day',
    description: "Copie les blocs d'un jour (from_week, from_day : 0 = lundi) vers un ou plusieurs jours d'une semaine (to_week, to_day ou to_days), en brouillon. "
        + "mode : replace (remplace les blocs du jour cible) ou append (à la suite). to_program_id : une autre programmation du Lab. "
        + "Jamais copiés : scores, notes, versions individuelles. Refusé si la semaine cible est déjà publiée. "
        + "Options : keep_media (vidéos et conseils, oui par défaut), keep_loads (charges en %, oui), clear_wod_text (vide le texte des blocs Conditioning, non).",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: { type: 'string' },
            program_id: programId,
            from_week: { type: 'number' },
            from_day: { type: 'number', description: '0 = lundi … 6 = dimanche' },
            to_week: { type: 'number' },
            to_day: { type: 'number' },
            to_days: { type: 'array', items: { type: 'number' }, description: 'Plusieurs jours (ex. toute la semaine)' },
            mode: { type: 'string', enum: ['replace', 'append'] },
            to_program_id: { type: 'number', description: 'Autre programmation du Lab (optionnel)' },
            keep_media: { type: 'boolean' },
            keep_loads: { type: 'boolean' },
            clear_wod_text: { type: 'boolean' },
        },
        required: ['lab', 'program_id', 'from_week', 'from_day', 'to_week'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        program_id: z.number().int().positive(),
        from_week: z.number().int().min(0).max(520),
        from_day: z.number().int().min(0).max(6),
        to_week: z.number().int().min(0).max(520),
        to_day: z.number().int().min(0).max(6).optional(),
        to_days: z.array(z.number().int().min(0).max(6)).min(1).max(7).optional(),
        mode: z.enum(['replace', 'append']).optional(),
        to_program_id: z.number().int().positive().optional(),
        keep_media: z.boolean().optional(),
        keep_loads: z.boolean().optional(),
        clear_wod_text: z.boolean().optional(),
    }).refine((v) => v.to_day !== undefined || v.to_days !== undefined, { message: 'to_day ou to_days est requis' }),
    async handler(args: Record<string, unknown>) {
        const { lab, program_id, ...body } = this.zodSchema.parse(args);
        return call(() => http.post(base(lab, `/programs/${program_id}/copy-day`), body));
    },
};

export const listCoachingNotesTool = {
    name: 'list_coaching_notes',
    description: "Notes laissées par les athlètes avec leurs scores, et l'échange avec le coach (réponses). filter : unanswered (notes sans réponse) ou all. "
        + "athlete : un seul athlète (user_id). Pages de 20 (page).",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: { type: 'string' },
            program_id: programId,
            filter: { type: 'string', enum: ['all', 'unanswered'] },
            athlete: { type: 'number', description: 'user_id de l\'athlète (optionnel)' },
            page: { type: 'number' },
        },
        required: ['lab', 'program_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        program_id: z.number().int().positive(),
        filter: z.enum(['all', 'unanswered']).optional(),
        athlete: z.number().int().positive().optional(),
        page: z.number().int().min(1).optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, program_id, ...params } = this.zodSchema.parse(args);
        const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)])).toString();
        return call(() => http.get(base(lab, `/programs/${program_id}/notes${qs ? `?${qs}` : ''}`)));
    },
};

export const replyCoachingNoteTool = {
    name: 'reply_coaching_note',
    description: "Répond à la note d'un athlète (result_id, via list_coaching_notes). Privé : seuls l'athlète et les coachs le voient. "
        + "Signé du prénom de l'owner du Lab ; l'athlète est prévenu. Texte seul, 1 000 caractères. Avec mark_read: true et sans body : « Marquer comme lue ».",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: { type: 'string' },
            result_id: { type: 'number' },
            body: { type: 'string', description: 'Réponse (1 000 caractères)' },
            mark_read: { type: 'boolean', description: 'Marquer la note comme lue sans répondre' },
        },
        required: ['lab', 'result_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        result_id: z.number().int().positive(),
        body: z.string().min(1).max(1000).optional(),
        mark_read: z.boolean().optional(),
    }).refine((v) => v.body !== undefined || v.mark_read === true, { message: 'body ou mark_read est requis' }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        if (p.body === undefined) return call(() => http.post(base(p.lab, `/results/${p.result_id}/read`), {}));
        return call(() => http.post(base(p.lab, `/results/${p.result_id}/reply`), { body: p.body }));
    },
};

export const listCoachingMovementVideosTool = {
    name: 'list_coaching_movement_videos',
    description: "Vidéos des mouvements du Lab (une démo par mouvement, montrée dans chaque bloc qui cite le mouvement) : clé du mouvement, nom, "
        + "démo (lien ou vidéo envoyée) et nombre de blocs qui le citent. D'abord les mouvements cités sans démo.",
    inputSchema: { type: 'object' as const, properties: { lab: { type: 'string' } }, required: ['lab'], additionalProperties: false },
    zodSchema: z.object({ lab: z.string() }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.get(base(p.lab, '/movement-videos')));
    },
};

export const setCoachingMovementVideoTool = {
    name: 'set_coaching_movement_video',
    description: "Ajoute ou remplace la démo d'un mouvement par un lien (YouTube, Vimeo…). movement = clé de list_coaching_movement_videos (ex. t2b, snatch). "
        + "La démo apparaît dans tous les blocs qui citent ce mouvement, semaines déjà publiées comprises.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: { type: 'string' },
            movement: { type: 'string', description: 'Clé du mouvement (ex. t2b)' },
            url: { type: 'string', description: 'Lien de la vidéo' },
            label: { type: 'string', description: 'Nom affiché (optionnel)' },
        },
        required: ['lab', 'movement', 'url'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), movement: z.string().regex(/^[a-z0-9_:]+$/).max(40), url: z.string().url().max(500), label: z.string().max(120).optional() }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.put(base(p.lab, `/movement-videos/${encodeURIComponent(p.movement)}`), { url: p.url, label: p.label ?? '' }));
    },
};
