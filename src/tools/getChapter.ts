/**
 * Tool `get_chapter` — tout le contenu d'un chapitre (module) d'une formation.
 */

import { z } from 'zod';
import { CHAPTER_PROP, CLASS_PROP, LAB_PROP, callCourseApi, classPath } from './courseContentApi.js';

export const getChapterTool = {
    name: 'get_chapter',
    description: "Contenu complet d'un chapitre (module) : titre, ensemble, en ligne, position, drip, content_html (texte de l'editeur, voir get_chapter_format_guide), video, titre et points de la liste a faire (action_items avec leurs id), ressources (liens et fichiers avec leurs id).",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: LAB_PROP, class_id: CLASS_PROP, chapter_id: CHAPTER_PROP },
        required: ['lab', 'class_id', 'chapter_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), class_id: z.number().int().positive(), chapter_id: z.number().int().positive() }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return callCourseApi('get', classPath(p.lab, p.class_id, `/chapters/${p.chapter_id}`));
    },
};
