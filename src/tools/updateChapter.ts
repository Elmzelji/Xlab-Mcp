/**
 * Tool `update_chapter` — modifie un chapitre (module) : mise a jour partielle.
 */

import { z } from 'zod';
import { CHAPTER_PROP, CLASS_PROP, LAB_PROP, callCourseApi, classPath, defined } from './courseContentApi.js';
import { CHAPTER_FIELD_PROPS, chapterFieldsZod } from './chapterFields.js';

export const updateChapterTool = {
    name: 'update_chapter',
    description: "Modifie un chapitre (module), champs absents inchanges : titre, ensemble (section_id, null = aucune section), position, En ligne, texte HTML (content_html, remplace tout le texte : lis get_chapter_format_guide, ex. police DM Sans = <span class=\"ql-font-dm-sans\">), lien video, titre et points de la liste Points d'action (garder les id pour conserver les coches des membres). Pour une police sur toute la formation : set_class_font.",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: LAB_PROP, class_id: CLASS_PROP, chapter_id: CHAPTER_PROP, ...CHAPTER_FIELD_PROPS },
        required: ['lab', 'class_id', 'chapter_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        class_id: z.number().int().positive(),
        chapter_id: z.number().int().positive(),
        ...chapterFieldsZod,
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, class_id, chapter_id, ...body } = this.zodSchema.parse(args);
        return callCourseApi('put', classPath(lab, class_id, `/chapters/${chapter_id}`), defined(body));
    },
};
