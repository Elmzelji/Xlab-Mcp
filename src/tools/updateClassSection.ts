/**
 * Tool `update_class_section` — renomme, met en ligne/hors ligne ou deplace un ensemble.
 */

import { z } from 'zod';
import { CLASS_PROP, LAB_PROP, SECTION_PROP, callCourseApi, classPath, defined } from './courseContentApi.js';

export const updateClassSectionTool = {
    name: 'update_class_section',
    description: "Modifie un ensemble (section) d'une formation : titre, en ligne ou non, position (0 = premier parmi les ensembles et chapitres hors ensemble). Champs absents inchanges.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: LAB_PROP,
            class_id: CLASS_PROP,
            section_id: SECTION_PROP,
            name: { type: 'string', maxLength: 30, description: 'Nouveau titre (30 caracteres maxi)' },
            published: { type: 'boolean', description: 'En ligne' },
            position: { type: 'number', minimum: 0, description: 'Nouvelle position (0 = premier)' },
        },
        required: ['lab', 'class_id', 'section_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        class_id: z.number().int().positive(),
        section_id: z.number().int().positive(),
        name: z.string().min(1).max(30).optional(),
        published: z.boolean().optional(),
        position: z.number().int().min(0).optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, class_id, section_id, ...body } = this.zodSchema.parse(args);
        return callCourseApi('put', classPath(lab, class_id, `/sections/${section_id}`), defined(body));
    },
};
