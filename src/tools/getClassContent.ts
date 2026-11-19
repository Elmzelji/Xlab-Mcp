/**
 * Tool `get_class_content` — plan d'une formation : ensembles et chapitres dans l'ordre.
 */

import { z } from 'zod';
import { CLASS_PROP, LAB_PROP, callCourseApi, classPath } from './courseContentApi.js';

export const getClassContentTool = {
    name: 'get_class_content',
    description: "Plan d'une formation : ses ensembles (sections) et ses chapitres (modules) dans l'ordre d'affichage, avec pour chacun l'id, le titre, en ligne ou non et la video (lien ou hebergee + etat). Les chapitres hors ensemble apparaissent au meme niveau que les ensembles. Pour le contenu complet d'un chapitre : get_chapter.",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: LAB_PROP, class_id: CLASS_PROP },
        required: ['lab', 'class_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), class_id: z.number().int().positive() }),
    async handler(args: Record<string, unknown>) {
        const p = this.zodSchema.parse(args);
        return callCourseApi('get', classPath(p.lab, p.class_id, '/content'));
    },
};
