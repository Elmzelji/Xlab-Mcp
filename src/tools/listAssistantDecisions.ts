/**
 * Tool `list_assistant_decisions` — journal des decisions de Lou (30 derniers jours).
 * Scope : assistant.read.
 */

import { z } from 'zod';
import { http, formatApiError } from '../http.js';

export const listAssistantDecisionsTool = {
    name: 'list_assistant_decisions',
    description:
        "Journal des decisions de Lou sur les DM et les commentaires (30 derniers jours) : pour chaque message, ce que Lou a fait et pourquoi. " +
        "outcome : proposed (reponse proposee), holding (reponse d'attente, info manquante), alerted (message sensible signale), skipped (Lou n'a pas repondu, avec la raison), failed (erreur technique). " +
        'Sert a controler pourquoi Lou n\'a pas repondu a un message (filtre source_id = id du message ou du commentaire).',
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: { type: 'string', description: 'group_url ou id du Lab' },
            channel: { type: 'string', enum: ['dm', 'comment'], description: 'Canal (optionnel)' },
            outcome: { type: 'string', enum: ['proposed', 'holding', 'alerted', 'skipped', 'failed'], description: 'Decision (optionnel)' },
            source_id: { type: 'number', description: 'id du message ou du commentaire (optionnel)' },
            limit: { type: 'number', description: '1 a 100, 20 par defaut' },
            offset: { type: 'number', description: 'Pagination (next_offset)' },
        },
        required: ['lab'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        channel: z.enum(['dm', 'comment']).optional(),
        outcome: z.enum(['proposed', 'holding', 'alerted', 'skipped', 'failed']).optional(),
        source_id: z.number().int().optional(),
        limit: z.number().int().min(1).max(100).optional(),
        offset: z.number().int().min(0).optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        const { lab, ...params } = p;
        try {
            const { data } = await http.get(`/mcp/labs/${encodeURIComponent(lab)}/assistant/decisions`, { params });
            return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
        } catch (err) {
            return { isError: true, content: [{ type: 'text' as const, text: formatApiError(err) }] };
        }
    },
};
