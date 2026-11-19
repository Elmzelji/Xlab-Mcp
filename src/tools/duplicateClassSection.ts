/**
 * Tool `duplicate_class_section` — copie un ensemble et ses chapitres.
 */

import { z } from 'zod';
import { CLASS_PROP, LAB_PROP, SECTION_PROP, callCourseApi, classPath } from './courseContentApi.js';

export const duplicateClassSectionTool = {
    name: 'duplicate_class_section',
    description: "Duplique un ensemble (section) avec ses chapitres (texte, video, ressources) ; la copie se place juste apres l'original. Renvoie le nouvel ensemble et les id de ses chapitres.",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: LAB_PROP, class_id: CLASS_PROP, section_id: SECTION_PROP },
        required: ['lab', 'class_id', 'section_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), class_id: z.number().int().positive(), section_id: z.number().int().positive() }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return callCourseApi('post', classPath(p.lab, p.class_id, `/sections/${p.section_id}/duplicate`));
    },
};
