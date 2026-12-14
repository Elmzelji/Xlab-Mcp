/**
 * Champs communs a create_chapter et update_chapter (formulaire d'edition d'un module).
 */

import { z } from 'zod';

export const CHAPTER_FIELD_PROPS = {
    name: { type: 'string', maxLength: 200, description: 'Titre du chapitre' },
    section_id: { type: ['number', 'null'], description: "Ensemble (section) ou null = aucune section (hors ensemble)" },
    position: { type: 'number', minimum: 0, description: "Position dans son ensemble (0 = premier) ; hors ensemble, parmi les ensembles et chapitres hors ensemble. Defaut : a la fin" },
    published: { type: 'boolean', description: 'Interrupteur En ligne (defaut true a la creation)' },
    discussion: { type: 'boolean', description: 'Commentaires des membres sous le chapitre (defaut true)' },
    content_html: { type: ['string', 'null'], description: "Texte du chapitre (champ Description) en HTML de l'editeur : lis get_chapter_format_guide avant d'ecrire. Remplace tout le texte." },
    video_url: { type: ['string', 'null'], description: "Lien YouTube, Vimeo ou Loom ; null ou '' = retirer le lien. Pour un fichier video : fetch_chapter_video" },
    actions_title: { type: ['string', 'null'], maxLength: 255, description: "Titre de la liste Points d'action (ex. 'A faire avant le prochain chapitre')" },
    transcript: { type: ['string', 'null'], description: "Transcription de la video ecrite par l'owner (texte brut, invisible pour les membres). Gratuite et prioritaire sur la transcription automatique ; null ou '' = effacer." },
    transcript_prefer_auto: { type: 'boolean', description: "true = utiliser la transcription automatique plutot que le texte ecrit quand les deux existent (defaut false)" },
    action_items: {
        type: ['array', 'null'],
        description: "Points d'action numerotes que les membres cochent, dans l'ordre. Liste complete : un point absent est supprime. Garde {id, label} pour un point existant (get_chapter) afin de conserver les coches des membres ; un texte seul = nouveau point. [] ou null = aucun point.",
        items: {
            anyOf: [
                { type: 'string', maxLength: 1000 },
                { type: 'object', properties: { id: { type: 'number' }, label: { type: 'string', maxLength: 1000 } }, required: ['label'] },
            ],
        },
    },
} as const;

export const chapterFieldsZod = {
    name: z.string().min(1).max(200).optional(),
    section_id: z.number().int().positive().nullable().optional(),
    position: z.number().int().min(0).optional(),
    published: z.boolean().optional(),
    discussion: z.boolean().optional(),
    content_html: z.string().max(300000).nullable().optional(),
    video_url: z.string().max(2000).nullable().optional(),
    actions_title: z.string().max(255).nullable().optional(),
    transcript: z.string().max(200000).nullable().optional(),
    transcript_prefer_auto: z.boolean().optional(),
    action_items: z.array(z.union([
        z.string().max(1000),
        z.object({ id: z.number().int().positive().optional(), label: z.string().max(1000) }),
    ])).max(100).nullable().optional(),
};
