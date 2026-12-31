import { normalizeStoryRoleType } from "../utils/storyRoleType";
import { choiceError } from "./storyBranches.js";
import { inspectGraph } from "./storyGraph.js";
import { compareNames } from "../../../lib/sort";
import { normalizeCharacterCategory } from "../utils/characterCategory";
import { featureApiModes, featureApiRequest } from "../../../lib/api/featureApi";
import { ApiError } from "../../../lib/api/errors";
import { SESSION_KEY } from "../../../lib/api/mockAdapter";
import { deleteAsset, listAssets, uploadAsset, uploadContentAudio } from "./assetService";
import { mergeContentMockOverlay, mergeMockStoryDraft, readContentMockOverlay, reconcileContentMockOverlay, removeMockSlot, removeMockQuizDraft, removeMockStoryDraftFields, saveMockPageOrder, saveMockSlotDraft, saveMockStoryDraft, summarizeLocalOnlyChanges } from "./contentMockOverlay";
import { normalizeStory } from "../models";
import { API_STRING_PLACEHOLDER, EMPTY_STORY_COMPOSITION_JSON, hydratePageFromComposition, isApiStringPlaceholder, normalizeApiPageBackground, normalizeApiPageComposition, normalizeApiPageText, parseStoryComposition, serializeCompositionString } from "./storyComposition";
import { mapVocabularyDto } from "./vocabularyContract";
import { matchesAudio, samePageText } from "./pageReadback";

import { mapContentSafetyError } from "./contentSafetyError";

async function contentRequest(options) {
  try {
    return await featureApiRequest("content", options);
  } catch (error) {
    throw mapContentSafetyError(error);
  }
}

function activeUserId() {
  try {
    const session = JSON.parse(sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY) || "null");
    return session?.userId || session?.user?.id || "unknown";
  } catch {
    return "unknown";
  }
}

function isBackendUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value || ""));
}

const commonStatusCodes = Object.freeze({ draft: 0, pending: 1, active: 2, published: 2, inactive: 3, archived: 4, hidden: 3 });

function backendStatusCode(value) {
  if (Number.isInteger(value) && value >= 0 && value <= 4) return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (Object.hasOwn(commonStatusCodes, normalized)) return commonStatusCodes[normalized];
    if (/^[0-4]$/.test(normalized)) return Number(normalized);
  }
  return null;
}

function requiredStatus(value) {
  const status = backendStatusCode(value);
  if (status == null) throw new ApiError({ status: 422, code: "CONTENT_STATUS_MISSING", message: "Chưa xác định được trạng thái hiện tại. Hãy tải lại truyện trước khi lưu." });
  return status;
}

function publicationLifecycleIssues(story) {
  const storyStatus = backendStatusCode(story?.backendStatus);
  const issues = [];
  if (![0, 1, 2, 4].includes(storyStatus)) {
    const label = storyStatus === 1 ? "Pending" : storyStatus === 4 ? "Archived" : storyStatus === 3 ? "Inactive" : "chưa xác định";
    issues.push(`Truyện đang ở trạng thái ${label}; chỉ Draft, Pending, Active hoặc Archived được phép xuất bản.`);
  }

  const groups = [
    ["trang", story?.publicationState?.pages || []],
    ["nhân vật", story?.publicationState?.roles || []],
    ["vị trí nhân vật", story?.publicationState?.slots || []],
    ["câu hỏi", story?.publicationState?.quizzes || []],
  ];
  for (const [label, rows] of groups) {
    for (const row of rows) {
      const status = backendStatusCode(row.status);
      if ([0, 2, 3].includes(status)) continue;
      const stateLabel = status === 1 ? "Pending" : status === 4 ? "Archived" : "chưa xác định";
      issues.push(`${label} ${row.id || "không rõ mã"} đang ở trạng thái ${stateLabel}. Hãy hoàn tất mục này trước khi xuất bản.`);
    }
  }
  return issues;
}

function publicationReadbackIssues(story) {
  const issues = [];
  if (story?.status !== "published") issues.push("Trạng thái truyện chưa phải Active.");
  const groups = [
    ["trang", story?.publicationState?.pages || []],
    ["nhân vật", story?.publicationState?.roles || []],
    ["vị trí nhân vật", story?.publicationState?.slots || []],
    ["câu hỏi", story?.publicationState?.quizzes || []],
  ];
  for (const [label, rows] of groups) {
    for (const row of rows) {
      if (backendStatusCode(row.status) === 3) continue;
      if (backendStatusCode(row.status) !== 2) issues.push(`${label} ${row.id || "không rõ ID"} chưa được đọc lại ở trạng thái Active.`);
    }
  }
  return issues;
}

function normalizeBackendStory(story, { includeLocalChanges = true } = {}) {
  const status = ({ 0: "draft", 1: "pending", 2: "published", 3: "hidden", 4: "archived", 5: "hidden" })[story.status]
    || ({ draft: "draft", pending: "pending", active: "published", published: "published", inactive: "hidden", hidden: "hidden", archived: "archived" })[String(story.status).toLowerCase()]
    || "unknown";

  const normalized = {
    ...story,
    id: story.id,
    title: story.title || "",
    description: story.description || "",
    categoryId: story.educationThemeId || "",
    category: story.educationThemeName || "",
    backendStatus: story.status,
    ageGroup: story.ageGroup,
    coverAssetId: null,
    coverImageUrl: story.coverImageUrl || "",
    pagesCount: Number(story.totalPageNumbers) || 0,
    updatedAt: story.updatedAt || story.createdAt,
    status,
  };
  return includeLocalChanges ? mergeMockStoryDraft(normalized, activeUserId(), story.id) : normalized;
}

function responseRows(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.items)) return response.items;
  throw new ApiError({
    status: 502,
    code: "CONTENT_RESPONSE_SHAPE_INVALID",
    message: "Không thể đọc dữ liệu truyện. Hãy tải lại hoặc liên hệ nhóm hỗ trợ.",
  });
}

async function mapWithConcurrency(items, limit, mapper) {
  const results = new Array(items.length);
  let nextIndex = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await mapper(items[index], index);
    }
  }));
  return results;
}

function backendFormData(fields) {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue;
    form.append(name, String(value));
  }
  return form;
}

function backendStoryFormData(payload, { creating = false } = {}) {
  if (!creating && payload.ageGroup == null) {
    throw new ApiError({
      status: 501,
      code: "CONTENT_STORY_ENUM_UNCONFIRMED",
      message: "Hãy chọn nhóm tuổi trước khi lưu truyện.",
    });
  }
  const fields = {
    EducationThemeId: payload.category,
    Title: payload.title,
    Description: payload.description,
  };
  if (payload.ageGroup != null) fields.AgeGroup = payload.ageGroup;
  if (!creating) fields.Status = requiredStatus(payload.status);
  if (payload.coverImageUrl && !payload.coverFile) fields.CoverImageUrl = payload.coverImageUrl;
  const form = backendFormData(fields);
  if (payload.coverFile instanceof Blob) {
    form.append("file", payload.coverFile, payload.coverFile.name || "cover-image");
  }
  return form;
}

function backendPageFormData(payload, { creating = false } = {}) {
  const sourceRawText = String(payload.text ?? payload.rawText ?? "");
  const rawText = String(normalizeApiPageText(sourceRawText));
  const isPlaceholder = isApiStringPlaceholder(sourceRawText);
  if (!creating && !payload.omitRawText && !rawText.trim() && !isPlaceholder) {
    throw new ApiError({
      status: 422,
      code: "CONTENT_PAGE_RAW_TEXT_REQUIRED",
      message: "Nhập nội dung cho trang rồi lưu lại.",
    });
  }
  if (!creating && payload.status == null) {
    throw new ApiError({
      status: 501,
      code: "CONTENT_PAGE_STATUS_UNAVAILABLE",
      message: "Chưa thể lưu trang này lúc này. Hãy tải lại truyện rồi thử lại.",
    });
  }
  const fields = {
    RawText: (creating || isPlaceholder) && !rawText.trim() ? API_STRING_PLACEHOLDER : rawText,
  };
  // New pages start empty; the API still receives string fields in multipart form.
  if (creating) {
    fields.BackgroundUrl = String(normalizeApiPageBackground(payload.backgroundUrl));
    const compositionJson = normalizeApiPageComposition(payload.compositionJson);
    fields.CompositionJson = typeof compositionJson === "string" && compositionJson.trim()
      ? compositionJson
      : EMPTY_STORY_COMPOSITION_JSON;
  }
  if (!creating && payload.omitRawText) delete fields.RawText;
  const patch = payload.branchPatch;
  if (patch) {
    fields.IsStartPage = patch.isStartPage;
    fields.IsEndingPage = patch.isEndingPage;
    fields.ChoicePromptText = patch.choicePromptText;
  }
  if (!creating) fields.Status = payload.status;
  const form = backendFormData(fields);
  if (patch?.choicePromptAudioFile) form.append("choicePromptAudioFile", patch.choicePromptAudioFile);
  if (!creating && Object.hasOwn(payload, "compositionJson")) {
    form.append("CompositionJson", String(payload.compositionJson ?? ""));
  }
  if (payload.backgroundFile instanceof Blob) form.append("file", payload.backgroundFile, payload.backgroundFile.name || "background-image");
  if (payload.audioFile instanceof Blob) form.append("audioFile", payload.audioFile, payload.audioFile.name || "page-audio");
  return form;
}

function backendRoleFormData(payload, { creating = false } = {}) {
  const storyRoleType = normalizeStoryRoleType(payload.storyRoleType ?? (creating ? 0 : undefined));
  if (storyRoleType == null) throw new ApiError({ status: 422, code: "CONTENT_ROLE_ENUM_UNAVAILABLE", message: "Chưa xác định được loại nhân vật. Hãy tải lại truyện trước khi lưu." });
  const fields = {
    StoryRoleType: storyRoleType,
    RoleName: payload.name ?? payload.roleName,
    Description: payload.description,
    Category: normalizeCharacterCategory(payload.category),
    CanFly: Boolean(payload.canFly),
    CanSwim: Boolean(payload.canSwim),
    AllowCustomCharacter: Boolean(payload.custom ?? payload.allowCustomCharacter),
    RequiresParentApproval: Boolean(payload.requiresParentApproval),
  };
  if (!creating) fields.Status = requiredStatus(payload.status);
  if (payload.defaultAssetUrl) fields.DefaultAssetUrl = payload.defaultAssetUrl;
  const form = backendFormData(fields);
  if (payload.defaultAssetFile instanceof Blob) form.append("file", payload.defaultAssetFile, payload.defaultAssetFile.name || "role-image");
  return form;
}

async function mutateBackendStoryAndRefresh(storyId, performMutation, { decorate, verifiedEditor } = {}) {
  let result;
  try {
    result = await performMutation();
  } catch (error) {
    if (error?.mutationAccepted || error?.mutationOutcomeUnknown) throw error;
    const localContractBlock = ["CONTENT_OPERATION_NOT_SUPPORTED", "CONTENT_STORY_ENUM_UNCONFIRMED", "CONTENT_PAGE_STATUS_UNAVAILABLE", "CONTENT_ROLE_ENUM_UNAVAILABLE", "CONTENT_SLOT_STATUS_UNAVAILABLE", "CONTENT_SLOT_USER_ID_UNAVAILABLE", "CONTENT_SLOT_RESOURCE_ID_UNAVAILABLE", "CONTENT_SLOT_VALUES_INVALID"].includes(error?.code);
    if (!localContractBlock && (error?.code === "NETWORK_ERROR" || (Number(error?.status) >= 500 && Number(error?.status) <= 599))) {
      const unknown = new ApiError({
        status: 503,
        code: "CONTENT_MUTATION_OUTCOME_UNKNOWN",
        message: "Không nhận được kết quả cuối cùng. Thay đổi có thể đã được lưu. Hãy tải lại trang để kiểm tra trước khi thử lại.",
      });
      unknown.mutationOutcomeUnknown = true;
      unknown.storyId = storyId;
      throw unknown;
    }
    throw error;
  }

  const resolvedStoryId = storyId || result?.id;
  if (!resolvedStoryId) {
    const accepted = new ApiError({
      status: 502,
      code: "CONTENT_MUTATION_REFRESH_FAILED",
      message: "Chưa thể xác nhận kết quả tạo truyện. Hãy tải lại kho truyện để kiểm tra trước khi thử lại.",
    });
    accepted.mutationAccepted = true;
    throw accepted;
  }

  let story;
  try {
    story = (verifiedEditor ? await verifiedEditor(result) : null) || await getBackendEditor({ storyId: resolvedStoryId });
  } catch (error) {
    const accepted = new ApiError({
      status: 503,
      code: "CONTENT_MUTATION_REFRESH_FAILED",
      message: "Chưa thể làm mới truyện sau thao tác. Hãy tải lại trang để kiểm tra trước khi thử lại.",
      requestId: error?.requestId || "frontend-content-reconcile",
    });
    accepted.mutationAccepted = true;
    accepted.storyId = resolvedStoryId;
    if (!storyId) accepted.createdStoryId = resolvedStoryId;
    throw accepted;
  }
  return decorate ? decorate(story, result) : story;
}

function normalizeBackendPage(page) {
  const rawText = normalizeApiPageText(page.rawText ?? page.RawText);
  const backgroundUrl = normalizeApiPageBackground(page.backgroundUrl ?? page.BackgroundUrl);
  const sourceComposition = page.compositionJson ?? page.CompositionJson;
  const compositionJson = isApiStringPlaceholder(sourceComposition) ? null : sourceComposition ?? null;
  const normalized = {
    ...page,
    rawText,
    backgroundUrl,
    compositionJson,
    order: Number(page.pageNumber) || 1,
    text: rawText,
    backgroundAssetId: backgroundUrl ? `page-background:${page.id}` : null,
    narration: page.audioNarrationUrl || "",
    ...(page.audioNarrationUrl ? {
      audioTracks: [{
        id: `page-audio-track:${page.id}`,
        assetId: `page-audio:${page.id}`,
        name: "Lời kể",
        type: "voiceover",
        startMs: 0,
      }],
    } : {}),
  };
  const parsed = parseStoryComposition(compositionJson);
  return hydratePageFromComposition(normalized, parsed);
}

// A verified page read contains every field changed by the page PUT. Rebuild
// only that page and its composition-backed slot/quiz extensions. Other server
// entities cannot change as a result of this endpoint.
function replaceVerifiedPageInEditor(story, savedPage) {
  const previous = story.pages.find((page) => page.id === savedPage.id);
  if (!previous || savedPage.storyTemplateId !== story.id) return null;
  const page = normalizeBackendPage(savedPage);
  const slotIds = new Set(story.roles.flatMap((role) => role.slots || []).filter((slot) => slot.pageId === page.id && slot.source === "backend").map((slot) => slot.id));
  const quizIds = new Set(story.quizzes.map((quiz) => quiz.id));
  const targets = new Set([...slotIds, ...(page.imageObjects || []).map((item) => item.id)]);
  const issues = [...(page.compositionIssues || [])];
  for (const clip of page.animationClips || []) if (!targets.has(clip.targetId)) issues.push({ code: "composition.target_missing", entityId: clip.id, message: "Chuyển động tham chiếu đối tượng không thuộc trang." });
  for (const id of Object.keys(page.slotExtensions || {})) if (!slotIds.has(id)) issues.push({ code: "composition.slot_missing", entityId: id, message: "Tùy chọn nhân vật tham chiếu vị trí không thuộc trang." });
  for (const id of Object.keys(page.quizExtensions || {})) if (!quizIds.has(id)) issues.push({ code: "composition.quiz_missing", entityId: id, message: "Bố cục tham chiếu câu hỏi không thuộc truyện." });
  const verifiedPage = {
    ...Object.fromEntries(["isStartPage", "isEndingPage", "choicePromptText", "choicePromptAudioUrl", "outgoingChoices"]
      .filter(key => Object.hasOwn(previous, key)).map(key => [key, previous[key]])),
    ...page,
    compositionIssues: issues,
    slotsUnavailable: previous.slotsUnavailable,
    ...(page.compositionData?.background?.mode === "inherit" && story.coverImageUrl ? { backgroundAssetId: `story-cover:${story.id}` } : {}),
  };
  const roles = story.roles.map((role) => ({ ...role, slots: (role.slots || []).map((slot) => {
    if (slot.pageId !== page.id || slot.source !== "backend") return slot;
    const extension = verifiedPage.slotExtensions?.[slot.id] || {};
    return withSlotExtension(slot, extension);
  }) }));
  const pages = story.pages.map(item => item.id === page.id ? verifiedPage : item);
  const quizzes = resolveQuizPages(story.quizzes, pages);
  const serverStory = normalizeStory({ ...story, pages, roles, quizzes });
  const merged = mergeContentMockOverlay(serverStory, activeUserId(), story.id);
  return {
    ...merged,
    hasUnverifiedComposition: merged.pages.some((item) => ["invalid", "unsupported"].includes(item.compositionState) || (item.compositionIssues || []).length > 0),
  };
}

function normalizeBackendRole(role) {
  return {
    ...role,
    storyRoleType: normalizeStoryRoleType(role.storyRoleType),
    name: role.roleName || "",
    category: normalizeCharacterCategory(role.category),
    canFly: Boolean(role.canFly),
    canSwim: Boolean(role.canSwim),
    custom: Boolean(role.allowCustomCharacter),
    sensitive: Boolean(role.requiresParentApproval),
    defaultAssetId: role.defaultAssetUrl ? `role-default:${role.id}` : "",
    slots: [],
  };
}

function withSlotExtension(slot, extension) {
  if (!extension) return slot;
  const fields = ["rotation", "layer", "anchor", "assetId"].filter(key => Object.hasOwn(extension, key));
  return { ...slot, ...Object.fromEntries(fields.map(key => [key, extension[key]])) };
}

function normalizeBackendSlot(slot, requestedPageId) {
  const pageId = linkedPage(slot.storyPageTemplateId) || linkedPage(slot.storyPageId) || requestedPageId;
  if (pageId !== requestedPageId) throw new ApiError({ status: 409, code: "CONTENT_SLOT_PAGE_CONFLICT", message: "Vị trí nhân vật thuộc trang khác. Hãy tải lại truyện." });
  const roleId = slot.storyRoleTemplateId;
  const x = Number(slot.posX);
  const y = Number(slot.posY);
  const scale = Number(slot.scale);
  if (!slot.id || !pageId || !roleId || slot.posX == null || slot.posY == null || slot.scale == null || !Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 100 || y < 0 || y > 100 || !Number.isFinite(scale) || scale <= 0) {
    throw new ApiError({ status: 502, code: "CONTENT_SLOT_RESPONSE_INVALID", message: "Không thể hiển thị vị trí nhân vật này. Hãy tải lại truyện trước khi chỉnh sửa." });
  }
  return {
    ...slot,
    id: slot.id,
    pageId,
    roleId,
    x,
    y,
    scale,
    flip: Boolean(slot.flipHorizontal),
    rotation: 0,
    layer: 1,
    anchor: "center",
    assetId: "",
    backendStatus: slot.status,
    source: "backend",
  };
}

function backendSlotGeometry(payload) {
  const x = Number(payload.x);
  const y = Number(payload.y);
  const scale = Number(payload.scale);
  if (![x, y, scale].every(Number.isFinite) || x < 0 || x > 100 || y < 0 || y > 100 || scale < 0.1 || scale > 5) {
    throw new ApiError({ status: 422, code: "CONTENT_SLOT_VALUES_INVALID", message: "Vị trí ngang/dọc phải từ 0–100%, kích thước phải từ 0,1 đến 5. Không có dữ liệu nào được gửi." });
  }
  return { x, y, scale };
}

function backendSlotCreateBody(roleId, payload) {
  if (!isBackendUuid(roleId) || !isBackendUuid(payload.pageId)) {
    throw new ApiError({ status: 501, code: "CONTENT_SLOT_RESOURCE_ID_UNAVAILABLE", message: "Không thể đặt vị trí nhân vật này lúc này. Hãy tải lại truyện rồi thử lại." });
  }
  const { x, y, scale } = backendSlotGeometry(payload);
  return {
    storyRoleTemplateId: roleId,
    posX: x,
    posY: y,
    scale,
    flipHorizontal: Boolean(payload.flip),
  };
}

function backendSlotUpdateBody(payload) {
  const { x, y, scale } = backendSlotGeometry(payload);
  const status = requiredStatus(payload.backendStatus);
  return {
    posX: x,
    posY: y,
    scale,
    flipHorizontal: Boolean(payload.flip),
    status,
  };
}

function normalizeBackendVocabulary(entry, pageId) {
  return mapVocabularyDto(entry, pageId);
}

function linkedPage(id) {
  return id && id !== "00000000-0000-0000-0000-000000000000" ? id : "";
}

// A legacy link needs exactly one page. Never let extension order decide ownership.
function resolveQuizPages(quizzes, pages) {
  return quizzes.map(quiz => {
    const native = linkedPage(quiz.storyPageTemplateId);
    const owners = pages.filter(page => Object.hasOwn(page.quizExtensions || {}, quiz.id));
    const pageId = native || (owners.length === 1 ? owners[0].id : "");
    const owner = owners.find(page => page.id === pageId) || (owners.length === 1 ? owners[0] : null);
    const linkConflict = !pages.some(page => page.id === pageId) || owners.some(page => page.id !== pageId);
    return { ...quiz, pageId, linkConflict, feedback: owner?.quizExtensions[quiz.id]?.feedback ?? "" };
  });
}

function normalizeBackendQuiz(quiz) {
  let options = Array.isArray(quiz.options) && (quiz.options.length || !quiz.optionsJson) ? quiz.options : null;
  if (!options && typeof quiz.optionsJson === "string" && quiz.optionsJson.trim()) {
    try {
      const parsed = JSON.parse(quiz.optionsJson);
      if (Array.isArray(parsed)) options = parsed;
    } catch {
      throw new ApiError({
        status: 502,
        code: "CONTENT_QUIZ_OPTIONS_INVALID",
        message: "Danh sách đáp án không hợp lệ. Hãy tải lại câu hỏi.",
      });
    }
  }
  if (!options && Array.isArray(quiz.options)) options = quiz.options;
  return {
    ...quiz,
    id: quiz.id,
    pageId: linkedPage(quiz.storyPageTemplateId),
    question: quiz.questionText || "",
    options: options || [],
    correctIndex: Number.isInteger(quiz.correctOptionIndex) ? quiz.correctOptionIndex : null,
    feedback: "",
    audioUrl: quiz.questionAudioUrl || "",
    questionPicUrl: quiz.questionPicUrl || "",
  };
}

async function listBackendVocabularyForPage(pageId, signal) {
  const response = await contentRequest({ path: `/story-pages/${pageId}/vocabularies`, signal });
  return responseRows(response).map((entry) => normalizeBackendVocabulary(entry, pageId));
}

async function listBackendQuizzes(storyId, signal) {
  const response = await contentRequest({ path: `/story-template/${storyId}/all-quizzes`, signal });
  return responseRows(response).map(normalizeBackendQuiz);
}

async function refreshVocabulary(story, pageId, deletedId) {
  const items = await listBackendVocabularyForPage(pageId);
  if (deletedId && items.some(item => item.id === deletedId)) throw vocabularyReadbackError();
  return { ...story, vocabulary: [...story.vocabulary.filter(item => item.pageId !== pageId), ...items] };
}

function backendVocabularyBody(payload) {
  return {
    wordVi: payload.word,
    meaning: payload.meaning,
    audioUrl: payload.audioUrl ?? "",
  };
}

function writeVocabulary(path, method, body, file) {
  if (!file) return contentRequest({ path, method, body });
  const form = new FormData();
  form.set("wordVi", body.wordVi);
  form.set("meaning", body.meaning);
  form.set("audioFile", file);
  return contentRequest({ path: path + "/with-audio", method, body: form });
}

function vocabularyReadbackError() {
  const error = new ApiError({
    status: 503,
    code: "CONTENT_VOCABULARY_READBACK_MISMATCH",
    message: "Từ vựng đã được gửi nhưng dữ liệu đọc lại chưa khớp. Biểu mẫu được giữ nguyên; hãy tải lại nội dung để kiểm tra trước khi thử lại.",
  });
  error.mutationAccepted = true;
  return error;
}

function verifyVocabularyReadback(story, apiResult, expected, vocabularyId) {
  const id = vocabularyId || apiResult?.id || apiResult?.Id;
  const saved = typeof id === "string" ? story.vocabulary.find((item) => item.id === id) : null;
  if (!saved
    || saved.pageId !== expected.pageId
    || saved.word !== expected.word
    || saved.meaning !== expected.meaning
    || !matchesAudio({ before: expected.previous?.audioUrl, after: saved.audioUrl,
      oldText: expected.previous?.word, text: expected.word, file: expected.audioFile, explicitUrl: expected.audioUrl })) {
    throw vocabularyReadbackError();
  }
  return story;
}

function backendQuizFormData(payload, { creating = false } = {}) {
  if (!payload.question?.trim() || !Array.isArray(payload.options) || payload.options.length < 2 ||
      payload.options.some(option => typeof option !== "string" || !option.trim()) ||
      !Number.isInteger(payload.correctIndex) || payload.correctIndex < 0 || payload.correctIndex >= payload.options.length) {
    throw new ApiError({ status: 422, code: "CONTENT_QUIZ_INVALID", message: "Nhập câu hỏi, ít nhất hai lựa chọn và chọn một đáp án đúng." });
  }
  const form = new FormData();
  if (payload.questionPicUrl && !payload.questionFile) form.append("QuestionPicUrl", payload.questionPicUrl);
  form.append("QuestionText", payload.question ?? "");
  (payload.options || []).forEach((option) => form.append("Options", option));
  if (payload.correctIndex != null) form.append("CorrectOptionIndex", String(payload.correctIndex));
  if (!creating) form.append("Status", String(requiredStatus(payload.status)));
  if (payload.questionFile instanceof Blob) form.append("file", payload.questionFile, payload.questionFile.name || "question-image");
  if (payload.audioFile instanceof Blob) form.append("audioFile", payload.audioFile, payload.audioFile.name || "question-audio");
  return form;
}

async function getBackendStory({ storyId, signal }) {
  const story = await contentRequest({ path: `/story-template/stories/${storyId}`, signal });
  return normalizeBackendStory(story);
}

async function getBackendPage({ pageId, signal }) {
  const response = await contentRequest({ path: `/storypage-template/page/${pageId}`, signal });
  if (!response || response.id !== pageId || !(response.compositionJson == null || typeof response.compositionJson === "string")) {
    throw new ApiError({
      status: 502,
      code: "CONTENT_PAGE_RESPONSE_INVALID",
      message: "Không thể xác nhận dữ liệu trang trước khi lưu. Tải lại truyện rồi thử lại.",
    });
  }
  return isApiStringPlaceholder(response.compositionJson) ? { ...response, compositionJson: null } : response;
}

function stableJsonValue(value) {
  if (Array.isArray(value)) return value.map(stableJsonValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stableJsonValue(value[key])]));
  }
  return value;
}

function sameCompositionValue(left, right) {
  const normalizeEmpty = (value) => value == null || value === "" ? null : value;
  const normalizedLeft = normalizeEmpty(left);
  const normalizedRight = normalizeEmpty(right);
  if (normalizedLeft === null || normalizedRight === null) return normalizedLeft === normalizedRight;
  if (typeof normalizedLeft !== "string" || typeof normalizedRight !== "string") return false;
  if (normalizedLeft === normalizedRight) return true;
  try {
    return JSON.stringify(stableJsonValue(JSON.parse(normalizedLeft)))
      === JSON.stringify(stableJsonValue(JSON.parse(normalizedRight)));
  } catch {
    return normalizedLeft === normalizedRight;
  }
}

function acceptedPageReadbackError(pageId, cause, mismatch = false, fields = []) {
  const error = new ApiError({
    status: 503,
    code: mismatch ? "CONTENT_PAGE_READBACK_MISMATCH" : "CONTENT_PAGE_READBACK_FAILED",
    message: mismatch
      ? "Máy chủ đã nhận cập nhật trang nhưng dữ liệu đọc lại không khớp. Bản chỉnh sửa vẫn được giữ; hãy tải lại trang trước khi lưu tiếp."
      : "Máy chủ đã nhận cập nhật trang nhưng chưa thể xác nhận dữ liệu đọc lại. Bản chỉnh sửa vẫn được giữ; hãy tải lại trang trước khi lưu tiếp.",
    requestId: cause?.requestId || "frontend-content-page-readback",
  });
  error.mutationAccepted = true;
  error.pageId = pageId;
  if (fields.length) {
    error.mismatchFields = fields;
    error.message += ` Phần chưa khớp: ${fields.join(", ")}.`;
  }
  if (cause) error.cause = cause;
  return error;
}

async function writeBackendPageAndVerify({ pageId, payload, currentPage, timings, onProgress }) {
  const baseline = currentPage || await getBackendPage({ pageId });
  const mode = payload.compositionMode || "preserve";
  if (payload.expectedCompositionJson !== undefined
    && !sameCompositionValue(baseline.compositionJson, payload.expectedCompositionJson)) {
    throw new ApiError({ status: 409, code: "CONTENT_COMPOSITION_CONFLICT", message: "Bố cục trang đã được thay đổi ở nơi khác. Bản đang sửa vẫn được giữ lại; hãy tải lại trước khi lưu tiếp." });
  }
  if (mode === "replace" && !Object.hasOwn(payload, "compositionJson")) {
    throw new ApiError({ status: 422, code: "CONTENT_COMPOSITION_REPLACEMENT_MISSING", message: "Thiếu dữ liệu bố cục mới; chưa gửi cập nhật trang." });
  }

  const updatePayload = { text: baseline.rawText, ...payload, status: requiredStatus(baseline.status) };
  if (!String(baseline.rawText ?? "").trim() && !String(updatePayload.text ?? "").trim()) updatePayload.omitRawText = true;
  if (!String(updatePayload.text ?? "").trim()) {
    updatePayload.text = API_STRING_PLACEHOLDER;
  }
  const expectedComposition = mode === "replace" ? payload.compositionJson ?? "" : baseline.compositionJson;
  if (mode === "replace") updatePayload.compositionJson = expectedComposition;
  else if (baseline.compositionJson == null || baseline.compositionJson === "") delete updatePayload.compositionJson;
  else updatePayload.compositionJson = baseline.compositionJson;
  delete updatePayload.compositionMode;
  delete updatePayload.expectedCompositionJson;

  const writeStarted = performance.now();
  onProgress?.("Đang gửi trang và tệp lên máy chủ…");
  await contentRequest({
    path: `/storypage-template/${pageId}`,
    method: "PUT",
    body: backendPageFormData(updatePayload),
  });
  if (timings) timings.putMs = performance.now() - writeStarted;

  let savedPage;
  try {
    const readStarted = performance.now();
    onProgress?.("Đang kiểm tra trang đã lưu…");
    savedPage = await getBackendPage({ pageId });
    if (timings) timings.readbackMs = performance.now() - readStarted;
  } catch (error) {
    throw acceptedPageReadbackError(pageId, error);
  }
  const expectedText = String(updatePayload.text ?? updatePayload.rawText ?? "");
  const expectedStatus = updatePayload.status;
  const textMatches = updatePayload.omitRawText ? savedPage.rawText === baseline.rawText : samePageText(savedPage.rawText, expectedText);
  const statusMatches = expectedStatus == null || String(savedPage.status) === String(expectedStatus);
  const mediaMatches = (key, file) => file instanceof Blob
    ? Boolean(savedPage[key] && savedPage[key] !== baseline[key])
    : (savedPage[key] ?? "") === (baseline[key] ?? "");
  const backgroundMatches = mediaMatches("backgroundUrl", payload.backgroundFile);
  const narrationMatches = matchesAudio({
    before: baseline.audioNarrationUrl, after: savedPage.audioNarrationUrl,
    oldText: baseline.rawText, text: savedPage.rawText, file: payload.audioFile,
  });
  const compositionMatches = sameCompositionValue(savedPage.compositionJson, expectedComposition);
  const patch = payload.branchPatch;
  // PUT page does not edit choices. Changing to an ending clears both prompt fields.
  const expectedEnding = patch?.isEndingPage ?? baseline.isEndingPage;
  const expectedPrompt = expectedEnding ? "" : (patch?.choicePromptText ?? baseline.choicePromptText ?? "").trim();
  const sameBranch = savedPage.isStartPage === (patch?.isStartPage ?? baseline.isStartPage)
    && savedPage.isEndingPage === expectedEnding
    && (savedPage.choicePromptText ?? "") === expectedPrompt
    && (expectedEnding || (patch?.choicePromptText === "" && !patch.choicePromptAudioFile) ? !savedPage.choicePromptAudioUrl : matchesAudio({
      before: baseline.choicePromptAudioUrl, after: savedPage.choicePromptAudioUrl,
      oldText: baseline.choicePromptText, text: expectedPrompt, file: patch?.choicePromptAudioFile,
    }))
    && JSON.stringify(stableJsonValue(savedPage.outgoingChoices)) === JSON.stringify(stableJsonValue(baseline.outgoingChoices));
  if (!sameBranch || savedPage.storyTemplateId !== baseline.storyTemplateId) {
    throw acceptedPageReadbackError(pageId, undefined, true, ["rẽ nhánh hoặc câu dẫn"]);
  }
  if (!textMatches || !statusMatches || !compositionMatches || !backgroundMatches || !narrationMatches) {
    const fields = [[textMatches, "nội dung"], [statusMatches, "trạng thái"], [compositionMatches, "bố cục"], [backgroundMatches, "ảnh nền"], [narrationMatches, "lời kể"]].filter(([matches]) => !matches).map(([, label]) => label);
    const error = acceptedPageReadbackError(pageId, undefined, true, fields);
    if (textMatches && baseline.audioNarrationUrl && !savedPage.audioNarrationUrl) {
      error.message = "Đã lưu nội dung nhưng trang bị mất lời kể. Giữ bản nháp, tải lại để kiểm tra rồi đính kèm lại bản thu.";
    }
    throw error;
  }
  return savedPage;
}

async function getBackendEditor({ storyId, signal, includeLocalChanges = true }) {
  const [story, pageResponse, roleResponse, quizResponse] = await Promise.all([
    contentRequest({ path: `/story-template/stories/${storyId}`, signal }),
    // The Content Manager all-pages route includes inactive pages, which the
    // editor needs to preserve the complete server order during reordering.
    contentRequest({ path: `/storypage-template/all-pages/${storyId}`, signal }),
    contentRequest({ path: `/story-template/${storyId}/all-roles`, signal }),
    contentRequest({ path: `/story-template/${storyId}/all-quizzes`, signal }),
  ]);
  // The authorized all-pages endpoint includes inactive pages. The editor lists
  // editable drafts/pending/active pages and hides soft-deleted or archived rows.
  const allBackendPages = responseRows(pageResponse);
  if (story?.id !== storyId || allBackendPages.some((page) => page.storyTemplateId !== storyId)) {
    throw new ApiError({ status: 502, code: "CONTENT_STORY_RESPONSE_MISMATCH", message: "Dữ liệu trả về không thuộc truyện đang mở." });
  }
  // Reorder excludes Inactive rows but includes Archived rows. Keep this full
  // server order so the UI can move visible pages without dropping hidden IDs.
  const reorderablePageIds = allBackendPages.filter((page) => Number(page.status) !== 3).map((page) => page.id);
  const backendPages = allBackendPages.filter((page) => ![3, 4].includes(Number(page.status)));
  const pages = backendPages.map(normalizeBackendPage);
  const allRoleRows = responseRows(roleResponse);
  const roles = allRoleRows.filter((role) => ![3, 4].includes(Number(role.status))).map(normalizeBackendRole);
  if (roles.some((role) => role.storyTemplateId !== storyId)) throw new ApiError({ status: 502, code: "CONTENT_ROLE_STORY_MISMATCH", message: "Vai nhân vật không thuộc truyện đang mở." });
  const allQuizRows = responseRows(quizResponse);
  const quizRows = allQuizRows.filter((quiz) => ![3, 4].includes(backendStatusCode(quiz.status)));
  const slotLoadErrors = new Set();
  // These reads are independent. Keep each group bounded and await both so a
  // vocabulary failure cannot leave an unhandled background promise.
  const [slotGroups, vocabularyGroups] = await Promise.all([
    mapWithConcurrency(pages, 4, async (page) => {
      try {
        const response = await contentRequest({ path: `/story-pages/${page.id}/slots`, signal });
        const slots = responseRows(response).map((slot) => normalizeBackendSlot(slot, page.id));
        if (new Set(slots.map(slot => slot.roleId)).size !== slots.length) throw new Error("Vai bị trùng trên trang.");
        return slots;
      } catch (error) {
        if (signal?.aborted || error?.name === "AbortError") throw error;
        slotLoadErrors.add(page.id);
        return [];
      }
    }),
    mapWithConcurrency(backendPages, 4, (page) => listBackendVocabularyForPage(page.id, signal)),
  ]);
  const slotsByRoleId = new Map(roles.map((role) => [role.id, []]));
  const allSlots = slotGroups.flat();
  const slotsByPageId = new Map(pages.map(page => [page.id, new Set()]));
  for (const slot of allSlots) {
    slotsByPageId.get(slot.pageId)?.add(slot.id);
    const roleSlots = slotsByRoleId.get(slot.roleId);
    if (!roleSlots) {
      slotLoadErrors.add(slot.pageId);
      continue;
    }
    roleSlots.push(slot);
  }
  const knownQuizIds = new Set(quizRows.map(quiz => quiz.id));
  const pagesWithSlotState = pages.map((page) => {
    const slotIds = slotsByPageId.get(page.id);
    const targets = new Set([...slotIds, ...(page.imageObjects || []).map((item) => item.id)]);
    const issues = [...(page.compositionIssues || [])];
    for (const clip of page.animationClips || []) if (!targets.has(clip.targetId)) issues.push({ code: "composition.target_missing", entityId: clip.id, message: "Chuyển động tham chiếu đối tượng không thuộc trang." });
    for (const id of Object.keys(page.compositionData?.slotExtensions || {})) if (!slotIds.has(id)) issues.push({ code: "composition.slot_missing", entityId: id, message: "Tùy chọn nhân vật tham chiếu vị trí không thuộc trang." });
    for (const id of Object.keys(page.compositionData?.quizExtensions || {})) if (!knownQuizIds.has(id)) issues.push({ code: "composition.quiz_missing", entityId: id, message: "Bố cục tham chiếu câu hỏi không thuộc truyện." });
    return ({
    ...page,
    compositionIssues: issues,
    ...(page.compositionData?.background?.mode === "inherit" && story.coverImageUrl ? { backgroundAssetId: `story-cover:${story.id}` } : {}),
    slotsUnavailable: slotLoadErrors.has(page.id),
    ...(slotLoadErrors.has(page.id) ? { compositionIssues: [...issues, { code: "composition.slots.unavailable", message: "Không thể kiểm tra vị trí nhân vật của trang. Tải lại truyện trước khi tiếp tục." }] } : {}),
  }); });
  const pagesById = new Map(pagesWithSlotState.map(page => [page.id, page]));
  const rolesWithSlots = roles.map((role) => ({
    ...role,
    slots: (slotsByRoleId.get(role.id) || []).map((slot) => {
      const extension = pagesById.get(slot.pageId)?.slotExtensions?.[slot.id];
      return withSlotExtension(slot, extension);
    }),
  }));
  const vocabulary = vocabularyGroups.flat();
  if (quizRows.some(quiz => quiz.storyTemplateId && quiz.storyTemplateId !== storyId)) {
    throw new ApiError({ status: 409, code: "CONTENT_QUIZ_STORY_MISMATCH", message: "Có câu hỏi thuộc truyện khác. Hãy tải lại truyện." });
  }
  const quizzes = quizRows.map(normalizeBackendQuiz);
  const quizzesWithExtensions = resolveQuizPages(quizzes, pagesWithSlotState);
  for (const page of pagesWithSlotState) {
    const knownSlotIds = slotsByPageId.get(page.id) || new Set();
    const staleSlots = Object.keys(page.slotExtensions || {}).filter((slotId) => !knownSlotIds.has(slotId));
    const knownTargets = new Set([...knownSlotIds, ...(page.imageObjects || []).map((item) => item.id)]);
    const staleAnimationTargets = (page.animationClips || []).map((clip) => clip.targetId).filter((targetId) => !knownTargets.has(targetId));
    const staleQuizIds = Object.keys(page.quizExtensions || {}).filter((quizId) => !knownQuizIds.has(quizId));
    if (staleSlots.length || staleAnimationTargets.length || staleQuizIds.length) page.compositionIssues = [...(page.compositionIssues || []), {
      code: "composition.reference.slot_missing",
      entityId: staleSlots[0] || staleAnimationTargets[0] || staleQuizIds[0],
      message: staleQuizIds.length ? "Bố cục còn lời giải thích tham chiếu câu hỏi không tồn tại." : "Bố cục còn tùy chọn hoặc chuyển động tham chiếu nhân vật không tồn tại trên trang này.",
    }];
  }
  const backendStory = normalizeBackendStory(story, { includeLocalChanges: false });
    const normalized = normalizeStory({
    ...backendStory,
    reorderablePageIds,
    category: story.educationThemeName || "",
    coverAssetId: backendStory.coverAssetId || (story.coverImageUrl ? `story-cover:${story.id}` : null),
    pages: pagesWithSlotState,
    roles: rolesWithSlots,
    vocabulary,
    quizzes: quizzesWithExtensions,
    versions: [],
    revision: story.revision,
  });

  // Clear only local recovery fields whose values are confirmed by this server read.
  if (includeLocalChanges) reconcileContentMockOverlay(activeUserId(), storyId, normalized);
  // The current Backend DTO does not expose a draft revision or version history.
  const localOnly = includeLocalChanges ? summarizeLocalOnlyChanges(activeUserId(), storyId) : { hasChanges: false, sections: [], changeCount: 0 };
  const editorStory = { ...normalized, revision: story.revision ?? null, versionHistoryAvailable: false };
  const withLocalChanges = includeLocalChanges
    ? mergeContentMockOverlay(editorStory, activeUserId(), storyId)
    : editorStory;
  return {
    ...withLocalChanges,
    publicationState: {
      pages: allBackendPages.filter((row) => backendStatusCode(row.status) !== 3).map((row) => ({ id: row.id, status: row.status, pageNumber: row.pageNumber })),
      roles: allRoleRows.filter((row) => backendStatusCode(row.status) !== 3).map((row) => ({ id: row.id, status: row.status })),
      slots: allSlots.filter((row) => backendStatusCode(row.status) !== 3).map((row) => ({ id: row.id, status: row.status, pageId: row.pageId })),
      quizzes: allQuizRows.filter((row) => backendStatusCode(row.status) !== 3).map((row) => ({ id: row.id, status: row.status })),
    },
    localOnlyChanges: featureApiModes.content === "real" ? localOnly : { hasChanges: false, sections: [], changeCount: 0 },
    hasUnverifiedComposition: featureApiModes.content === "real" && pagesWithSlotState.some((page) => ["invalid", "unsupported"].includes(page.compositionState) || (page.compositionIssues || []).length > 0),
  };
}

async function saveQuizChange(story, quizId, payload) {
  const previous = story.quizzes.find(item => item.id === quizId);
  const deleting = !payload;
  const pageId = deleting ? previous?.pageId : payload.pageId;
  const page = story.pages.find(item => item.id === pageId);
  if (!page || !linkedPage(pageId) || !isBackendUuid(pageId) || page.storyTemplateId !== story.id ||
      (quizId && (!previous || previous.pageId !== pageId || previous.linkConflict))) {
    throw new ApiError({ status: 422, code: "CONTENT_QUIZ_PAGE_INVALID", message: "Chọn trang đã lưu thuộc truyện này. Không thể chuyển trang hoặc sửa câu hỏi có liên kết chưa rõ." });
  }
  const feedback = payload?.feedback ?? previous?.feedback ?? "";
  const changeExtension = deleting ? Boolean(page.quizExtensions?.[quizId]) : feedback !== (previous?.feedback ?? "");
  if (changeExtension && parseStoryComposition(page.compositionJson).issues.length) {
    throw new ApiError({ status: 422, code: "CONTENT_COMPOSITION_INVALID", message: "Bố cục trang chưa hợp lệ. Hãy kiểm tra trước khi sửa lời giải thích." });
  }
  const body = deleting ? undefined : backendQuizFormData({
    ...payload, status: previous?.status, questionPicUrl: payload.questionPicUrl || previous?.questionPicUrl,
  }, { creating: !quizId });

  return mutateBackendStoryAndRefresh(story.id, () => contentRequest({
    path: deleting ? `/story-quiz/${quizId}` : quizId ? `/story-quiz/${quizId}/with-image` : `/story-pages/${pageId}/quizz`,
    method: deleting ? "DELETE" : quizId ? "PUT" : "POST", body,
  }), { verifiedEditor: async result => {
    const id = quizId || result?.id;
    if (!id) throw new Error("Thiếu mã câu hỏi đã lưu.");
    const rows = await listBackendQuizzes(story.id);
    const quizzes = rows.filter(item => ![3, 4].includes(backendStatusCode(item.status)));
    const saved = quizzes.find(item => item.id === id);
    if (deleting ? saved : !saved || (saved.pageId || previous?.pageId) !== pageId ||
        (previous && requiredStatus(saved.status) !== requiredStatus(previous.status)) ||
        saved.question !== payload.question || saved.correctIndex !== payload.correctIndex ||
        JSON.stringify(saved.options) !== JSON.stringify(payload.options) ||
        (payload.questionFile ? !saved.questionPicUrl : body.has("QuestionPicUrl") && saved.questionPicUrl !== body.get("QuestionPicUrl")) ||
        !matchesAudio({ before: previous?.audioUrl, after: saved.audioUrl,
          oldText: previous?.question, text: payload.question, file: payload.audioFile })) {
      throw new Error("Câu hỏi đọc lại chưa khớp.");
    }
    let next = {
      ...story, quizzes: resolveQuizPages(quizzes, story.pages),
      publicationState: { ...story.publicationState, quizzes: rows.filter(item => backendStatusCode(item.status) !== 3).map(({ id, status }) => ({ id, status })) },
    };
    if (changeExtension) {
      const baseline = await getBackendPage({ pageId });
      const parsed = parseStoryComposition(baseline.compositionJson);
      if (baseline.storyTemplateId !== story.id || parsed.issues.length ||
          JSON.stringify(parsed.value?.quizExtensions?.[id]) !== JSON.stringify(page.quizExtensions?.[id])) {
        throw new Error("Liên kết câu hỏi đã thay đổi.");
      }
      // Patch only feedback. Re-serializing the timeline can drop unknown assets.
      const data = parsed.value ?? { ...JSON.parse(EMPTY_STORY_COMPOSITION_JSON), background: { mode: "native" } };
      const quizExtensions = { ...data.quizExtensions };
      if (deleting) delete quizExtensions[id];
      else quizExtensions[id] = { ...quizExtensions[id], feedback };
      const compositionJson = JSON.stringify({ ...data, quizExtensions });
      if (parseStoryComposition(compositionJson).issues.length) throw new Error("Bố cục chưa hợp lệ.");
      const verified = await writeBackendPageAndVerify({ pageId, currentPage: baseline, payload: { compositionMode: "replace", compositionJson } });
      next = replaceVerifiedPageInEditor(next, verified);
    }
    removeMockQuizDraft(activeUserId(), story.id, id);
    return next;
  } });
}

async function removeBackendSlotCompositionReference(storyId, slotId, pageId) {
  const serverPage = await getBackendPage({ pageId });
  const parsed = parseStoryComposition(serverPage.compositionJson);
  if (parsed.kind !== "supported" || parsed.issues.length) return;
  const page = normalizeBackendPage(serverPage);
  const slotExtensions = { ...(parsed.value.slotExtensions || {}) };
  const hadSlotExtension = Object.hasOwn(slotExtensions, slotId);
  delete slotExtensions[slotId];
  const animationClips = (page.animationClips || []).filter((clip) => clip.targetId !== slotId);
  const sequence = (page.sequence || []).filter((item) => item.slotId !== slotId);
  if (!hadSlotExtension && animationClips.length === (page.animationClips || []).length && sequence.length === (page.sequence || []).length) return;
  const encoded = serializeCompositionString({ ...page, slotExtensions, animationClips, sequence }, [], parsed.value);
  if (!encoded.ok) throw new Error(encoded.issues[0]?.message || "Không thể dọn tùy chọn của nhân vật đã xóa.");
  if (serverPage.storyTemplateId !== storyId) throw new Error("Trang không thuộc truyện.");
  await writeBackendPageAndVerify({
    pageId,
    currentPage: serverPage,
    payload: { text: serverPage.rawText, status: serverPage.status, compositionJson: encoded.json, compositionMode: "replace", expectedCompositionJson: serverPage.compositionJson ?? null },
  });
}

async function validateBackendStory({ storyId, signal, story: currentStory }) {
  const story = currentStory || await getBackendEditor({ storyId, signal });
  const issues = publicationLifecycleIssues(story);
  if (!story.title.trim()) issues.push("Tên truyện");
  if (!story.coverImageUrl?.trim() || isApiStringPlaceholder(story.coverImageUrl)) issues.push("Ảnh bìa");
  if (!story.categoryId) issues.push("Danh mục");
  if (!story.pages.length) issues.push("Ít nhất một trang");
  if (story.hasUnverifiedComposition) issues.push(...story.pages.flatMap((page) => (page.compositionIssues || []).map((issue) => issue.message)));
  if (story.pages.some((page) => page.slotsUnavailable)) issues.push("Không thể tải đầy đủ vị trí nhân vật");
  if (story.quizzes.some(quiz => quiz.linkConflict)) issues.push("Kiểm tra liên kết trang của câu hỏi");
  if (story.quizzes.some((quiz) => !Number.isInteger(quiz.correctIndex) || quiz.correctIndex < 0 || quiz.correctIndex >= (quiz.options || []).length)) issues.push("Mỗi câu hỏi cần có một đáp án đúng hợp lệ");
  if (story.localOnlyChanges?.hasChanges) issues.push("Còn thay đổi chỉ lưu trên thiết bị");
  return {
    valid: issues.length === 0,
    issues,
    message: issues.length
      ? `Cần bổ sung: ${issues.join(", ")}.`
      : "Đã kiểm tra các thông tin truyện.",
    revision: story.revision,
  };
}

async function listBackendStories({ search, status, category, sort, page, pageSize, signal }) {
  const response = await contentRequest({ path: "/story-template/all-stories", signal });
  return selectStories(responseRows(response), { search, status, category, sort, page, pageSize });
}

function selectStories(rows, { search = "", status = "all", category = "all", sort = "title_asc", page = 1, pageSize = 10 } = {}) {
  const normalizedSearch = search.trim().toLowerCase();
  const filtered = rows
    .map(normalizeBackendStory)
    .filter((story) => !normalizedSearch || `${story.title} ${story.description}`.toLowerCase().includes(normalizedSearch))
    .filter((story) => status === "all" || story.status === status)
    .filter((story) => category === "all" || story.categoryId === category)
    .sort((left, right) => {
      if (sort === "title_asc") return compareNames(left.title, right.title) || compareNames(left.id, right.id);
      if (sort === "title_desc") return compareNames(right.title, left.title) || compareNames(left.id, right.id);
      if (sort === "status_asc") return left.status.localeCompare(right.status);
      return new Date(right.updatedAt || 0).getTime() - new Date(left.updatedAt || 0).getTime();
    });
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return {
    items: filtered.slice((Math.min(page, totalPages) - 1) * pageSize, Math.min(page, totalPages) * pageSize),
    total,
    page: Math.min(page, totalPages),
    pageSize,
    totalPages,
  };
}

async function getBackendStatistics(signal) {
  // No CM analytics endpoint exists in the audited Swagger (2026-12-03).
  // Never substitute mock analytics or the admin dashboard for this capability.
  const unavailable = { analyticsAvailable: false, summary: {}, trend: [], topStories: [], stories: [], catalogAvailable: false };
  if (featureApiModes.content !== "real") return unavailable;
  const session = JSON.parse(sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY) || "null");
  const userId = session?.userId || session?.user?.id;
  if (!isBackendUuid(userId)) throw new ApiError({ status: 401, code: "CONTENT_STATISTICS_USER_REQUIRED", message: "Không xác định được tài khoản. Vui lòng đăng nhập lại." });
  const response = await contentRequest({ path: "/story-template/all-stories", signal });
  return selectStatistics(responseRows(response), userId);
}

function selectStatistics(source, userId) {
  if (!isBackendUuid(userId)) throw new ApiError({ status: 401, code: "CONTENT_STATISTICS_USER_REQUIRED", message: "Không xác định được tài khoản. Vui lòng đăng nhập lại." });
  const unavailable = { analyticsAvailable: false, summary: {}, trend: [], topStories: [], stories: [], catalogAvailable: false };
  const scopeIncomplete = source.some((story) => !isBackendUuid(story.createBy));
  const stories = source
    .filter((story) => isBackendUuid(story.createBy) && story.createBy.toLowerCase() === userId.toLowerCase())
    .map((story) => normalizeBackendStory(story, { includeLocalChanges: false }));
  return {
    ...unavailable,
    catalogAvailable: true,
    scopeIncomplete,
    stories,
    summary: {
      // Count only a complete, owner-identifiable server catalogue. Never count overlays.
      publishedStories: scopeIncomplete ? null : stories.filter((story) => story.status === "published").length,
    },
  };
}

function revisionBody(payload, revision) {
  return revision == null ? payload : { ...payload, revision };
}

function decorateStoryCoverAsset(story, storyId, payload) {
  if (payload.coverFile instanceof Blob) {
    if (!story.coverImageUrl) {
      const accepted = new ApiError({ status: 503, code: "CONTENT_COVER_READBACK_MISSING", message: "Thông tin truyện đã được lưu nhưng máy chủ chưa trả về ảnh bìa để xác nhận. Hãy tải lại truyện trước khi tiếp tục." });
      accepted.mutationAccepted = true;
      accepted.storyId = storyId;
      throw accepted;
    }
    removeMockStoryDraftFields(activeUserId(), storyId, ["coverAssetId", "coverImageUrl"]);
  } else if (payload.coverAssetId) {
    saveMockStoryDraft(activeUserId(), storyId, { coverAssetId: payload.coverAssetId });
  }
  return mergeContentMockOverlay(mergeMockStoryDraft(story, activeUserId(), storyId), activeUserId(), storyId);
}

export const contentService = {
  listStoryCatalog: async ({ signal } = {}) => responseRows(await contentRequest({ path: "/story-template/all-stories", signal })),
  selectStories,
  selectStatistics,
  listStories: ({ search = "", status = "all", category = "all", sort = "title_asc", page = 1, pageSize = 10, signal } = {}) => {
    if (featureApiModes.content === "real") {
      return listBackendStories({ search, status, category, sort, page, pageSize, signal });
    }
    const params = new URLSearchParams({ search, status, category, sort, page: String(page), pageSize: String(pageSize) });
    return contentRequest({ path: `/content/stories?${params}`, signal });
  },
  listCategories: async ({ signal } = {}) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: "/content/catalog/categories", signal });
    const response = await contentRequest({ path: "/education-themes", signal });
    const rows = responseRows(response);
    return { items: rows.map((theme) => ({
      id: theme.id ?? theme.Id,
      label: theme.nameVi || theme.name || theme.NameVi || theme.Name || "Chưa đặt tên",
    })) };
  },
  getStory: (params) => featureApiModes.content === "real"
    ? getBackendStory(params)
    : contentRequest({ path: `/content/stories/${params.storyId}`, signal: params.signal }),
  createStory: async (payload) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: "/content/stories", method: "POST", body: payload });
    return mutateBackendStoryAndRefresh(undefined, () => contentRequest({
      path: "/story-template", method: "POST", body: backendStoryFormData(payload, { creating: true }),
    }), { decorate: story => decorateStoryCoverAsset(story, story.id, payload) });
  },
  updateStory: async ({ storyId, revision, ...payload }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}`, method: "PATCH", body: revisionBody(payload, revision) });
    return mutateBackendStoryAndRefresh(storyId, () => contentRequest({ path: `/story-template/${storyId}`, method: "PUT", body: backendStoryFormData(payload) }), {
      decorate: (story) => decorateStoryCoverAsset(story, storyId, payload),
    });
  },
  getEditor: (params) => featureApiModes.content === "real"
    ? getBackendEditor(params)
    : contentRequest({ path: `/content/stories/${params.storyId}`, signal: params.signal }),
  getSavedPageRawText: async ({ storyId, pageId, signal }) => {
    if (featureApiModes.content === "real") {
      const page = await getBackendPage({ pageId, signal });
      const pageStoryId = page.storyTemplateId ?? page.StoryTemplateId;
      const rawText = Object.hasOwn(page, "rawText") ? page.rawText : page.RawText;
      if (pageStoryId !== storyId || typeof rawText !== "string") {
        throw new ApiError({ status: 502, code: "CONTENT_PAGE_RAW_TEXT_UNAVAILABLE", message: "Không thể xác nhận nội dung trang đã lưu. Tải lại trang trước khi thêm hoặc đổi từ vựng." });
      }
      return rawText;
    }
    const story = await contentRequest({ path: `/content/stories/${storyId}`, signal });
    const page = story?.pages?.find((item) => item.id === pageId);
    const rawText = page?.rawText ?? page?.RawText ?? page?.text;
    if (!page || (rawText != null && typeof rawText !== "string")) {
      throw new ApiError({ status: 502, code: "CONTENT_PAGE_RAW_TEXT_UNAVAILABLE", message: "Không thể xác nhận nội dung đã lưu của trang. Tải lại truyện trước khi thêm hoặc đổi từ vựng." });
    }
    return rawText ?? "";
  },
  listPages: async ({ storyId, signal }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}/pages`, signal });
    const response = await contentRequest({ path: `/storypage-template/all-pages/${storyId}`, signal });
    return { items: responseRows(response).filter((page) => ![3, 4].includes(Number(page.status))).map(normalizeBackendPage) };
  },
  addPage: async ({ storyId, revision, currentStory, ...payload }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}/pages`, method: "POST", body: revisionBody(payload, revision) });
    return mutateBackendStoryAndRefresh(storyId, () => contentRequest({
      path: `/storypage-template/${storyId}/page`, method: "POST", body: backendPageFormData(payload, { creating: true }),
    }), { verifiedEditor: createdPage => {
      if (!currentStory || !createdPage?.id || createdPage.storyTemplateId !== storyId) return null;
      const page = normalizeBackendPage(createdPage);
      return normalizeStory({
        ...currentStory,
        pages: [...currentStory.pages.filter(item => item.id !== page.id), page],
        reorderablePageIds: [...new Set([...(currentStory.reorderablePageIds || currentStory.pages.map(item => item.id)), page.id])],
        totalPageNumbers: Math.max(Number(createdPage.pageNumber) || 0, currentStory.pages.length + 1),
      });
    } });
  },
  saveChoice: async ({ storyId, pageId, currentStory, choice, choiceId, remove }) => {
    const page = currentStory.pages.find(item => item.id === pageId);
    const previous = page.outgoingChoices.find(item => item.id === choiceId);
    if ((choiceId || remove) && !previous) throw new Error("Không tìm thấy lựa chọn trên trang này.");
    const method = remove ? "DELETE" : choiceId ? "PUT" : "POST";
    const path = choiceId ? `/story-choices/${choiceId}` : `/story-pages/${pageId}/choice`;
    let body;
    if (!remove) {
      const message = choiceError(currentStory.pages, page, choice, choiceId);
      if (message) throw new Error(message);
      const { targetPageId, choiceText, displayOrder, requiredCanFly, requiredCanSwim, audioFile, iconFile } = choice;
      body = backendFormData({ targetPageId, choiceText: choiceText.trim(), displayOrder, requiredCanFly, requiredCanSwim });
      if (audioFile) body.append("audioFile", audioFile);
      if (iconFile) body.append("iconFile", iconFile);
    }
    return mutateBackendStoryAndRefresh(storyId, () => contentRequest({ path, method, body }), {
      verifiedEditor: async result => {
        const rows = await contentRequest({ path: `/story-pages/${pageId}/choices` });
        const id = choiceId || result?.id;
        const saved = rows.find(item => item.id === id);
        if (!id || rows.some(item => item.sourcePageId && item.sourcePageId !== pageId)
          || (remove ? saved : !saved || saved.choiceText !== choice.choiceText.trim()
            || ["targetPageId", "displayOrder", "requiredCanFly", "requiredCanSwim"].some(key => saved[key] !== choice[key])
            || !matchesAudio({ before: previous?.choiceAudioUrl, after: saved.choiceAudioUrl,
              oldText: previous?.choiceText, text: choice.choiceText, file: choice.audioFile }) || (choice.iconFile && !saved.choiceIconUrl))) {
          throw new Error("Chưa xác nhận được lựa chọn.");
        }
        return { ...currentStory, pages: currentStory.pages.map(item => item.id === pageId ? { ...item, outgoingChoices: rows } : item) };
      },
    });
  },
  updatePage: async ({ storyId, pageId, revision, currentStory, onProgress, beforeWrite, ...payload }) => {
    if (featureApiModes.content !== "real") {
      beforeWrite?.();
      return contentRequest({ path: `/content/stories/${storyId}/pages/${pageId}`, method: "PATCH", body: revisionBody(payload, revision) });
    }
    const started = performance.now();
    const timings = {};
    onProgress?.("Đang kiểm tra phiên bản trang…");
    const currentPage = await getBackendPage({ pageId });
    timings.preflightMs = performance.now() - started;
    if (currentPage.storyTemplateId !== storyId) throw new ApiError({ status: 409, code: "CONTENT_PAGE_STORY_MISMATCH", message: "Trang không thuộc truyện đang sửa. Chưa gửi cập nhật." });
    const original = currentStory?.pages?.find(page => page.id === pageId);
    if (original && Object.hasOwn(original, "rawText") && (Object.hasOwn(payload, "text") || Object.hasOwn(payload, "rawText"))
      && !samePageText(normalizeApiPageText(original.rawText), normalizeApiPageText(currentPage.rawText))) {
      throw new ApiError({ status: 409, code: "CONTENT_PAGE_TEXT_CONFLICT", message: "Nội dung trang đã thay đổi ở nơi khác. Hãy sao chép phần đang sửa trước khi tải lại trang." });
    }
    if (original && (
      ((payload.audioFile || Object.hasOwn(payload, "text")) && (original.audioNarrationUrl || "") !== (currentPage.audioNarrationUrl || "")) ||
      (payload.branchPatch && ((original.choicePromptAudioUrl || "") !== (currentPage.choicePromptAudioUrl || "") ||
        (original.choicePromptText || "") !== (currentPage.choicePromptText || ""))) ||
      (payload.backgroundFile && normalizeApiPageBackground(original.backgroundUrl) !== normalizeApiPageBackground(currentPage.backgroundUrl))
    )) {
      throw new ApiError({ status: 409, code: "CONTENT_PAGE_MEDIA_CONFLICT", message: "Tệp trên trang đã thay đổi ở nơi khác. Chưa gửi tệp mới. Hãy kiểm tra lại trang trước khi thay tệp." });
    }
    beforeWrite?.();
    try {
      return await mutateBackendStoryAndRefresh(storyId, () => writeBackendPageAndVerify({ pageId, payload, currentPage, timings, onProgress }), {
        verifiedEditor: (savedPage) => {
          onProgress?.("Đang cập nhật bản nháp trên màn hình…");
          return currentStory?.id === storyId ? replaceVerifiedPageInEditor(currentStory, savedPage) : null;
        },
      });
    } finally {
      if (import.meta.env.DEV) {
        const sample = { pageId, ...timings, refreshAndCacheMs: performance.now() - started - timings.preflightMs - (timings.putMs || 0) - (timings.readbackMs || 0), totalMs: performance.now() - started, compositionBytes: new Blob([payload.compositionJson || ""]).size, backgroundBytes: payload.backgroundFile?.size || 0, audioBytes: payload.audioFile?.size || 0 };
        const metrics = globalThis.__sketchTaleSaveMetrics ||= [];
        metrics.push(sample);
        if (metrics.length > 100) metrics.shift();
        console.info("[SketchTale save page]", sample);
      }
    }
  },
  deletePage: ({ storyId, pageId, revision }) => featureApiModes.content === "real"
    ? mutateBackendStoryAndRefresh(storyId, () => contentRequest({ path: `/storypage-template/story-pages/${pageId}`, method: "DELETE" }))
    : contentRequest({ path: `/content/stories/${storyId}/pages/${pageId}`, method: "DELETE", body: revisionBody({}, revision) }),
  reorderPages: async ({ storyId, currentStory, pageIds, revision }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}/pages/reorder`, method: "PATCH", body: revisionBody({ pageIds }, revision) });
    const story = await mutateBackendStoryAndRefresh(storyId, () => contentRequest({
      path: `/storypage-template/${storyId}/reorder-pages`,
      method: "PUT",
      body: { orderedPageIds: pageIds },
    }), { verifiedEditor: async () => {
      if (readContentMockOverlay(activeUserId(), storyId).pageOrder.length) {
        saveMockPageOrder(activeUserId(), storyId, []);
        return null;
      }
      if (!currentStory) return null;
      const rows = responseRows(await contentRequest({ path: `/storypage-template/all-pages/${storyId}` }));
      const order = new Map(rows.filter(row => backendStatusCode(row.status) !== 3).map(row => [row.id, row.pageNumber]));
      if (order.size !== pageIds.length || pageIds.some((id, index) => order.get(id) !== index + 1)) throw new Error("Thứ tự trang chưa khớp.");
      return normalizeStory({ ...currentStory, reorderablePageIds: pageIds,
        pages: currentStory.pages.map(page => ({ ...page, pageNumber: order.get(page.id), order: order.get(page.id) })),
      });
    } });
    return story;
  },
  listRoles: async ({ storyId, signal }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}/roles`, signal });
    const response = await contentRequest({ path: `/story-template/${storyId}/roles`, signal });
    return { items: responseRows(response).map(normalizeBackendRole) };
  },
  addRole: async ({ storyId, revision, currentStory, ...payload }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}/roles`, method: "POST", body: revisionBody(payload, revision) });
    return mutateBackendStoryAndRefresh(storyId, () => contentRequest({ path: `/story-template/${storyId}/role`, method: "POST", body: backendRoleFormData(payload, { creating: true }) }), {
      verifiedEditor: async () => {
        if (currentStory?.id !== storyId) return null;
        const response = await contentRequest({ path: `/story-template/${storyId}/roles` });
        const roles = responseRows(response).map(normalizeBackendRole).map(role => ({
          ...role, slots: currentStory.roles.find(previous => previous.id === role.id)?.slots || [],
        }));
        return normalizeStory({ ...currentStory, roles });
      },
    });
  },
  updateRole: async ({ storyId, roleId, revision, ...payload }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}/roles/${roleId}`, method: "PATCH", body: revisionBody(payload, revision) });
    return mutateBackendStoryAndRefresh(storyId, () => contentRequest({ path: `/story-role/${roleId}`, method: "PUT", body: backendRoleFormData(payload) }));
  },
  deleteRole: ({ storyId, roleId, revision }) => featureApiModes.content === "real"
    ? mutateBackendStoryAndRefresh(storyId, () => contentRequest({ path: `/story-role/${roleId}`, method: "DELETE" }))
    : contentRequest({ path: `/content/stories/${storyId}/roles/${roleId}`, method: "DELETE", body: revisionBody({}, revision) }),
  addSlot: async ({ storyId, roleId, revision, currentStory, deferComposition = false, ...payload }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}/roles/${roleId}/slots`, method: "POST", body: revisionBody(payload, revision) });
    let createdSlot;
    const story = await mutateBackendStoryAndRefresh(storyId, () => contentRequest({
      path: `/story-pages/${payload.pageId}/slot`, method: "POST", body: backendSlotCreateBody(roleId, payload),
    }), { verifiedEditor: async result => {
      const response = await contentRequest({ path: `/story-pages/${payload.pageId}/slots` });
      const slots = responseRows(response).map(slot => normalizeBackendSlot(slot, payload.pageId));
      createdSlot = slots.find(slot => slot.id === result?.id && slot.roleId === roleId);
      if (!createdSlot || ["x", "y", "scale"].some(key => Math.abs(createdSlot[key] - Number(payload[key])) > 0.0001) ||
          createdSlot.flip !== Boolean(payload.flip) || slots.filter(slot => slot.roleId === roleId).length !== 1) {
        throw new Error("Không xác nhận được vị trí nhân vật.");
      }
      const roles = currentStory.roles.map(role => role.id === roleId ? { ...role, slots: [...role.slots, createdSlot] } : role);
      return normalizeStory({ ...currentStory, roles });
    } });
    // Package import writes all extensions and animation IDs together once per page.
    if (deferComposition) return story;
    const mockFields = {
      layer: Number(payload.layer) || 1,
      ...(payload.rotation === undefined ? {} : { rotation: Number(payload.rotation) || 0 }),
      ...(payload.anchor ? { anchor: payload.anchor } : {}),
      ...(payload.assetId ? { assetId: payload.assetId } : {}),
    };
    try {
      const page = story.pages.find((item) => item.id === payload.pageId);
      const parsed = parseStoryComposition(page?.compositionJson);
      if (!page || ["invalid", "unsupported"].includes(parsed.kind) || parsed.issues.length) throw new Error("Bố cục trang chưa hợp lệ.");
      let assets = [
        ...story.pages.flatMap((item) => item.compositionData?.assets || []),
        ...story.roles.filter((role) => role.defaultAssetUrl).map((role) => ({ id: role.defaultAssetId, kind: "image", url: role.defaultAssetUrl })),
      ];
      if (mockFields.assetId && !assets.some((asset) => asset.id === mockFields.assetId)) assets = (await listAssets()).items;
      const slotExtensions = { ...(parsed.value?.slotExtensions || {}), [createdSlot.id]: mockFields };
      const encoded = serializeCompositionString({ ...page, slotExtensions }, assets, parsed.value);
      if (!encoded.ok) throw new Error(encoded.issues[0]?.message || "Không thể lưu tùy chọn nhân vật.");
      const verified = await writeBackendPageAndVerify({ pageId: page.id, payload: {
        text: page.text, status: page.status, compositionJson: encoded.json,
        compositionMode: "replace", expectedCompositionJson: page.compositionJson ?? null,
      } });
      return replaceVerifiedPageInEditor(story, verified) || await getBackendEditor({ storyId });
    } catch {
      const accepted = new ApiError({ status: 503, code: "CONTENT_MUTATION_REFRESH_FAILED", message: "Vị trí nhân vật đã được tạo nhưng chưa thể lưu đầy đủ tùy chọn. Hãy tải lại truyện để kiểm tra." });
      accepted.mutationAccepted = true;
      accepted.storyId = storyId;
      throw accepted;
    }
  },
  updateSlot: async ({ storyId, roleId, slotId, revision, currentStory, ...payload }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}/roles/${roleId}/slots/${slotId}`, method: "PATCH", body: revisionBody(payload, revision) });
    if (slotId.startsWith("mock-slot:")) {
      saveMockSlotDraft(activeUserId(), storyId, slotId, payload);
      return getBackendEditor({ storyId });
    }
    if (!isBackendUuid(slotId)) throw new ApiError({ status: 501, code: "CONTENT_SLOT_RESOURCE_ID_UNAVAILABLE", message: "Vị trí này không còn khả dụng để lưu. Hãy tải lại truyện trước khi tiếp tục." });
    const previous = currentStory?.roles.find((role) => role.id === roleId)?.slots.find((slot) => slot.id === slotId);
    return mutateBackendStoryAndRefresh(storyId, () => contentRequest({
      path: `/story-slots/${slotId}`,
      method: "PUT",
      body: backendSlotUpdateBody(payload),
    }), { verifiedEditor: async () => {
      if (!previous?.pageId || currentStory?.id !== storyId) return null;
      const response = await contentRequest({ path: `/story-pages/${previous.pageId}/slots` });
      const saved = responseRows(response).map((slot) => normalizeBackendSlot(slot, previous.pageId)).find((slot) => slot.id === slotId);
      if (!saved || saved.roleId !== roleId || saved.pageId !== previous.pageId || Number(saved.x) !== Number(payload.x) || Number(saved.y) !== Number(payload.y) || Number(saved.scale) !== Number(payload.scale) || saved.flip !== Boolean(payload.flip) || Number(saved.backendStatus) !== Number(payload.backendStatus)) {
        throw new ApiError({ status: 502, code: "CONTENT_SLOT_READBACK_MISMATCH", message: "Máy chủ đã nhận cập nhật nhưng vị trí nhân vật đọc lại không khớp. Hãy tải lại truyện trước khi lưu tiếp." });
      }
      const extension = currentStory.pages.find((page) => page.id === saved.pageId)?.slotExtensions?.[slotId] || {};
      const roles = currentStory.roles.map((role) => ({ ...role, slots: (role.slots || []).map((slot) => slot.id === slotId ? withSlotExtension(saved, extension) : slot) }));
      return mergeContentMockOverlay(normalizeStory({ ...currentStory, roles }), activeUserId(), storyId);
    } });
  },
  deleteSlot: async ({ storyId, roleId, slotId, revision, currentStory: before }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}/roles/${roleId}/slots/${slotId}`, method: "DELETE", body: revisionBody({}, revision) });
    if (slotId.startsWith("mock-slot:")) {
      removeMockSlot(activeUserId(), storyId, slotId);
      return getBackendEditor({ storyId });
    }
    if (!isBackendUuid(slotId)) throw new ApiError({ status: 501, code: "CONTENT_SLOT_RESOURCE_ID_UNAVAILABLE", message: "Vị trí này không còn khả dụng để xóa. Hãy tải lại truyện trước khi tiếp tục." });
    const pageId = before.roles.flatMap((role) => role.slots || []).find((slot) => slot.id === slotId)?.pageId || "";
    await mutateBackendStoryAndRefresh(storyId, () => contentRequest({ path: `/story-slots/${slotId}`, method: "DELETE" }), { verifiedEditor: () => before });
    try { if (pageId) await removeBackendSlotCompositionReference(storyId, slotId, pageId); }
    catch (error) {
      const accepted = new ApiError({ status: 503, code: "CONTENT_SLOT_COMPOSITION_CLEANUP_FAILED", message: "Nhân vật đã được xóa nhưng bố cục chưa dọn được chuyển động/tùy chọn tham chiếu. Tải lại truyện để kiểm tra trước khi xuất bản." });
      accepted.mutationAccepted = true;
      accepted.storyId = storyId;
      accepted.cause = error;
      throw accepted;
    }
    removeMockSlot(activeUserId(), storyId, slotId);
    return mutateBackendStoryAndRefresh(storyId, async () => null);
  },
  listVocabulary: async ({ storyId, signal }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}/vocabulary`, signal });
    const editor = await getBackendEditor({ storyId, signal });
    return { items: editor.vocabulary };
  },
  addVocabulary: async ({ storyId, currentStory, revision, pageId, ...payload }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}/vocabulary`, method: "POST", body: revisionBody({ pageId, ...payload }, revision) });
    const body = backendVocabularyBody(payload);
    return mutateBackendStoryAndRefresh(storyId, () => writeVocabulary(`/story-pages/${pageId}/vocabularies`, "POST", body, payload.audioFile), {
      verifiedEditor: () => refreshVocabulary(currentStory, pageId),
      decorate: (story, result) => verifyVocabularyReadback(story, result, { pageId, word: body.wordVi, meaning: body.meaning, audioUrl: body.audioUrl, audioFile: payload.audioFile }),
    });
  },
  updateVocabulary: async ({ storyId, currentStory, vocabularyId, revision, pageId, ...payload }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}/vocabulary/${vocabularyId}`, method: "PATCH", body: revisionBody({ pageId, ...payload }, revision) });
    const body = backendVocabularyBody(payload);
    return mutateBackendStoryAndRefresh(storyId, () => writeVocabulary(`/story-vocabulary/${vocabularyId}`, "PUT", body, payload.audioFile), {
      verifiedEditor: () => refreshVocabulary(currentStory, pageId),
      decorate: (story) => verifyVocabularyReadback(story, null, { pageId, word: body.wordVi, meaning: body.meaning, audioUrl: body.audioUrl, audioFile: payload.audioFile, previous: currentStory?.vocabulary?.find(item => item.id === vocabularyId) }, vocabularyId),
    });
  },
  deleteVocabulary: async ({ storyId, currentStory, vocabularyId, revision }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}/vocabulary/${vocabularyId}`, method: "DELETE", body: revisionBody({}, revision) });
    return mutateBackendStoryAndRefresh(storyId, () => contentRequest({ path: `/story-vocabulary/${vocabularyId}`, method: "DELETE" }), {
      verifiedEditor: () => refreshVocabulary(currentStory, currentStory.vocabulary.find(word => word.id === vocabularyId).pageId, vocabularyId),
    });
  },
  listQuizzes: async ({ storyId, signal }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}/quizzes`, signal });
    return { items: await listBackendQuizzes(storyId, signal) };
  },
  addQuiz: async ({ storyId, currentStory, revision, ...payload }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}/quizzes`, method: "POST", body: revisionBody(payload, revision) });
    return saveQuizChange(currentStory, null, payload);
  },
  updateQuiz: async ({ storyId, currentStory, quizId, revision, ...payload }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}/quizzes/${quizId}`, method: "PATCH", body: revisionBody(payload, revision) });
    return saveQuizChange(currentStory, quizId, payload);
  },
  deleteQuiz: async ({ storyId, currentStory, quizId, revision }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}/quizzes/${quizId}`, method: "DELETE", body: revisionBody({}, revision) });
    return saveQuizChange(currentStory, quizId);
  },
  previewStory: ({ storyId, signal }) => featureApiModes.content === "real"
    ? getBackendEditor({ storyId, signal, includeLocalChanges: false })
    : contentRequest({ path: `/content/stories/${storyId}/preview`, signal }),
  validateStory: ({ storyId, revision }) => featureApiModes.content === "real"
    ? validateBackendStory({ storyId })
    : contentRequest({ path: `/content/stories/${storyId}/validate`, method: "POST", body: revisionBody({}, revision) }),
  getStoryGraph: async ({ storyId, signal }) => {
    const dto = await contentRequest({ path: `/storypage-template/${storyId}/graph`, signal });
    return inspectGraph(dto, storyId);
  },
  publishStory: async ({ storyId, revision, currentStory: current, checkBeforePost }) => {
    if (featureApiModes.content !== "real") return contentRequest({ path: `/content/stories/${storyId}/publish`, method: "POST", body: { revision } });
    if (current.localOnlyChanges?.hasChanges) throw new ApiError({ status: 422, code: "CONTENT_LOCAL_CHANGES_PENDING", message: "Còn thay đổi chỉ lưu trên thiết bị. Đồng bộ hoặc bỏ phần đó trước khi xuất bản." });
    if (current.hasUnverifiedComposition) throw new ApiError({ status: 422, code: "CONTENT_COMPOSITION_INVALID", message: "Có bố cục lỗi hoặc tham chiếu media/nhân vật chưa hợp lệ. Sửa các trang đó trước khi xuất bản." });
    const validation = await validateBackendStory({ storyId, story: current });
    if (!validation.valid) throw new ApiError({ status: 422, code: "CONTENT_PUBLISH_INVALID", message: validation.message });
    let graph;
    try {
      graph = await contentService.getStoryGraph({ storyId });
    } catch (cause) {
      const error = new ApiError({ status: cause.status || 503, code: "CONTENT_GRAPH_UNAVAILABLE", message: "Không kiểm tra được sơ đồ. Chưa gửi lệnh xuất bản." });
      error.graphFailure = cause.message || error.message;
      throw error;
    }
    const ids = new Set(current.reorderablePageIds);
    if (ids.size !== graph.nodes.length || graph.nodes.some(node => !ids.has(node.pageId))) {
      throw new ApiError({ status: 409, code: "CONTENT_GRAPH_CHANGED", message: "Danh sách trang vừa thay đổi. Hãy tải lại truyện trước khi xuất bản." });
    }
    if (!graph.valid) {
      const error = new ApiError({ status: 422, code: "CONTENT_GRAPH_INVALID", message: "Hãy sửa các lỗi trong sơ đồ trước khi xuất bản." });
      error.graph = graph;
      throw error;
    }
    checkBeforePost?.();
    return mutateBackendStoryAndRefresh(storyId, () => contentRequest({ path: `/story-template/${storyId}/publish`, method: "POST" }), {
      decorate: (story, publishResult) => {
        const readbackIssues = publicationReadbackIssues(story);
        if (readbackIssues.length) {
          const unconfirmed = new ApiError({
            status: 503,
            code: "CONTENT_PUBLISH_READBACK_INCOMPLETE",
            message: "Yêu cầu xuất bản có thể đã được thực hiện, nhưng chưa thể xác nhận toàn bộ nội dung. Hãy tải lại truyện để kiểm tra trước khi tiếp tục.",
          });
          unconfirmed.mutationAccepted = true;
          unconfirmed.storyId = storyId;
          throw unconfirmed;
        }
        return { ...story, publishMessage: publishResult?.message || "" };
      },
    });
  },
  setStoryVisibility: ({ storyId, visible, revision }) => {
    if (featureApiModes.content === "real") throw new ApiError({ status: 501, message: "Chưa hỗ trợ đổi trạng thái hiển thị truyện." });
    return contentRequest({ path: `/content/stories/${storyId}/visibility`, method: "PUT", body: { visible, revision } });
  },
  hideStory: ({ storyId, revision }) => featureApiModes.content === "real"
    ? mutateBackendStoryAndRefresh(storyId, () => contentRequest({ path: `/story-template/${storyId}/unpublish`, method: "POST" }))
    : contentRequest({ path: `/content/stories/${storyId}/hide`, method: "POST", body: { revision } }),
  listAssets,
  deleteAsset,
  getStatistics: ({ signal } = {}) => getBackendStatistics(signal),
  uploadAsset,
  uploadContentAudio,
};

async function prepareStoryWrite(name, params, queuedStory) {
  const { storyId, pageId, roleId, slotId, vocabularyId } = params;
  const cached = queuedStory || params.currentStory;
  const headerOnly = ["updateStory", "hideStory", "updatePage", "addPage", "addRole", "reorderPages"].includes(name);
  const story = name === "publishStory" ? await getBackendEditor({ storyId })
    : cached || await (headerOnly ? getBackendStory({ storyId }) : getBackendEditor({ storyId }));
  const user = activeUserId();
  if (story.id !== storyId || user === "unknown" || story.createBy?.toLowerCase() !== user.toLowerCase()) {
    throw new ApiError({ status: 403, code: "CONTENT_NOT_OWNER", message: "Bạn chỉ có thể chỉnh sửa truyện do mình tạo." });
  }
  const next = { ...params, currentStory: story.pages ? story : undefined };
  const page = story.pages?.find(item => item.id === pageId);
  if (name === "saveChoice" || params.branchPatch) {
    if (!Array.isArray(page?.outgoingChoices)) throw new Error("Chưa tải đủ dữ liệu nhánh của trang.");
    if (story.status === "published") throw new Error("Hãy gỡ xuất bản trước khi sửa nhánh.");
    if (params.branchPatch?.isEndingPage && page.outgoingChoices.length) throw new Error("Gỡ các lựa chọn đi tiếp trước khi đặt trang kết thúc.");
  }
  const role = story.roles?.find(item => item.id === roleId);
  const slot = role?.slots.find(item => item.id === slotId);
  const word = story.vocabulary?.find(item => item.id === vocabularyId);
  if ((["updateRole", "deleteRole", "addSlot"].includes(name) && !role) ||
      (["updateSlot", "deleteSlot"].includes(name) && (!slot || (pageId && pageId !== slot.pageId))) ||
      (["addSlot", "deletePage", "addVocabulary", "updateVocabulary"].includes(name) && !page) ||
      (["updateVocabulary", "deleteVocabulary"].includes(name) && (!word || (pageId && word.pageId !== pageId)))) {
    throw new ApiError({ status: 409, code: "CONTENT_ENTITY_MISMATCH", message: "Không tìm thấy nội dung này trong truyện. Hãy tải lại để kiểm tra." });
  }
  if (name === "deletePage") {
    const hasChoices = page.outgoingChoices?.length || story.pages.some(item => item.outgoingChoices?.some(choice => choice.targetPageId === pageId));
    const message = hasChoices ? "Hãy gỡ các lựa chọn đi vào hoặc đi ra trước khi xóa trang."
      : page.isStartPage && story.reorderablePageIds.length > 1 ? "Hãy chọn trang bắt đầu khác trước khi xóa trang này."
      : story.quizzes.some(quiz => quiz.pageId === pageId) ? "Hãy xóa câu hỏi của trang trước." : "";
    if (message) throw new ApiError({ status: 422, code: "CONTENT_PAGE_IN_USE", message });
  }
  if (name === "addSlot" && (page.slotsUnavailable || role.slots.some(item => item.pageId === pageId))) {
    throw new ApiError({ status: 422, code: "CONTENT_SLOT_DUPLICATE", message: page.slotsUnavailable ? "Chưa tải được vị trí nhân vật. Hãy tải lại trang." : "Nhân vật này đã có mặt trên trang." });
  }
  if (name === "updateStory") {
    next.status = story.backendStatus;
    next.coverImageUrl ??= story.coverImageUrl;
  }
  if (name === "updateRole") {
    next.storyRoleType ??= role.storyRoleType;
    next.category ??= role.category;
    next.description ??= role.description;
    next.canFly ??= role.canFly;
    next.canSwim ??= role.canSwim;
    next.custom ??= role.custom;
    next.status = role.status;
    next.requiresParentApproval = role.requiresParentApproval;
    next.defaultAssetUrl ??= role.defaultAssetUrl;
  }
  if (name === "updateSlot") next.backendStatus = slot.backendStatus;
  if (name === "updateVocabulary") next.audioUrl ??= word.audioUrl;
  return next;
}

// Serialize the complete preflight/write/read-back operation, including callers
// outside React Query (media and composition extensions). This is per browser
// module only; the server still needs a revision/ETag for cross-client conflicts.
const storyWrites = new Map();
for (const name of ["updateStory", "addPage", "updatePage", "saveChoice", "deletePage", "reorderPages", "addRole", "updateRole", "deleteRole", "addSlot", "updateSlot", "deleteSlot", "addVocabulary", "updateVocabulary", "deleteVocabulary", "addQuiz", "updateQuiz", "deleteQuiz", "publishStory", "hideStory"]) {
  const operation = contentService[name];
  contentService[name] = (params) => {
    if (featureApiModes.content !== "real") {
      const { currentStory: _currentStory, ...mockParams } = params;
      return operation(mockParams);
    }
    const key = `${activeUserId()}:${params.storyId}`;
    const next = (storyWrites.get(key) || Promise.resolve()).then(async previous => {
      const prepared = await prepareStoryWrite(name, params, previous);
      if (key !== `${activeUserId()}:${params.storyId}`) throw new ApiError({ status: 403, message: "Tài khoản đã thay đổi. Hãy mở lại truyện." });
      return operation(prepared);
    });
    storyWrites.set(key, next);
    const clear = () => { if (storyWrites.get(key) === next) storyWrites.delete(key); };
    void next.then(clear, clear);
    return next;
  };
}
