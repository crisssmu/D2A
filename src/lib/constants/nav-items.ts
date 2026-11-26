import { ROLE, type RoleId } from '@/lib/permissions';

export type NavLink = {
  name: string;
  href: string;
};

export type NavItem = {
  title: string;
  links: NavLink[];
};

/**
 * Menu por rol.
 *
 * El menu refleja los permisos del rol: cada enlace debe existir en
 * `ROLE_ROUTE_PREFIXES` (src/lib/permissions.ts) o el middleware lo bloquea.
 * Cuando se agreguen paginas propias de CAJERO / BODEGUERO / LECTOR, sus
 * secciones se registran aqui.
 */
export const getNavItems = (path: string, role: RoleId | null): NavItem[] => {
  if (role === ROLE.ADMIN) return navItemsAdmin(path);
  return navItemsBase(path);
};

const navItemsBase = (path: string): NavItem[] => {
  switch (path) {
    default:
      return [
        {
          title: "Inicio",
          links: [{ name: "Ir al inicio", href: "/" }],
        },
      ];
  }
};

const navItemsAdmin = (path: string): NavItem[] => {
  switch (path) {
    case "users":
      return [
        {
          title: "Usuarios",
          links: [
            { name: "Registrar usuarios", href: "/users/register" },
          ],
        },
      ];
    case "providers":
      return [
        {
          title: "Codigo de empresas",
          links: [
            { name: "Codigo de empresas", href: "/code/read" },
          ],
        },
      ];
    case "code":
      return [
        {
          title: "Proveedor",
          links: [
            { name: "Proveedor", href: "/providers/read" },
          ],
        },
      ];
    case "products":
      return [
        {
          title: "",
          links: [
            { name: "Crear producto", href: "/products/register" },
          ],
        },
    ];
    case "invoices":
      return [
        {
          title: "Listar facturas de compra",
          links: [
            { name: "Listar facturas de compra", href: "/invoices/purchase/read" },
          ],
        },
    ]
    default:
      return [
        {
          title: "Inicio",
          links: [{ name: "Ir al inicio", href: "/" }],
        },
      ];
  }
};
