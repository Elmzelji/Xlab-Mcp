/**
 * Tools « Suivi nutrition » (plug-in coaching) : un coach suit un membre, lui
 * écrit un plan chaque semaine (jour d'effort / jour de repos), lit son bilan
 * de la semaine et lui répond, prend ses mesures à la box.
 *
 * Scopes : coaching.read / coaching.write ; les données de santé (bilan
 * d'entrée, bilans, mesures, tableau de bord) demandent nutrition_health.read.
 */

import { z } from 'zod';
import { http, formatApiError } from '../http.js';

const base = (lab: string, rest = '') => `/mcp/labs/${encodeURIComponent(lab)}/coaching/nutrition${rest}`;

async function call(run: () => Promise<{ data: unknown }>) {
    try {
        const { data } = await run();
        return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    } catch (err) {
        return { isError: true, content: [{ type: 'text' as const, text: formatApiError(err) }] };
    }
}

const followId = { type: 'number', description: 'Id du suivi (list_nutrition_follows)' };
const week = { type: 'string', description: 'Lundi de la semaine AAAA-MM-JJ (une autre date est ramenée à son lundi)' };
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const mealSchema = z.object({
    name: z.string().max(60),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable().optional(),
    before_session: z.boolean().optional(),
    options: z.array(z.string().max(2000)).min(1).max(2),
    tip: z.string().max(500).optional(),
    subtitle: z.string().max(60).optional(),
});
const macros = z.object({ kcal: z.number().int().min(0).max(9000), p: z.number().int().min(0).optional(), l: z.number().int().min(0).optional(), g: z.number().int().min(0).optional() });

export const listNutritionFollowsTool = {
    name: 'list_nutrition_follows',
    description: "Suivis nutrition en cours du Lab : membre, coach, semaine, jour de bilan, % du plan suivi cette semaine, état du plan (brouillon / programmé / envoyé), bilan d'entrée rempli ou non. Donne aussi la liste des coachs possibles (owner, admins).",
    inputSchema: { type: 'object' as const, properties: { lab: { type: 'string' } }, required: ['lab'], additionalProperties: false },
    zodSchema: z.object({ lab: z.string() }),
    async handler(args: Record<string, unknown>) {
        const { lab } = this.zodSchema.parse(args);
        return call(() => http.get(base(lab, '/follows')));
    },
};

export const startNutritionFollowTool = {
    name: 'start_nutrition_follow',
    description: "Démarre un suivi nutrition pour un membre du Lab (user_id : list_coaching_lab_members). Le membre reçoit une notification et remplit son bilan d'entrée. "
        + "first_plan_date : lundi du premier plan. Interrupteurs : checkin_enabled (bilan de la semaine, oui), measures_enabled (poids et mensurations, oui), photos_enabled (photos toutes les 4 semaines, oui), macros_enabled (P / L / G affichés au membre, non). coach_id : un admin (par défaut l'owner).",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: { type: 'string' },
            user_id: { type: 'number' },
            coach_id: { type: 'number' },
            first_plan_date: { type: 'string', description: 'AAAA-MM-JJ' },
            timezone: { type: 'string', description: 'Fuseau du membre, ex. Europe/Paris' },
            checkin_enabled: { type: 'boolean' },
            measures_enabled: { type: 'boolean' },
            photos_enabled: { type: 'boolean' },
            macros_enabled: { type: 'boolean' },
        },
        required: ['lab', 'user_id', 'first_plan_date'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        user_id: z.number().int().positive(),
        coach_id: z.number().int().positive().optional(),
        first_plan_date: date,
        timezone: z.string().max(64).optional(),
        checkin_enabled: z.boolean().optional(),
        measures_enabled: z.boolean().optional(),
        photos_enabled: z.boolean().optional(),
        macros_enabled: z.boolean().optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, ...body } = this.zodSchema.parse(args);
        return call(() => http.post(base(lab, '/follows'), body));
    },
};

export const getNutritionIntakeTool = {
    name: 'get_nutrition_intake',
    description: "Bilan d'entrée d'un membre suivi (DONNÉES DE SANTÉ : permission nutrition_health.read) : sexe, âge, taille, poids, séances, journée, objectif, repas, heure d'entraînement, aliments refusés, maladies, allergies, cycle, date du consentement. "
        + "Avec les besoins estimés (suggestion : métabolisme, jour d'effort, jour de repos, P / L / G ; suggestion_navy si le coach a mesuré la masse grasse). Ce sont des suggestions : le coach fixe la cible.",
    inputSchema: { type: 'object' as const, properties: { lab: { type: 'string' }, follow_id: followId }, required: ['lab', 'follow_id'], additionalProperties: false },
    zodSchema: z.object({ lab: z.string(), follow_id: z.number().int().positive() }),
    async handler(args: Record<string, unknown>) {
        const { lab, follow_id } = this.zodSchema.parse(args);
        return call(() => http.get(base(lab, `/follows/${follow_id}/intake`)));
    },
};

export const getNutritionPlanTool = {
    name: 'get_nutrition_plan',
    description: "Plan nutrition d'une semaine : état, jours d'effort (0 = lundi … 6 = dimanche ; les autres sont des jours de repos), repas de chaque type de jour (nom, heure ou avant la séance, option A, option B, conseil), cibles du coach, estimation de l'IA, féculents sans grammes (missing_weights). Sans plan enregistré : brouillon vide proposé.",
    inputSchema: { type: 'object' as const, properties: { lab: { type: 'string' }, follow_id: followId, week }, required: ['lab', 'follow_id', 'week'], additionalProperties: false },
    zodSchema: z.object({ lab: z.string(), follow_id: z.number().int().positive(), week: date }),
    async handler(args: Record<string, unknown>) {
        const { lab, follow_id, week } = this.zodSchema.parse(args);
        return call(() => http.get(base(lab, `/follows/${follow_id}/plans/${week}`)));
    },
};

export const saveNutritionPlanTool = {
    name: 'save_nutrition_plan',
    description: "Écrit (en brouillon) le plan d'une semaine. days.effort.meals et days.rest.meals : repas { name, time 'HH:MM' ou before_session: true, options: [option A, option B facultative], tip, subtitle (facultatif, 60 car. : petite ligne sous le nom du repas, ex. « Après l'entraînement ») }. Un aliment par ligne dans une option (\\n), avec sa quantité. "
        + "RÈGLE : les féculents (riz, pâtes, pommes de terre, flocons, quinoa, pain…) toujours avec un poids en grammes (cru), sinon l'envoi est refusé. "
        + "effort_days : jours d'effort (0 = lundi). targets : cibles du coach { effort: {kcal, p, l, g}, rest: {…} } (null = suggestion). Ne remplace que les champs donnés. Envoyer ensuite avec send_nutrition_plan.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: { type: 'string' },
            follow_id: followId,
            week,
            days: { type: 'object', description: '{ effort: { meals: [...] }, rest: { meals: [...] } }' },
            effort_days: { type: 'array', items: { type: 'number' } },
            targets: { type: ['object', 'null'], description: '{ effort: {kcal,p,l,g}, rest: {kcal,p,l,g} } ou null' },
            method: { type: 'string', enum: ['mifflin', 'navy'] },
        },
        required: ['lab', 'follow_id', 'week'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        follow_id: z.number().int().positive(),
        week: date,
        days: z.object({ effort: z.object({ meals: z.array(mealSchema).max(8) }), rest: z.object({ meals: z.array(mealSchema).max(8) }) }).optional(),
        effort_days: z.array(z.number().int().min(0).max(6)).max(7).optional(),
        targets: z.object({ effort: macros, rest: macros }).nullable().optional(),
        method: z.enum(['mifflin', 'navy']).optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, follow_id, week, ...body } = this.zodSchema.parse(args);
        return call(() => http.put(base(lab, `/follows/${follow_id}/plans/${week}`), body));
    },
};

export const sendNutritionPlanTool = {
    name: 'send_nutrition_plan',
    description: "Envoie le plan d'une semaine au membre (notification) : mode now (tout de suite) ou scheduled (par défaut le lundi de la semaine à 7 h, ou `at` ISO 8601). Refusé si un féculent n'a pas de poids ou si le plan est vide. Le plan rejoint le journal du membre. Demande l'accord de l'utilisateur avant d'envoyer.",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: { type: 'string' }, follow_id: followId, week, mode: { type: 'string', enum: ['now', 'scheduled'] }, at: { type: 'string', description: 'Date-heure ISO 8601 (mode scheduled)' } },
        required: ['lab', 'follow_id', 'week', 'mode'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), follow_id: z.number().int().positive(), week: date, mode: z.enum(['now', 'scheduled']), at: z.string().optional() }),
    async handler(args: Record<string, unknown>) {
        const { lab, follow_id, week, ...body } = this.zodSchema.parse(args);
        return call(() => http.post(base(lab, `/follows/${follow_id}/plans/${week}/send`), body));
    },
};

export const listNutritionCheckinsTool = {
    name: 'list_nutrition_checkins',
    description: "Bilans de la semaine d'un membre suivi (DONNÉES DE SANTÉ : permission nutrition_health.read), du plus récent au plus ancien : poids, taille, hanches, énergie / faim / sommeil (1 à 5), règles, note, % du plan suivi, écarts et « ce qu'il a mangé à la place », photos (ids, coach seulement), échange avec le coach, awaiting_coach (à lire). Avec les mesures de la box.",
    inputSchema: { type: 'object' as const, properties: { lab: { type: 'string' }, follow_id: followId }, required: ['lab', 'follow_id'], additionalProperties: false },
    zodSchema: z.object({ lab: z.string(), follow_id: z.number().int().positive() }),
    async handler(args: Record<string, unknown>) {
        const { lab, follow_id } = this.zodSchema.parse(args);
        return call(() => http.get(base(lab, `/follows/${follow_id}/checkins`)));
    },
};

export const replyNutritionCheckinTool = {
    name: 'reply_nutrition_checkin',
    description: "Répond au bilan de la semaine d'un membre (checkin_id : list_nutrition_checkins). Une seule réponse du coach par bilan (le membre peut ensuite répondre une fois). Le membre est prévenu et voit la réponse sous son bilan. Règle du coach : ajuster les calories seulement après 2 semaines à 90 % ou plus.",
    inputSchema: { type: 'object' as const, properties: { lab: { type: 'string' }, checkin_id: { type: 'number' }, body: { type: 'string' } }, required: ['lab', 'checkin_id', 'body'], additionalProperties: false },
    zodSchema: z.object({ lab: z.string(), checkin_id: z.number().int().positive(), body: z.string().min(1).max(1000) }),
    async handler(args: Record<string, unknown>) {
        const { lab, checkin_id, body } = this.zodSchema.parse(args);
        return call(() => http.post(base(lab, `/checkins/${checkin_id}/reply`), { body }));
    },
};

export const addNutritionMeasuresTool = {
    name: 'add_nutrition_measures',
    description: "Enregistre les mesures prises à la box (cm, poids en kg) : weight_kg, neck_cm, arm_cm, chest_cm, waist_cm (au nombril), hips_cm, thigh_cm, calf_cm. Avec cou + taille (+ hanches pour une femme), calcule la masse grasse US Navy et la masse maigre. Le membre les voit dans son bilan.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: { type: 'string' }, follow_id: followId, measured_on: { type: 'string', description: 'AAAA-MM-JJ (aujourd\'hui par défaut)' },
            weight_kg: { type: 'number' }, neck_cm: { type: 'number' }, arm_cm: { type: 'number' }, chest_cm: { type: 'number' },
            waist_cm: { type: 'number' }, hips_cm: { type: 'number' }, thigh_cm: { type: 'number' }, calf_cm: { type: 'number' },
        },
        required: ['lab', 'follow_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(), follow_id: z.number().int().positive(), measured_on: date.optional(),
        weight_kg: z.number().min(30).max(300).optional(), neck_cm: z.number().min(10).max(250).optional(), arm_cm: z.number().min(10).max(250).optional(),
        chest_cm: z.number().min(10).max(250).optional(), waist_cm: z.number().min(10).max(250).optional(), hips_cm: z.number().min(10).max(250).optional(),
        thigh_cm: z.number().min(10).max(250).optional(), calf_cm: z.number().min(10).max(250).optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, follow_id, ...body } = this.zodSchema.parse(args);
        return call(() => http.post(base(lab, `/follows/${follow_id}/measures`), body));
    },
};

export const getNutritionDashboardTool = {
    name: 'get_nutrition_dashboard',
    description: "Tableau de bord du suivi nutrition (DONNÉES DE SANTÉ : permission nutrition_health.read) : suivis actifs, % moyen du plan suivi, bilans reçus, plans à envoyer ; par membre : semaine, % suivi, écarts, évolution du poids, bilan reçu ou non ; bilans à lire ; alertes (règles absentes 3 fois de suite, santé déclarée, cible sous le métabolisme).",
    inputSchema: { type: 'object' as const, properties: { lab: { type: 'string' } }, required: ['lab'], additionalProperties: false },
    zodSchema: z.object({ lab: z.string() }),
    async handler(args: Record<string, unknown>) {
        const { lab } = this.zodSchema.parse(args);
        return call(() => http.get(base(lab, '/dashboard')));
    },
};
