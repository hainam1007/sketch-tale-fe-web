// Reuse only byte-identical, previously uploaded media. Unknown files upload normally.
export async function useHostedStoryAssets(bundle, catalog, { digest = bytes => crypto.subtle.digest('SHA-256', bytes), available = async url => (await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(5000) })).ok } = {}) {
  const cache = new Map();
  async function resolve(file) {
    if (!file) return undefined;
    const hash = [...new Uint8Array(await digest(await file.arrayBuffer()))].map(byte => byte.toString(16).padStart(2, '0')).join('');
    const url = catalog[hash];
    if (!url) return undefined;
    if (!cache.has(url)) cache.set(url, Promise.resolve().then(() => available(url)).catch(() => false));
    return await cache.get(url) ? url : undefined;
  }
  const roles = await Promise.all(bundle.roles.map(async role => {
    const url = await resolve(role.defaultAssetFile);
    return url ? { ...role, defaultAssetFile: undefined, defaultAssetUrl: url } : role;
  }));
  const pages = await Promise.all(bundle.pages.map(async page => {
    const [backgroundUrl, hostedAudioUrl] = await Promise.all([resolve(page.backgroundFile), resolve(page.audioFile)]);
    return { ...page, ...(backgroundUrl ? { backgroundUrl, backgroundFile: undefined } : {}), ...(hostedAudioUrl ? { hostedAudioUrl, audioFile: undefined } : {}) };
  }));
  return { roles, pages };
}
