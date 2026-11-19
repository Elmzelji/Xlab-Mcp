/**
 * Tool `reorder_class_content` — ordre complet d'une formation (ensembles et chapitres).
 */

import { z } from 'zod';
import { CLASS_PROP, LAB_PROP, callCourseApi, classPath } from './courseContentApi.js';

export const reorderClassContentTool = {
    name: 'reorder_class_content',
    description: "Fixe l'ordre complet d'une formation en un appel, deplacements de chapitres entre ensembles compris. items = liste dans l'ordre d'affichage : {type:'section', id, chapter_ids:[...] dans l'ordre} ou {type:'chapter', id} pour un chapitre hors ensemble. Chaque ensemble et chaque chapitre doit y figurer une fois (lis d'abord get_class_content). Pour un seul deplacement : update_chapter (section_id, position) ou update_class_section (position).",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: LAB_PROP,
            class_id: CLASS_PROP,
            items: {
                type: 'array',
                description: "Ordre d'affichage complet",
                items: {
                    type: 'object',
                    properties: {
                        type: { type: 'string', enum: ['section', 'chapter'] },
                        id: { type: 'number' },
                        chapter_ids: { type: 'array', items: { type: 'number' }, description: "Chapitres de l'ensemble, dans l'ordre" },
                    },
                    required: ['type', 'id'],
                },
            },
        },
        required: ['lab', 'class_id', 'items'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        class_id: z.number().int().positive(),
        items: z.array(z.object({
            type: z.enum(['section', 'chapter']),
            id: z.number().int().positive(),
            chapter_ids: z.array(z.number().int().positive()).optional(),
        })).min(1).max(500),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, class_id, items } = this.zodSchema.parse(args);
        return callCourseApi('put', classPath(lab, class_id, '/content/order'), { items });
    },
};
