/**
 * Tool `fetch_chapter_file` — ajoute un fichier aux Ressources d'un chapitre depuis une adresse publique.
 */

import { z } from 'zod';
import { CHAPTER_PROP, CLASS_PROP, LAB_PROP, callCourseApi, classPath, defined } from './courseContentApi.js';

export const fetchChapterFileTool = {
    name: 'fetch_chapter_file',
    description: "Ajoute un fichier aux Ressources d'un chapitre (bouton Ajouter un fichier de l'editeur) : le serveur le telecharge a une adresse publique en https (lien direct, Google Drive ou Dropbox partage en public), 50 Mo maxi, puis le range comme un fichier envoye depuis l'editeur. Types acceptes (extension ET contenu reel verifies) : audio (mp3, m4a, wav, ogg, aac, flac), video (mp4, mov, webm, m4v, avi, mkv), photo (jpg, jpeg, png, gif, webp, heic), SVG (servi seulement en telechargement), Adobe (pdf, psd, ai, eps, indd, xd), Word (doc, docx), Excel (xls, xlsx, csv), PowerPoint (ppt, pptx), zip. Tout le reste est refuse (html, js, exe...).",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: LAB_PROP,
            class_id: CLASS_PROP,
            chapter_id: CHAPTER_PROP,
            url: { type: 'string', description: 'Adresse https du fichier' },
            name: { type: 'string', maxLength: 255, description: 'Nom affiche (defaut : nom du fichier)' },
        },
        required: ['lab', 'class_id', 'chapter_id', 'url'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        class_id: z.number().int().positive(),
        chapter_id: z.number().int().positive(),
        url: z.string().url().max(2000),
        name: z.string().min(1).max(255).optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, class_id, chapter_id, ...body } = this.zodSchema.parse(args);
        return callCourseApi('post', classPath(lab, class_id, `/chapters/${chapter_id}/files/fetch`), defined(body));
    },
};
