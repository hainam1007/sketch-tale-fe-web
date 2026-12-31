import { ApiError } from "../../../lib/api/errors.js";
import { hydratePageFromComposition, parseStoryComposition } from "../../content/services/storyComposition.js";

export const readField = (row, key) => row?.[key] ?? row?.[key[0].toUpperCase() + key.slice(1)];
const sameId = (a, b) => typeof a === "string" && typeof b === "string" && a.toLowerCase() === b.toLowerCase();
const active = row => readField(row, "status") === 2 || String(readField(row, "status")).toLowerCase() === "active";
function invalid(message) { throw new ApiError({ status: 502, code: "PARENT_READER_DATA_INVALID", message }); }

const slotStatuses = ["draft", "pending", "active", "inactive", "archived"];

function isActiveSlot(row) {
  if (!row || typeof row !== "object" || Array.isArray(row)) invalid("Dữ liệu vị trí nhân vật không hợp lệ.");
  const status = readField(row, "status");
  const code = typeof status === "string" ? slotStatuses.indexOf(status.trim().toLowerCase()) : status;
  if (!Number.isInteger(code) || code < 0 || code >= slotStatuses.length) {
    invalid("Không xác định được trạng thái vị trí nhân vật.");
  }
  return code === 2;
}

function indexExtensions(extensions) {
  const byId = new Map();
  for (const [id, value] of Object.entries(extensions || {})) {
    const key = id.toLowerCase();
    if (byId.has(key)) invalid("Bố cục có mã cấu hình trùng nhau.");
    byId.set(key, value);
  }
  return byId;
}

// Resolve only the display model. The editor must preserve the original JSON.
function resolveClips(model, slots) {
  const targets = new Map(slots);
  for (const image of model.imageObjects || []) {
    const key = image.id.toLowerCase();
    targets.set(key, targets.has(key) ? null : image.id);
  }
  return (model.animationClips || []).map(clip => {
    if (typeof clip.targetId !== "string") invalid("Bố cục thiếu mã đích chuyển động.");
    const targetId = targets.get(clip.targetId.toLowerCase());
    if (targetId === null) invalid("Bố cục có mã đích chuyển động trùng nhau.");
    if (!targetId) invalid("Bố cục tham chiếu nhân vật hoặc ảnh chưa được phát hành.");
    return { ...clip, targetId };
  });
}

// Page IDs in stored narration can differ in case from the page DTO.
function alignNarration(parsed, pageId) {
  if (!parsed.value) return parsed;
  const assetId = `page-audio:${pageId}`;
  const trackId = `page-audio-track:${pageId}`;
  const assets = parsed.value.assets || [];
  const tracks = parsed.value.audioTracks || [];
  if (assets.filter(asset => sameId(asset.id, assetId)).length > 1 ||
      tracks.filter(track => sameId(track.id, trackId)).length > 1)
    invalid("Bố cục có mã lời kể trùng nhau.");
  return { ...parsed, value: {
    ...parsed.value,
    assets: assets.map(asset => sameId(asset.id, assetId) ? { ...asset, id: assetId } : asset),
    audioTracks: parsed.value.audioTracks?.map(track => ({
      ...track,
      id: sameId(track.id, trackId) ? trackId : track.id,
      assetId: sameId(track.assetId, assetId) ? assetId : track.assetId,
    })),
  } };
}

// Pure read model. No authoring API, browser drafts, asset store or demo overlay.
export function createReaderAssembler(story, roleRows) {
  if (!Array.isArray(roleRows)) invalid("Không đọc được danh sách vai trong truyện.");
  const roleIndexById = new Map();
  const roles = roleRows.filter(active).map((row, index) => {
    if (!sameId(readField(row, "storyTemplateId"), story.id)) invalid("Vai không thuộc truyện đang đọc.");
    const id = readField(row, "id");
    if (typeof id !== "string" || !id.trim()) invalid("Thiếu mã vai trong truyện.");
    if (roleIndexById.has(id.toLowerCase())) invalid("Mã vai trong truyện bị trùng.");
    roleIndexById.set(id.toLowerCase(), index);
    return { storyRoleType: readField(row, "storyRoleType"), canFly: readField(row, "canFly"), canSwim: readField(row, "canSwim"),
      id, name: readField(row, "roleName"), defaultAssetUrl: readField(row, "defaultAssetUrl") || "" };
  });
  const results = [];
  return {
    addPage(index, result) {
      if (result.placements.some(({ roleId }) => !roleIndexById.has(roleId))) {
        invalid("Vị trí nhân vật không khớp với trang và vai đã phát hành.");
      }
      results[index] = result;
    },
    finish() {
      // Keep role slots in page order even when requests finish out of order.
      const resolvedRoles = roles.map(role => ({ ...role, slots: [] }));
      const pages = results.map(({ model, placements }) => {
        for (const { roleId, slot } of placements) resolvedRoles[roleIndexById.get(roleId)].slots.push(slot);
        return model;
      });
      return { ...story, roles: resolvedRoles, pages };
    },
  };
}

// Validate a page without waiting for other slot requests or the role list.
export function prepareReaderPage(story, page, rows) {
  const parsed = parseStoryComposition(page.compositionJson);
  if (!["supported", "legacy"].includes(parsed.kind) || parsed.issues.length) invalid(`Trang ${page.pageNumber}: bố cục bị lỗi hoặc chưa được hỗ trợ. Không thể hiển thị đầy đủ trang này.`);
  const nativeAudioId = `page-audio:${page.id}`;
  const aligned = alignNarration(parsed, page.id);
  const model = hydratePageFromComposition({
    ...page, backgroundUrl: page.imageUrl,
    audioTracks: page.audioUrl ? [{ id: `page-audio-track:${page.id}`, assetId: nativeAudioId, name: "Lời kể", type: "voiceover", startMs: 0, volume: 1 }] : [],
  }, aligned);
  if (parsed.value?.extensions?.muteNarration === true) {
    model.audioTracks = (model.audioTracks || []).filter(track => track.assetId !== nativeAudioId);
  }
  if (parsed.value) model.compositionData = parsed.value;
  const assets = (aligned.value?.assets || []).filter(asset =>
    !(page.audioUrl && asset.id === nativeAudioId) &&
    !(story.imageUrl && asset.id === "story-cover:inherit")
  );
  const addNative = asset => { if (!assets.some(item => item.id === asset.id)) assets.push(asset); };
  if (page.audioUrl) addNative({ id: nativeAudioId, kind: "audio", name: "Lời kể", url: page.audioUrl });
  if (story.imageUrl) addNative({ id: "story-cover:inherit", kind: "image", url: story.imageUrl });
  const placements = [];
  if (!Array.isArray(rows)) invalid(`Không đọc được vị trí nhân vật ở trang ${page.pageNumber}.`);
  const slotIds = new Map();
  const extensions = indexExtensions(model.slotExtensions);
  indexExtensions(model.quizExtensions);
  for (const row of rows.filter(isActiveSlot)) {
    const roleId = readField(row, "storyRoleTemplateId");
    const id = readField(row, "id");
    const templatePageId = readField(row, "storyPageTemplateId");
    const legacyPageId = readField(row, "storyPageId");
    if (typeof roleId !== "string" || !roleId.trim() || typeof id !== "string" || !sameId(templatePageId ?? legacyPageId, page.id) ||
        (legacyPageId != null && !sameId(legacyPageId, page.id))) {
      invalid("Vị trí nhân vật không khớp với trang và vai đã phát hành.");
    }
    const flip = readField(row, "flipHorizontal") ?? false;
    if (typeof flip !== "boolean") invalid("Hướng nhân vật không hợp lệ.");
    const x = readField(row, "posX"), y = readField(row, "posY"), scale = readField(row, "scale");
    if (![x, y, scale].every(Number.isFinite) || x < 0 || x > 100 || y < 0 || y > 100 || scale <= 0 || !id.trim() || slotIds.has(id.toLowerCase())) invalid("Vị trí nhân vật không hợp lệ.");
    slotIds.set(id.toLowerCase(), id);
    const extension = extensions.get(id.toLowerCase()) || {};
    placements.push({ roleId: roleId.toLowerCase(), slot: { ...extension, id, pageId: page.id, x, y, scale, flip } });
  }
  const slotExtensions = Object.fromEntries([...extensions].map(([key, extension]) => {
    const id = slotIds.get(key);
    if (!id) invalid("Bố cục tham chiếu nhân vật hoặc ảnh chưa được phát hành.");
    return [id, extension];
  }));
  return {
    model: { ...model, assets, slotExtensions, animationClips: resolveClips(model, slotIds) },
    placements,
  };
}

export function buildParentReader(story, roleRows, slotsByPage) {
  const reader = createReaderAssembler(story, roleRows);
  story.pages.forEach((page, index) => {
    reader.addPage(index, prepareReaderPage(story, page, slotsByPage?.[page.id]));
  });
  return reader.finish();
}
