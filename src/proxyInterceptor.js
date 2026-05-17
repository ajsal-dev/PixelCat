// This script intercepts outgoing network requests and rewrites them
// to use Discord's Proxy Path Mappings if running inside a Discord Activity.
// This is required because Discord's Content Security Policy blocks direct Firebase connections.

const isDiscordActivity = window.location.search.includes('frame_id') || document.referrer.includes('discord.com');

if (isDiscordActivity) {
  console.log("Discord Activity detected! Initializing Firebase Proxy Interceptor...");

  const DB_URL = 'https://pixelcat-ba8e8-default-rtdb.asia-southeast1.firebasedatabase.app';
  const STORE_URL = 'https://firestore.googleapis.com';

  // We explicitly tell WebSockets to fail for Firebase domains so it instantly falls back to Long Polling (XHR).
  // This is because WebSockets to dynamic Firebase subdomains (s-*.firebaseio.com) cannot be easily proxied via Discord's static path mapping.
  const OriginalWebSocket = window.WebSocket;
  window.WebSocket = function(url, protocols) {
    if (typeof url === 'string' && (url.includes('firebaseio.com') || url.includes('firebasedatabase.app'))) {
      console.log("Blocked Firebase WebSocket to force Long Polling fallback:", url);
      // Return a dummy object that immediately closes/fails, forcing Firebase to use XHR
      setTimeout(() => {
        if (this.onerror) this.onerror(new Error("Forced fallback"));
        if (this.onclose) this.onclose({ code: 1006, reason: "Fallback" });
      }, 10);
      return this;
    }
    return new OriginalWebSocket(url, protocols);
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
