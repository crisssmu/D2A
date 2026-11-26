"use client";

import Link from "next/link";
import { useUser } from "@/context/UserContext";
import { useAuthStore } from "@/lib/store/auth";
import { canAccessPath } from "@/lib/permissions";
import {
  BottleWine,
  FileText,
  PanelRight,
  PanelRightClose,
  Truck,
  User,
} from "lucide-react";
import { Label } from "./ui/label";
import { useState } from "react";

const SIDEBAR_LINKS = [
  { href: "/users/read", label: "Clientes", Icon: User },
  { href: "/providers/read", label: "Proveedores", Icon: Truck },
  { href: "/products/read", label: "Productos", Icon: BottleWine },
  { href: "/invoices/purchase/register", label: "Facturas de compra", Icon: FileText },
];

export function SideBar() {
  const { user } = useUser();
  const { role } = useAuthStore();
  const [openSideBar, setOpenSideBar] = useState(true);

  if (!user) {
    return (
      <></>
    );
  }

  // Solo se muestran los enlaces que el rol puede abrir (misma regla que el middleware).
  const links = role
    ? SIDEBAR_LINKS.filter((link) => canAccessPath(role, link.href))
    : [];

  if (links.length === 0) {
    return <></>;
  }

  return (
    <div
      className={`flex flex-col h-full border-r p-2 bg-white gap-3 ${
        openSideBar ? "w-full" : "w-15"
      }`}
      style={{ minHeight: "90vh" }}
    >
      {/* top */}
      <div
        className={`flex items-center gap-3 flex-col`}
      >
        {openSideBar ? (
          <PanelRightClose
            onClick={() => setOpenSideBar(false)}
            className="hover:cursor-pointer ease-in-out items-center justify-center text-red-600 "
          />
        ) : (
          <PanelRight
            onClick={() => setOpenSideBar(true)}
            className="hover:cursor-pointer ease-in-out  items-center justify-center text-red-600 "
          />
        )}
      </div>
      {/* body */}
      <div
        className={`flex flex-col gap-3 align-baseline ${
          openSideBar ? "items-start" : ""
        }`}
      >
        {links.map(({ href, label, Icon }) => (
          <div key={href} className="justify-center items-center flex">
            <Link href={href} className="flex">
              <Icon
                size={30}
                className="hover:cursor-pointer ease-in-out hover:text-red-600 "
              />
              <Label
                hidden={!openSideBar}
                className="hover:cursor-pointer ease-in-out  hover:text-red-600"
              >
                {label}
              </Label>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
