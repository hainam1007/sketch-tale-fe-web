import { apiRequest } from "../../../lib/api/httpClient";

function childPath(childId) {
  if (!childId) throw new Error("Chưa chọn hồ sơ bé.");
  return `/child-profiles/${encodeURIComponent(childId)}`;
}

function assertChild(payload, childId) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Backend trả dữ liệu học tập không đúng định dạng.");
  }
  if (String(payload.childProfileId || "").toLowerCase() !== String(childId).toLowerCase()) {
    throw new Error("Dữ liệu học tập không thuộc hồ sơ bé đang xem.");
  }
  return payload;
}

function assertChildRows(payload, childId) {
  if (!Array.isArray(payload)) throw new Error("Backend trả danh sách từ vựng không đúng định dạng.");
  if (payload.some((item) => !item || String(item.childProfileId || "").toLowerCase() !== String(childId).toLowerCase())) {
    throw new Error("Danh sách từ vựng không thuộc hồ sơ bé đang xem.");
  }
  return payload;
}

function queryDates({ fromDate, toDate } = {}) {
  const params = new URLSearchParams();
  if (fromDate) params.set("fromDate", fromDate);
  if (toDate) params.set("toDate", toDate);
  return params.size ? `?${params}` : "";
}

export const childLearningService = {
  usageToday: async ({ childId, signal }) => assertChild(await apiRequest({
    path: `/child-daily-usage-logs${childPath(childId)}/today`, signal, forceReal: true,
  }), childId),
  usageByDate: async ({ childId, date, signal }) => assertChild(await apiRequest({
    path: `/child-daily-usage-logs${childPath(childId)}/by-date/${encodeURIComponent(date)}`, signal, forceReal: true,
  }), childId),
  usageSummary: async ({ childId, fromDate, toDate, signal }) => assertChild(await apiRequest({
    path: `/child-daily-usage-logs${childPath(childId)}${queryDates({ fromDate, toDate })}`, signal, forceReal: true,
  }), childId),
  vocabularySummary: async ({ childId, signal }) => assertChild(await apiRequest({
    path: `/child-vocabulary-progresses${childPath(childId)}`, signal, forceReal: true,
  }), childId),
  vocabularyDetail: async ({ childId, vocabularyId, signal }) => assertChild(await apiRequest({
    path: `/child-vocabulary-progresses${childPath(childId)}/vocabularies/${encodeURIComponent(vocabularyId)}`, signal, forceReal: true,
  }), childId),
  vocabularyForStory: async ({ childId, storyId, signal }) => assertChildRows(await apiRequest({
    path: `/child-vocabulary-progresses${childPath(childId)}/stories/${encodeURIComponent(storyId)}`, signal, forceReal: true,
  }), childId),
  vocabularyForPage: async ({ childId, pageId, signal }) => assertChildRows(await apiRequest({
    path: `/child-vocabulary-progresses${childPath(childId)}/story-pages/${encodeURIComponent(pageId)}`, signal, forceReal: true,
  }), childId),
  recordUsage: ({ childId, logDate, addedDurationSeconds = 0, addedCharacterCreatedCount = 0, addedStoryReadCount = 0 }) => apiRequest({
    path: "/child-daily-usage-logs", method: "POST", forceReal: true,
    body: { childProfileId: childId, logDate, addedDurationSeconds, addedCharacterCreatedCount, addedStoryReadCount },
  }),
  recordListen: ({ childId, vocabularyId, listenIncrement = 1 }) => apiRequest({
    path: "/child-vocabulary-progresses/listen", method: "POST", forceReal: true,
    body: { childProfileId: childId, vocabularyTemplateId: vocabularyId, listenIncrement },
  }),
  markVocabularyLearned: ({ childId, vocabularyId, isLearned = true }) => apiRequest({
    path: "/child-vocabulary-progresses/mark-learned", method: "POST", forceReal: true,
    body: { childProfileId: childId, vocabularyTemplateId: vocabularyId, isLearned },
  }),
  resetDailyLimits: ({ childId }) => apiRequest({
    path: `/child-daily-usage-logs${childPath(childId)}/reset-daily-limits`, method: "PUT", forceReal: true,
  }),
  resetVocabulary: ({ progressId }) => apiRequest({
    path: `/child-vocabulary-progresses/${encodeURIComponent(progressId)}/reset`, method: "PUT", forceReal: true,
  }),
};
