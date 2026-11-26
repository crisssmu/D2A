import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

/**
 * POST /api/auth/logout
 *
 * Cierra la sesion y elimina SIEMPRE la cookie SSR de Supabase.
 *
 * `supabase.auth.signOut()` solo emite la cookie de borrado cuando encuentra
 * una sesion en el almacen: si la cookie existe pero el token ya no se puede
 * validar (expirado + refresh invalido), `_signOut` aborta y la cookie
 * sobrevive. Por eso se borra explicitamente cualquier cookie `sb-<ref>-*`.
 *
 * Es idempotente: sin sesion responde 200 igual.
 */
export async function POST() {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();

    const cookieStore = await cookies();
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const projectRef = supabaseUrl ? new URL(supabaseUrl).hostname.split('.')[0] : null;
    const prefix = projectRef ? `sb-${projectRef}-` : null;

    // Cuando la sesion si se pudo cerrar, la libreria tambien emite su propia
    // cookie de borrado: el `Set-Cookie` duplicado es inocuo (mismo nombre,
    // mismo Max-Age=0) y esta pasada garantiza el borrado en cualquier caso.
    const cleared: string[] = [];
    if (prefix) {
        for (const cookie of cookieStore.getAll()) {
            if (cookie.name.startsWith(prefix)) {
                cookieStore.set(cookie.name, '', { maxAge: 0, path: '/' });
                cleared.push(cookie.name);
            }
        }
    }

    return NextResponse.json({
        ok: true,
        data: {
            message: 'Sesion finalizada',
            // false cuando Supabase no pudo revocar el refresh token
            // (p. ej. sesion expirada). La cookie local igualmente se elimino.
            revoked: !error,
            clearedCookies: cleared,
        },
    });
}
