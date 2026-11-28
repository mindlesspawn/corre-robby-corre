// Keep the model's content revision in its URL, including on nested web/iOS paths.
export function modelAssetURL(src, base) {
  const url = new URL(src, base);
  const revisions = typeof __MODEL_REVISIONS__ === 'undefined' ? {} : __MODEL_REVISIONS__;
  if (revisions[src]) url.searchParams.set('v', revisions[src]);
  return url;
}

export async function loadModelAsset(url, parse) {
  for (let attempt = 0; attempt < 2; attempt++) {
    // Allow slower mobile downloads and retry transient or cached failures once.
    // Use AbortController rather than AbortSignal.timeout for iOS 15.
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        cache: attempt ? 'reload' : 'default',
      });
      if (!response.ok) throw new Error(`Model request failed: ${response.status}`);
      return await parse(await response.arrayBuffer(), new URL('.', url).href);
    } catch (error) {
      if (attempt === 1) throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
}
