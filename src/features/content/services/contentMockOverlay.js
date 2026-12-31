const STORAGE_PREFIX = "sketchtale.content-overlay.v1";

function storageKey(userId, storyId) {
  return `${STORAGE_PREFIX}:${encodeURIComponent(userId || "unknown")}:${encodeURIComponent(storyId || "unknown")}`;
}

export function clearContentMockOverlay(userId, storyId) {
  localStorage.removeItem(storageKey(userId, storyId));
}

export function readContentMockOverlay(userId, storyId) {
  try {
    const raw = localStorage.getItem(storageKey(userId, storyId));
    if (!raw) return { storyDraft: {}, pageDrafts: {}, slotDrafts: {}, quizDrafts: {}, slots: [], pageOrder: [] };
    const parsed = JSON.parse(raw);
    return {
      storyDraft: parsed.storyDraft || {},
      pageDrafts: parsed.pageDrafts || {},
      slotDrafts: parsed.slotDrafts || {},
      quizDrafts: parsed.quizDrafts || {},
      slots: Array.isArray(parsed.slots) ? parsed.slots : [],
      pageOrder: Array.isArray(parsed.pageOrder) ? parsed.pageOrder : [],
    };
  } catch {
    return { storyDraft: {}, pageDrafts: {}, slotDrafts: {}, quizDrafts: {}, slots: [], pageOrder: [] };
  }
}

export function summarizeLocalOnlyChanges(userId, storyId) {
  const overlay = readContentMockOverlay(userId, storyId);
  const sections = [];
  const storyFields = Object.keys(overlay.storyDraft);
  const pageFields = Object.values(overlay.pageDrafts).reduce((count, fields) => count + Object.keys(fields || {}).length, 0);
  const slotFields = Object.values(overlay.slotDrafts).reduce((count, fields) => count + Object.keys(fields || {}).length, 0);
  const quizFields = Object.values(overlay.quizDrafts).reduce((count, fields) => count + Object.keys(fields || {}).length, 0);
  if (storyFields.length) sections.push("thông tin/ảnh truyện");
  if (pageFields || overlay.pageOrder.length) sections.push("trang, thứ tự hoặc nội dung dựng trang");
  if (slotFields || overlay.slots.length) sections.push("tùy chọn vị trí nhân vật");
  if (quizFields) sections.push("liên kết trang hoặc lời giải thích quiz");
  return {
    hasChanges: sections.length > 0,
    sections,
    changeCount: storyFields.length + pageFields + slotFields + quizFields + overlay.slots.length + (overlay.pageOrder.length ? 1 : 0),
  };
}

function updateOverlay(userId, storyId, update) {
  const current = readContentMockOverlay(userId, storyId);
  const next = update(current);
  localStorage.setItem(storageKey(userId, storyId), JSON.stringify(next));
  return next;
}

export function saveMockStoryDraft(userId, storyId, fields) {
  return updateOverlay(userId, storyId, (current) => ({
    ...current,
    storyDraft: { ...current.storyDraft, ...fields },
  }));
}

export function removeMockStoryDraftFields(userId, storyId, fields) {
  return updateOverlay(userId, storyId, (current) => {
    const storyDraft = { ...current.storyDraft };
    fields.forEach((field) => delete storyDraft[field]);
    return { ...current, storyDraft };
  });
}

export function mergeMockStoryDraft(story, userId, storyId) {
  const { storyDraft } = readContentMockOverlay(userId, storyId);
  return { ...story, ...storyDraft };
}

export function saveMockPageDraft(userId, storyId, pageId, fields) {
  return updateOverlay(userId, storyId, (current) => ({
    ...current,
    pageDrafts: { ...current.pageDrafts, [pageId]: { ...current.pageDrafts[pageId], ...fields } },
  }));
}

export function removeMockPageDraftFields(userId, storyId, pageId, fields) {
  return updateOverlay(userId, storyId, (current) => {
    const pageDrafts = { ...current.pageDrafts };
    const page = { ...(pageDrafts[pageId] || {}) };
    fields.forEach((field) => delete page[field]);
    if (Object.keys(page).length) pageDrafts[pageId] = page;
    else delete pageDrafts[pageId];
    return { ...current, pageDrafts };
  });
}

function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stableValue(value[key])]));
  return value;
}

function sameValue(left, right) {
  return JSON.stringify(stableValue(left)) === JSON.stringify(stableValue(right));
}

/** Drop overlay fields only after a fresh server read contains the same value. */
export function reconcileContentMockOverlay(userId, storyId, serverStory) {
  const current = readContentMockOverlay(userId, storyId);
  let changed = false;
  const prune = (draft, source, excluded = []) => {
    const next = { ...(draft || {}) };
    for (const key of Object.keys(next)) {
      if (excluded.includes(key) || !Object.hasOwn(source || {}, key) || !sameValue(next[key], source[key])) continue;
      delete next[key];
      changed = true;
    }
    return next;
  };
  const storyDraft = prune(current.storyDraft, serverStory);
  if (serverStory.coverImageUrl && (storyDraft.coverAssetId === "" || storyDraft.coverAssetId === `story-cover:${serverStory.id}`)) {
    delete storyDraft.coverAssetId;
    changed = true;
  }
  const serverPages = new Map((serverStory.pages || []).map((page) => [page.id, page]));
  const pageDrafts = Object.fromEntries(Object.entries(current.pageDrafts).flatMap(([id, draft]) => {
    const next = prune(draft, serverPages.get(id));
    return Object.keys(next).length ? [[id, next]] : [];
  }));
  const serverSlots = new Map((serverStory.roles || []).flatMap((role) => (role.slots || []).map((slot) => [slot.id, slot])));
  const slotDrafts = Object.fromEntries(Object.entries(current.slotDrafts).flatMap(([id, draft]) => {
    const next = prune(draft, serverSlots.get(id), ["__deleted"]);
    return Object.keys(next).length ? [[id, next]] : [];
  }));
  const serverQuizzes = new Map((serverStory.quizzes || []).map((quiz) => [quiz.id, quiz]));
  const quizDrafts = Object.fromEntries(Object.entries(current.quizDrafts).flatMap(([id, draft]) => {
    const next = prune(draft, serverQuizzes.get(id));
    return Object.keys(next).length ? [[id, next]] : [];
  }));
  const orderedIds = (serverStory.pages || []).map((page) => page.id);
  const pageOrder = current.pageOrder.length === orderedIds.length && current.pageOrder.every((id, index) => id === orderedIds[index]) ? [] : current.pageOrder;
  if (pageOrder.length !== current.pageOrder.length) changed = true;
  if (!changed) return current;
  const next = { ...current, storyDraft, pageDrafts, slotDrafts, quizDrafts, pageOrder };
  try { localStorage.setItem(storageKey(userId, storyId), JSON.stringify(next)); } catch { return current; }
  return next;
}

export function saveMockSlotDraft(userId, storyId, slotId, fields) {
  return updateOverlay(userId, storyId, (current) => ({
    ...current,
    slotDrafts: { ...current.slotDrafts, [slotId]: { ...current.slotDrafts[slotId], ...fields } },
  }));
}

export function removeMockSlotDraftFields(userId, storyId, slotId, fields) {
  return updateOverlay(userId, storyId, (current) => {
    const slotDrafts = { ...current.slotDrafts };
    const slot = { ...(slotDrafts[slotId] || {}) };
    fields.forEach((field) => delete slot[field]);
    if (Object.keys(slot).length) slotDrafts[slotId] = slot;
    else delete slotDrafts[slotId];
    return { ...current, slotDrafts };
  });
}

export function removeMockSlot(userId, storyId, slotId) {
  return updateOverlay(userId, storyId, (current) => {
    const slotDrafts = { ...current.slotDrafts };
    delete slotDrafts[slotId];
    const pageDrafts = Object.fromEntries(Object.entries(current.pageDrafts).map(([pageId, value]) => {
      const draft = value && typeof value === "object" ? value : {};
      return [pageId, {
        ...draft,
        ...(Array.isArray(draft.sequence) ? { sequence: draft.sequence.filter((item) => item.slotId !== slotId) } : {}),
        ...(Array.isArray(draft.animationClips) ? { animationClips: draft.animationClips.filter((item) => item.targetId !== slotId) } : {}),
      }];
    }));
    return {
      ...current,
      pageDrafts,
      slotDrafts,
      slots: current.slots.filter((slot) => slot.id !== slotId),
    };
  });
}

export function saveMockQuizDraft(userId, storyId, quizId, fields) {
  return updateOverlay(userId, storyId, (current) => ({
    ...current,
    quizDrafts: { ...current.quizDrafts, [quizId]: { ...current.quizDrafts[quizId], ...fields } },
  }));
}

export function removeMockQuizDraft(userId, storyId, quizId) {
  return updateOverlay(userId, storyId, (current) => {
    const quizDrafts = { ...current.quizDrafts };
    delete quizDrafts[quizId];
    return { ...current, quizDrafts };
  });
}

export function addMockSlot(userId, storyId, roleId, payload) {
  const overlay = updateOverlay(userId, storyId, (current) => {
    const id = `mock-slot:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 9)}`;
    return {
      ...current,
      slots: [...current.slots, { ...payload, id, roleId, source: "mock" }],
    };
  });
  return overlay;
}

export function saveMockPageOrder(userId, storyId, pageIds) {
  return updateOverlay(userId, storyId, (current) => ({ ...current, pageOrder: [...pageIds] }));
}

export function removeMockPage(userId, storyId, pageId, slotIds = [], quizIds = []) {
  const deletedQuizzes = new Set(quizIds);
  return updateOverlay(userId, storyId, (current) => {
    const deletedSlots = new Set([
      ...slotIds,
      ...current.slots.filter((slot) => slot.pageId === pageId).map((slot) => slot.id),
    ]);
    const pageDrafts = { ...current.pageDrafts };
    delete pageDrafts[pageId];
    const slotDrafts = { ...current.slotDrafts };
    deletedSlots.forEach((slotId) => delete slotDrafts[slotId]);
    const quizDrafts = { ...current.quizDrafts };
    deletedQuizzes.forEach((quizId) => delete quizDrafts[quizId]);
    return {
      ...current,
      pageDrafts,
      slotDrafts,
      quizDrafts,
      slots: current.slots.filter((slot) => slot.pageId !== pageId),
      pageOrder: current.pageOrder.filter((id) => id !== pageId),
    };
  });
}

export function mergeContentMockOverlay(story, userId, storyId) {
  const overlay = readContentMockOverlay(userId, storyId);
  const localOnlyChanges = summarizeLocalOnlyChanges(userId, storyId);
  let pages = story.pages.map((page) => {
    const draft = Object.fromEntries(Object.entries(overlay.pageDrafts[page.id] || {}).filter(([key]) => !["title", "isStartPage", "isEndingPage", "choicePromptText", "choicePromptAudioUrl", "outgoingChoices", "status", "id", "storyTemplateId"].includes(key)));
    return { ...page, ...draft };
  });
  if (overlay.pageOrder.length) {
    const byId = new Map(pages.map((page) => [page.id, page]));
    pages = [
      ...overlay.pageOrder.map((id) => byId.get(id)).filter(Boolean),
      ...pages.filter((page) => !overlay.pageOrder.includes(page.id)),
    ].map((page, index) => ({ ...page, order: index + 1 }));
  }
  const roles = story.roles.map((role) => {
    const existing = (role.slots || []).map((slot) => {
      const draft = overlay.slotDrafts[slot.id] || {};
      if (slot.source !== "backend") return { ...slot, ...draft };
      const mockOnlyFields = Object.fromEntries(["rotation", "layer", "anchor", "assetId"].filter((field) => Object.prototype.hasOwnProperty.call(draft, field)).map((field) => [field, draft[field]]));
      return { ...slot, ...mockOnlyFields };
    });
    const added = overlay.slots.filter((slot) => slot.roleId === role.id).map((slot) => ({
      ...slot,
      ...(overlay.slotDrafts[slot.id] || {}),
      pageId: slot.pageId, roleId: slot.roleId, backendStatus: slot.backendStatus,
      x: Number(overlay.slotDrafts[slot.id]?.x ?? slot.x ?? 50),
      y: Number(overlay.slotDrafts[slot.id]?.y ?? slot.y ?? 50),
      scale: Number(overlay.slotDrafts[slot.id]?.scale ?? slot.scale ?? 1),
      flip: Boolean(overlay.slotDrafts[slot.id]?.flip ?? slot.flip),
      layer: Number(overlay.slotDrafts[slot.id]?.layer ?? slot.layer ?? 1),
    }));
    return { ...role, slots: [...existing, ...added] };
  });
  const quizzes = story.quizzes.map((quiz) => ({ ...quiz, ...(overlay.quizDrafts[quiz.id] || {}), pageId: quiz.pageId, status: quiz.status }));
  const hasData = Object.keys(overlay.storyDraft).length > 0 || Object.keys(overlay.pageDrafts).length > 0 || Object.keys(overlay.slotDrafts).length > 0 || Object.keys(overlay.quizDrafts).length > 0 || overlay.slots.length > 0 || overlay.pageOrder.length > 0;
  return {
    ...story,
    ...overlay.storyDraft,
    createBy: story.createBy, backendStatus: story.backendStatus,
    pages,
    roles,
    quizzes,
    localOnlyChanges,
    mockOverlay: { hasData, source: "mock" },
  };
}
