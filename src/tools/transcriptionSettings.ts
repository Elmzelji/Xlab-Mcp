import { z } from 'zod';
import { http, formatApiError } from '../http.js';

/** Transcription des videos du Lab : reglages et lancement des videos deja en ligne. */

const ok = (data: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] });
const ko = (err: unknown) => ({ isError: true, content: [{ type: 'text' as const, text: formatApiError(err) }] });

export const updateTranscriptionSettingsTool = {
    name: 'update_transcription_settings',
    description: "Reglages de la transcription automatique des videos du Lab (independante de l'acces IA des membres ; Lou et le MCP s'en servent aussi). `enabled` allume ou coupe la transcription des nouvelles videos (a l'activation, les minutes offertes sont creditees). `all_courses` coche ou decoche toutes les formations ; `courses` [{id, transcribe}] regle formation par formation. Decocher garde les transcriptions deja faites. Champs optionnels ; renvoie l'etat complet (comme get_transcription_usage).",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: { type: 'string' },
            enabled: { type: 'boolean' },
            all_courses: { type: 'boolean', description: 'true = toutes les formations transcrites, false = aucune' },
            courses: {
                type: 'array',
                description: 'Formations a regler (ids de get_transcription_usage ou list_classes)',
                items: { type: 'object', properties: { id: { type: 'number' }, transcribe: { type: 'boolean' } }, required: ['id', 'transcribe'] },
            },
        },
        required: ['lab'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        enabled: z.boolean().optional(),
        all_courses: z.boolean().optional(),
        courses: z.array(z.object({ id: z.number().int().positive(), transcribe: z.boolean() })).max(200).optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, ...body } = this.zodSchema.parse(args);
        try {
            const { data } = await http.put(`/mcp/labs/${encodeURIComponent(lab)}/transcription-settings`, body);
            return ok(data);
        } catch (err) {
            return ko(err);
        }
    },
};

export const transcribeExistingVideosTool = {
    name: 'transcribe_existing_videos',
    description: "Videos deja en ligne pas encore transcrites (formations cochees). SANS confirm : renvoie seulement l'estimation (nombre de videos, minutes, solde, minutes manquantes) et ne lance RIEN. Montre l'estimation a l'owner et demande son accord explicite ; seulement ensuite, rappelle avec confirm=true pour lancer (decompte a la minute entamee, a la livraison ; si le solde manque, les videos en trop attendent un pack). La transcription automatique doit etre activee.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: { type: 'string' },
            confirm: { type: 'boolean', description: "true uniquement apres l'accord explicite de l'owner sur l'estimation" },
        },
        required: ['lab'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), confirm: z.boolean().optional() }),
    async handler(args: Record<string, unknown>) {
        const { lab, confirm } = this.zodSchema.parse(args);
        try {
            const { data } = await http.post(`/mcp/labs/${encodeURIComponent(lab)}/transcription-existing`, { confirm: confirm === true });
            return ok(data);
        } catch (err) {
            return ko(err);
        }
    },
};
