import { z } from 'zod';
import { http, formatApiError } from '../http.js';

export const updateCategoryTool = {
    name: 'update_category',
    description: "Met a jour une categorie (nom, description, acces). Champs optionnels. Pour restreindre qui voit ou publie, utiliser `access`.",
    inputSchema: {
        type: 'object' as const,
        properties: {
            lab: { type: 'string' },
            category_id: { type: 'number' },
            name: { type: 'string', maxLength: 30 },
            description: { type: 'string', maxLength: 255 },
            access: { type: 'string', enum: ['ALL', 'ONLY ADMIN', 'LEVEL', 'BUYERS'], description: "Qui voit et qui publie, comme dans la fenetre du site : ALL = tout le monde ; 'ONLY ADMIN' = tous voient, seuls owner/admins/modos publient ; LEVEL = reserve aux membres d'un niveau minimum (min_user_level requis) ; BUYERS = reserve aux acheteurs d'une programmation (program_id requis, voir list_coaching_programs), les autres voient un cadenas." },
            min_user_level: { type: 'number', minimum: 1, description: 'Niveau minimum, pour access LEVEL' },
            program_id: { type: 'number', description: 'Id de la programmation, pour access BUYERS (list_coaching_programs)' },
            is_private: { type: 'boolean', description: "Ancien reglage : cache seulement la categorie aux visiteurs non connectes, sans limiter qui publie. Ignore si access est fourni." },
        },
        required: ['lab', 'category_id'],
        additionalProperties: false,
    },
    zodSchema: z.object({
        lab: z.string(),
        category_id: z.number().int().positive(),
        name: z.string().max(30).optional(),
        description: z.string().max(255).optional(),
        access: z.enum(['ALL', 'ONLY ADMIN', 'LEVEL', 'BUYERS']).optional(),
        min_user_level: z.number().int().min(1).nullable().optional(),
        program_id: z.number().int().positive().nullable().optional(),
        is_private: z.boolean().optional(),
    }),
    async handler(args: Record<string, unknown>) {
        const parsed = this.zodSchema.parse(args);
        const { lab, category_id, ...body } = parsed;
        try {
            const { data } = await http.put(`/mcp/labs/${encodeURIComponent(lab)}/categories/${category_id}`, body);
            return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
        } catch (err) {
            return { isError: true, content: [{ type: 'text' as const, text: formatApiError(err) }] };
        }
    },
};
