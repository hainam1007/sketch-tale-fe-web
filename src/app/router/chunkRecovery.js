const RELOAD_KEY = "sketchtale:chunk-recovery";

export function isChunkLoadError(error) {
  return /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Unable to preload CSS|Loading chunk .* failed/i.test(
    error?.message || "",
  );
}

// Persist across reloads: an unavailable asset must never cause a reload loop.
// In the production bundle, import.meta.url identifies the hashed entry file.
export function installChunkRecovery(browser = window, buildId = import.meta.url) {
  let reloading = false;
  const onPreloadError = (event) => {
    if (!isChunkLoadError(event.payload) || reloading || browser.navigator.onLine === false) return;
    try {
      if (browser.sessionStorage.getItem(RELOAD_KEY) === buildId) return;
      browser.sessionStorage.setItem(RELOAD_KEY, buildId);
    } catch {
      // Without persistent storage we cannot safely bound automatic reloads.
      return;
    }
    reloading = true;
    browser.location.reload();
    // Keep the rejection intact so React's boundary can render if reload fails.
  };
  browser.addEventListener("vite:preloadError", onPreloadError);
  return () => browser.removeEventListener("vite:preloadError", onPreloadError);
}
