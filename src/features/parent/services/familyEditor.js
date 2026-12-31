import { quizAnswerError } from "../../../lib/quizAnswers";
import { requireFamilyConnection } from "./parentSession";
import { apiRequest } from "../../../lib/api/httpClient";
import { mapBooks } from "./familyStoryService";
import { completeFamilyChoices, hasForeignNarration, rows } from "./familyPreview";
import { reuseActivities } from "./familyActivities.js";
import { mapPage } from "./parentCatalogService";
import { buildParentReader } from "./parentReaderModel";
import { inspectGraph } from "../../content/services/storyGraph";
import {
  EMPTY_STORY_COMPOSITION_JSON,
  isApiStringPlaceholder,
  parseStoryComposition,
} from "../../content/services/storyComposition";

const enc = encodeURIComponent;
export const sameDraftId = (a, b) =>
  typeof a === "string" && typeof b === "string" && a.toLowerCase() === b.toLowerCase();
const get = (path, signal) => apiRequest({ path, signal, forceReal: true });
const active = (row) => [2, "Active"].includes(row.status);
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const invalid = (message) => {
  throw new Error(message);
};

export function renderDraft(data, page) {
  const roles = data.role.map((role) => ({
    ...role,
    storyTemplateId: data.story.id,
  }));
  const slots = data.slot
    .filter((slot) => slot.storyPageCustomId === page.id)
    .map((slot) => ({
      ...slot,
      storyPageTemplateId: page.id,
      storyRoleTemplateId: slot.storyRoleCustomId,
    }));
  const model = buildParentReader(
    {
      id: data.story.id,
      title: data.story.title,
      imageUrl: data.story.coverImageUrl,
      pages: [mapPage({ ...page, storyTemplateId: data.story.id })],
    },
    roles,
    { [page.id]: slots },
  );
  const [current] = model.pages;
  const quizIds = new Set(
    data.quiz.filter((q) => sameDraftId(q.storyPageCustomId, page.id)).map((q) => q.id.toLowerCase()),
  );
  if (
    Object.keys(current.quizExtensions || {}).some((id) => !quizIds.has(id.toLowerCase())) ||
    hasForeignNarration(current)
  ) {
    invalid(
      "Trang " +
        page.pageNumber +
        " còn tham chiếu bản gốc. Đã khóa chỉnh sửa để bảo toàn bố cục.",
    );
  }
  return model;
}

export function checkGraph(data) {
  return inspectGraph(
    {
      storyTemplateId: data.story.id,
      validationWarnings: [],
      isGraphValid: true,
      nodes: data.page.map((page) => ({ ...page, pageId: page.id })),
    },
    data.story.id,
  ).issues;
}

async function draftStory(userId, storyId, signal) {
  const id = enc(storyId);
  const story = await get("/story-custom/" + id, signal);
  const [book] = mapBooks([story], userId, false);
  if (book?.id !== storyId.toLowerCase() || book.status !== "Draft")
    invalid("Chỉ có thể chỉnh sửa bản nháp của bạn.");
  return story;
}

export async function loadDraft(userId, storyId, signal, reuse) {
  const id = enc(storyId);
  const story = await draftStory(userId, storyId, signal);
  const [pages, roles] = await Promise.all([
    get("/storypage-custom/pages/" + id, signal),
    get("/story-custom/" + id + "/roles", signal),
  ]);
  const data = {
    story,
    page: rows(pages, "storyCustomId", storyId).sort(
      (a, b) => a.pageNumber - b.pageNumber,
    ),
    role: rows(roles, "storyCustomId", storyId),
    slot: [],
    choice: [],
    quiz: [],
    word: [],
  };
  if (
    pages.length !== story.totalPageNumbers ||
    !story.educationThemeId ||
    ![...pages, ...roles].every(active)
  ) {
    invalid("Thông tin hoặc số trang chưa khớp. Chưa thể mở trình chỉnh sửa.");
  }
  await completeFamilyChoices(pages, signal);
  const retained = reuseActivities(data, reuse);
  const batchQuizzes = !reuse && pages.length > 1;
  const tasks = [];
  for (const page of pages) {
    data.choice.push(...rows(page.outgoingChoices, "sourcePageId", page.id));
    if (retained.has(page.id)) continue;
    for (const [kind, suffix] of [
      ["slot", "slots"],
      ["quiz", "quizzes"],
      ["word", "vocabularies"],
    ]) {
      if (batchQuizzes && kind === "quiz") continue;
      tasks.push(async () => {
        const result = await get(
          "/story-pages-custom/" + enc(page.id) + "/" + suffix,
          signal,
        );
        const items = rows(result, "storyPageCustomId", page.id);
        data[kind].push(...items.map(item => ({ ...item, storyPageCustomId: page.id })));
      });
    }
  }
  let next = 0;
  let failed = false;
  await Promise.all(
    Array.from({ length: Math.min(4, tasks.length) }, async () => {
      try {
        while (!failed && next < tasks.length) {
          signal?.throwIfAborted();
          await tasks[next++]();
        }
      } catch (error) {
        failed = true;
        throw error;
      }
    }),
  );
  // Complete the credit-checked page reads before requesting the full quiz list.
  if (batchQuizzes) {
    const quizzes = await get("/story-custom/" + id + "/quizzes", signal);
    const ids = new Map(pages.map(page => [page.id.toLowerCase(), page.id]));
    if (!Array.isArray(quizzes) || quizzes.some(quiz =>
      typeof quiz?.storyPageCustomId !== "string" || !ids.has(quiz.storyPageCustomId.toLowerCase()) ||
      typeof quiz.id !== "string" || !quiz.id.trim()
    )) invalid("Câu hỏi tham chiếu trang không thuộc bản nháp.");
    if (new Set(quizzes.map(quiz => quiz.id.toLowerCase())).size !== quizzes.length)
      invalid("Mã câu hỏi bị trùng.");
    data.quiz = quizzes.map(quiz => ({
      ...quiz, storyPageCustomId: ids.get(quiz.storyPageCustomId.toLowerCase()),
    }));
  }
  const roleIds = new Map(roles.map(role => [role.id.toLowerCase(), role.id]));
  data.slot = data.slot.map(slot => ({
    ...slot,
    storyRoleCustomId: typeof slot.storyRoleCustomId === "string"
      ? roleIds.get(slot.storyRoleCustomId.toLowerCase()) ?? slot.storyRoleCustomId
      : slot.storyRoleCustomId,
  }));
  for (const kind of ["role", "choice", "slot", "quiz", "word"]) {
    data[kind].sort((a, b) => a.id.localeCompare(b.id));
    if (new Set(data[kind].map((row) => row.id.toLowerCase())).size !== data[kind].length)
      invalid("Mã nội dung bị trùng.");
  }
  if (
    ![...data.quiz, ...data.slot].every(active) ||
    data.quiz.some((q) => !Array.isArray(q.options)) ||
    data.choice.some((c) => !pages.some((p) => p.id === c.targetPageId))
  )
    invalid("Bản sao còn tham chiếu sai hoặc thiếu nội dung.");
  checkGraph(data);
  for (const page of pages) renderDraft(data, page);
  return data;
}

export function records(data, kind, pageId) {
  if (kind === "story") return [data.story];
  if (kind === "role" || kind === "page") return data[kind];
  return data[kind].filter(
    (row) =>
      sameDraftId(kind === "choice" ? row.sourcePageId : row.storyPageCustomId, pageId),
  );
}

export function deletionBlock(data, kind, row, page) {
  const id = row.id.trim().toLowerCase();
  const refersToRow = value => typeof value === "string" && value.trim().toLowerCase() === id;
  if (kind === "role" && data.slot.some(slot => refersToRow(slot.storyRoleCustomId)))
    return "Hãy gỡ vai khỏi các trang trước.";
  if (
    kind === "page" &&
    (row.isStartPage ||
      data.choice.some(
        (c) => refersToRow(c.targetPageId) || refersToRow(c.sourcePageId),
      ) ||
      [...data.slot, ...data.word, ...data.quiz].some(
        (item) => refersToRow(item.storyPageCustomId),
      ))
  )
    return "Hãy chuyển trang bắt đầu và gỡ liên kết, nhân vật, quiz, từ vựng trước khi xóa.";
  if (kind === "slot" || kind === "quiz") {
    if (!page) return "Không tìm thấy trang để kiểm tra bố cục.";
    const { value, issues } = parseStoryComposition(page.compositionJson);
    if (issues.length) return "Không thể kiểm tra bố cục. Chưa thể xóa.";
    const extensions = kind === "slot" ? value?.slotExtensions : value?.quizExtensions;
    // The reader uses the legacy sequence only when modern clips are absent.
    const animated = kind === "slot" && (value?.animationClips?.length
      ? value.animationClips.some(clip => refersToRow(clip.targetId))
      : Array.isArray(value?.sequence) && value.sequence.some(step => refersToRow(step?.slotId)));
    if (animated || Object.keys(extensions ?? {}).some(refersToRow))
      return "Bố cục còn dùng mục này. Chưa thể xóa.";
  }
  return "";
}

const fields = {
  story: "educationThemeId title description coverImageUrl ageGroup",
  role: "storyRoleType roleName description allowCustomCharacter category canFly canSwim requiresParentApproval defaultAssetUrl",
  page: "rawText backgroundUrl compositionJson isStartPage isEndingPage choicePromptText",
  slot: "storyRoleCustomId posX posY scale flipHorizontal",
  choice: "targetPageId choiceText displayOrder requiredCanFly requiredCanSwim",
  quiz: "questionText options correctOptionIndex",
  word: "wordVi wordEn meaning ipa",
};
const paths = {
  story: "story-custom",
  role: "story-role-custom",
  page: "storypage-custom",
  slot: "story-slots-custom",
  choice: "story-choices-custom",
  quiz: "story-quiz-custom",
  word: "story-vocabulary-custom",
};

export function draftOperation(data, kind, pageId, row, files, remove = false) {
  const id = enc(data.story.id);
  const page = data.page.find((p) => p.id === pageId);
  const path = row.id
    ? "/" +
      paths[kind] +
      (remove && kind === "page" ? "/story-pages/" : "/") +
      enc(row.id)
    : kind === "role"
      ? "/story-custom/" + id + "/role"
      : kind === "page"
        ? "/storypage-custom/" + id + "/page"
        : "/story-pages-custom/" +
          enc(pageId) +
          "/" +
          (kind === "word" ? "vocabularies" : kind);
  if (row.id && !records(data, kind, pageId).some((r) => r.id === row.id))
    invalid("Không tìm thấy mục cần sửa.");
  if (remove) {
    const reason = deletionBlock(data, kind, row, page);
    if (reason || !row.id || kind === "story")
      invalid(reason || "Không thể xóa mục này.");
    return { method: "DELETE", path, kind, pageId, id: row.id };
  }
  if (kind === "page") {
    if (row.isEndingPage && row.outgoingChoices?.length)
      invalid("Trang kết thúc không thể có nhánh đi tiếp.");
    const parsed = parseStoryComposition(row.compositionJson);
    if (parsed.issues.length || !["supported", "legacy"].includes(parsed.kind))
      invalid("Kiểm tra lại bố cục và thời gian phụ đề.");
  }
  if (kind === "choice") {
    const others = records(data, kind, pageId).filter(
      (item) => item.id !== row.id,
    );
    if (
      page.isEndingPage ||
      !row.targetPageId ||
      row.targetPageId === pageId ||
      others.length >= 3 ||
      others.some(
        (c) =>
          c.displayOrder === row.displayOrder ||
          c.targetPageId === row.targetPageId,
      )
    )
      invalid(
        "Kiểm tra trang đích và thứ tự. Mỗi trang có tối đa ba nhánh khác nhau và không phải trang kết thúc.",
      );
  }
  if (kind === "quiz") {
    const error = quizAnswerError(row.options, row.correctOptionIndex);
    if (error) invalid(error);
  }
  const required = {
    story: ["title"],
    role: ["roleName"],
    choice: ["choiceText"],
    quiz: ["questionText"],
    word: ["wordVi", "wordEn", "meaning", "ipa"],
  };
  if (required[kind]?.some((key) => !row[key]?.trim()))
    invalid("Vui lòng điền đầy đủ nội dung, không chỉ nhập khoảng trắng.");
  if (
    kind === "slot" &&
    !data.role.some((role) => role.id === row.storyRoleCustomId)
  )
    invalid("Chọn vai thuộc truyện này.");
  if (
    kind === "choice" &&
    !data.page.some((target) => target.id === row.targetPageId)
  )
    invalid("Trang đích không thuộc truyện này.");
  const keys = fields[kind].split(" ");
  if (row.id && ["page", "role", "slot", "quiz"].includes(kind))
    keys.push("status");
  if (row.id && kind === "page") keys.push("pageNumber");
  const values = Object.fromEntries(keys.map((key) => [key, row[key]]));
  let body = values;
  if (["page", "quiz", "choice", "word"].includes(kind)) {
    body = new FormData();
    for (const [key, value] of Object.entries({ ...values, ...files })) {
      for (const item of [].concat(value))
        if (item != null) body.append(key, item);
    }
  }
  const mediaFields = {
    backgroundFile: "backgroundUrl",
    choicePromptAudioFile: "choicePromptAudioUrl",
    audioViFile: "audioUrlVi",
    audioEnFile: "audioUrlEn",
    audioFile: {
      page: "audioNarrationUrl",
      choice: "choiceAudioUrl",
      quiz: "questionAudioUrl",
    }[kind],
    iconFile: "choiceIconUrl",
    picFile: "questionPicUrl",
  };
  const uploads = Object.entries(mediaFields)
    .filter(([name]) => files[name])
    .map(([, key]) => [key, row[key]]);
  return {
    method: row.id ? "PUT" : "POST",
    path,
    body,
    kind,
    pageId,
    id: row.id,
    values,
    uploads,
  };
}

export function reorder(data, ids) {
  if (
    ids.length !== data.page.length ||
    new Set(ids).size !== ids.length ||
    data.page.some((p) => !ids.includes(p.id))
  )
    invalid("Danh sách trang không đầy đủ.");
  return {
    method: "PUT",
    path: "/storypage-custom/" + enc(data.story.id) + "/reorder-pages",
    body: { orderedPageIds: ids },
    kind: "order",
  };
}

// Some responses only include an ID. Validate any returned fields before
// trusting that ID, then still require a full read-back of the saved row.
function matchesCreateResponse(base, op, result) {
  const parentField = {
    page: "storyCustomId",
    choice: "sourcePageId",
    quiz: "storyPageCustomId",
    role: "storyCustomId",
    slot: "storyPageCustomId",
    word: "storyPageCustomId",
  }[op.kind];
  if (!parentField) return true;
  const parentId = parentField === "storyCustomId" ? base.story.id : op.pageId;
  if (Object.hasOwn(result, parentField) &&
      (typeof result[parentField] !== "string" ||
       result[parentField].trim().toLowerCase() !== parentId.toLowerCase()))
    return false;
  return matchesFields(result, op, base.page.length === 0, true);
}

export function verified(data, op) {
  if (op.kind === "order") {
    const expected = op.body.orderedPageIds;
    // Reordering assigns contiguous page numbers starting at one.
    return data.page.length === expected.length && data.page.every(
      (page, index) => sameDraftId(page.id, expected[index]) && page.pageNumber === index + 1,
    );
  }
  if (!op.id) return false;
  if (op.method === "DELETE") {
    // A moved item is still present. Delete verification loads the entire story.
    const target = op.id.trim().toLowerCase();
    return !data[op.kind].some(item => item.id.trim().toLowerCase() === target);
  }
  const row = records(data, op.kind, op.pageId).find(
    (item) => sameDraftId(item.id, op.id),
  );
  if (!row) return false;
  for (const [key, previous] of op.uploads || []) {
    const value = typeof row[key] === "string" ? row[key].trim() : "";
    if (!value || isApiStringPlaceholder(value) || value === String(previous ?? "").trim())
      return false;
  }
  return matchesFields(row, op, data.page.length === 1);
}

function matchesValue(kind, key, actual, expected) {
  // CharacterSlotCustomDto stores these three numbers as System.Single.
  if (kind === "slot" && ["posX", "posY", "scale"].includes(key)) {
    return Number.isFinite(actual) && Number.isFinite(expected) &&
      Number.isFinite(Math.fround(expected)) && Math.fround(actual) === Math.fround(expected);
  }
  if (key === "targetPageId" || key === "storyRoleCustomId")
    return sameDraftId(actual, expected);
  return equal(actual ?? "", expected ?? "");
}

function matchesFields(row, op, firstPage, partial = false) {
  return Object.entries(op.values).every(
    ([key, value]) =>
      (partial && !Object.hasOwn(row, key)) ||
      (key === "backgroundUrl" &&
        op.uploads?.some(([name]) => name === "backgroundUrl")) ||
      (key === "isStartPage" &&
        op.method === "POST" &&
        firstPage &&
        row.isStartPage === true) ||
      matchesValue(op.kind, key, row[key], value),
  );
}

// Reuse already validated activities outside the edited page. A role or a
// destructive operation can affect any page and needs a complete check.
async function checkDraft(userId, base, op) {
  if (op.kind === "story")
    return { ...base, story: await draftStory(userId, base.story.id) };
  if (op.kind === "role" || op.method === "DELETE" || op.kind === "order")
    return loadDraft(userId, base.story.id);
  return loadDraft(userId, base.story.id, undefined, {
    base,
    pageId: op.pageId,
  });
}

export async function saveDraft(
  userId,
  base,
  op,
  guard,
  markSent,
  rememberCreated,
) {
  const run = async () => {
    guard();
    requireFamilyConnection();
    const current = await checkDraft(userId, base, op);
    if (!equal(current, base))
      invalid("Truyện đã thay đổi ở tab khác. Hãy tải lại trước khi lưu.");
    guard();
    requireFamilyConnection();
    markSent();
    const result = await apiRequest({
      method: op.method,
      path: op.path,
      body: op.body,
      forceReal: true,
      skipRefresh: true,
    }).catch((error) => {
      error.phase = "write";
      throw error;
    });
    guard();
    if (op.method === "POST") {
      const id = result?.id;
      op.id = typeof id === "string" && !isApiStringPlaceholder(id) ? id.trim() : undefined;
      // A matching old row cannot prove that a new row was created.
      if (op.id && base[op.kind].some(row =>
        row.id.trim().toLowerCase() === op.id.toLowerCase()
      )) {
        op.reusedId = true;
        op.id = undefined;
      }
      if (op.id && !matchesCreateResponse(base, op, result)) {
        op.responseMismatch = true;
        op.id = undefined;
      }
      if (op.id || op.reusedId || op.responseMismatch) rememberCreated?.(op);
    }
    return checkDraft(userId, base, op);
  };
  return navigator.locks
    ? navigator.locks.request(
        "family-draft:" + userId + ":" + base.story.id,
        run,
      )
    : run();
}

export const sections = {
  story: "Thông tin",
  role: "Vai nhân vật",
  page: "Trang truyện",
  slot: "Vị trí",
  choice: "Nhánh",
  quiz: "Câu hỏi",
  word: "Từ vựng",
};
export function newRow(kind, data, pageId) {
  return {
    role: {
      roleName: "",
      storyRoleType: 2,
      category: 0,
      canFly: false,
      canSwim: false,
      allowCustomCharacter: false,
      requiresParentApproval: false,
    },
    page: {
      rawText: "",
      isStartPage: !data.page.length,
      isEndingPage: false,
      compositionJson: EMPTY_STORY_COMPOSITION_JSON,
    },
    slot: {
      storyRoleCustomId: data.role[0]?.id || "",
      posX: 50,
      posY: 50,
      scale: 1,
      flipHorizontal: false,
    },
    choice: {
      targetPageId: data.page.find((p) => p.id !== pageId)?.id || "",
      displayOrder:
        data.choice.filter((c) => c.sourcePageId === pageId).length + 1,
      requiredCanFly: false,
      requiredCanSwim: false,
    },
    quiz: { options: ["", ""], correctOptionIndex: 0 },
    word: {},
  }[kind];
}
