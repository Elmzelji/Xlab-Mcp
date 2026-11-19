/**
 * Tool `duplicate_chapter` — copie un chapitre juste apres l'original.
 */

import { z } from 'zod';
import { CHAPTER_PROP, CLASS_PROP, LAB_PROP, callCourseApi, classPath } from './courseContentApi.js';

export const duplicateChapterTool = {
    name: 'duplicate_chapter',
    description: "Duplique un chapitre (texte, video, ressources) dans le meme ensemble, juste apres l'original. Comme l'editeur, la liste Points d'action n'est pas copiee. Renvoie le nouveau chapitre.",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: LAB_PROP, class_id: CLASS_PROP, chapter_id: CHAPTER_PROP },
        required: ['lab', 'class_id', 'chapter_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), class_id: z.number().int().positive(), chapter_id: z.number().int().positive() }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return callCourseApi('post', classPath(p.lab, p.class_id, `/chapters/${p.chapter_id}/duplicate`));
    },
};
