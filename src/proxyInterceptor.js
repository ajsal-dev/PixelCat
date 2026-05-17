// This script intercepts outgoing network requests and rewrites them
// to use Discord's Proxy Path Mappings if running inside a Discord Activity.
// This is required because Discord's Content Security Policy blocks direct Firebase connections.

// Check if we are in Discord Activity robustly
if (window.location.search.includes('frame_id')) {
  sessionStorage.setItem('isDiscordActivity', 'true');
}
const isDiscordActivity = sessionStorage.getItem('isDiscordActivity') === 'true';

if (isDiscordActivity) {
  console.log("Discord Activity detected! Initializing Firebase Proxy Interceptor...");

  const DB_URL = 'https://pixelcat-ba8e8-default-rtdb.asia-southeast1.firebasedatabase.app';
  const STORE_URL = 'https://firestore.googleapis.com';

  // We intercept WebSockets and explicitly route them through the Discord Proxy.
  // This allows Firebase Realtime Database to natively connect without being blocked by CSP
  // and without suffering from HTTP Long-Polling buffer hangs through the proxy!
  const OriginalWebSocket = window.WebSocket;
  window.WebSocket = function(url, protocols) {
    if (typeof url === 'string' && (url.includes('firebaseio.com') || url.includes('firebasedatabase.app'))) {
      const pathMatch = url.match(/(?:\.app|\.com)(\/.*)/);
      const path = pathMatch ? pathMatch[1] : '/';
      const proxyUrl = `wss://${window.location.host}/.proxy/db${path}`;
      console.log("Proxying Firebase WebSocket to:", proxyUrl);
      if (protocols !== undefined) {
        return new OriginalWebSocket(proxyUrl, protocols);
      }
      return new OriginalWebSocket(proxyUrl);
    }
    if (protocols !== undefined) {
      return new OriginalWebSocket(url, protocols);
    }
    return new OriginalWebSocket(url);
  };

  // Intercept Fetch API
  const originalFetch = window.fetch;
  window.fetch = async (...args) => {
    let url = args[0];
    if (typeof url === 'string') {
      if (url.includes('firebasedatabase.app') || url.includes('firebaseio.com')) {
        const pathMatch = url.match(/(?:\.app|\.com)(\/.*)/);
        const path = pathMatch ? pathMatch[1] : '/';
        args[0] = '/.proxy/db' + path;
      } else if (url.includes(STORE_URL)) {
        args[0] = url.replace(STORE_URL, '/.proxy/store');
      }
    } else if (url instanceof Request) {
      if (url.url.includes('firebasedatabase.app') || url.url.includes('firebaseio.com')) {
        const pathMatch = url.url.match(/(?:\.app|\.com)(\/.*)/);
        const path = pathMatch ? pathMatch[1] : '/';
        args[0] = new Request('/.proxy/db' + path, url);
      } else if (url.url.includes(STORE_URL)) {
        args[0] = new Request(url.url.replace(STORE_URL, '/.proxy/store'), url);
      }
    }
    return originalFetch(...args);
  };

  // Intercept XMLHttpRequest
  const originalOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method, url, ...rest) {
    if (typeof url === 'string') {
      if (url.includes('firebasedatabase.app') || url.includes('firebaseio.com')) {
        const pathMatch = url.match(/(?:\.app|\.com)(\/.*)/);
        const path = pathMatch ? pathMatch[1] : '/';
        url = '/.proxy/db' + path;
      } else if (url.includes(STORE_URL)) {
        url = url.replace(STORE_URL, '/.proxy/store');
      }
    }
    return originalOpen.call(this, method, url, ...rest);
  };
}
