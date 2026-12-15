/**
 * Clears all browser-side caches, IndexedDB databases, Web Storage, and Service Workers,
 * then performs a cache-busted reload so the app opens cleanly as on a first visit.
 */
export async function clearAppCacheAndReload(): Promise<void> {
  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((key) => window.caches.delete(key)));
    }
  } catch (err) {
    console.warn('Failed to clear Cache Storage:', err);
  }

  try {
    if (typeof indexedDB !== 'undefined' && typeof indexedDB.databases === 'function') {
      const dbs = await indexedDB.databases();
      await Promise.all(
        dbs.map((db) => {
          if (!db.name) return Promise.resolve();
          return new Promise<void>((resolve) => {
            const timeout = setTimeout(resolve, 600);
            try {
              const req = indexedDB.deleteDatabase(db.name!);
              req.onsuccess = () => {
                clearTimeout(timeout);
                resolve();
              };
              req.onerror = () => {
                clearTimeout(timeout);
                resolve();
              };
              req.onblocked = () => {
                clearTimeout(timeout);
                resolve();
              };
            } catch {
              clearTimeout(timeout);
              resolve();
            }
          });
        }),
      );
    }
  } catch (err) {
    console.warn('Failed to clear IndexedDB:', err);
  }

  try {
    localStorage.clear();
  } catch {
    // Ignore storage access errors in restricted contexts
  }

  try {
    sessionStorage.clear();
  } catch {
    // Ignore storage access errors in restricted contexts
  }

  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister()));
    }
  } catch (err) {
    console.warn('Failed to unregister service workers:', err);
  }

  const url = new URL(window.location.href);
  url.searchParams.set('fresh', String(Date.now()));
  window.location.replace(url.toString());
}

/**
 * Cleans up the temporary `?fresh=...` cache-buster query param after reload
 * so the address bar stays clean.
 */
export function stripFreshParamFromUrl(): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (url.searchParams.has('fresh')) {
    url.searchParams.delete('fresh');
    window.history.replaceState(null, '', url.toString());
  }
}
