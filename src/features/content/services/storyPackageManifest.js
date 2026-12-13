import { parseStoryComposition } from './storyComposition.js';
import { parseSrtSubtitles, readSrtFile } from '../utils/parseSrt.js';
import { samePageText } from './pageReadback.js';

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  return value;
}
const equalData = (left, right) => JSON.stringify(canonical(left)) === JSON.stringify(canonical(right));

// Paths are relative to story.json. Local slot IDs are remapped after creation.
export async function readStoryPackageManifest(files) {
  const paths = files.map(file => [file.webkitRelativePath || file.name, file]);
  const manifests = paths.filter(([path]) => /(^|\/)story\.json$/.test(path));
  if (!manifests.length) return null;
  if (manifests.length !== 1) throw new Error('Gói phải có đúng một story.json.');
  const [manifestPath, manifestFile] = manifests[0];
  const root = manifestPath.slice(0, -'story.json'.length);
  const lookup = new Map(paths);
  if (lookup.size !== paths.length) throw new Error('Đường dẫn file bị trùng.');
  function get(path) {
    if (typeof path !== 'string' || path.includes('\\') || path.startsWith('/') || path.split('/').some(part => !part || part === '..' || part === '.')) throw new Error(`Đường dẫn không hợp lệ: ${path}`);
    const file = lookup.get(root + path);
    if (!file) throw new Error(`Thiếu file: ${path}`);
    return file;
  }
  const data = JSON.parse(await readSrtFile(manifestFile));
  if (data.schemaVersion !== 1 || !Array.isArray(data.roles) || !Array.isArray(data.pages) || !data.pages.length || data.pages.length > 50 || data.roles.length > 50) throw new Error('story.json cần schemaVersion 1, roles và 1–50 pages.');
  const roleIds = new Set();
  const roles = data.roles.map(role => {
    if (!role.id || roleIds.has(role.id) || !role.name || ![0, 1, 2, 3].includes(role.storyRoleType)) throw new Error('Nhân vật có ID trùng, thiếu tên hoặc sai loại.');
    roleIds.add(role.id);
    if (!/\.(png|jpe?g|webp)$/i.test(role.image)) throw new Error(`Ảnh nhân vật không hỗ trợ: ${role.image}`);
    return { id: role.id, name: role.name, storyRoleType: role.storyRoleType, custom: Boolean(role.custom), sensitive: Boolean(role.sensitive), description: role.description || '', defaultAssetFile: get(role.image) };
  });
  const pages = [];
  for (const [index, page] of data.pages.entries()) {
    const name = page.name || `Trang ${index + 1}`;
    if (!/\.(png|jpe?g|webp)$/i.test(page.background)) throw new Error(`${name}: ảnh nền không hỗ trợ.`);
    const parsed = parseStoryComposition(await readSrtFile(get(page.composition)));
    if (parsed.kind !== 'supported' || parsed.issues.length) throw new Error(`${name}: ${parsed.issues[0]?.message || 'CompositionJson không hỗ trợ.'}`);
    const composition = parsed.value;
    if (composition.assets.length || composition.imageObjects.length || composition.audioTracks.length || Object.keys(composition.quizExtensions || {}).length || composition.background.mode !== 'native') throw new Error(`${name}: gói v1 dùng nền native, ảnh qua roles và một audio riêng; chưa hỗ trợ asset/quiz/track nhúng.`);
    const slots = page.slots || [];
    if (!Array.isArray(slots) || slots.length > 100) throw new Error(`${name}: danh sách slot không hợp lệ.`);
    const slotIds = new Set();
    for (const slot of slots) {
      if (!slot.id || slotIds.has(slot.id) || !roleIds.has(slot.roleId) || ![slot.x, slot.y, slot.scale].every(Number.isFinite) || slot.x < 0 || slot.x > 100 || slot.y < 0 || slot.y > 100 || slot.scale < 0.1 || slot.scale > 5) throw new Error(`${name}: vị trí nhân vật không hợp lệ.`);
      slotIds.add(slot.id);
    }
    if (composition.animationClips.some(clip => !slotIds.has(clip.targetId)) || Object.keys(composition.slotExtensions || {}).some(id => !slotIds.has(id))) throw new Error(`${name}: animation/extension trỏ tới slot không tồn tại.`);
    if (page.subtitles) {
      const cues = parseSrtSubtitles(await readSrtFile(get(page.subtitles)));
      if (JSON.stringify(cues) !== JSON.stringify((composition.subtitles || []).map(({ text, startMs, durationMs }) => ({ text, startMs, durationMs })))) throw new Error(`${name}: SRT và composition không khớp.`);
    }
    const text = page.textFile ? await readSrtFile(get(page.textFile)) : (composition.subtitles || []).map(cue => cue.text).join('\n');
    if (!text.trim()) throw new Error(`${name}: cần nội dung văn bản hoặc phụ đề.`);
    if (page.audio && !/\.(mp3|wav|m4a)$/i.test(page.audio)) throw new Error(`${name}: audio không hỗ trợ.`);
    pages.push({ name, text, subtitles: composition.subtitles, backgroundFile: get(page.background), audioFile: page.audio ? get(page.audio) : undefined, compositionJson: JSON.stringify(composition), packageComposition: composition, slots });
  }
  return { roles, pages };
}

export async function importManifestStory({ bundle, story, mutate, progress, resume = false }) {
  let current = story;
  const roleMap = new Map();
  for (const { id, ...payload } of bundle.roles) {
    const matches = resume ? current.roles.filter(role => role.name === payload.name) : [];
    if (matches.length > 1) throw new Error(`Có nhiều vai tên ${payload.name}; cần đối chiếu trước khi tiếp tục`);
    if (matches.length === 1) {
      if (!matches[0].defaultAssetUrl) throw new Error(`Vai ${payload.name} chưa có ảnh; cần hoàn tất tải ảnh trước`);
      roleMap.set(id, matches[0].id);
      continue;
    }
    const before = new Set(current.roles.map(role => role.id));
    current = await mutate({ action: 'add-role', payload: { ...payload, currentStory: current } });
    const created = current.roles.filter(role => !before.has(role.id));
    if (created.length !== 1 || !created[0].defaultAssetUrl) throw new Error(`Chưa xác nhận nhân vật ${payload.name}`);
    roleMap.set(id, created[0].id);
  }
  for (const [index, entry] of bundle.pages.entries()) {
    const initial = structuredClone(entry.packageComposition);
    initial.animationClips = [];
    initial.slotExtensions = {};
    const existing = resume ? current.pages.filter(page => {
      const parsed = parseStoryComposition(page.compositionJson);
      return samePageText(page.text, entry.text) && entry.subtitles?.length && parsed.kind === 'supported' && equalData(parsed.value.subtitles, entry.subtitles);
    }) : [];
    if (existing.length > 1) throw new Error(`Có nhiều trang khớp ${entry.name}; chưa tự chọn trang để ghi đè`);
    let created = existing;
    if (!created.length) {
      const before = new Set(current.pages.map(page => page.id));
      current = await mutate({ action: 'add', payload: { text: entry.text, backgroundUrl: entry.backgroundUrl, backgroundFile: entry.backgroundFile, audioFile: entry.audioFile, compositionJson: JSON.stringify(initial), currentStory: current } });
      created = current.pages.filter(page => !before.has(page.id));
    }
    if (created.length !== 1 || !created[0].backgroundUrl || (entry.audioFile && !created[0].audioNarrationUrl)) throw new Error(`Chưa xác nhận trang ${entry.name}`);
    const pageId = created[0].id;
    const slotMap = new Map();
    for (const slot of entry.slots) {
      const roleId = roleMap.get(slot.roleId);
      const matches = existing.length ? (current.roles.find(role => role.id === roleId)?.slots || []).filter(item => item.pageId === pageId && ![...slotMap.values()].includes(item.id) && ['x', 'y', 'scale'].every(key => Math.abs(Number(item[key]) - slot[key]) < 0.0001) && Boolean(item.flip) === Boolean(slot.flip)) : [];
      if (matches.length > 1) throw new Error(`Vị trí ${slot.id} bị trùng; cần đối chiếu trước`);
      if (matches.length === 1) { slotMap.set(slot.id, matches[0].id); continue; }
      if (existing.length && current.roles.find(role => role.id === roleId)?.slots.some(item => item.pageId === pageId && ![...slotMap.values()].includes(item.id))) throw new Error(`Vị trí ${slot.id} đã thay đổi; chưa tự ghi đè`);
      const previousIds = new Set(current.roles.flatMap(role => role.slots || []).map(item => item.id));
      const extension = entry.packageComposition.slotExtensions?.[slot.id] || {};
      current = await mutate({ action: 'add-slot', roleId, payload: { pageId, x: slot.x, y: slot.y, scale: slot.scale, flip: Boolean(slot.flip), ...extension, currentStory: current, deferComposition: true } });
      const added = current.roles.find(role => role.id === roleId)?.slots.filter(item => item.pageId === pageId && !previousIds.has(item.id)) || [];
      if (added.length !== 1) throw new Error(`Chưa xác nhận slot ${slot.id}`);
      slotMap.set(slot.id, added[0].id);
    }
    const page = current.pages.find(item => item.id === pageId);
    const composition = structuredClone(entry.packageComposition);
    composition.animationClips = composition.animationClips.map(clip => ({ ...clip, targetId: slotMap.get(clip.targetId) }));
    composition.slotExtensions = Object.fromEntries(Object.entries(composition.slotExtensions || {}).map(([id, value]) => [slotMap.get(id), value]));
    if (existing.length) {
      const saved = parseStoryComposition(page.compositionJson).value;
      const slotIds = new Set(slotMap.values());
      if (current.roles.flatMap(role => role.slots || []).some(slot => slot.pageId === pageId && !slotIds.has(slot.id))) throw new Error(`${entry.name} có nhân vật ngoài gói; chưa tự ghi đè`);
      if (saved.animationClips.length && !equalData(saved.animationClips, composition.animationClips)) throw new Error(`${entry.name} có chuyển động đã sửa; chưa tự ghi đè`);
    }
    if (entry.audioFile || entry.hostedAudioUrl) {
      const assetId = `page-audio:${pageId}`;
      composition.assets.push({ id: assetId, kind: 'audio', name: 'Lời kể', url: entry.hostedAudioUrl || page.audioNarrationUrl });
      composition.audioTracks.push({ id: `narration:${pageId}`, assetId, name: 'Lời kể', type: 'voiceover', startMs: 0, volume: 1 });
    }
    current = await mutate({ action: 'update', pageId, payload: { text: entry.text, status: page.status, compositionJson: JSON.stringify(composition), compositionMode: 'replace', expectedCompositionJson: page.compositionJson } });
    progress(index + 1);
  }
  return current;
}
