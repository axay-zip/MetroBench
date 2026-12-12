// Stops page scripts from calling another origin.
// Covers fetch, sendBeacon, XMLHttpRequest, WebSocket, and EventSource.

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

export function isLocalRequest(input: string, pageHref: string): boolean {
  try {
    const resolved = new URL(input, pageHref);
    if (resolved.protocol === 'blob:' || resolved.protocol === 'data:') return true;
    return resolved.origin === new URL(pageHref).origin;
  } catch {
    return false;
  }
}

function isSameOriginUrl(input: string): boolean {
  return isLocalRequest(input, window.location.href);
}

function bodySize(data: unknown): number {
  if (data == null) return 0;
  if (typeof data === 'string') return new TextEncoder().encode(data).length;
  if (data instanceof Blob) return data.size;
  if (data instanceof ArrayBuffer) return data.byteLength;
  if (ArrayBuffer.isView(data)) return data.byteLength;
  return 0;
}

function block(method: string, target: string, bytes = 0) {
  stats.blockedRequests += 1;
  stats.externalBytesAttempted += bytes;
  stats.lastBlockedTarget = target;
  stats.events.unshift({
    time: new Date().toLocaleTimeString(),
    method,
    target,
    action: 'blocked',
  });
  if (stats.events.length > 25) stats.events.pop();
  notify();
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
      block(method, urlStr, bodySize(init?.body));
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
        block('BEACON', urlStr, bodySize(data));
        return false;
      }
      return origBeacon(url, data);
    };
  }

  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (
    method: string,
    url: string | URL,
    async?: boolean,
    username?: string | null,
    password?: string | null
  ) {
    const urlStr = typeof url === 'string' ? url : url.href;
    (this as XMLHttpRequest & { __mbUrl?: string; __mbMethod?: string }).__mbUrl = urlStr;
    (this as XMLHttpRequest & { __mbMethod?: string }).__mbMethod = String(method || 'GET').toUpperCase();
    return origOpen.call(this, method, url, async ?? true, username, password);
  };

  const origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function (body?: Document | XMLHttpRequestBodyInit | null) {
    const xhr = this as XMLHttpRequest & { __mbUrl?: string; __mbMethod?: string };
    const urlStr = xhr.__mbUrl || '';
    if (urlStr && !isSameOriginUrl(urlStr)) {
      block(xhr.__mbMethod || 'GET', urlStr, bodySize(body));
      throw new Error(`MetroBench Air-Gap Policy blocked external XHR: ${urlStr}`);
    }
    return origSend.call(this, body);
  };

  const OrigWebSocket = window.WebSocket;
  function GuardedWebSocket(url: string | URL, protocols?: string | string[]) {
    const urlStr = typeof url === 'string' ? url : url.href;
    if (!isSameOriginUrl(urlStr)) {
      block('WS', urlStr);
      throw new Error(`MetroBench Air-Gap Policy blocked external WebSocket: ${urlStr}`);
    }
    return protocols === undefined ? new OrigWebSocket(url) : new OrigWebSocket(url, protocols);
  }
  GuardedWebSocket.prototype = OrigWebSocket.prototype;
  Object.defineProperties(GuardedWebSocket, {
    CONNECTING: { value: OrigWebSocket.CONNECTING },
    OPEN: { value: OrigWebSocket.OPEN },
    CLOSING: { value: OrigWebSocket.CLOSING },
    CLOSED: { value: OrigWebSocket.CLOSED },
  });
  window.WebSocket = GuardedWebSocket as unknown as typeof WebSocket;

  if (typeof window.EventSource === 'function') {
    const OrigEventSource = window.EventSource;
    function GuardedEventSource(url: string | URL, init?: EventSourceInit) {
      const urlStr = typeof url === 'string' ? url : url.href;
      if (!isSameOriginUrl(urlStr)) {
        block('SSE', urlStr);
        throw new Error(`MetroBench Air-Gap Policy blocked external EventSource: ${urlStr}`);
      }
      return new OrigEventSource(url, init);
    }
    GuardedEventSource.prototype = OrigEventSource.prototype;
    Object.defineProperties(GuardedEventSource, {
      CONNECTING: { value: OrigEventSource.CONNECTING },
      OPEN: { value: OrigEventSource.OPEN },
      CLOSED: { value: OrigEventSource.CLOSED },
    });
    window.EventSource = GuardedEventSource as unknown as typeof EventSource;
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
