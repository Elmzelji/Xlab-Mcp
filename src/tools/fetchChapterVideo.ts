/**
 * Tool `fetch_chapter_video` — heberge la video d'un chapitre a partir d'une adresse publique.
 */

import { z } from 'zod';
import { CHAPTER_PROP, CLASS_PROP, LAB_PROP, callCourseApi, classPath, defined } from './courseContentApi.js';

export const fetchChapterVideoTool = {
    name: 'fetch_chapter_video',
    description: "Heberge la video d'un chapitre (comme le bouton d'envoi de l'editeur) : l'hebergeur va chercher le fichier a une adresse publique (lien direct .mp4, Google Drive ou Dropbox partage en public). Compte dans le stockage video du Lab. Asynchrone : suis l'etat avec get_chapter_video ; une fois prete, elle remplace la video actuelle. Pour un lien YouTube, Vimeo ou Loom : video_url de update_chapter.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: LAB_PROP,
            class_id: CLASS_PROP,
            chapter_id: CHAPTER_PROP,
            url: { type: 'string', description: 'Adresse publique du fichier video (http ou https)' },
            title: { type: 'string', maxLength: 200, description: 'Titre de la video (defaut : titre du chapitre)' },
        },
        required: ['lab', 'class_id', 'chapter_id', 'url'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        class_id: z.number().int().positive(),
        chapter_id: z.number().int().positive(),
        url: z.string().url().max(2000),
        title: z.string().max(200).optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, class_id, chapter_id, ...body } = this.zodSchema.parse(args);
        return callCourseApi('post', classPath(lab, class_id, `/chapters/${chapter_id}/video/fetch`), defined(body));
    },
};
