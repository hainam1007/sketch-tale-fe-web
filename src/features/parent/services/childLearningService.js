import { apiRequest } from "../../../lib/api/httpClient";

function childPath(childId) {
  if (!childId) throw new Error("Chưa chọn hồ sơ bé.");
  return `/child-profiles/${encodeURIComponent(childId)}`;
}

function assertChild(payload, childId) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Chưa thể tải tiến độ học tập. Vui lòng thử lại.");
  }
  if (String(payload.childProfileId || "").toLowerCase() !== String(childId).toLowerCase()) {
    throw new Error("Dữ liệu học tập không thuộc hồ sơ bé đang xem.");
  }
  return payload;
}

const emptyGuid = "00000000-0000-0000-0000-000000000000";

function groupId(value) {
  return typeof value === "string" && value.trim() === value && value !== emptyGuid ? value.toLowerCase() : "";
}

function matchesId(value, expected) {
  return typeof value === "string" && Boolean(value.trim()) && value.toLowerCase() === expected.toLowerCase();
}

function assertChildRows(payload, childId, field, requestedId) {
  if (!Array.isArray(payload)) throw new Error("Chưa thể tải danh sách từ vựng. Vui lòng thử lại.");
  if (payload.some((item) => !item || String(item.childProfileId || "").toLowerCase() !== String(childId).toLowerCase())) {
    throw new Error("Danh sách từ vựng không thuộc hồ sơ bé đang xem.");
  }
  const seen = new Set();
  const progressIds = new Set();
  for (const row of payload) {
    // The reset endpoint uses progress ID, not vocabulary template ID.
    if (row.id != null) {
      if (typeof row.id !== "string" || !row.id.trim() || row.id.trim() !== row.id ||
          progressIds.has(row.id.toLowerCase())) {
        throw new Error("Mã tiến độ từ vựng không hợp lệ hoặc bị trùng.");
      }
      progressIds.add(row.id.toLowerCase());
    }
    const id = row.vocabularyTemplateId;
    if (typeof id !== "string" || !id.trim() || seen.has(id.toLowerCase()) ||
        (field && !matchesId(row[field], requestedId))) {
      throw new Error("Danh sách từ vựng không khớp với nội dung đang xem.");
    }
    seen.add(id.toLowerCase());
  }
  return payload;
}

function countMatches(rows, field, total) {
  let sum = 0;
  for (const row of rows) {
    if (row[field] == null && total == null) continue;
    if (!Number.isSafeInteger(row[field]) || row[field] < 0) return false;
    sum += row[field];
  }
  return total == null || total === sum;
}

// The API rounds each display value separately, after summing raw seconds.
function minutesMatch(minutes, seconds) {
  if (minutes == null) return true;
  if (!Number.isFinite(minutes) || minutes < 0) return false;
  if (seconds == null) return true;
  return Number.isInteger(minutes * 10) && Math.abs(minutes * 60 - seconds) <= 3.0000001;
}

function assertUsageTotals(summary) {
  const logs = summary.dailyLogs;
  const seconds = logs.every(row => row.durationSecond != null)
    ? logs.reduce((sum, row) => sum + row.durationSecond, 0)
    : summary.totalDurationSeconds;
  if (!countMatches(logs, "durationSecond", summary.totalDurationSeconds) ||
      !countMatches(logs, "characterCreatedCount", summary.totalCharactersCreated) ||
      !countMatches(logs, "storyReadCount", summary.totalStoriesRead) ||
      logs.some(row => !minutesMatch(row.durationMinutes, row.durationSecond)) ||
      !minutesMatch(summary.totalDurationMinutes, seconds)) {
    throw new Error("Số liệu tổng hợp không khớp với nhật ký sử dụng của bé.");
  }
}

function assertVocabularyTotals(summary) {
  const words = summary.vocabularies;
  const learned = words.filter(word => word.isLearned === true).length;
  if (words.some(word => typeof word.isLearned !== "boolean" || word.totalListenCount == null) ||
      !countMatches(words, "totalListenCount", summary.totalListenCount) ||
      (summary.totalVocabulariesTracked != null && summary.totalVocabulariesTracked !== words.length) ||
      (summary.totalLearnedVocabularies != null && summary.totalLearnedVocabularies !== learned) ||
      (summary.totalUnlearnedVocabularies != null && summary.totalUnlearnedVocabularies !== words.length - learned)) {
    throw new Error("Số liệu tổng hợp không khớp với danh sách từ vựng của bé.");
  }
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
  usageByDate: async ({ childId, date, signal }) => {
    const detail = assertChild(await apiRequest({
      path: `/child-daily-usage-logs${childPath(childId)}/by-date/${encodeURIComponent(date)}`, signal, forceReal: true,
    }), childId);
    if (detail.logDate !== date) throw new Error("Nhật ký không khớp với ngày đã chọn.");
    return detail;
  },
  usageSummary: async ({ childId, fromDate, toDate, signal }) => {
    const summary = assertChild(await apiRequest({
      path: `/child-daily-usage-logs${childPath(childId)}${queryDates({ fromDate, toDate })}`, signal, forceReal: true,
    }), childId);
    if (!Array.isArray(summary.dailyLogs) ||
        (summary.totalActiveDays != null && summary.totalActiveDays !== summary.dailyLogs.length)) {
      throw new Error("Nhật ký sử dụng của bé chưa đầy đủ.");
    }
    const days = new Set();
    for (const row of summary.dailyLogs) {
      const { logDate } = assertChild(row, childId);
      if (typeof logDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(logDate) ||
          !Number.isFinite(Date.parse(logDate)) || new Date(logDate).toISOString().slice(0, 10) !== logDate ||
          days.has(logDate) || (fromDate && logDate < fromDate) || (toDate && logDate > toDate)) {
        throw new Error("Ngày trong nhật ký không khớp với khoảng thời gian đã chọn.");
      }
      days.add(logDate);
    }
    assertUsageTotals(summary);
    return summary;
  },
  vocabularySummary: async ({ childId, signal }) => {
    const summary = assertChild(await apiRequest({
      path: `/child-vocabulary-progresses${childPath(childId)}`, signal, forceReal: true,
    }), childId);
    assertChildRows(summary.vocabularies, childId);
    assertVocabularyTotals(summary);
    // Both story sources use the same legacy fields in the progress summary.
    return {
      ...summary,
      vocabularies: summary.vocabularies.map(word => ({
        ...word,
        id: word.id === emptyGuid ? null : word.id,
        storyTemplateId: groupId(word.storyTemplateId),
        storyPageTemplateId: groupId(word.storyPageTemplateId),
      })),
    };
  },
  vocabularyDetail: async ({ childId, vocabularyId, signal }) => {
    const detail = assertChild(await apiRequest({
      path: `/child-vocabulary-progresses${childPath(childId)}/vocabularies/${encodeURIComponent(vocabularyId)}`, signal, forceReal: true,
    }), childId);
    if (!matchesId(detail.vocabularyTemplateId, vocabularyId)) throw new Error("Chi tiết không khớp với từ đã chọn.");
    return detail;
  },
  vocabularyForStory: async ({ childId, storyId, signal }) => assertChildRows(await apiRequest({
    path: `/child-vocabulary-progresses${childPath(childId)}/stories/${encodeURIComponent(storyId)}`, signal, forceReal: true,
  }), childId, "storyTemplateId", storyId),
  vocabularyForPage: async ({ childId, pageId, signal }) => assertChildRows(await apiRequest({
    path: `/child-vocabulary-progresses${childPath(childId)}/story-pages/${encodeURIComponent(pageId)}`, signal, forceReal: true,
  }), childId, "storyPageTemplateId", pageId),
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
