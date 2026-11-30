/**
 * Tools « Programmes de coaching » (plug-in Programmes) : le coach liste ses
 * programmations, lit / écrit / importe une semaine, la programme et relance la
 * détection des charges en % (mêmes règles que l'éditeur de semaine : lecture
 * des charges à l'enregistrement, IA à la programmation).
 *
 * Scopes : coaching.read (lecture), coaching.write (écriture, programmation).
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

const KINDS = ['warmup', 'strength', 'engine', 'run', 'test', 'recovery'] as const;
const SCORES = ['none', 'time', 'weight', 'rounds', 'reps'] as const;

const blockSchema = z.object({
    id: z.number().int().positive().optional(),
    kind: z.enum(KINDS),
    title: z.string().max(120).optional(),
    subtitle: z.string().max(200).optional(),
    mode: z.enum(['all', 'levels']).default('all'),
    content_all: z.string().max(20000).optional(),
    content_by_level: z.record(z.string().max(20000)).optional(),
    coach_tips: z.string().max(4000).optional(),
    score_type: z.enum(SCORES).default('none'),
    // Bloc test : le test du programme qu'il fait passer (list_coaching_tests).
    test_id: z.number().int().positive().nullable().optional(),
    media: z.array(z.object({ url: z.string().url().optional(), video_id: z.number().int().optional(), label: z.string().max(120).optional() })).max(12).optional(),
});
const daySchema = z.object({
    title: z.string().max(80).optional(),
    note: z.string().max(4000).optional(),
    blocks: z.array(blockSchema).max(20).default([]),
});

const weekProps = {
    lab: { type: 'string' },
    program_id: { type: 'number', description: 'Id de la programmation (list_coaching_programs)' },
    week: { type: 'number', description: 'Numéro de semaine (1, 2… ; 0 = semaine de test / d\'accueil)' },
};

export const listCoachingProgramsTool = {
    name: 'list_coaching_programs',
    description: "Programmations de coaching du Lab (plug-in Programmes) : nom, visibilité, prix, athlètes, semaines publiées, prochaine semaine programmée.",
    inputSchema: { type: 'object' as const, properties: { lab: { type: 'string' } }, required: ['lab'], additionalProperties: false },
    zodSchema: z.object({ lab: z.string() }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.get(base(p.lab, '/programs')));
    },
};

export const listCoachingWeeksTool = {
    name: 'list_coaching_weeks',
    description: "Semaines d'une programmation : numéro, statut (brouillon, programmée, publiée), date de publication, nombre de blocs.",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: weekProps.lab, program_id: weekProps.program_id },
        required: ['lab', 'program_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), program_id: z.number().int().positive() }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.get(base(p.lab, `/programs/${p.program_id}/weeks`)));
    },
};

export const getCoachingWeekTool = {
    name: 'get_coaching_week',
    description: "Contenu d'une semaine, jour par jour (0 = lundi) : titre de séance, mot du coach, blocs (type, titre, texte, niveaux, score, charges en % repérées).",
    inputSchema: { type: 'object' as const, properties: weekProps, required: ['lab', 'program_id', 'week'], additionalProperties: false },
    zodSchema: z.object({ lab: z.string(), program_id: z.number().int().positive(), week: z.number().int().min(0).max(520) }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.get(base(p.lab, `/programs/${p.program_id}/weeks/${p.week}`)));
    },
};

export const saveCoachingWeekTool = {
    name: 'save_coaching_week',
    description: "Écrit une semaine entière (remplace son contenu) : 7 jours (lundi d'abord), chacun avec un titre de séance facultatif, un mot du coach et ses blocs. "
        + "Un bloc : kind (warmup, strength, engine, run, test, recovery), title, content_all (texte ; « Bloc 1 : … » découpe en sous-blocs, « 55-60 % du 1RM OVH squat » donne les charges), "
        + "ou mode levels + content_by_level {debutant, inter, expert}, coach_tips, score_type (none, time, weight, rounds, reps), test_id (bloc test : id du test du programme qu'il fait passer, voir list_coaching_tests). "
        + "Garder l'id d'un bloc existant (get_coaching_week) pour le modifier sans perdre ses scores. Les charges en % sont lues tout de suite ; la semaine reste en brouillon tant qu'elle n'est pas programmée.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            ...weekProps,
            days: {
                type: 'array',
                minItems: 7,
                maxItems: 7,
                description: '7 jours, lundi = index 0',
                items: {
                    type: 'object',
                    properties: {
                        title: { type: 'string' },
                        note: { type: 'string' },
                        blocks: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    id: { type: 'number' },
                                    kind: { type: 'string', enum: [...KINDS] },
                                    title: { type: 'string' },
                                    subtitle: { type: 'string' },
                                    mode: { type: 'string', enum: ['all', 'levels'] },
                                    content_all: { type: 'string' },
                                    content_by_level: { type: 'object' },
                                    coach_tips: { type: 'string' },
                                    score_type: { type: 'string', enum: [...SCORES] },
                                    test_id: { type: ['number', 'null'], description: 'Bloc test : id du test du programme (list_coaching_tests)' },
                                    media: { type: 'array', items: { type: 'object' } },
                                },
                                required: ['kind'],
                            },
                        },
                    },
                },
            },
        },
        required: ['lab', 'program_id', 'week', 'days'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        program_id: z.number().int().positive(),
        week: z.number().int().min(0).max(520),
        days: z.array(daySchema).length(7),
    }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.put(base(p.lab, `/programs/${p.program_id}/weeks/${p.week}`), { days: p.days }));
    },
};

export const importCoachingWeekTool = {
    name: 'import_coaching_week',
    description: "Importe une semaine depuis un texte libre (Word, Google Docs, notes, « Lundi : … ») : l'IA la range en jours, blocs et niveaux, propose les titres de séance, puis l'enregistre en brouillon. "
        + "Si la semaine contient déjà des blocs, passer replace: true pour la remplacer.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            ...weekProps,
            text: { type: 'string', description: 'Programmation de la semaine, en texte' },
            replace: { type: 'boolean', description: 'true : remplace une semaine déjà remplie' },
        },
        required: ['lab', 'program_id', 'week', 'text'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        program_id: z.number().int().positive(),
        week: z.number().int().min(0).max(520),
        text: z.string().min(1).max(30000),
        replace: z.boolean().optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.post(base(p.lab, `/programs/${p.program_id}/weeks/${p.week}/import`), { text: p.text, replace: p.replace ?? false }));
    },
};

export const scheduleCoachingWeekTool = {
    name: 'schedule_coaching_week',
    description: "Programme ou publie une semaine : when = now (tout de suite), default (créneau habituel de la programmation) ou une date « 2026-12-06T18:00 » (heure de la programmation). "
        + "notify prévient les athlètes à la publication. L'IA affine ensuite les charges en %.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            ...weekProps,
            when: { type: 'string', description: "now, default ou date « AAAA-MM-JJTHH:MM »" },
            notify: { type: 'boolean', description: 'Prévenir les athlètes (true par défaut)' },
        },
        required: ['lab', 'program_id', 'week', 'when'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        program_id: z.number().int().positive(),
        week: z.number().int().min(0).max(520),
        when: z.string().min(1),
        notify: z.boolean().optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.put(base(p.lab, `/programs/${p.program_id}/weeks/${p.week}/schedule`), { when: p.when, notify: p.notify ?? true }));
    },
};

export const detectCoachingLoadsTool = {
    name: 'detect_coaching_loads',
    description: "Relit les charges en % de 1RM écrites dans les blocs d'une semaine (« 55-60 % du 1RM OVH squat », « barre à vide → 50 % »), avec l'IA. Les réglages faits à la main par le coach sont gardés.",
    inputSchema: { type: 'object' as const, properties: weekProps, required: ['lab', 'program_id', 'week'], additionalProperties: false },
    zodSchema: z.object({ lab: z.string(), program_id: z.number().int().positive(), week: z.number().int().min(0).max(520) }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.post(base(p.lab, `/programs/${p.program_id}/weeks/${p.week}/detect-loads`), {}));
    },
};
