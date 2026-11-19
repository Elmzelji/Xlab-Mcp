/**
 * Tool `delete_chapter_file` — retire un fichier des Ressources d'un chapitre.
 */

import { z } from 'zod';
import { CHAPTER_PROP, CLASS_PROP, LAB_PROP, callCourseApi, classPath } from './courseContentApi.js';

export const deleteChapterFileTool = {
    name: 'delete_chapter_file',
    description: "Retire un fichier des Ressources d'un chapitre (le fichier est supprime du serveur s'il n'est plus utilise). file_id vient de get_chapter (resources.files). Irreversible.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: LAB_PROP,
            class_id: CLASS_PROP,
            chapter_id: CHAPTER_PROP,
            file_id: { type: 'number', description: 'Id du fichier (get_chapter)' },
        },
        required: ['lab', 'class_id', 'chapter_id', 'file_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        class_id: z.number().int().positive(),
        chapter_id: z.number().int().positive(),
        file_id: z.number().int().positive(),
    }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return callCourseApi('delete', classPath(p.lab, p.class_id, `/chapters/${p.chapter_id}/files/${p.file_id}`));
    },
};
