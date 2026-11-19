/**
 * Tool `rename_chapter_file` — renomme un fichier des Ressources d'un chapitre.
 */

import { z } from 'zod';
import { CHAPTER_PROP, CLASS_PROP, LAB_PROP, callCourseApi, classPath } from './courseContentApi.js';

export const renameChapterFileTool = {
    name: 'rename_chapter_file',
    description: "Change le nom affiche d'un fichier des Ressources d'un chapitre. file_id vient de get_chapter (resources.files).",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: LAB_PROP,
            class_id: CLASS_PROP,
            chapter_id: CHAPTER_PROP,
            file_id: { type: 'number', description: 'Id du fichier (get_chapter)' },
            name: { type: 'string', maxLength: 255, description: 'Nouveau nom affiche' },
        },
        required: ['lab', 'class_id', 'chapter_id', 'file_id', 'name'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        class_id: z.number().int().positive(),
        chapter_id: z.number().int().positive(),
        file_id: z.number().int().positive(),
        name: z.string().min(1).max(255),
    }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return callCourseApi('put', classPath(p.lab, p.class_id, `/chapters/${p.chapter_id}/files/${p.file_id}`), { name: p.name });
    },
};
