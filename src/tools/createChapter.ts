/**
 * Tool `create_chapter` — ajoute un chapitre (module) a une formation.
 */

import { z } from 'zod';
import { CLASS_PROP, LAB_PROP, callCourseApi, classPath, defined } from './courseContentApi.js';
import { CHAPTER_FIELD_PROPS, chapterFieldsZod } from './chapterFields.js';

export const createChapterTool = {
    name: 'create_chapter',
    description: "Ajoute un chapitre (module) a une formation, dans un ensemble (section_id) ou hors ensemble, avec tout le formulaire de l'editeur : titre, En ligne, texte HTML (content_html, voir get_chapter_format_guide), lien video, titre et points de la liste Points d'action. Ressources ensuite : add_chapter_link, fetch_chapter_file ; fichier video : fetch_chapter_video.",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: LAB_PROP, class_id: CLASS_PROP, ...CHAPTER_FIELD_PROPS },
        required: ['lab', 'class_id', 'name'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        class_id: z.number().int().positive(),
        ...chapterFieldsZod,
        name: z.string().min(1).max(200),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, class_id, ...body } = this.zodSchema.parse(args);
        return callCourseApi('post', classPath(lab, class_id, '/chapters'), defined(body));
    },
};
