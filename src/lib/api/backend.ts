import { createClient } from '@/utils/supabase/server';

const DEFAULT_BACKEND_URL = 'http://localhost:3001';

export const getBackendUrl = (): string =>
    process.env.BACKEND_URL || DEFAULT_BACKEND_URL;

/**
 * Cliente server-side del backend D2A.
 *
 * La sesion vive en las cookies SSR de Supabase: se lee el access token y se
 * envia en `Authorization: Bearer` para que el backend valide la sesion y
 * aplique los permisos del rol. Solo debe usarse en Route Handlers / Server
 * Components (nunca en codigo que llegue al navegador).
 */
export const backendFetch = async (
    path: string,
    init: RequestInit = {},
): Promise<Response> => {
    const supabase = await createClient();
    const { data } = await supabase.auth.getSession();
    const accessToken = data.session?.access_token;

    const headers = new Headers(init.headers);
    if (!headers.has('Content-Type') && init.body) {
        headers.set('Content-Type', 'application/json');
    }
    if (accessToken) {
        headers.set('Authorization', `Bearer ${accessToken}`);
    }

    return fetch(`${getBackendUrl()}/api/v1${path}`, {
        ...init,
        headers,
        cache: 'no-store',
    });
};
