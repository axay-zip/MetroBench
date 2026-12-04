export interface NetworkGuardStats {
  installed: boolean;
  blockedRequests: number;
  sameOriginAssetRequests: number;
  externalBytesAttempted: number;
  lastBlockedTarget: string | null;
  events: Array<{ time: string; method: string; target: string; action: 'blocked' | 'allowed-local' }>;
}

const stats: NetworkGuardStats = {
  installed: false,
  blockedRequests: 0,
  sameOriginAssetRequests: 0,
  externalBytesAttempted: 0,
  lastBlockedTarget: null,
  events: [],
};

const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

export function subscribeNetworkGuard(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getNetworkGuardStats(): NetworkGuardStats {
  return { ...stats, events: [...stats.events] };
}

function isSameOriginUrl(input: string): boolean {
  try {
    const resolved = new URL(input, window.location.href);
    if (resolved.protocol === 'blob:' || resolved.protocol === 'data:') return true;
    return resolved.origin === window.location.origin;
  } catch {
    return false;
  }
}

export function installNetworkGuard(): void {
  if (typeof window === 'undefined' || stats.installed) return;
  stats.installed = true;

  const origFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const method = (init?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();
    const now = new Date().toLocaleTimeString();

    if (!isSameOriginUrl(urlStr)) {
      stats.blockedRequests += 1;
      stats.lastBlockedTarget = urlStr;
      stats.events.unshift({ time: now, method, target: urlStr, action: 'blocked' });
      if (stats.events.length > 25) stats.events.pop();
      notify();
      throw new Error(`MetroBench Air-Gap Policy blocked external fetch: ${urlStr}`);
    }

    stats.sameOriginAssetRequests += 1;
    stats.events.unshift({ time: now, method, target: urlStr, action: 'allowed-local' });
    if (stats.events.length > 25) stats.events.pop();
    notify();
    return origFetch(input, init);
  };

  if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    const origBeacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = (url: string | URL, data?: BodyInit | null): boolean => {
      const urlStr = typeof url === 'string' ? url : url.href;
      if (!isSameOriginUrl(urlStr)) {
        stats.blockedRequests += 1;
        stats.lastBlockedTarget = urlStr;
        stats.events.unshift({
          time: new Date().toLocaleTimeString(),
          method: 'BEACON',
          target: urlStr,
          action: 'blocked',
        });
        notify();
        return false;
      }
      return origBeacon(url, data);
    };
  }
}

export interface BrowserCryptoCapabilities {
  isSecureContext: boolean;
  hasCsprng: boolean;
  hasSubtleCrypto: boolean;
  serviceWorkerSupported: boolean;
  serviceWorkerActive: boolean;
}

export async function getBrowserCryptoCapabilities(): Promise<BrowserCryptoCapabilities> {
  const swSupported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
  let swActive = false;
  if (swSupported) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      swActive = Boolean(reg?.active);
    } catch {
      swActive = false;
    }
  }
  return {
    isSecureContext: typeof window !== 'undefined' ? window.isSecureContext : false,
    hasCsprng: typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function',
    hasSubtleCrypto: typeof crypto !== 'undefined' && typeof crypto.subtle !== 'undefined',
    serviceWorkerSupported: swSupported,
    serviceWorkerActive: swActive,
  };
}
