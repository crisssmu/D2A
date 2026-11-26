"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import UserDropMenu from "./(profilecomponents)/UserDropMenu";
import { useAuthStore } from "@/lib/store/auth";
import { useUser } from "@/context/UserContext";
import { getNavItems, NavItem } from "@/lib/constants/nav-items";
import { useRouter } from "next/navigation";
import { Loader } from "./laoder/loader";
import { Button } from "./ui/button";
import { usePathname } from "next/navigation";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "./ui/navigation-menu";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const firstPath = pathname.split("/")[1];

  const { status, role, setSession, clearSession } = useAuthStore();
  const { user, setUser } = useUser();
  const [navItems, setNavItems] = useState<NavItem[]>([]);
  const [isResolving, setIsResolving] = useState(true);

  const isLogged = status === "authenticated";

  /**
   * El estado de la sesion se resuelve en el servidor (`/api/auth/me`), que
   * lee la cookie SSR de Supabase y el rol (`profile.role`).
   * Si el perfil falla NO se cierra la sesion: solo se marca como anonima.
   */
  useEffect(() => {
    let cancelled = false;

    const resolveSession = async () => {
      try {
        const response = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
        });
        const payload = await response.json().catch(() => null);

        if (cancelled) return;

        if (response.ok && payload?.ok) {
          const {
            user: sessionUser,
            role: sessionRole,
            roleName,
            permissions,
          } = payload.data;
          setSession({
            user: sessionUser,
            role: sessionRole,
            roleName,
            permissions,
          });
          setUser(true);
        } else {
          clearSession();
          setUser(false);
        }
      } catch {
        if (!cancelled) {
          clearSession();
          setUser(false);
        }
      } finally {
        if (!cancelled) setIsResolving(false);
      }
    };

    resolveSession();

    return () => {
      cancelled = true;
    };
  }, [setSession, clearSession, setUser]);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // la sesion local se limpia igual
    }
    clearSession();
    setUser(false);
    router.push("/");
    router.refresh();
  };

  useEffect(() => {
    setNavItems(getNavItems(firstPath, role));
  }, [firstPath, role]);

  if (isResolving)
    return (
      <div className="w-full h-full mx-auto p-4 items-center justify-center flex">
        <Loader />
      </div>
    );

  return (
    <header className="flex flex-row justify-between p-2 border-b items-center">
      <Link href="/">
        <Image src="/logo_trans.svg" alt="Logo" width={50} height={50} />
      </Link>

      {isLogged && (
        <div className="flex w-full justify-between items-center">
          <div className="flex-1 flex justify-center">
            <nav>
              <NavigationMenu>
                <NavigationMenuList>
                  {navItems.map((item) => (
                    <NavigationMenuItem key={item.title}>
                      {item.links.map((link) => (
                        <NavigationMenuLink key={link.name} href={link.href}>
                          {link.name}
                        </NavigationMenuLink>
                      ))}
                    </NavigationMenuItem>
                  ))}
                </NavigationMenuList>
              </NavigationMenu>
            </nav>
          </div>
          <UserDropMenu user={user} logOut={handleLogout} />
        </div>
      )}
      {!isLogged && (
        <Button onClick={() => router.push("/singin")}> Iniciar sesion </Button>
      )}
    </header>
  );
}
