import { useEffect, useId, useRef } from "react";

const dirtyEditorSources = new Map();
const editorSavers = new Map();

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
export function useEditorSaveState({ dirty = false, isSaving = false, error = null, onDirtyChange, onSave } = {}) {
  const sourceId = useId();
  const saveRef = useRef(onSave);
  useEffect(() => { saveRef.current = onSave; });
  useEffect(() => {
    editorSavers.set(sourceId, { save: () => saveRef.current?.(), canSave: () => Boolean(saveRef.current), isSaving });
    return () => editorSavers.delete(sourceId);
  }, [sourceId, isSaving]);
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


export async function saveContentEditorChanges() {
  const deadline = Date.now() + 60000;
  while ([...editorSavers.values()].some((entry) => entry.isSaving)) {
    if (Date.now() > deadline) throw new Error("Chưa hoàn tất thao tác đang xử lý. Vui lòng thử lại.");
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  for (const [id, entry] of [...editorSavers]) {
    if (!dirtyEditorSources.get(id)) continue;
    if (!entry.canSave() || await entry.save() === false) throw new Error("Chưa lưu được thay đổi. Hãy kiểm tra nội dung hoặc kết nối rồi thử lại.");
    await new Promise((resolve) => setTimeout(resolve, 100));
    while (editorSavers.get(id)?.isSaving) {
      if (Date.now() > deadline) throw new Error("Chưa hoàn tất thao tác lưu. Vui lòng thử lại.");
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    if (dirtyEditorSources.get(id)) throw new Error("Chưa lưu được thay đổi. Hãy kiểm tra các trường đang báo lỗi rồi thử lại.");
  }
  // Allow React to commit updated save/dirty state before continuing the action.
  while (isContentEditorDirty()) {
    if (Date.now() > deadline) throw new Error("Chưa xác nhận được kết quả lưu. Vui lòng thử lại.");
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}
