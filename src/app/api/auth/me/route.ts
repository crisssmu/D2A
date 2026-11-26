import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { permissionsForRole, resolveRole, roleName } from '@/lib/permissions';

/**
 * GET /api/auth/me
 *
 * Estado de la sesion actual, derivado server-side de la cookie SSR y del
 * perfil (`profile.role`). Sustituye a la antigua cookie `user` sin firmar.
 */
export async function GET() {
    const supabase = await createClient();

    const {
        data: { user },
        error,
    } = await supabase.auth.getUser();

    if (error || !user) {
        return NextResponse.json(
            {
                ok: false,
                error: { code: 'UNAUTHENTICATED', message: 'Se requiere autenticacion' },
            },
            { status: 401 },
        );
    }

    const { data: profile } = await supabase
        .from('profile')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

    const role = resolveRole(profile?.role);

    return NextResponse.json({
        ok: true,
        data: {
            user: {
                id: user.id,
                email: user.email ?? null,
                name: profile?.name ?? null,
                last_name: profile?.last_name ?? null,
            },
            profile: profile ?? null,
            role,
            roleName: roleName(role),
            permissions: permissionsForRole(role),
        },
    });
}
