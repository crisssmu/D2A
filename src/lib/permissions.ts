/**
 * Catalogo de roles y permisos del frontend D2A.
 *
 * Espejo de `D2A-backend/src/utils/constants/rolesConstant.ts`.
 * Fuente de verdad: columna `profile.role` de la tabla `profile`.
 *   1 = BODEGUERO, 2 = CAJERO, 3 = ADMIN, 4 = LECTOR
 *
 * Este archivo es el unico punto de edicion del RBAC del frontend:
 * el middleware de Next, el menu de navegacion y el sidebar lo consultan.
 */

export const ROLE = {
    BODEGUERO: 1,
    CAJERO: 2,
    ADMIN: 3,
    LECTOR: 4,
} as const;

export type RoleId = (typeof ROLE)[keyof typeof ROLE];

export const ROLE_NAME: Record<RoleId, string> = {
    [ROLE.BODEGUERO]: 'BODEGUERO',
    [ROLE.CAJERO]: 'CAJERO',
    [ROLE.ADMIN]: 'ADMIN',
    [ROLE.LECTOR]: 'LECTOR',
};

export const PERMISSION = {
    PROFILES_READ: 'profiles:read',
    PROFILES_WRITE: 'profiles:write',
    PROFILES_DELETE: 'profiles:delete',
    PRODUCTS_READ: 'products:read',
    PRODUCTS_WRITE: 'products:write',
    EMPLOYEES_READ: 'employees:read',
    EMPLOYEES_WRITE: 'employees:write',
    MOVEMENTS_READ: 'movements:read',
    MOVEMENTS_WRITE: 'movements:write',
    PURCHASES_READ: 'purchases:read',
    PURCHASES_WRITE: 'purchases:write',
    STOCK_READ: 'stock:read',
    STOCK_WRITE: 'stock:write',
    VOUCHERS_READ: 'vouchers:read',
    VOUCHERS_WRITE: 'vouchers:write',
    CACHE_MANAGE: 'cache:manage',
} as const;

export type Permission = (typeof PERMISSION)[keyof typeof PERMISSION];

export const ROLE_PERMISSIONS: Record<RoleId, readonly Permission[]> = {
    [ROLE.ADMIN]: [
        PERMISSION.PROFILES_READ,
        PERMISSION.PROFILES_WRITE,
        PERMISSION.PROFILES_DELETE,
        PERMISSION.PRODUCTS_READ,
        PERMISSION.PRODUCTS_WRITE,
        PERMISSION.EMPLOYEES_READ,
        PERMISSION.EMPLOYEES_WRITE,
        PERMISSION.MOVEMENTS_READ,
        PERMISSION.MOVEMENTS_WRITE,
        PERMISSION.PURCHASES_READ,
        PERMISSION.PURCHASES_WRITE,
        PERMISSION.STOCK_READ,
        PERMISSION.STOCK_WRITE,
        PERMISSION.VOUCHERS_READ,
        PERMISSION.VOUCHERS_WRITE,
        PERMISSION.CACHE_MANAGE,
    ],
    [ROLE.CAJERO]: [
        PERMISSION.PROFILES_READ,
        PERMISSION.PRODUCTS_READ,
        PERMISSION.EMPLOYEES_READ,
        PERMISSION.MOVEMENTS_READ,
        PERMISSION.MOVEMENTS_WRITE,
        PERMISSION.PURCHASES_READ,
        PERMISSION.PURCHASES_WRITE,
        PERMISSION.VOUCHERS_READ,
        PERMISSION.VOUCHERS_WRITE,
    ],
    [ROLE.BODEGUERO]: [
        PERMISSION.PRODUCTS_READ,
        PERMISSION.PRODUCTS_WRITE,
        PERMISSION.EMPLOYEES_READ,
        PERMISSION.MOVEMENTS_READ,
        PERMISSION.MOVEMENTS_WRITE,
        PERMISSION.STOCK_READ,
        PERMISSION.STOCK_WRITE,
    ],
    [ROLE.LECTOR]: [
        PERMISSION.PRODUCTS_READ,
        PERMISSION.MOVEMENTS_READ,
        PERMISSION.PURCHASES_READ,
        PERMISSION.STOCK_READ,
    ],
};

export const isValidRole = (value: unknown): value is RoleId =>
    typeof value === 'number' && (Object.values(ROLE) as number[]).includes(value);

/**
 * Un rol desconocido degrada a LECTOR (fail-closed: solo lectura).
 */
export const resolveRole = (rawRole: unknown): RoleId => {
    if (isValidRole(rawRole)) {
        return rawRole;
    }
    console.warn(`[auth] Rol no catalogado (${String(rawRole)}): se aplica LECTOR por defecto`);
    return ROLE.LECTOR;
};

export const roleName = (role: RoleId): string => ROLE_NAME[role];

export const permissionsForRole = (role: RoleId): Permission[] => [
    ...ROLE_PERMISSIONS[role],
];

export const hasPermission = (role: RoleId, permission: Permission): boolean =>
    ROLE_PERMISSIONS[role].includes(permission);

/* -------------------------------------------------------------------------- */
/* Control de acceso por ruta (middleware de Next)                            */
/* -------------------------------------------------------------------------- */

/** Paginas publicas: accesibles con o sin sesion. */
export const PUBLIC_PATHS: readonly string[] = ['/', '/singin'];

/** Prefijos publicos (endpoints de autenticacion). */
export const PUBLIC_PATH_PREFIXES: readonly string[] = ['/api/auth'];

/**
 * Prefijos de ruta de la aplicacion permitidos por rol.
 * Los roles sin paginas propias (CAJERO, BODEGUERO, LECTOR) solo acceden a `/`.
 */
export const ROLE_ROUTE_PREFIXES: Record<RoleId, readonly string[]> = {
    [ROLE.ADMIN]: [
        '/admindashboard',
        '/users',
        '/providers',
        '/products',
        '/code',
        '/invoices',
        // Herramienta administrativa destructiva: solo ADMIN.
        '/delete',
    ],
    [ROLE.CAJERO]: [],
    [ROLE.BODEGUERO]: [],
    [ROLE.LECTOR]: [],
};

/**
 * Endpoints de la API del frontend restringidos por rol.
 * Los endpoints no listados solo exigen sesion valida.
 */
export const API_ROUTE_ROLES: readonly { prefix: string; roles: readonly RoleId[] }[] = [
    { prefix: '/api/save-user', roles: [ROLE.ADMIN] },
    { prefix: '/api/provider', roles: [ROLE.ADMIN] },
    { prefix: '/api/providers', roles: [ROLE.ADMIN] },
    { prefix: '/api/products', roles: [ROLE.ADMIN] },
    { prefix: '/api/codeCompany', roles: [ROLE.ADMIN] },
];

export const isPublicPath = (pathname: string): boolean =>
    PUBLIC_PATHS.includes(pathname) ||
    PUBLIC_PATH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

const matchesPrefix = (pathname: string, prefix: string): boolean =>
    pathname === prefix || pathname.startsWith(`${prefix}/`);

export const canAccessPath = (role: RoleId, pathname: string): boolean => {
    if (isPublicPath(pathname)) {
        return true;
    }
    return ROLE_ROUTE_PREFIXES[role].some((prefix) => matchesPrefix(pathname, prefix));
};

export const canAccessApiPath = (role: RoleId, pathname: string): boolean => {
    const rule = API_ROUTE_ROLES.find((item) => matchesPrefix(pathname, item.prefix));
    if (!rule) {
        // Endpoint no clasificado: basta con una sesion valida.
        return true;
    }
    return rule.roles.includes(role);
};

/** Destino tras iniciar sesion o al perder el acceso a una ruta. */
export const homePathForRole = (role: RoleId): string =>
    role === ROLE.ADMIN ? '/admindashboard' : '/';
