import { apiRequest } from "../../../lib/api/httpClient";
import { mapBooks } from "./familyStoryService";
import { mapPage } from "./parentCatalogService";
import { buildParentReader } from "./parentReaderModel";
import { mapReaderQuizzes } from "./parentReaderActivities";
import { mapVocabularyDto } from "../../content/services/vocabularyContract";

const get = (path, signal) => apiRequest({ path, signal, forceReal: true });
const belongs = (value, id) => typeof value === "string" && value.toLowerCase() === id.toLowerCase();

export function rows(data, field, id) {
  const seen = new Set();
  if (!Array.isArray(data)) throw new Error("Không đọc được danh sách nội dung.");
  for (const row of data) {
    if (!belongs(row?.[field], id) || typeof row.id !== "string" || !row.id.trim() || seen.has(row.id.toLowerCase())) {
      throw new Error("Nội dung không khớp với truyện hoặc trang đang mở.");
    }
    seen.add(row.id.toLowerCase());
  }
  return data;
}

// The reader uses Active for visible elements. Draft elements are visible only in this private preview.
function visible(data) {
  return data.filter(row => [0, 2, "Draft", "Active"].includes(row.status)).map(row => ({ ...row, status: 2 }));
}

export async function getFamilyBook(userId, storyId, signal) {
  const row = await get("/story-custom/" + encodeURIComponent(storyId), signal);
  const [book] = mapBooks([row], userId, false);
  if (!book || !belongs(book.id, storyId)) throw new Error("Không thể xác nhận truyện gia đình đã chọn.");
  return book;
}

// The custom page list can omit navigation properties. Fetch only missing
// branches, leaving genuine legacy pages and explicit endings alone.
export async function completeFamilyChoices(pages, signal, guard) {
  const pending = pages.filter(page => page.isEndingPage === false &&
    (page.outgoingChoices == null || (Array.isArray(page.outgoingChoices) && !page.outgoingChoices.length)));
  const ids = new Map(pages.map(page => [page.id.toLowerCase(), page.id]));
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(4, pending.length) }, async () => {
    try {
      while (next < pending.length) {
        signal?.throwIfAborted();
        guard?.();
        const page = pending[next++];
        const path = "/story-pages-custom/" + encodeURIComponent(page.id) + "/choices";
        const choices = rows(await get(path, signal), "sourcePageId", page.id);
        if (choices.some(choice => typeof choice.targetPageId !== "string" || !ids.has(choice.targetPageId.toLowerCase()))) {
          throw new Error("Nhánh đang trỏ tới trang ngoài bản sao.");
        }
        page.outgoingChoices = choices;
      }
    } catch (error) {
      next = pending.length;
      throw error;
    }
  }));
  // Preserve the resource IDs used by the API and align only references.
  for (const page of pages) {
    if (!Array.isArray(page.outgoingChoices)) continue;
    page.outgoingChoices = page.outgoingChoices.map(choice => ({
      ...choice,
      sourcePageId: belongs(choice?.sourcePageId, page.id) ? page.id : choice?.sourcePageId,
      targetPageId: typeof choice?.targetPageId === "string"
        ? ids.get(choice.targetPageId.toLowerCase()) ?? choice.targetPageId
        : choice?.targetPageId,
    }));
  }
  return pages;
}

export async function readCopiedPages(storyId, guard) {
  const data = await get("/storypage-custom/pages/" + encodeURIComponent(storyId));
  return completeFamilyChoices(rows(data, "storyCustomId", storyId), undefined, guard);
}

export async function loadFamilyPreview(userId, storyId, signal) {
  const book = await getFamilyBook(userId, storyId, signal);
  const id = encodeURIComponent(storyId);
  const [pageRows, roleRows] = await Promise.all([
    get("/storypage-custom/pages/" + id, signal),
    get("/story-custom/" + id + "/roles", signal),
  ]);
  const roles = visible(rows(roleRows, "storyCustomId", storyId)).map(role => ({
    ...role, storyTemplateId: book.id,
  }));
  const pages = visible(rows(pageRows, "storyCustomId", storyId)).map(row => {
    if (!Number.isInteger(row.pageNumber) || row.pageNumber < 1) throw new Error("Số trang không hợp lệ.");
    return mapPage({ ...row, storyTemplateId: book.id });
  }).sort((a,b) => a.pageNumber - b.pageNumber);
  await completeFamilyChoices(pages, signal);
  return { id: book.id, title: book.title, imageUrl: book.coverImageUrl, pages, roles };
}

export function hasForeignNarration(page) {
  const foreignAsset = id => /^page-audio:/i.test(id) && !belongs(id, "page-audio:" + page.id);
  return page.assets?.some(asset => foreignAsset(asset.id)) ||
    page.audioTracks?.some(track => foreignAsset(track.assetId) ||
      (/^page-audio-track:/i.test(track.id) && !belongs(track.id, "page-audio-track:" + page.id)));
}

export async function loadFamilyPage(story, page, signal) {
  const path = "/story-pages-custom/" + encodeURIComponent(page.id);
  const slots = visible(rows(await get(path + "/slots", signal), "storyPageCustomId", page.id));
  const mapped = slots.map(slot => ({
    ...slot, storyPageTemplateId: page.id, storyRoleTemplateId: slot.storyRoleCustomId,
  }));
  const model = buildParentReader({ ...story, pages: [page] }, story.roles, { [page.id]: mapped });
  const [current] = model.pages;
  if (hasForeignNarration(current)) {
    throw new Error("Lời kể đang tham chiếu trang cũ. Hãy kiểm tra bản sao.");
  }
  return model;
}

export async function familyQuizzes(model, signal) {
  const [page] = model.pages;
  const data = await get("/story-pages-custom/" + encodeURIComponent(page.id) + "/quizzes", signal);
  const questions = visible(rows(data, "storyPageCustomId", page.id)).map(row => ({
    ...row, storyPageTemplateId: page.id,
  }));
  if (Object.keys(page.quizExtensions || {}).some(id => !questions.some(q => belongs(q.id, id)))) {
    throw new Error("Phản hồi câu hỏi đang tham chiếu bản cũ.");
  }
  return mapReaderQuizzes(model, questions);
}

export async function familyVocabulary(pageId, signal) {
  const data = await get("/story-pages-custom/" + encodeURIComponent(pageId) + "/vocabularies", signal);
  return rows(data, "storyPageCustomId", pageId).map(row => mapVocabularyDto({
    ...row, storyPageTemplateId: pageId, audioUrl: row.audioUrlVi,
  }, pageId));
}
