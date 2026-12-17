export function registerAppServiceWorker(swPath: string, scope: string): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (import.meta.env.DEV) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register(swPath, { scope }).catch(() => {
      // Non-fatal in private browsing or restricted environments
    });
  });
}

export function resolveAsset(path: string): string {
  if (!path) return '';
  if (/^https?:\/\//.test(path) || path.startsWith('data:')) return path;
  const base = import.meta.env.BASE_URL || '/';
  const cleaned = path.replace(/^\/+/, '');
  return `${base}${cleaned}`;
}
