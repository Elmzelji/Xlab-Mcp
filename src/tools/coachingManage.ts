/**
 * Tools « Programmes de coaching », 2e lot : gestion des programmations
 * (créer, modifier, supprimer, qui les voit), suivi des athlètes, semaines
 * (dupliquer, échanger, supprimer, annuler la programmation) et tests du
 * programme. Mêmes règles que l'espace coach.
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

const VISIBILITIES = ['public', 'members', 'selected', 'private'] as const;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Champs d'une programmation (création et modification). */
const programFields = {
    name: z.string().min(2).max(80),
    sport: z.string().max(40).nullable(),
    description: z.string().max(280).nullable(),
    price_cents: z.number().int().min(100).max(100000).nullable(),
    billing_mode: z.enum(['monthly', 'one_time']),
    goal_name: z.string().max(80).nullable(),
    goal_date: z.string().regex(DATE).nullable(),
    coach_name: z.string().max(60).nullable(),
    // « Démarrage en 1 minute » : jusqu'à 5 records clés demandés aux nouveaux athlètes.
    onboarding_records: z.array(z.object({ movement_key: z.string().max(40), reps: z.number().int().min(1).max(20).optional() })).max(5).nullable(),
    start_date: z.string().regex(DATE).nullable(),
    publish_weekday: z.number().int().min(0).max(6),
    publish_time: z.string().regex(TIME),
    release_mode: z.enum(['week', 'daily', 'custom']),
};
const programProps = {
    name: { type: 'string', description: 'Nom (2 à 80 caractères)' },
    sport: { type: 'string', description: 'Sport affiché sur la carte (CrossFit, Hyrox…)' },
    description: { type: 'string', description: 'Description courte (280 caractères)' },
    price_cents: { type: 'number', description: 'Prix en centimes (vente publique), ex. 2990' },
    billing_mode: { type: 'string', enum: ['monthly', 'one_time'], description: 'monthly = abonnement, one_time = accès à vie' },
    goal_name: { type: 'string', description: 'Objectif (ex. « Open 2027 »)' },
    goal_date: { type: 'string', description: 'Date de l\'objectif AAAA-MM-JJ' },
    coach_name: { type: 'string', description: 'Coach affiché aux membres (vide = aucun nom)' },
    onboarding_records: {
        type: 'array', items: { type: 'object', properties: { movement_key: { type: 'string' }, reps: { type: 'number' } }, required: ['movement_key'] },
        description: "Démarrage en 1 minute : jusqu'à 5 records clés demandés aux nouveaux athlètes (clés de la bibliothèque, ex. back_squat ; reps 1 = 1RM). Vide ou null = choisis automatiquement (mouvements les plus utilisés par les charges en %, puis tests).",
    },
    start_date: { type: 'string', description: 'Lundi de la semaine 1, AAAA-MM-JJ' },
    publish_weekday: { type: 'number', description: 'Jour habituel de publication (0 = lundi … 6 = dimanche)' },
    publish_time: { type: 'string', description: 'Heure habituelle de publication HH:MM' },
    release_mode: { type: 'string', enum: ['week', 'daily', 'custom'], description: 'week = semaine entière, daily = jour par jour' },
};

const programId = { type: 'number', description: 'Id de la programmation (list_coaching_programs)' };
const weekNum = { type: 'number', description: 'Numéro de semaine (0 = semaine de test)' };

export const createCoachingProgramTool = {
    name: 'create_coaching_program',
    description: "Crée une programmation de coaching. visibility : public (en vente), members (gratuite pour les membres du Lab), selected (membres choisis : member_ids), private (suivi individuel d'un seul membre). Les semaines s'ajoutent ensuite avec save_coaching_week ou import_coaching_week.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: { type: 'string' },
            ...programProps,
            visibility: { type: 'string', enum: [...VISIBILITIES] },
            member_ids: { type: 'array', items: { type: 'number' }, description: 'Ids des membres (selected / private), via list_coaching_lab_members' },
        },
        required: ['lab', 'name', 'visibility'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        ...Object.fromEntries(Object.entries(programFields).map(([k, v]) => [k, k === 'name' ? v : v.optional()])) as typeof programFields,
        visibility: z.enum(VISIBILITIES),
        member_ids: z.array(z.number().int().positive()).max(500).optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, ...body } = this.zodSchema.parse(args) as Record<string, unknown> & { lab: string };
        return call(() => http.post(base(lab, '/programs'), body));
    },
};

export const updateCoachingProgramTool = {
    name: 'update_coaching_program',
    description: "Modifie une programmation (seuls les champs envoyés changent) : nom, sport, description, prix, mode de paiement, objectif, coach, date de départ, jour / heure de publication, rythme. status : draft, on_sale, archived (ventes arrêtées, les abonnés gardent leur accès).",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: { type: 'string' }, program_id: programId, ...programProps, status: { type: 'string', enum: ['draft', 'on_sale', 'archived'] } },
        required: ['lab', 'program_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        program_id: z.number().int().positive(),
        ...Object.fromEntries(Object.entries(programFields).map(([k, v]) => [k, v.optional()])) as { [K in keyof typeof programFields]: z.ZodOptional<(typeof programFields)[K]> },
        status: z.enum(['draft', 'on_sale', 'archived']).optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, program_id, ...body } = this.zodSchema.parse(args) as Record<string, unknown> & { lab: string; program_id: number };
        return call(() => http.put(base(lab, `/programs/${program_id}`), body));
    },
};

export const deleteCoachingProgramTool = {
    name: 'delete_coaching_program',
    description: "Supprime une programmation et ses semaines. Refusé si des athlètes paient encore (arrêter plutôt les ventes avec update_coaching_program status archived).",
    inputSchema: { type: 'object' as const, properties: { lab: { type: 'string' }, program_id: programId }, required: ['lab', 'program_id'], additionalProperties: false },
    zodSchema: z.object({ lab: z.string(), program_id: z.number().int().positive() }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.delete(base(p.lab, `/programs/${p.program_id}`)));
    },
};

export const getCoachingAudienceTool = {
    name: 'get_coaching_audience',
    description: "Qui voit une programmation : visibilité et membres choisis ou invités.",
    inputSchema: { type: 'object' as const, properties: { lab: { type: 'string' }, program_id: programId }, required: ['lab', 'program_id'], additionalProperties: false },
    zodSchema: z.object({ lab: z.string(), program_id: z.number().int().positive() }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.get(base(p.lab, `/programs/${p.program_id}/audience`)));
    },
};

export const setCoachingAudienceTool = {
    name: 'set_coaching_audience',
    description: "Inviter ou retirer des athlètes d'une programmation, ou changer qui la voit : visibility (public, members, selected, private) et member_ids pour selected / private (remplace la liste). Les membres ajoutés sont inscrits, ceux retirés perdent l'accès offert.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: { type: 'string' },
            program_id: programId,
            visibility: { type: 'string', enum: [...VISIBILITIES] },
            member_ids: { type: 'array', items: { type: 'number' } },
        },
        required: ['lab', 'program_id', 'visibility'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        program_id: z.number().int().positive(),
        visibility: z.enum(VISIBILITIES),
        member_ids: z.array(z.number().int().positive()).max(500).optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.put(base(p.lab, `/programs/${p.program_id}/audience`), { visibility: p.visibility, member_ids: p.member_ids ?? [] }));
    },
};

export const listCoachingLabMembersTool = {
    name: 'list_coaching_lab_members',
    description: "Membres du Lab à choisir pour une programmation (selected / private) : id, nom. q pour chercher par nom ou e-mail.",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: { type: 'string' }, q: { type: 'string', description: 'Recherche (nom, e-mail)' } },
        required: ['lab'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), q: z.string().max(80).optional() }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.get(base(p.lab, '/members'), { params: p.q ? { q: p.q } : {} }));
    },
};

export const listCoachingAthletesTool = {
    name: 'list_coaching_athletes',
    description: "Athlètes d'une programmation et leur suivi : séances validées (semaine en cours et total), nombre de scores et de notes, dernière activité, montre Garmin reliée.",
    inputSchema: { type: 'object' as const, properties: { lab: { type: 'string' }, program_id: programId }, required: ['lab', 'program_id'], additionalProperties: false },
    zodSchema: z.object({ lab: z.string(), program_id: z.number().int().positive() }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.get(base(p.lab, `/programs/${p.program_id}/athletes`)));
    },
};

export const getCoachingAthleteTool = {
    name: 'get_coaching_athlete',
    description: "Fiche d'un athlète dans une programmation : séances, scores des blocs, résultats des tests, records.",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: { type: 'string' }, program_id: programId, user_id: { type: 'number', description: "Id de l'athlète (list_coaching_athletes)" } },
        required: ['lab', 'program_id', 'user_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), program_id: z.number().int().positive(), user_id: z.number().int().positive() }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.get(base(p.lab, `/programs/${p.program_id}/athletes/${p.user_id}`)));
    },
};

export const duplicateCoachingWeekTool = {
    name: 'duplicate_coaching_week',
    description: "Copie une semaine (from, par défaut la précédente) dans la semaine week, en brouillon : le contenu de week est remplacé. Refusé si week est déjà publiée. "
        + "Jamais copiés : scores, notes, versions individuelles. Options : keep_media (vidéos et conseils, oui par défaut), keep_loads (charges en % et corrections du coach, oui), "
        + "clear_wod_text (vide le texte des blocs Conditioning en gardant titre et type, non).",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: { type: 'string' }, program_id: programId, week: weekNum, from: { type: 'number', description: 'Semaine copiée (défaut : week - 1)' },
            keep_media: { type: 'boolean' }, keep_loads: { type: 'boolean' }, clear_wod_text: { type: 'boolean' },
        },
        required: ['lab', 'program_id', 'week'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(), program_id: z.number().int().positive(), week: z.number().int().min(0).max(520), from: z.number().int().min(0).max(520).optional(),
        keep_media: z.boolean().optional(), keep_loads: z.boolean().optional(), clear_wod_text: z.boolean().optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, program_id, week, ...body } = this.zodSchema.parse(args);
        return call(() => http.post(base(lab, `/programs/${program_id}/weeks/${week}/duplicate`), body));
    },
};

export const swapCoachingWeeksTool = {
    name: 'swap_coaching_weeks',
    description: "Échange le contenu de deux semaines pas encore publiées (week et with).",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: { type: 'string' }, program_id: programId, week: weekNum, with: { type: 'number', description: 'Autre semaine' } },
        required: ['lab', 'program_id', 'week', 'with'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), program_id: z.number().int().positive(), week: z.number().int().min(1).max(520), with: z.number().int().min(1).max(520) }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.post(base(p.lab, `/programs/${p.program_id}/weeks/${p.week}/swap`), { with: p.with }));
    },
};

export const deleteCoachingWeekTool = {
    name: 'delete_coaching_week',
    description: "Supprime une semaine pas encore publiée et ses blocs ; les semaines suivantes non publiées remontent d'un cran. Refusé pour une semaine publiée ou avec de l'activité d'athlètes.",
    inputSchema: { type: 'object' as const, properties: { lab: { type: 'string' }, program_id: programId, week: weekNum }, required: ['lab', 'program_id', 'week'], additionalProperties: false },
    zodSchema: z.object({ lab: z.string(), program_id: z.number().int().positive(), week: z.number().int().min(0).max(520) }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.delete(base(p.lab, `/programs/${p.program_id}/weeks/${p.week}`)));
    },
};

export const unscheduleCoachingWeekTool = {
    name: 'unschedule_coaching_week',
    description: "Annule la programmation d'une semaine pas encore publiée : elle repasse en brouillon.",
    inputSchema: { type: 'object' as const, properties: { lab: { type: 'string' }, program_id: programId, week: weekNum }, required: ['lab', 'program_id', 'week'], additionalProperties: false },
    zodSchema: z.object({ lab: z.string(), program_id: z.number().int().positive(), week: z.number().int().min(0).max(520) }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.delete(base(p.lab, `/programs/${p.program_id}/weeks/${p.week}/schedule`)));
    },
};

const testFields = {
    name: z.string().max(80),
    short_label: z.string().max(24).nullable(),
    unit: z.enum(['kg', 'seconds', 'reps', 'rounds', 'kmh', 'watts']),
    kind: z.enum(['strength', 'other']),
    movement_key: z.string().max(40).nullable(),
    rep_max: z.number().int().min(1).max(20).nullable(),
};
const testProps = {
    name: { type: 'string', description: 'Nom du test (ex. « Back squat 5RM »)' },
    short_label: { type: 'string', description: 'Libellé court (24 caractères)' },
    unit: { type: 'string', enum: ['kg', 'seconds', 'reps', 'rounds', 'kmh', 'watts'] },
    kind: { type: 'string', enum: ['strength', 'other'] },
    movement_key: { type: 'string', description: 'Mouvement de la bibliothèque (ex. back_squat) : le résultat met à jour « Mes records »' },
    rep_max: { type: 'number', description: '1, 3, 5, 10… (1RM, 3RM, 5RM)' },
};

export const listCoachingTestsTool = {
    name: 'list_coaching_tests',
    description: "Tests d'une programmation (records de référence, ex. 5RM back squat, 2k rameur) et réglages de la comparaison entre athlètes.",
    inputSchema: { type: 'object' as const, properties: { lab: { type: 'string' }, program_id: programId }, required: ['lab', 'program_id'], additionalProperties: false },
    zodSchema: z.object({ lab: z.string(), program_id: z.number().int().positive() }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.get(base(p.lab, `/programs/${p.program_id}/tests`)));
    },
};

export const createCoachingTestTool = {
    name: 'create_coaching_test',
    description: "Ajoute un test à une programmation (nom, unité, mouvement de la bibliothèque et type 1RM / 3RM / 5RM…). Un bloc kind test le relie ensuite à la séance.",
    inputSchema: { type: 'object' as const, properties: { lab: { type: 'string' }, program_id: programId, ...testProps }, required: ['lab', 'program_id', 'name'], additionalProperties: false },
    zodSchema: z.object({ lab: z.string(), program_id: z.number().int().positive(), name: testFields.name, ...Object.fromEntries(Object.entries(testFields).filter(([k]) => k !== 'name').map(([k, v]) => [k, v.optional()])) }),
    async handler(args: Record<string, unknown>) {
        const { lab, program_id, ...body } = this.zodSchema.parse(args) as Record<string, unknown> & { lab: string; program_id: number };
        return call(() => http.post(base(lab, `/programs/${program_id}/tests`), body));
    },
};

export const updateCoachingTestTool = {
    name: 'update_coaching_test',
    description: "Modifie un test d'une programmation (seuls les champs envoyés changent ; l'unité est verrouillée dès qu'il y a des résultats).",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: { type: 'string' }, program_id: programId, test_id: { type: 'number' }, ...testProps },
        required: ['lab', 'program_id', 'test_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), program_id: z.number().int().positive(), test_id: z.number().int().positive(), ...Object.fromEntries(Object.entries(testFields).map(([k, v]) => [k, v.optional()])) }),
    async handler(args: Record<string, unknown>) {
        const { lab, program_id, test_id, ...body } = this.zodSchema.parse(args) as Record<string, unknown> & { lab: string; program_id: number; test_id: number };
        return call(() => http.put(base(lab, `/programs/${program_id}/tests/${test_id}`), body));
    },
};

export const deleteCoachingTestTool = {
    name: 'delete_coaching_test',
    description: "Supprime un test d'une programmation (refusé s'il a déjà des résultats).",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: { type: 'string' }, program_id: programId, test_id: { type: 'number' } },
        required: ['lab', 'program_id', 'test_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), program_id: z.number().int().positive(), test_id: z.number().int().positive() }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return call(() => http.delete(base(p.lab, `/programs/${p.program_id}/tests/${p.test_id}`)));
    },
};

export const updateCoachingComparisonTool = {
    name: 'update_coaching_comparison',
    description: "Réglages de la comparaison entre athlètes d'une programmation : enabled, scope (programme ou lab), name_display (short ou anonymous), excluded_test_ids, allow_opt_out, notify_overtake.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: { type: 'string' },
            program_id: programId,
            enabled: { type: 'boolean' },
            scope: { type: 'string', enum: ['programme', 'lab'] },
            name_display: { type: 'string', enum: ['short', 'anonymous'] },
            excluded_test_ids: { type: 'array', items: { type: 'number' } },
            allow_opt_out: { type: 'boolean' },
            notify_overtake: { type: 'boolean' },
        },
        required: ['lab', 'program_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        program_id: z.number().int().positive(),
        enabled: z.boolean().optional(),
        scope: z.enum(['programme', 'lab']).optional(),
        name_display: z.enum(['short', 'anonymous']).optional(),
        excluded_test_ids: z.array(z.number().int().positive()).optional(),
        allow_opt_out: z.boolean().optional(),
        notify_overtake: z.boolean().optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, program_id, ...body } = this.zodSchema.parse(args) as Record<string, unknown> & { lab: string; program_id: number };
        return call(() => http.put(base(lab, `/programs/${program_id}/comparison`), body));
    },
};
