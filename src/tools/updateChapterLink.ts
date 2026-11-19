/**
 * Tool `update_chapter_link` — modifie un lien des Ressources d'un chapitre.
 */

import { z } from 'zod';
import { CHAPTER_PROP, CLASS_PROP, LAB_PROP, callCourseApi, classPath, defined } from './courseContentApi.js';

export const updateChapterLinkTool = {
    name: 'update_chapter_link',
    description: "Modifie le libelle et/ou l'adresse d'un lien des Ressources d'un chapitre. link_id vient de get_chapter (resources.links).",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: LAB_PROP,
            class_id: CLASS_PROP,
            chapter_id: CHAPTER_PROP,
            link_id: { type: 'number', description: 'Id du lien (get_chapter)' },
            label: { type: 'string', maxLength: 255 },
            url: { type: 'string', maxLength: 255, description: 'Adresse http(s)' },
        },
        required: ['lab', 'class_id', 'chapter_id', 'link_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        class_id: z.number().int().positive(),
        chapter_id: z.number().int().positive(),
        link_id: z.number().int().positive(),
        label: z.string().min(1).max(255).optional(),
        url: z.string().url().max(255).optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, class_id, chapter_id, link_id, ...body } = this.zodSchema.parse(args);
        return callCourseApi('put', classPath(lab, class_id, `/chapters/${chapter_id}/links/${link_id}`), defined(body));
    },
};
