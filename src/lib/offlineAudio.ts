const OFFLINE_CACHE_NAME = 'noor-offline-naat-v1';

function canUseCache(): boolean {
  return typeof window !== 'undefined' && 'caches' in window;
}

export async function isAudioSavedOffline(url: string): Promise<boolean> {
  if (!canUseCache() || !url) return false;
  try {
    const cache = await window.caches.open(OFFLINE_CACHE_NAME);
    const match = await cache.match(url);
    return Boolean(match);
  } catch {
    return false;
  }
}

export async function getSavedOfflineIds(
  tracks: Array<{ id: string; audioUrl?: string }>
): Promise<Set<string>> {
  const saved = new Set<string>();
  if (!canUseCache()) return saved;
  try {
    const cache = await window.caches.open(OFFLINE_CACHE_NAME);
    await Promise.all(
      tracks.map(async (track) => {
        if (!track.audioUrl) return;
        const match = await cache.match(track.audioUrl);
        if (match) saved.add(track.id);
      })
    );
  } catch {
    // ignore storage errors
  }
  return saved;
}

export async function saveAudioOffline(
  url: string,
  onProgress?: (percent: number | null) => void
): Promise<void> {
  if (!canUseCache()) {
    throw new Error('Offline audio storage is not supported in this browser.');
  }

  let response: Response | null = null;

  // Prefer same-origin proxy first for hosts without CORS (e.g. naatsharif.com)
  const needsProxy = url.includes('naatsharif.com');
  const candidates = needsProxy
    ? [`/api/audio-proxy?url=${encodeURIComponent(url)}`]
    : [url, `/api/audio-proxy?url=${encodeURIComponent(url)}`];

  let lastErr: unknown = null;
  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate);
      if (res.ok && res.status === 200) {
        const contentType = res.headers.get('content-type') || '';
        if (contentType.startsWith('audio/') || contentType.includes('octet-stream') || !contentType) {
          response = res;
          break;
        }
      }
    } catch (err) {
      lastErr = err;
    }
  }

  if (!response) {
    throw new Error(
      lastErr instanceof Error ? lastErr.message : 'Could not download audio for offline use.'
    );
  }

  const contentType = response.headers.get('content-type') || 'audio/mpeg';
  const totalBytes = Number(response.headers.get('content-length')) || 0;
  let blob: Blob;

  if (onProgress && response.body) {
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;
    onProgress(totalBytes > 0 ? 0 : null);
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.byteLength;
        if (totalBytes > 0) {
          onProgress(Math.min(99, Math.round((received / totalBytes) * 100)));
        }
      }
    }
    blob = new Blob(chunks as BlobPart[], { type: contentType });
    onProgress(100);
  } else {
    blob = await response.blob();
  }

  if (blob.size < 10_000) {
    throw new Error('Downloaded audio file looked incomplete. Please try again.');
  }

  await saveBlobOffline(url, blob);
}

export async function saveBlobOffline(urlKey: string, blob: Blob): Promise<void> {
  if (!canUseCache()) {
    throw new Error('Offline audio storage is not supported in this browser.');
  }
  const cache = await window.caches.open(OFFLINE_CACHE_NAME);
  await cache.put(
    urlKey,
    new Response(blob, {
      status: 200,
      headers: {
        'Content-Type': blob.type || 'audio/mpeg',
        'Content-Length': String(blob.size),
      },
    })
  );
}

export async function removeAudioOffline(url: string): Promise<void> {
  if (!canUseCache() || !url) return;
  try {
    const cache = await window.caches.open(OFFLINE_CACHE_NAME);
    await cache.delete(url);
  } catch {
    // ignore
  }
}

export async function getOfflineAudioBlobUrl(url: string): Promise<string | null> {
  if (!canUseCache() || !url) return null;
  try {
    const cache = await window.caches.open(OFFLINE_CACHE_NAME);
    const match = await cache.match(url);
    if (!match) return null;
    const blob = await match.blob();
    if (blob.size < 10_000) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}
