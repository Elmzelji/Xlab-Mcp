/**
 * Tool `add_chapter_link` — ajoute un lien dans les Ressources d'un chapitre.
 */

import { z } from 'zod';
import { CHAPTER_PROP, CLASS_PROP, LAB_PROP, callCourseApi, classPath } from './courseContentApi.js';

export const addChapterLinkTool = {
    name: 'add_chapter_link',
    description: "Ajoute un lien dans les Ressources d'un chapitre (bouton Ajouter un Lien de l'editeur) : libelle + adresse, ex. 'Creer ton Lab' -> https://connectxlab.io/signup.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: LAB_PROP,
            class_id: CLASS_PROP,
            chapter_id: CHAPTER_PROP,
            label: { type: 'string', maxLength: 255, description: 'Libelle affiche' },
            url: { type: 'string', maxLength: 255, description: 'Adresse http(s)' },
        },
        required: ['lab', 'class_id', 'chapter_id', 'label', 'url'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        class_id: z.number().int().positive(),
        chapter_id: z.number().int().positive(),
        label: z.string().min(1).max(255),
        url: z.string().url().max(255),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, class_id, chapter_id, ...body } = this.zodSchema.parse(args);
        return callCourseApi('post', classPath(lab, class_id, `/chapters/${chapter_id}/links`), body);
    },
};
