import { z } from 'zod';
import { http, formatApiError } from '../http.js';

export const getTranscriptionUsageTool = {
    name: 'get_transcription_usage',
    description: "Transcription des videos du Lab (lecture seule) : interrupteur actif ou non, minutes restantes et utilisees, pourcentage utilise, minutes offertes, videos transcrites / en cours / en attente de solde / en echec, videos deja en ligne pas encore transcrites (et minutes necessaires), formations transcrites ou non, packs achetes. L'achat d'un pack et la confirmation des videos deja en ligne se font dans l'app (Parametres > Classe > Transcription des videos).",
    inputSchema: {
        type: 'object' as const,
        properties: { lab: { type: 'string' } },
        required: ['lab'],
        additionalProperties: false,
    },
    zodSchema: z.object({ lab: z.string() }),
    async handler(args: Record<string, unknown>) {
        const parsed = this.zodSchema.parse(args);
        try {
            const { data } = await http.get(`/mcp/labs/${encodeURIComponent(parsed.lab)}/transcription-usage`);
            return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
        } catch (err) {
            return { isError: true, content: [{ type: 'text' as const, text: formatApiError(err) }] };
        }
    },
};
