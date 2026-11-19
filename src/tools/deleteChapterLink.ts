/**
 * Tool `delete_chapter_link` — retire un lien des Ressources d'un chapitre.
 */

import { z } from 'zod';
import { CHAPTER_PROP, CLASS_PROP, LAB_PROP, callCourseApi, classPath } from './courseContentApi.js';

export const deleteChapterLinkTool = {
    name: 'delete_chapter_link',
    description: "Retire un lien des Ressources d'un chapitre. link_id vient de get_chapter (resources.links).",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: LAB_PROP,
            class_id: CLASS_PROP,
            chapter_id: CHAPTER_PROP,
            link_id: { type: 'number', description: 'Id du lien (get_chapter)' },
        },
        required: ['lab', 'class_id', 'chapter_id', 'link_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        class_id: z.number().int().positive(),
        chapter_id: z.number().int().positive(),
        link_id: z.number().int().positive(),
    }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return callCourseApi('delete', classPath(p.lab, p.class_id, `/chapters/${p.chapter_id}/links/${p.link_id}`));
    },
};
