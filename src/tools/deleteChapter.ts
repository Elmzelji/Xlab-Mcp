/**
 * Tool `delete_chapter` — supprime un chapitre (module).
 */

import { z } from 'zod';
import { CHAPTER_PROP, CLASS_PROP, LAB_PROP, callCourseApi, classPath } from './courseContentApi.js';

export const deleteChapterTool = {
    name: 'delete_chapter',
    description: "Supprime un chapitre (module) d'une formation, avec sa video hebergee et ses ressources. Irreversible.",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: LAB_PROP, class_id: CLASS_PROP, chapter_id: CHAPTER_PROP },
        required: ['lab', 'class_id', 'chapter_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), class_id: z.number().int().positive(), chapter_id: z.number().int().positive() }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return callCourseApi('delete', classPath(p.lab, p.class_id, `/chapters/${p.chapter_id}`));
    },
};
