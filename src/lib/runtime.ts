const STORAGE_API_KEY = 'klabs_api_base_url_override_v1';

export function isEmbeddedAndroidWebView(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const hasCapacitor = Boolean((window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());
  const isWebViewUA = /; wv\)|\bVersion\/\d+\.\d+\s+Chrome\/\d+/i.test(ua) && /Android/i.test(ua);
  const isFileOrigin = window.location.protocol === 'file:';
  return hasCapacitor || isWebViewUA || isFileOrigin;
}

export function isNativeAppShell(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (cap?.isNativePlatform?.()) return true;
  if (window.location.protocol === 'file:' || window.location.protocol === 'capacitor:') return true;
  return window.location.hostname === 'localhost' && /Android/i.test(navigator.userAgent || '');
}

export function getApiBaseUrl(): string {
  const envUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }
  try {
    const stored = localStorage.getItem(STORAGE_API_KEY)?.trim();
    if (stored && /^https?:\/\//i.test(stored)) {
      return stored.replace(/\/+$/, '');
    }
  } catch {
    // ignore storage access issues
  }
  return '';
}

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = getApiBaseUrl();
  if (!base) {
    return normalizedPath;
  }
  return `${base}${normalizedPath}`;
}

export function hasReachableApiOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  if (getApiBaseUrl()) return true;
  return window.location.protocol === 'http:' || window.location.protocol === 'https:'
    ? !(isNativeAppShell() && window.location.hostname === 'localhost')
    : false;
}
