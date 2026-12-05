import { useEffect, useId } from "react";

const dirtyEditorSources = new Map();

function syncWindowDirtyState() {
  if (typeof window !== "undefined") window.__sketchTaleContentEditorDirty = [...dirtyEditorSources.values()].some(Boolean);
}

export function isContentEditorDirty() {
  return typeof window !== "undefined" && window.__sketchTaleContentEditorDirty === true;
}

export function shouldConfirmContentEditorNavigation(event) {
  return isContentEditorDirty() && !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

let approvedNavigationUntil = 0;

export function approveNextContentEditorNavigation() {
  approvedNavigationUntil = Date.now() + 5000;
}

export function consumeApprovedContentEditorNavigation() {
  if (Date.now() > approvedNavigationUntil) return false;
  approvedNavigationUntil = 0;
  return true;
}

/** Shared dirty/save state for authoring forms. */
export function useEditorSaveState({ dirty = false, isSaving = false, error = null, onDirtyChange } = {}) {
  const sourceId = useId();
  const blocked = dirty || isSaving;
  useEffect(() => {
    dirtyEditorSources.set(sourceId, Boolean(blocked));
    syncWindowDirtyState();
    onDirtyChange?.(blocked, sourceId);
    return () => {
      dirtyEditorSources.delete(sourceId);
      syncWindowDirtyState();
      onDirtyChange?.(false, sourceId);
    };
  }, [blocked, onDirtyChange, sourceId]);

  useEffect(() => {
    function warnBeforeUnload(event) {
      if (!blocked) return;
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [blocked]);

  return { dirty, isSaving, error, status: isSaving ? "saving" : error ? "error" : dirty ? "dirty" : "saved" };
}
