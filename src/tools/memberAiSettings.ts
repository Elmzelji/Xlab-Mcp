import { z } from 'zod';
import { http, formatApiError } from '../http.js';

/** Plugin « Accès IA des membres » : lire et modifier ses réglages (owner). */

export const getMemberAiSettingsTool = {
    name: 'get_member_ai_settings',
    description: "Reglages du plugin « Acces IA des membres » d'un Lab : acces ouvert ou non, contenus ouverts a l'IA des membres (textes, videos/transcriptions, ressources), formations exclues, consignes pour l'IA des membres (member_guide), fiche memoire ouverte ou non (allow_memory), nombre de membres qui l'ont utilise, qui ont une fiche, derniere activite, adresse a donner aux membres. Le contenu des fiches n'est jamais visible.",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: { type: 'string' } },
        required: ['lab'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string() }),
    async handler(args: Record<string, unknown>) {
        const { lab } = this.zodSchema.parse(args);
        try {
            const { data } = await http.get(`/mcp/labs/${encodeURIComponent(lab)}/member-ai`);
            return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
        } catch (err) {
            return { isError: true, content: [{ type: 'text' as const, text: formatApiError(err) }] };
        }
    },
};

export const updateMemberAiSettingsTool = {
    name: 'update_member_ai_settings',
    description: "Modifie le plugin « Acces IA des membres » : `enabled` ouvre ou coupe l'acces de tous les membres immediatement ; allow_texts / allow_videos / allow_resources choisissent ce que leur IA peut lire ; excluded_course_ids exclut des formations (liste complete) ; member_guide = consignes que l'IA des membres lit avant de repondre (methode, ton, a conseiller ou eviter ; 4000 caracteres, vide pour retirer) ; allow_memory ouvre ou coupe la fiche memoire des membres (les fiches sont gardees). A la toute premiere ouverture, les membres sont prevenus sauf notify_members=false. Champs optionnels.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: { type: 'string' },
            enabled: { type: 'boolean' },
            allow_texts: { type: 'boolean' },
            allow_videos: { type: 'boolean' },
            allow_resources: { type: 'boolean' },
            excluded_course_ids: { type: 'array', items: { type: 'number' }, description: 'Ids des formations exclues (remplace la liste)' },
            notify_members: { type: 'boolean', description: 'Prevenir les membres a la premiere ouverture (true par defaut)' },
            member_guide: { type: 'string', description: 'Consignes pour l\'IA des membres (4000 caracteres, vide pour retirer)' },
            allow_memory: { type: 'boolean', description: 'Fiche memoire des membres ouverte (true par defaut)' },
        },
        required: ['lab'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        enabled: z.boolean().optional(),
        allow_texts: z.boolean().optional(),
        allow_videos: z.boolean().optional(),
        allow_resources: z.boolean().optional(),
        excluded_course_ids: z.array(z.number().int().positive()).optional(),
        notify_members: z.boolean().optional(),
        member_guide: z.string().max(4000).optional(),
        allow_memory: z.boolean().optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, ...body } = this.zodSchema.parse(args);
        try {
            const { data } = await http.put(`/mcp/labs/${encodeURIComponent(lab)}/member-ai`, body);
            return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
        } catch (err) {
            return { isError: true, content: [{ type: 'text' as const, text: formatApiError(err) }] };
        }
    },
};
