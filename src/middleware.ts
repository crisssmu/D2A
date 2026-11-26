import { createClient } from '@/utils/supabase/server';
import { NextResponse, type NextRequest } from 'next/server';
import {
    canAccessApiPath,
    canAccessPath,
    homePathForRole,
    isPublicPath,
    resolveRole,
    ROLE,
    type RoleId,
} from '@/lib/permissions';

/**
 * Middleware de sesion y permisos de D2A.
 *
 * La sesion vive en la cookie SSR de Supabase. Aqui se valida, se resuelve el
 * rol (`profile.role`) y se decide si la ruta solicitada es accesible.
 *
 * - Sin sesion  -> 302 a /singin (paginas) o 401 JSON (API)
 * - Con sesion  -> 302 a la home del rol si la ruta no esta permitida
 * - Con sesion  -> 403 JSON si a la API le falta el permiso
 */
export const middleware = async (request: NextRequest) => {
    const { pathname } = request.nextUrl;
    const isApi = pathname.startsWith('/api');

    let role: RoleId | null = null;

    try {
        const supabase = await createClient();

        const {
            data: { user },
            error: userError,
        } = await supabase.auth.getUser();

        if (!userError && user) {
            const { data: profile } = await supabase
                .from('profile')
                .select('role')
                .eq('id', user.id)
                .maybeSingle();

            role = resolveRole(profile?.role);
        }
    } catch (error) {
        console.error('[middleware] Error validando la sesion:', error);
        role = null;
    }

    if (role === null) {
        if (isPublicPath(pathname)) {
            return NextResponse.next();
        }
        if (isApi) {
            return NextResponse.json(
                {
                    ok: false,
                    error: { code: 'UNAUTHENTICATED', message: 'Se requiere autenticacion' },
                },
                { status: 401 },
            );
        }
        return NextResponse.redirect(
            new URL(`/singin?next=${encodeURIComponent(pathname)}`, request.url),
        );
    }

    if (pathname === '/singin') {
        return NextResponse.redirect(new URL(homePathForRole(role), request.url));
    }

    if (isApi) {
        if (!canAccessApiPath(role, pathname)) {
            return NextResponse.json(
                {
                    ok: false,
                    error: { code: 'FORBIDDEN', message: 'No tiene permisos para esta operacion' },
                },
                { status: 403 },
            );
        }
        return NextResponse.next();
    }

    if (pathname === '/') {
        if (role === ROLE.ADMIN) {
            return NextResponse.redirect(new URL('/admindashboard', request.url));
        }
        return NextResponse.next();
    }

    if (!canAccessPath(role, pathname)) {
        return NextResponse.redirect(new URL(homePathForRole(role), request.url));
    }

    return NextResponse.next();
};

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|pdf|woff|woff2)$).*)',
    ],
};
