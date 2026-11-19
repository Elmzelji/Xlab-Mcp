/**
 * Tool `set_class_font` — met le texte de tous les chapitres (ou de certains) dans une police.
 */

import { z } from 'zod';
import { CLASS_PROP, LAB_PROP, callCourseApi, classPath, defined } from './courseContentApi.js';

const FONTS = [
    'dm-sans', 'plus-jakarta-sans', 'manrope', 'figtree', 'work-sans', 'heading', 'archivo',
    'space-grotesk', 'handwritten', 'playfair-display', 'lora', 'jetbrains-mono', 'default',
] as const;

export const setClassFontTool = {
    name: 'set_class_font',
    description: "Met tout le texte des chapitres d'une formation dans une police de l'editeur (ex. dm-sans pour DM Sans), titres compris, sans toucher au reste de la mise en forme ni aux blocs de code. chapter_ids limite a certains chapitres. default = police par defaut (Sans Serif). Renvoie le nombre de chapitres modifies.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: LAB_PROP,
            class_id: CLASS_PROP,
            font: { type: 'string', enum: [...FONTS], description: 'Police : dm-sans, lora... ou default' },
            chapter_ids: { type: 'array', items: { type: 'number' }, description: 'Seulement ces chapitres (defaut : tous)' },
        },
        required: ['lab', 'class_id', 'font'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        class_id: z.number().int().positive(),
        font: z.enum(FONTS),
        chapter_ids: z.array(z.number().int().positive()).max(500).optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, class_id, ...body } = this.zodSchema.parse(args);
        return callCourseApi('put', classPath(lab, class_id, '/content/font'), defined(body));
    },
};
