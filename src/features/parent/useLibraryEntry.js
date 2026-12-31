import { useCallback, useLayoutEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { getTokenPair } from "../../lib/api/authTokenStorage";

// History metadata is optional. A browser can refuse writes due to size or frequency.
export function updateLibraryEntry(fields) {
  try {
    window.history.replaceState({ ...window.history.state, ...fields }, "");
    return true;
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
    return false;
  }
}

// The client generates a local ID per login and retains it through token refresh.
// Never put credentials into history. Fresh links have no previous owner.
export function useLibraryEntry(userId, enabled = true) {
  const location = useLocation();
  const loginId = enabled ? getTokenPair()?.sessionId : null;
  const owner = JSON.stringify([userId, loginId ?? null]);
  const previous = location.state?.libraryOwner ?? window.history.state?.sketchTaleLibraryOwner;
  const stale = enabled && previous != null && previous !== owner;

  useLayoutEffect(() => {
    if (!enabled || previous != null) return;
    const entry = window.history.state;
    if ((entry?.key ?? "default") !== location.key) return;
    updateLibraryEntry({ sketchTaleLibraryOwner: owner });
  }, [enabled, location.key, owner, previous]);

  return { stale, owner };
}

export const readingSaveWarning = "Không lưu được vị trí đọc. Nếu tải lại, bạn có thể phải tìm lại trang này.";

// Bookmarks belong to a single history entry, not to every tab showing this URL.
// useLibraryEntry checks the login before mounting the reader or preview.
export function useReadingPosition(storyId, owner) {
  const [saveFailed, setSaveFailed] = useState(false);
  const { key, state } = useLocation();
  const [initialPath] = useState(() => {
    const entry = window.history.state;
    const saved = entry?.sketchTaleReading;
    if (!owner || (state?.libraryOwner ?? entry?.sketchTaleLibraryOwner) !== owner ||
        (entry?.key ?? "default") !== key || saved?.storyId !== storyId ||
        !Array.isArray(saved?.path) || !saved.path.every(id => typeof id === "string" && id)) return [];
    return saved.path;
  });
  const savePath = useCallback(path => {
    if (!owner || !path.length) return;
    const entry = window.history.state;
    if ((entry?.key ?? "default") !== key) return;
    // Stamp the owner and position together, even if the earlier owner write failed.
    const success = updateLibraryEntry({
      sketchTaleLibraryOwner: owner,
      sketchTaleReading: { storyId, path },
    });
    setSaveFailed(!success);
  }, [owner, key, storyId]);
  return { initialPath, savePath, saveFailed };
}
