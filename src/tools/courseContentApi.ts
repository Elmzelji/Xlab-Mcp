/**
 * Appels communs aux tools du contenu d'une formation (ensembles, chapitres,
 * ordre, video, ressources, police) : /mcp/labs/{lab}/classes/{class_id}/...
 */

import { http, formatApiError } from '../http.js';

type Method = 'get' | 'post' | 'put' | 'delete';

export function classPath(lab: string, classId: number, rest = ''): string {
    return `/mcp/labs/${encodeURIComponent(lab)}/classes/${classId}${rest}`;
}

export async function callCourseApi(method: Method, path: string, body?: Record<string, unknown>) {
    try {
        const { data } = method === 'get'
            ? await http.get(path)
            : method === 'delete'
                ? await http.delete(path, body ? { data: body } : undefined)
                : await http[method](path, body ?? {});
        return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    } catch (err) {
        return { isError: true, content: [{ type: 'text' as const, text: formatApiError(err) }] };
    }
}

/** Champs absents (undefined) retires : seuls les champs fournis changent. */
export function defined(body: Record<string, unknown>): Record<string, unknown> {
    return Object.fromEntries(Object.entries(body).filter(([, value]) => value !== undefined));
}

export const LAB_PROP = { type: 'string' } as const;
export const CLASS_PROP = { type: 'number', description: 'Id de la formation (list_classes)' } as const;
export const CHAPTER_PROP = { type: 'number', description: 'Id du chapitre (get_class_content)' } as const;
export const SECTION_PROP = { type: 'number', description: "Id de l'ensemble (get_class_content)" } as const;
