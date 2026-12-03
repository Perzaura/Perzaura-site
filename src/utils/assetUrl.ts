export function getAppBasePath(): string {
  const raw = String((import.meta as any).env?.BASE_URL || '/').trim();
  if (!raw || raw === './') return '/';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

export function withBasePath(routePath: string): string {
  const base = getAppBasePath();
  const cleanRoute = routePath.replace(/^\/+/, '');
  return cleanRoute ? `${base}${cleanRoute}` : base;
}

export function stripBasePath(pathname: string): string {
  const base = getAppBasePath();
  const current = pathname || '/';
  if (base !== '/' && current.startsWith(base)) {
    const rest = current.slice(base.length);
    return `/${rest.replace(/^\/+/, '')}`;
  }
  const baseNoTrailing = base.length > 1 ? base.slice(0, -1) : base;
  if (baseNoTrailing !== '/' && current === baseNoTrailing) {
    return '/';
  }
  return current.startsWith('/') ? current : `/${current}`;
}

export function resolveAssetUrl(pathOrUrl?: string | null): string {
  const val = (pathOrUrl || '').trim();
  if (!val) return '';
  if (/^(https?:|data:|blob:|mailto:|tel:)/i.test(val)) {
    return val;
  }
  const base = getAppBasePath();
  if (base !== '/' && val.startsWith(base)) {
    return val;
  }
  if (val.startsWith('/')) {
    return `${base}${val.slice(1)}`;
  }
  return `${base}${val}`;
}
