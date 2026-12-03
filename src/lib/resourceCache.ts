const RESOURCE_CACHE_NAME = 'ayc-songbook-resources-v1';
const CACHE_KEY_PREFIX = '/__cached-resource__/';

// In-memory map of storage_path -> object URL (blob:...) for the current session
// so repeated opens don't re-create blob URLs or re-read Cache Storage.
const activeBlobUrls = new Map<string, string>();
const inflightRequests = new Map<string, Promise<string>>();

function getCacheKey(storagePath: string): string {
  return new URL(
    `${CACHE_KEY_PREFIX}${encodeURIComponent(storagePath)}`,
    window.location.origin
  ).toString();
}

function isCacheStorageSupported(): boolean {
  return typeof window !== 'undefined' && 'caches' in window;
}

/**
 * Returns a blob: URL from memory or Cache Storage if the resource was previously cached.
 * Returns null if not cached.
 */
export async function getCachedResourceUrl(
  storagePath: string
): Promise<string | null> {
  const existing = activeBlobUrls.get(storagePath);
  if (existing) return existing;

  if (!isCacheStorageSupported()) return null;

  try {
    const cache = await caches.open(RESOURCE_CACHE_NAME);
    const cachedResponse = await cache.match(getCacheKey(storagePath));
    if (!cachedResponse) return null;

    const blob = await cachedResponse.blob();
    const blobUrl = URL.createObjectURL(blob);
    activeBlobUrls.set(storagePath, blobUrl);
    return blobUrl;
  } catch {
    return null;
  }
}

/**
 * Resolves a playable/viewable URL for a Supabase Storage resource:
 * 1. Returns immediately from in-memory blob URL or Cache Storage if already cached.
 * 2. Otherwise fetches from the signed URL, stores the response in Cache Storage
 *    keyed by `storagePath` (ignoring the expiring signed-URL token), and returns a blob: URL.
 */
export async function resolveCachedResourceUrl(
  storagePath: string,
  signedUrl?: string
): Promise<string> {
  const cachedUrl = await getCachedResourceUrl(storagePath);
  if (cachedUrl) return cachedUrl;

  if (!signedUrl) {
    throw new Error('Resource URL is unavailable and not found in offline cache.');
  }

  const inflight = inflightRequests.get(storagePath);
  if (inflight) return inflight;

  const task = (async () => {
    const response = await fetch(signedUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch resource (${response.status})`);
    }

    if (isCacheStorageSupported()) {
      try {
        const cache = await caches.open(RESOURCE_CACHE_NAME);
        await cache.put(getCacheKey(storagePath), response.clone());
      } catch {
        // Ignore quota/storage errors and still return the fetched blob URL
      }
    }

    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    activeBlobUrls.set(storagePath, blobUrl);
    return blobUrl;
  })();

  inflightRequests.set(storagePath, task);
  try {
    return await task;
  } finally {
    inflightRequests.delete(storagePath);
  }
}

/**
 * Checks whether a resource is currently stored in Cache Storage.
 */
export async function isResourceCached(storagePath: string): Promise<boolean> {
  if (activeBlobUrls.has(storagePath)) return true;
  if (!isCacheStorageSupported()) return false;

  try {
    const cache = await caches.open(RESOURCE_CACHE_NAME);
    const match = await cache.match(getCacheKey(storagePath));
    return Boolean(match);
  } catch {
    return false;
  }
}

/**
 * Removes one or more resources from memory and Cache Storage (e.g. when a song or file is deleted).
 */
export async function evictCachedResources(storagePaths: string[]): Promise<void> {
  for (const path of storagePaths) {
    const blobUrl = activeBlobUrls.get(path);
    if (blobUrl) {
      URL.revokeObjectURL(blobUrl);
      activeBlobUrls.delete(path);
    }
  }

  if (!isCacheStorageSupported()) return;

  try {
    const cache = await caches.open(RESOURCE_CACHE_NAME);
    await Promise.all(
      storagePaths.map((path) => cache.delete(getCacheKey(path)))
    );
  } catch {
    // Ignore cache cleanup errors
  }
}
