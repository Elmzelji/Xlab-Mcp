/**
 * Tool `create_class_section` — ajoute un ensemble (section) a une formation.
 */

import { z } from 'zod';
import { CLASS_PROP, LAB_PROP, callCourseApi, classPath, defined } from './courseContentApi.js';

export const createClassSectionTool = {
    name: 'create_class_section',
    description: "Ajoute un ensemble (section) a une formation, a la fin ou a une position (0 = premier, comptee parmi les ensembles et les chapitres hors ensemble). Ensuite, cree ses chapitres avec create_chapter (section_id). Par defaut l'ensemble est en ligne et vide.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: LAB_PROP,
            class_id: CLASS_PROP,
            name: { type: 'string', maxLength: 30, description: "Titre de l'ensemble (30 caracteres maxi)" },
            published: { type: 'boolean', description: 'En ligne (defaut true)' },
            position: { type: 'number', minimum: 0, description: 'Position (0 = premier), defaut a la fin' },
            with_empty_chapter: { type: 'boolean', description: "Cree aussi un chapitre vide 'new module' comme l'editeur (defaut false)" },
        },
        required: ['lab', 'class_id', 'name'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        class_id: z.number().int().positive(),
        name: z.string().min(1).max(30),
        published: z.boolean().optional(),
        position: z.number().int().min(0).optional(),
        with_empty_chapter: z.boolean().optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, class_id, ...body } = this.zodSchema.parse(args);
        return callCourseApi('post', classPath(lab, class_id, '/sections'), defined(body));
    },
};
