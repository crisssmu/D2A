"use client";

import { Loader } from '@/components/laoder/loader';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthStore } from '@/lib/store/auth';
import { useGlobalStore } from '@/lib/store/global';
import { homePathForRole, type RoleId } from '@/lib/permissions';
import { LoginFormData } from '@/types/formdata';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function LoginPage() {
    const router = useRouter();
    const [loginFormData, setLoginFormData] = useState<LoginFormData>({ email: '', password: '' });
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const { loader, setLoader } = useGlobalStore();
    const { setSession } = useAuthStore();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setLoginFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (loader) return;

        setErrorMessage(null);
        setLoader(true);

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(loginFormData),
            });

            const payload = await response.json().catch(() => null);

            if (!response.ok || !payload?.ok) {
                setErrorMessage(payload?.error?.message ?? 'No se pudo iniciar sesion');
                return;
            }

            const { user, role, roleName, permissions } = payload.data;
            setSession({ user, role, roleName, permissions });

            router.push(homePathForRole(role as RoleId));
            router.refresh();
        } catch {
            setErrorMessage('No se pudo conectar con el servidor. Intenta de nuevo.');
        } finally {
            setLoader(false);
        }
    };

    if (loader) {
        return (
            <div className='w-full h-full mx-auto p-4 items-center justify-center flex'>
                <Loader />
            </div>
        );
    }

    return (
        <div className='w-full h-full mx-auto p-4 items-center justify-center flex'>
            <Card className='w-full max-w-md ml-2.5'>
                <CardHeader>
                    <CardTitle>Inicio de sesion</CardTitle>
                    <CardDescription>Ingresa tu email y contraseña para entrar.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit}>
                        <div className='flex flex-col gap-6'>
                            <div className='grid gap-2'>
                                <Label className='mr-2' htmlFor="email">Email:</Label>
                                <Input
                                    className='w-full'
                                    id="email"
                                    name="email"
                                    type="email"
                                    required
                                    value={loginFormData?.email}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className='grid gap-2'>
                                <Label htmlFor="password">Contraseña:</Label>
                                <Input
                                    id="password"
                                    name="password"
                                    type="password"
                                    required
                                    value={loginFormData?.password}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                        {errorMessage && (
                            <p role="alert" className='pt-4 text-sm text-red-600'>
                                {errorMessage}
                            </p>
                        )}
                        <div className='flex flex-col gap-3 pt-6'>
                            <Button
                                variant={"normal"}
                                className=""
                                type="submit"
                            >
                                Iniciar sesion
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
