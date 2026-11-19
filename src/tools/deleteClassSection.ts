/**
 * Tool `delete_class_section` — supprime un ensemble, avec ou sans ses chapitres.
 */

import { z } from 'zod';
import { CLASS_PROP, LAB_PROP, SECTION_PROP, callCourseApi, classPath } from './courseContentApi.js';

export const deleteClassSectionTool = {
    name: 'delete_class_section',
    description: "Supprime un ensemble (section) d'une formation. Par defaut ses chapitres sont supprimes aussi (videos hebergees comprises) ; keep_chapters=true les garde, ils passent hors ensemble. Irreversible.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: LAB_PROP,
            class_id: CLASS_PROP,
            section_id: SECTION_PROP,
            keep_chapters: { type: 'boolean', description: 'Garder les chapitres hors ensemble (defaut false)' },
        },
        required: ['lab', 'class_id', 'section_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        class_id: z.number().int().positive(),
        section_id: z.number().int().positive(),
        keep_chapters: z.boolean().optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        const query = p.keep_chapters ? '?keep_chapters=1' : '';
        return callCourseApi('delete', classPath(p.lab, p.class_id, `/sections/${p.section_id}${query}`));
    },
};
