/**
 * Tool `delete_chapter_video` — retire la video d'un chapitre (lien et video hebergee).
 */

import { z } from 'zod';
import { CHAPTER_PROP, CLASS_PROP, LAB_PROP, callCourseApi, classPath } from './courseContentApi.js';

export const deleteChapterVideoTool = {
    name: 'delete_chapter_video',
    description: "Retire la video d'un chapitre : le lien YouTube/Vimeo/Loom et la video hebergee (supprimee chez l'hebergeur, ce qui libere du stockage). Irreversible pour une video hebergee.",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: LAB_PROP, class_id: CLASS_PROP, chapter_id: CHAPTER_PROP },
        required: ['lab', 'class_id', 'chapter_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), class_id: z.number().int().positive(), chapter_id: z.number().int().positive() }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return callCourseApi('delete', classPath(p.lab, p.class_id, `/chapters/${p.chapter_id}/video`));
    },
};
