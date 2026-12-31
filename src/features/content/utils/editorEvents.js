// These functions run in the change and save handlers, outside the render cycle.
export function groupEdit(key, activeGroup, previous, now = Date.now()) {
  const active = Boolean(key && activeGroup.key === key);
  return {
    snapshot: active
      ? !activeGroup.started
      : previous.key !== key || now - previous.at > 650,
    group: active ? { key, started: true } : activeGroup,
    lastEdit: { key, at: now },
  };
}

export function measureEditorSave(pages, slots) {
  const started = performance.now();
  let serializationMs = 0;
  return {
    startSerialization() {
      const start = performance.now();
      return () => {
        serializationMs += performance.now() - start;
      };
    },
    finish() {
      const completed = performance.now();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const painted = performance.now();
          const sample = {
            type: "editor-paint",
            serializationMs,
            saveCycleMs: completed - started,
            renderAfterSaveMs: painted - completed,
            totalToPaintMs: painted - started,
            pages,
            slots,
          };
          const metrics = (globalThis.__sketchTaleSaveMetrics ||= []);
          metrics.push(sample);
          if (metrics.length > 100) metrics.shift();
          console.info("[SketchTale save UI]", sample);
        }),
      );
    },
  };
}
