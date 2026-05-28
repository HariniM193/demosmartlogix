// Maps a backend role string to the first dashboard the user should land on
// and to the set of routes they are allowed to visit.
export const ROLE_HOME: Record<string, string> = {
  ADMIN:             '/logistics',
  LOGISTICS_MANAGER: '/logistics',
  DISPATCHER:        '/dispatcher',
  DRIVER:            '/driver',
  FINANCE_OFFICER:   '/finance',
  FINANCE:           '/finance',
  CARRIER_MANAGER:   '/carrier',
  CARRIER_OPS:       '/carrier',
  MERCHANT:          '/merchant',
  CUSTOMER:          '/customer',
  VIEWER:            '/welcome',
}

// null means "all routes"
export const ROLE_ALLOWED: Record<string, string[] | null> = {
  ADMIN:             null,
  LOGISTICS_MANAGER: ['/logistics', '/reporting', '/merchant'],
  DISPATCHER:        ['/dispatcher'],
  DRIVER:            ['/driver'],
  FINANCE_OFFICER:   ['/finance', '/carrier'],
  FINANCE:           ['/finance', '/carrier'],
  CARRIER_MANAGER:   ['/carrier'],
  CARRIER_OPS:       ['/carrier'],
  MERCHANT:          ['/merchant'],
  CUSTOMER:          ['/customer'],
  VIEWER:            ['/welcome'],
}

export function homeRouteForRole(role: string | undefined): string {
  return ROLE_HOME[role?.toUpperCase() ?? ''] ?? '/logistics'
}

export function allowedRoutesForRole(role: string | undefined): string[] | null {
  return ROLE_ALLOWED[role?.toUpperCase() ?? ''] ?? null   // null = all
}
