'use client'

import { useAuthStore } from "@/lib/store/auth";
import { Loader } from "lucide-react";
import { useEffect, useState } from "react";

export default function AdminDashboard() {
    const { status, user, setSession, clearSession } = useAuthStore();
    const [isResolving, setIsResolving] = useState(true);

    /**
     * La sesion se resuelve server-side en /api/auth/me (cookie SSR + profile.role).
     */
    useEffect(() => {
        let cancelled = false;

        const resolveSession = async () => {
            try {
                const res = await fetch("/api/auth/me", {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    credentials: "include",
                });
                const data = await res.json().catch(() => null);

                if (cancelled) return;

                if (res.ok && data?.ok) {
                    const { user: sessionUser, role, roleName, permissions } = data.data;
                    setSession({ user: sessionUser, role, roleName, permissions });
                } else {
                    clearSession();
                }
            } catch {
                if (!cancelled) clearSession();
            } finally {
                if (!cancelled) setIsResolving(false);
            }
        };

        resolveSession();

        return () => {
            cancelled = true;
        };
    }, [setSession, clearSession]);

    if (isResolving || status === 'unknown')
    return(
        <div className="w-full h-full mx-auto p-4 items-center justify-center flex">
            <Loader />
        </div>
    )

    const displayName = user?.name
        ? `${user.name}${user.last_name ? ` ${user.last_name}` : ''}`
        : user?.email ?? "Usuario";

    return (
        <div>
            <h1>
                Hola, {displayName}
            </h1>
        </div>
    )
}
