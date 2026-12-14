import { z } from 'zod';
import { http, formatApiError } from '../http.js';

/**
 * Page « A propos » du Lab (Parametres > Ma page A propos) : banniere, identite (logo,
 * couverture), reseaux sociaux, presentation, medias, points forts, produits mis en avant,
 * FAQ, avis. Les images se donnent par adresse https publique : le serveur les telecharge.
 */

const ok = (data: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] });
const ko = (err: unknown) => ({ isError: true, content: [{ type: 'text' as const, text: formatApiError(err) }] });
const base = (lab: string) => `/mcp/labs/${encodeURIComponent(lab)}/about-page`;
const LAB = { type: 'string' } as const;
const SOCIALS = ['instagram', 'telegram', 'tiktok', 'whatsapp', 'youtube', 'twitter'] as const;

export const getAboutPageTool = {
    name: 'get_about_page',
    description: "Toute la page A propos du Lab : banniere (texte, visible, couleur), identite (nom, description, logo, couverture), reseaux sociaux, presentation (HTML), medias (images et videos avec leurs ids), points forts, section boutique (produits actifs et affiches sur la page), FAQ (visible, questions dans l'ordre), avis (actives, note moyenne).",
    inputSchema: { type: 'object' as const, properties: { lab: LAB }, required: ['lab'], additionalProperties: false },
    zodSchema: z.object({ lab: z.string() }),
    async handler(args: Record<string, unknown>) {
        const { lab } = this.zodSchema.parse(args);
        try { return ok((await http.get(base(lab))).data); } catch (e) { return ko(e); }
    },
};

export const updateAboutPageTool = {
    name: 'update_about_page',
    description: "Modifie la page A propos (champs optionnels, seuls ceux donnes changent). banner_text / banner_visible / banner_text_color (hex). social_links {instagram, telegram, tiktok, whatsapp, youtube, twitter} : une adresse, ou null pour retirer. presentation_html : texte detaille (HTML de l'editeur, comme content_html des chapitres). shop_section_visible, faq_visible, reviews_enabled : afficher ou masquer ces sections. logo_url / cover_url : adresse https publique d'une image png, jpg ou webp (10 Mo max), telechargee par le serveur. Le nom et la description courte se changent avec update_lab_settings.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: LAB,
            banner_text: { type: ['string', 'null'], maxLength: 500 },
            banner_visible: { type: 'boolean' },
            banner_text_color: { type: ['string', 'null'], description: 'Couleur du texte, ex. #FFFFFF' },
            social_links: { type: 'object', properties: Object.fromEntries(SOCIALS.map((s) => [s, { type: ['string', 'null'] }])), additionalProperties: false },
            presentation_html: { type: ['string', 'null'] },
            shop_section_visible: { type: 'boolean' },
            faq_visible: { type: 'boolean' },
            reviews_enabled: { type: 'boolean' },
            logo_url: { type: 'string' },
            cover_url: { type: 'string' },
        },
        required: ['lab'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        banner_text: z.string().max(500).nullable().optional(),
        banner_visible: z.boolean().optional(),
        banner_text_color: z.string().regex(/^#?[0-9a-fA-F]{6}$/).nullable().optional(),
        social_links: z.object(Object.fromEntries(SOCIALS.map((s) => [s, z.string().url().max(500).nullable().optional()]))).optional(),
        presentation_html: z.string().max(300000).nullable().optional(),
        shop_section_visible: z.boolean().optional(),
        faq_visible: z.boolean().optional(),
        reviews_enabled: z.boolean().optional(),
        logo_url: z.string().max(2000).optional(),
        cover_url: z.string().max(2000).optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, ...body } = this.zodSchema.parse(args);
        try { return ok((await http.put(base(lab), body)).data); } catch (e) { return ko(e); }
    },
};

export const manageAboutHighlightTool = {
    name: 'manage_about_highlight',
    description: "Points forts de la page A propos. action=create (title max 50, subtitle max 100, icon = un emoji, facultatif), update (id + champs a changer), delete (id). Renvoie la liste a jour.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: LAB,
            action: { type: 'string', enum: ['create', 'update', 'delete'] },
            id: { type: 'number' },
            title: { type: 'string', maxLength: 50 },
            subtitle: { type: 'string', maxLength: 100 },
            icon: { type: 'string', maxLength: 16 },
        },
        required: ['lab', 'action'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(), action: z.enum(['create', 'update', 'delete']), id: z.number().int().positive().optional(),
        title: z.string().max(50).optional(), subtitle: z.string().max(100).optional(), icon: z.string().max(16).optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, action, id, ...body } = this.zodSchema.parse(args);
        try {
            if (action === 'create') return ok((await http.post(`${base(lab)}/highlights`, body)).data);
            if (!id) return ko(new Error('id requis pour update et delete'));
            if (action === 'update') return ok((await http.put(`${base(lab)}/highlights/${id}`, body)).data);
            return ok((await http.delete(`${base(lab)}/highlights/${id}`)).data);
        } catch (e) { return ko(e); }
    },
};

export const manageAboutFaqTool = {
    name: 'manage_about_faq',
    description: "FAQ de la page A propos. action=create (question max 500, answer), update (id + question et/ou answer), delete (id), reorder (ids : liste complete dans le nouvel ordre). Afficher ou masquer la FAQ : update_about_page faq_visible. Renvoie la FAQ a jour.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: LAB,
            action: { type: 'string', enum: ['create', 'update', 'delete', 'reorder'] },
            id: { type: 'number' },
            question: { type: 'string', maxLength: 500 },
            answer: { type: 'string' },
            ids: { type: 'array', items: { type: 'number' } },
        },
        required: ['lab', 'action'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(), action: z.enum(['create', 'update', 'delete', 'reorder']), id: z.number().int().positive().optional(),
        question: z.string().max(500).optional(), answer: z.string().max(20000).optional(), ids: z.array(z.number().int().positive()).max(500).optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, action, id, ids, ...body } = this.zodSchema.parse(args);
        try {
            if (action === 'create') return ok((await http.post(`${base(lab)}/faqs`, body)).data);
            if (action === 'reorder') return ok((await http.put(`${base(lab)}/faqs/reorder`, { ids: ids ?? [] })).data);
            if (!id) return ko(new Error('id requis pour update et delete'));
            if (action === 'update') return ok((await http.put(`${base(lab)}/faqs/${id}`, body)).data);
            return ok((await http.delete(`${base(lab)}/faqs/${id}`)).data);
        } catch (e) { return ko(e); }
    },
};

export const setAboutProductTool = {
    name: 'set_about_product',
    description: "Afficher ou retirer un produit de la boutique sur la page A propos (shown_on_about). Les produits se creent et se modifient avec les outils boutique. La section boutique entiere : update_about_page shop_section_visible.",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: LAB, product_id: { type: 'number' }, shown_on_about: { type: 'boolean' } },
        required: ['lab', 'product_id', 'shown_on_about'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), product_id: z.number().int().positive(), shown_on_about: z.boolean() }),
    async handler(args: Record<string, unknown>) {
        const { lab, product_id, shown_on_about } = this.zodSchema.parse(args);
        try { return ok((await http.put(`${base(lab)}/products/${product_id}`, { shown_on_about })).data); } catch (e) { return ko(e); }
    },
};

export const manageAboutMediaTool = {
    name: 'manage_about_media',
    description: "Medias de la page A propos. action=add : type image (url = adresse https publique d'une image png, jpg, webp ou gif, 10 Mo max, telechargee par le serveur) ou video (url = lien YouTube, Vimeo ou Loom) ; device both|desktop|mobile ; position (1 = premier). action=delete : id (de get_about_page). Envoyer un fichier video sur l'hebergement se fait dans l'app.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: LAB,
            action: { type: 'string', enum: ['add', 'delete'] },
            id: { type: 'number' },
            type: { type: 'string', enum: ['image', 'video'] },
            url: { type: 'string' },
            device: { type: 'string', enum: ['both', 'desktop', 'mobile'] },
            position: { type: 'number', minimum: 1 },
        },
        required: ['lab', 'action'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(), action: z.enum(['add', 'delete']), id: z.number().int().positive().optional(),
        type: z.enum(['image', 'video']).optional(), url: z.string().max(2000).optional(),
        device: z.enum(['both', 'desktop', 'mobile']).optional(), position: z.number().int().min(1).optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const { lab, action, id, ...body } = this.zodSchema.parse(args);
        try {
            if (action === 'add') return ok((await http.post(`${base(lab)}/media`, body)).data);
            if (!id) return ko(new Error('id requis pour delete'));
            return ok((await http.delete(`${base(lab)}/media/${id}`)).data);
        } catch (e) { return ko(e); }
    },
};

export const listAboutReviewsTool = {
    name: 'list_about_reviews',
    description: "Avis du Lab et de ses produits (pour l'owner) : note moyenne, nombre, et liste paginee. filter=unanswered pour ne garder que les avis sans reponse.",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: LAB, filter: { type: 'string', enum: ['unanswered'] }, page: { type: 'number', minimum: 1 } },
        required: ['lab'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), filter: z.enum(['unanswered']).optional(), page: z.number().int().min(1).optional() }),
    async handler(args: Record<string, unknown>) {
        const { lab, filter, page } = this.zodSchema.parse(args);
        try { return ok((await http.get(`${base(lab)}/reviews`, { params: { filter, page } })).data); } catch (e) { return ko(e); }
    },
};

export const replyAboutReviewTool = {
    name: 'reply_about_review',
    description: "Repondre publiquement a un avis (au nom de l'owner) ; reply vide ou null = retirer la reponse. Le membre est prevenu a la premiere reponse. Avant d'envoyer, montre le texte a l'owner et demande son accord.",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: LAB, review_id: { type: 'number' }, reply: { type: ['string', 'null'], maxLength: 2000 } },
        required: ['lab', 'review_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string(), review_id: z.number().int().positive(), reply: z.string().max(2000).nullable().optional() }),
    async handler(args: Record<string, unknown>) {
        const { lab, review_id, reply } = this.zodSchema.parse(args);
        try { return ok((await http.post(`${base(lab)}/reviews/${review_id}/reply`, { reply: reply ?? null })).data); } catch (e) { return ko(e); }
    },
};
