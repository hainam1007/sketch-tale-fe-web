import { moduleApiRequest } from "../../../lib/api/featureApi";
import { ApiError } from "../../../lib/api/errors";
import { readField } from "./parentReaderModel";
import { mapVocabularyDto } from "../../content/services/vocabularyContract";

function invalid(message) { throw new ApiError({ status: 502, code: "PARENT_READER_ACTIVITIES_INVALID", message }); }
function rows(value) {
  const result = Array.isArray(value) ? value : value?.items;
  if (!Array.isArray(result)) invalid("Không đọc được hoạt động của truyện.");
  return result;
}
const sameId = (a, b) => typeof a === "string" && typeof b === "string" && a.toLowerCase() === b.toLowerCase();

export async function getReaderVocabulary({ pageId, signal }) {
  const data = await moduleApiRequest("parentCatalog", { path: `/story-pages/${encodeURIComponent(pageId)}/vocabularies`, signal });
  return rows(data).map(row => {
    try { return mapVocabularyDto(row, pageId); }
    catch { invalid("Từ vựng không khớp với trang đang đọc hoặc không đúng hợp đồng API."); }
  });
}

export async function getReaderQuizzes({ story, signal }) {
  const data = await moduleApiRequest("parentCatalog", { path: `/story-template/${encodeURIComponent(story.id)}/quizzes`, signal });
  return mapReaderQuizzes(story, data);
}

export function mapReaderQuizzes(story, data) {
  const owners = new Map();
  const seen = new Set();
  for (const page of story.pages) for (const [id, extension] of Object.entries(page.quizExtensions || {})) {
    if (owners.has(id.toLowerCase())) invalid("Một câu hỏi đang được gắn với nhiều trang.");
    owners.set(id.toLowerCase(), { pageId: page.id, feedback: extension.feedback || "" });
  }
  return rows(data).filter(row => readField(row, "status") === 2 || String(readField(row, "status")).toLowerCase() === "active").map(row => {
    const id = readField(row, "id");
    const storyId = readField(row, "storyTemplateId");
    if (typeof id !== "string" || !id.trim() || seen.has(id.toLowerCase())) invalid("Mã câu hỏi bị thiếu hoặc trùng.");
    seen.add(id.toLowerCase());
    if (storyId != null && !sameId(storyId, story.id)) invalid("Câu hỏi không thuộc truyện đang đọc.");
    const nativeId = readField(row, "storyPageTemplateId");
    const legacy = !nativeId || nativeId === "00000000-0000-0000-0000-000000000000";
    const page = story.pages.find(item => sameId(item.id, nativeId));
    if (legacy ? !sameId(storyId, story.id) : !page) invalid("Câu hỏi không thuộc truyện đang đọc.");
    const owner = owners.get(id.toLowerCase());
    if (page && owner && !sameId(owner.pageId, page.id)) invalid("Phản hồi câu hỏi không khớp với trang đang đọc.");
    const question = readField(row, "questionText");
    if (typeof question !== "string" || !question.trim()) invalid("Câu hỏi chưa có nội dung.");
    let options = readField(row, "options");
    if (!Array.isArray(options) || !options.length) {
      try { options = JSON.parse(readField(row, "optionsJson")); } catch { invalid("Không đọc được lựa chọn trả lời."); }
    }
    const correctIndex = readField(row, "correctOptionIndex");
    if (!Array.isArray(options) || options.length < 2 || options.some(option => typeof option !== "string" || !option.trim()) || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) invalid("Câu hỏi có nội dung hoặc đáp án không hợp lệ.");
    return { id, question, imageUrl: readField(row, "questionPicUrl") || "", audioUrl: readField(row, "questionAudioUrl") || "", options, correctIndex, ...owner, ...(page && { pageId: page.id }) };
  });
}
