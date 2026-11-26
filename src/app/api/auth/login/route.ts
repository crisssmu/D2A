import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { getBackendUrl } from '@/lib/api/backend';

/**
 * POST /api/auth/login
 *
 * Proxy server-side hacia el backend D2A:
 *  1. el backend autentica contra Supabase y devuelve rol + permisos;
 *  2. aqui se escribe la cookie de sesion SSR de Supabase en el dominio del
 *     frontend (los tokens nunca llegan al navegador);
 *  3. el navegador recibe solo el perfil y el rol.
 */
export async function POST(req: NextRequest) {
    let body: { email?: unknown; password?: unknown };

    try {
        body = await req.json();
    } catch {
        return NextResponse.json(
            {
                ok: false,
                error: { code: 'VALIDATION_FAILED', message: 'Cuerpo de la peticion invalido' },
            },
            { status: 400 },
        );
    }

    const email = String(body?.email ?? '').trim();
    const password = String(body?.password ?? '');

    if (!email || !password) {
        return NextResponse.json(
            {
                ok: false,
                error: { code: 'VALIDATION_FAILED', message: 'El email y la contrasena son obligatorios' },
            },
            { status: 400 },
        );
    }

    let backendResponse: Response;
    try {
        backendResponse = await fetch(`${getBackendUrl()}/api/v1/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
            cache: 'no-store',
        });
    } catch {
        return NextResponse.json(
            {
                ok: false,
                error: { code: 'BACKEND_UNAVAILABLE', message: 'No se pudo conectar con el servidor de autenticacion' },
            },
            { status: 502 },
        );
    }

    const payload = await backendResponse.json().catch(() => null);

    if (!backendResponse.ok || !payload?.data) {
        return NextResponse.json(
            payload ?? {
                ok: false,
                error: { code: 'INTERNAL_ERROR', message: 'Error al iniciar sesion' },
            },
            { status: backendResponse.status },
        );
    }

    const { access_token, refresh_token, user, profile, role, roleName, permissions } = payload.data;

    // Escribe la cookie de sesion SSR (httpOnly) en el dominio del frontend.
    const supabase = await createClient();
    const { error: sessionError } = await supabase.auth.setSession({
        access_token,
        refresh_token,
    });

    if (sessionError) {
        return NextResponse.json(
            {
                ok: false,
                error: { code: 'SESSION_FAILED', message: 'No se pudo establecer la sesion' },
            },
            { status: 500 },
        );
    }

    return NextResponse.json({
        ok: true,
        data: {
            user: {
                id: user.id,
                email: user.email ?? null,
                name: profile?.name ?? null,
                last_name: profile?.last_name ?? null,
            },
            role,
            roleName,
            permissions,
        },
    });
}
