/**
 * Tool `get_chapter_video` — etat de la video d'un chapitre (conversion en cours, prete...).
 */

import { z } from 'zod';
import { CHAPTER_PROP, CLASS_PROP, LAB_PROP, callCourseApi, classPath } from './courseContentApi.js';

export const getChapterVideoTool = {
    name: 'get_chapter_video',
    description: "Etat de la video d'un chapitre : lien (YouTube, Vimeo, Loom) ou video hebergee avec son statut (uploading = Bunny telecharge, processing = conversion avec progress en %, ready = visible par les membres, failed = echec). A relancer de temps en temps apres fetch_chapter_video.",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: LAB_PROP, class_id: CLASS_PROP, chapter_id: CHAPTER_PROP },
        required: ['lab', 'class_id', 'chapter_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), class_id: z.number().int().positive(), chapter_id: z.number().int().positive() }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return callCourseApi('get', classPath(p.lab, p.class_id, `/chapters/${p.chapter_id}/video`));
    },
};
