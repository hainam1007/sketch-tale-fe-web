import { moduleApiRequest } from "../../../lib/api/featureApi";
import { ApiError } from "../../../lib/api/errors";
import { readerPageFields } from "../../content/services/readerBranches";
import { templateSnapshot } from "./familyClone";
import { createReaderAssembler, prepareReaderPage } from "./parentReaderModel";
import { normalizeApiPageBackground, normalizeApiPageComposition, normalizeApiPageText } from "../../content/services/storyComposition";

function asRows(response) {
  const rows = Array.isArray(response) ? response : response?.items;
  if (!Array.isArray(rows) || rows.some((item) => !item || typeof item !== "object" || Array.isArray(item) || typeof (item.id ?? item.Id) !== "string")) {
    throw new ApiError({ status: 502, code: "PARENT_CATALOG_RESPONSE_INVALID", message: "Chưa thể tải nội dung lúc này. Vui lòng thử lại." });
  }
  return rows;
}

function isPublishedStory(story) {
  const status = story?.status ?? story?.Status;

  // CommonStatus in the current Swagger contract: Draft=0, Pending=1,
  // Active=2, Inactive=3, Archived=4. Accept names as well for a future
  // string-enum serializer, but fail closed on missing/unknown values.
  if (Number.isInteger(status) && status >= 0 && status <= 4) {
    return status === 2;
  }

  if (typeof status === "string") {
    const normalized = status.trim().toLowerCase();
    if (["draft", "pending", "active", "inactive", "archived", "published"].includes(normalized)) {
      return normalized === "active" || normalized === "published";
    }
  }

  throw new ApiError({
    status: 502,
    code: "PARENT_STORY_STATUS_INVALID",
    message: "Chưa thể xác định truyện này đã sẵn sàng để đọc. Vui lòng thử lại sau.",
  });
}

export function mapPage(page) {
  const pageNumber = page.pageNumber ?? page.PageNumber;
  return {
    id: page.id ?? page.Id,
    storyId: page.storyTemplateId ?? page.StoryTemplateId,
    pageNumber,
    ...readerPageFields(page),
    title: `Trang ${pageNumber}`,
    text: normalizeApiPageText(page.rawText ?? page.RawText),
    imageUrl: normalizeApiPageBackground(page.backgroundUrl ?? page.BackgroundUrl),
    audioUrl: page.audioNarrationUrl ?? page.AudioNarrationUrl ?? "",
    compositionJson: normalizeApiPageComposition(page.compositionJson ?? page.CompositionJson),
    status: page.status ?? page.Status,
  };
}

function mapStory(story) {
  return {
    id: story.id ?? story.Id,
    title: story.title ?? story.Title ?? "",
    description: story.description ?? story.Description ?? "",
    categoryId: story.educationThemeId ?? story.EducationThemeId ?? "",
    category: "",
    imageUrl: story.coverImageUrl ?? story.CoverImageUrl ?? "",
    totalPageNumbers: Number.isInteger(story.totalPageNumbers ?? story.TotalPageNumbers)
      ? (story.totalPageNumbers ?? story.TotalPageNumbers)
      : 0,
    pages: [],
  };
}

async function listStories({ signal } = {}) {
  // StrictMode can cancel the first mount before the request starts.
  await Promise.resolve();
  signal?.throwIfAborted();
  const response = await moduleApiRequest("parentCatalog", { path: "/story-template/stories", signal });
  return asRows(response)
    .filter(isPublishedStory)
    .map((story) => mapStory(story));
}

async function listThemes({ signal } = {}) {
  const response = await moduleApiRequest("parentCatalog", { path: "/education-themes", signal });
  const themes = asRows(response);
  if (themes.some(theme => typeof themeName(theme) !== "string")) {
    throw new ApiError({ status: 502, code: "PARENT_THEME_INVALID", message: "Không đọc được tên chủ đề." });
  }
  return themes;
}

function themeName(theme) {
  return theme?.nameVi || theme?.name || theme?.NameVi || theme?.Name || "";
}

function indexThemeNames(themes) {
  return new Map(themes.map(theme => [theme.id ?? theme.Id, themeName(theme)]));
}

async function listActivePages({ storyId, signal }) {
  const response = await moduleApiRequest("parentCatalog", {
    path: `/storypage-template/pages/${encodeURIComponent(storyId)}`,
    signal,
  });
  return asRows(response)
    .filter((page) => {
      const pageStoryId = page.storyTemplateId ?? page.StoryTemplateId;
      const pageNumber = page.pageNumber ?? page.PageNumber;
      if (pageStoryId !== storyId || !Number.isInteger(pageNumber) || pageNumber < 1) {
        throw new ApiError({
          status: 502,
          code: "PARENT_STORY_PAGE_RESPONSE_INVALID",
          message: "Nội dung truyện chưa đầy đủ. Vui lòng thử lại sau.",
        });
      }
      const status = page.status ?? page.Status;
      if (Number.isInteger(status)) return status === 2;
      if (typeof status === "string") return status.trim().toLowerCase() === "active";
      throw new ApiError({
        status: 502,
        code: "PARENT_STORY_PAGE_STATUS_INVALID",
        message: "Chưa thể mở trang truyện này. Vui lòng thử lại sau.",
      });
    })
    .map(page => ({ ...mapPage(page), templateSnapshot: templateSnapshot(page) }))
    .sort((a, b) => a.pageNumber - b.pageNumber);
}

const SLOT_CONCURRENCY = 4;

async function loadPageSlots(story, pages, readerPromise, signal) {
  const ids = new Set();
  for (const page of pages) {
    const id = page.id.trim().toLowerCase();
    if (!id || ids.has(id)) {
      throw new ApiError({ status: 502, code: "PARENT_STORY_PAGE_ID_INVALID", message: "Mã trang truyện bị thiếu hoặc trùng. Vui lòng thử lại." });
    }
    ids.add(id);
  }

  // Validate every page already waiting for roles before any worker requests more.
  const waiting = [];
  let reader;
  const rolesReady = readerPromise.then(assembler => {
    signal.throwIfAborted();
    for (const { index, result } of waiting) assembler.addPage(index, result);
    waiting.length = 0;
    reader = assembler;
  });

  let next = 0;
  async function worker() {
    while (next < pages.length) {
      signal.throwIfAborted();
      const index = next++;
      const path = "/story-pages/" + encodeURIComponent(pages[index].id) + "/slots";
      const rows = await moduleApiRequest("parentCatalog", { path, signal });
      signal.throwIfAborted();
      const result = prepareReaderPage(story, pages[index], rows);
      if (reader) {
        reader.addPage(index, result);
      } else {
        waiting.push({ index, result });
        await rolesReady;
      }
    }
  }
  const workers = Array.from({ length: Math.min(SLOT_CONCURRENCY, pages.length) }, worker);
  await Promise.all([rolesReady, ...workers]);
}

async function getStory({ storyId, signal }) {
  let response;
  try {
    response = await moduleApiRequest("parentCatalog", {
      path: "/story-template/stories/" + encodeURIComponent(storyId), signal,
    });
  } catch (error) {
    // A missing page, role or slot is not evidence that the story was withdrawn.
    if (error.status !== 404 && error.status !== 410) throw error;
    throw new ApiError({
      status: error.status, code: "PARENT_STORY_NOT_PUBLISHED",
      message: "Truyện không còn trong thư viện.",
    });
  }
  if (!response || typeof (response.id ?? response.Id) !== "string") {
    throw new ApiError({ status: 502, code: "PARENT_STORY_RESPONSE_INVALID", message: "Chưa thể tải truyện này. Vui lòng thử lại sau." });
  }
  if ((response.id ?? response.Id).toLowerCase() !== storyId.toLowerCase()) {
    throw new ApiError({ status: 502, code: "PARENT_STORY_ID_MISMATCH", message: "Chưa thể mở đúng truyện bạn chọn. Vui lòng thử lại." });
  }
  if (!isPublishedStory(response)) {
    throw new ApiError({
      status: 404,
      code: "PARENT_STORY_NOT_PUBLISHED",
      message: "Truyện này chưa được phát hành cho gia đình.",
    });
  }
  const story = mapStory(response);
  const readerPromise = moduleApiRequest("parentCatalog", {
    path: `/story-template/${encodeURIComponent(story.id)}/roles`, signal,
  }).then(roles => createReaderAssembler(story, roles));
  const [reader] = await Promise.all([
    readerPromise,
    listActivePages({ storyId: story.id, signal }).then(pages => loadPageSlots(story, pages, readerPromise, signal)),
  ]);
  return reader.finish();
}

async function listThemesOrEmpty({ signal } = {}) {
  try {
    return await listThemes({ signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    // Themes are labels only; a category service outage should not block story reading.
    return [];
  }
}

function attachThemeName(story, themes) {
  const theme = themes.find((item) => (item.id ?? item.Id) === story.categoryId);
  return { ...story, category: themeName(theme) };
}

export const parentCatalogService = {
  listStories,
  listThemeNames: async ({ signal }) => indexThemeNames(await listThemes({ signal })),
  list: async ({ signal } = {}) => {
    const [stories, themes] = await Promise.all([listStories({ signal }), listThemesOrEmpty({ signal })]);
    const themeNames = indexThemeNames(themes);
    const items = stories.map((story) => ({ ...story, category: themeNames.get(story.categoryId) || "" }));
    return { items, total: items.length };
  },
  get: async ({ storyId, signal, includeThemes = true }) => {
    // Skip requests cancelled in the same turn, including a StrictMode remount.
    await Promise.resolve();
    signal?.throwIfAborted();
    const controller = new AbortController();
    const readSignal = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;
    try {
      const [story, themes] = await Promise.all([
        getStory({ storyId, signal: readSignal }),
        includeThemes ? listThemesOrEmpty({ signal: readSignal }) : [],
      ]);
      return attachThemeName(story, themes);
    } catch (error) {
      // A partial story cannot be rendered. Stop outstanding reads before retry.
      controller.abort();
      throw error;
    }
  },
};
