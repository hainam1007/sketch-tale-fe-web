import { groupEdit, measureEditorSave } from "../utils/editorEvents";
import CharacterShelf from "../components/CharacterShelf";
import SubtitleComposer, {CueRow} from "../components/SubtitleComposer";
import {createClock,useStudioLayout} from "../hooks/useStudioLayout";
import { ClockView, StudioStage, ViewControls, TimelineGrip } from "../components/StudioTools";
import { useRestrictedField } from "../hooks/useRestrictedField";
import LocalImagePreview from "../components/LocalImagePreview";
import { CHARACTER_CATEGORIES, normalizeCharacterCategory } from "../utils/characterCategory";
import CharacterContextMenu from "../components/CharacterContextMenu";
import { subtitlesOverlap, updateSubtitleTiming, nextSubtitleStart } from "../utils/storySubtitles";
import { memo, useCallback, useEffectEvent, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import StoryBranches from "../components/StoryBranches";
import StoryGraph from "../components/StoryGraph";
import { branchLabel } from "../services/storyBranches";
import { TreeStructure, ArrowCounterClockwise, ArrowLeft, CaretDown, CaretLeft, CaretRight, CheckCircle, Eye, Image as ImageIcon, MagicWand, Plus, Question, SpeakerHigh, TextT, Trash, UploadSimple, UserPlus, X } from "@phosphor-icons/react";
import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../../auth/useAuth";
import { useConfirmToast } from "../../../components/feedback/useConfirmToast";
import DismissButton from "../../../components/feedback/DismissButton";
import { EditorField, EditorMutationMessage } from "../components/StoryEditorParts";
import PublishIssues from "../components/PublishIssues";
import AssetPicker from "../components/AssetPicker";
import StoryPageRenderer from "../components/StoryPageRenderer";
import StoryAnimationEditor from "../components/StoryAnimationEditor";
import StoryPackageImport from "../components/StoryPackageImport";
import { importManifestStory } from "../services/storyPackageManifest";
import StoryVocabularyPage from "./StoryVocabularyPage";
import StoryQuizPage from "./StoryQuizPage";
import { useContentAssets, useStoryEditorData, useStoryEditorMutation } from "../hooks/useStoryEditor";
import { useEditorSaveState, saveContentEditorChanges } from "../hooks/useEditorSaveState";
import { contentService } from "../services/contentService";
import NarrationPreview from "../components/NarrationPreview";
import { validateAssetFile } from "../services/assetService";
import { mergeContentMockOverlay, readContentMockOverlay, removeMockPage, removeMockPageDraftFields, removeMockSlotDraftFields, saveMockPageDraft, saveMockSlotDraft } from "../services/contentMockOverlay";
import { featureApiModes } from "../../../lib/api/featureApi";
import { queryKeys } from "../../../lib/api/queryKeys";
import { ANIMATION_PRESETS } from "../utils/storyAnimationPresets";
import { animationDuration, clipsConflict, createId, nextAnimationStart, evaluateSlotAnimation, pageAnimationClips } from "../utils/storyAnimation";
import { compactAudioFilename, normalizeStoryAudioTracks, stopStoryAudio, syncStoryAudio } from "../utils/storyAudio";
import { parseSrtSubtitles, readSrtFile } from "../utils/parseSrt";
import { parseStoryComposition, serializeCompositionString, STORY_COMPOSITION_MAX_IMAGES, STORY_COMPOSITION_MAX_SUBTITLES } from "../services/storyComposition";
import { readEditorRecovery, recoveryBaseline, writeEditorRecovery } from "../services/editorRecovery";

const emptyPage = { text: "", backgroundAssetId: "", backgroundUrl: "", backgroundMode: "none", backgroundOffsetX: 0, backgroundOffsetY: 0, backgroundScale: 1, narration: "", subtitles: null, imageObjects: [], audioTracks: [], sequence: [], animationClips: [] };
const emptySlot = { pageId: "", x: 50, y: 50, scale: 1, rotation: 0, flip: false, layer: 1, anchor: "center", assetId: "" };
const EMPTY_ASSETS = [];
const EMPTY_ANIMATION = [];
// Playback changes the clock each frame, not the filmstrip's page contents.
const StoryThumbnail = memo(function StoryThumbnail({ story, page, assets }) {
  const stillPage = useMemo(() => ({ ...page, animationClips: EMPTY_ANIMATION, sequence: EMPTY_ANIMATION }), [page]);
  return <StoryPageRenderer story={story} page={stillPage} assets={assets} playheadMs={0} isThumbnail />;
});
const storyTools = [["images", "Hình ảnh", ImageIcon], ["layers", "Nhân vật", UserPlus], ["audio", "Âm thanh", SpeakerHigh], ["subtitles", "Phụ đề", TextT], ["motion", "Chuyển động", MagicWand], ["quiz", "Quiz", Question], ["branches", "Rẽ nhánh", TreeStructure]];

function compactAssetName(name = "") {
  const fileName = String(name || "");
  if (fileName.length <= 24) return fileName;
  const extensionIndex = fileName.lastIndexOf(".");
  if (extensionIndex <= 0) return `${fileName.slice(0, 8)}...`;
  return `${fileName.slice(0, 6)}...${fileName.slice(extensionIndex)}`;
}

function rawTextFromSubtitles(subtitles) {
  return (Array.isArray(subtitles) ? subtitles : [])
    .map((cue, index) => ({ cue, index }))
    .sort((left, right) => Number(left.cue?.startMs || 0) - Number(right.cue?.startMs || 0) || left.index - right.index)
    .map(({ cue }) => typeof cue?.text === "string" ? cue.text.trim().replace(/\s+/gu, " ") : "")
    .filter(Boolean)
    .join(" ");
}

function pageValues(page) {
  const subtitles = page?.subtitles === undefined ? page?.compositionData?.subtitles ?? null : page.subtitles;
  return page ? {
    subtitles, imageObjects: page.imageObjects || [], text: page.rawText ?? page.text ?? rawTextFromSubtitles(subtitles), backgroundAssetId: page.backgroundAssetId || "",
    backgroundUrl: page.backgroundUrl || "",
    backgroundMode: page.backgroundMode || page.compositionData?.background?.mode || (page.backgroundUrl ? "native" : "none"),
    backgroundOffsetX: Number.isFinite(Number(page.backgroundOffsetX)) ? Math.max(-100, Math.min(100, Number(page.backgroundOffsetX))) : 0,
    backgroundOffsetY: Number.isFinite(Number(page.backgroundOffsetY)) ? Math.max(-100, Math.min(100, Number(page.backgroundOffsetY))) : 0,
    backgroundScale: Number.isFinite(Number(page.backgroundScale)) ? Math.max(1, Math.min(3, Number(page.backgroundScale))) : 1,
    narration: page.narration || "",
    status: page.status,
    audioTracks: normalizeStoryAudioTracks(page.audioTracks || []), sequence: page.sequence || [], animationClips: pageAnimationClips(page),
    ...(typeof page.compositionJson === "string" ? { compositionJson: page.compositionJson } : {}),
    compositionState: page.compositionState || "legacy",
    compositionData: page.compositionData || null,
  } : emptyPage;
}

function slotValues(slot) {
  return slot ? { pageId: slot.pageId, x: slot.x, y: slot.y, scale: slot.scale, rotation: Number(slot.rotation || 0), flip: Boolean(slot.flip), layer: slot.layer, anchor: slot.anchor || "center", assetId: slot.assetId || "" } : emptySlot;
}

function reorderWithHiddenPages(visiblePageIds, serverPageIds) {
  const visibleIds = new Set(visiblePageIds);
  const visibleServerIds = serverPageIds.filter((pageId) => visibleIds.has(pageId));
  if (visibleServerIds.length !== visiblePageIds.length || visibleIds.size !== visiblePageIds.length) return null;
  let nextVisibleIndex = 0;
  return serverPageIds.map((pageId) => visibleIds.has(pageId) ? visiblePageIds[nextVisibleIndex++] : pageId);
}

function readLegacyStoryDraft(key, story) {
  const empty = { pageDrafts: {}, slotDrafts: {}, shouldClear: false };
  try {
    const candidate = JSON.parse(localStorage.getItem(key) || "null");
    if (!candidate) return empty;
    const isRecord = (value) => value && typeof value === "object" && !Array.isArray(value);
    const isCompatible = candidate.version === 1
      && candidate.revision === story.revision
      && isRecord(candidate.pageDrafts)
      && isRecord(candidate.slotDrafts)
      && Object.values(candidate.pageDrafts).every(isRecord)
      && Object.values(candidate.slotDrafts).every(isRecord);
    if (!isCompatible) return empty;

    const pageDrafts = Object.fromEntries(Object.entries(candidate.pageDrafts).map(([pageId, values]) => [
      pageId,
      Object.fromEntries(Object.entries(values).filter(([key]) => key !== "title")),
    ]).filter(([pageId, values]) => {
      const original = story.pages.find((page) => page.id === pageId);
      return original && JSON.stringify(values) !== JSON.stringify(pageValues(original));
    }));
    const slotDrafts = Object.fromEntries(Object.entries(candidate.slotDrafts).filter(([slotId, values]) => {
      const original = story.roles.flatMap((role) => role.slots || []).find((slot) => slot.id === slotId);
      return original && (values?.__deleted || JSON.stringify(values) !== JSON.stringify(slotValues(original)));
    }));
    const hasChanges = Object.keys(pageDrafts).length || Object.keys(slotDrafts).length;
    return { pageDrafts, slotDrafts, shouldClear: !hasChanges };
  } catch {
    return empty;
  }
}

function uid(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function validatePageDraft(values, pageSlots, assets, measuredAudioDurations = {}, skipSlotReferenceValidation = false) {
  if (subtitlesOverlap(values.subtitles || [])) return "Phụ đề đang trùng thời gian. Hãy chỉnh lại trước khi lưu.";
  if ((values.subtitles || []).some((cue) => !cue.id || !Number.isFinite(cue.startMs) || cue.startMs < 0 || !Number.isFinite(cue.durationMs) || cue.durationMs < 100)) return "Kiểm tra thời gian phụ đề.";
  if ((values.imageObjects || []).some((item) => !item.id || !assets.some((asset) => asset.id === item.assetId && asset.kind === "image") || validateSlotDraft(item))) return "Kiểm tra ảnh phụ và vị trí trên trang.";
  const slots = new Set([...pageSlots.map(({ slot }) => slot.id), ...(values.imageObjects || []).map((item) => item.id)]);
  const validEasing = new Set(["linear", "ease-in", "ease-out", "ease-in-out"]);
  const validPresets = new Set(ANIMATION_PRESETS.map(({ id }) => id));
  const audioTracks = Array.isArray(values.audioTracks) ? values.audioTracks : [];
  if (audioTracks.some((track, index) => {
    const asset = assets.find((item) => item.id === track.assetId && item.kind === "audio");
    const duration = Number(track.durationMs || 0);
    const sourceDuration = Number(asset?.duration || 0) * 1000 || Number(measuredAudioDurations[track.id]) || 0;
    return !track.id || audioTracks.some((other, otherIndex) => otherIndex !== index && other.id === track.id) || !asset || !Number.isFinite(Number(track.startMs || 0)) || Number(track.startMs || 0) < 0 || (track.durationMs !== undefined && (!Number.isFinite(duration) || duration <= 0)) || (sourceDuration > 0 && duration > sourceDuration + 1) || !Number.isFinite(Number(track.volume ?? 1)) || Number(track.volume ?? 1) < 0 || Number(track.volume ?? 1) > 1;
  })) return "Hãy kiểm tra tệp, thời điểm, thời lượng và âm lượng của từng track âm thanh.";
  if ((values.sequence || []).some((item) => (!skipSlotReferenceValidation && !slots.has(item.slotId)) || !validPresets.has(item.preset) || !Number.isFinite(Number(item.durationMs || 900)) || Number(item.durationMs || 900) < 200 || Number(item.durationMs || 900) > 5000)) return "Hãy chọn nhân vật còn trên trang và thời lượng từ 200 đến 5000 ms cho mỗi hoạt động cũ.";
  const clips = pageAnimationClips(values);
  if (clips.some((clip, index) => !clip.id || clips.some((other, otherIndex) => otherIndex !== index && other.id === clip.id))) return "Mỗi chuyển động cần có một mã riêng. Hãy kiểm tra lại dữ liệu chuyển động.";
  if (clips.some((clip) => {
    if ((!skipSlotReferenceValidation && !slots.has(clip.targetId)) || !Number.isFinite(Number(clip.startMs)) || Number(clip.startMs) < 0 || !Number.isFinite(Number(clip.durationMs)) || Number(clip.durationMs) <= 0 || (clip.easing && !validEasing.has(clip.easing))) return true;
    if (clip.kind === "preset") return !validPresets.has(clip.preset);
    if (clip.kind === "path") {
      const points = Array.isArray(clip.points) ? clip.points : [];
      return points.length < 2 || points.length > 160 || points.some((point) => !Number.isFinite(Number(point.x)) || !Number.isFinite(Number(point.y)) || Number(point.x) < 0 || Number(point.x) > 100 || Number(point.y) < 0 || Number(point.y) > 100) || points.every((point, index) => index === 0 || Math.hypot(Number(point.x) - Number(points[index - 1].x), Number(point.y) - Number(points[index - 1].y)) < 0.01);
    }
    if (clip.kind !== "keyframes") return true;
    const frames = Array.isArray(clip.keyframes) ? clip.keyframes : [];
    if (!frames.length || frames.some((frame) => !Number.isFinite(Number(frame.timeMs)) || Number(frame.timeMs) < 0 || Number(frame.timeMs) > Number(clip.durationMs) || (frame.easing && !validEasing.has(frame.easing)) || ["x", "y", "scale", "rotation", "opacity"].some((property) => frame[property] !== undefined && !Number.isFinite(Number(frame[property]))) || ["x", "y"].some((property) => frame[property] !== undefined && (Number(frame[property]) < 0 || Number(frame[property]) > 100)) || (frame.scale !== undefined && (Number(frame.scale) < 0.1 || Number(frame.scale) > 5)) || (frame.rotation !== undefined && Math.abs(Number(frame.rotation)) > 3600) || (frame.opacity !== undefined && (Number(frame.opacity) < 0 || Number(frame.opacity) > 1)))) return true;
    return frames.some((frame, index) => frames.some((other, otherIndex) => otherIndex > index && Math.abs(Number(frame.timeMs) - Number(other.timeMs)) < 1));
  })) return "Một chuyển động không còn nhân vật hoặc có thời điểm, đường đi hay dữ liệu không hợp lệ.";
  if (clips.some((clip) => clipsConflict(clips, clip, clip.id))) return "Có hai clip cùng điều khiển một thuộc tính trong cùng thời gian. Hãy chỉnh lại trước khi lưu.";
  return "";
}

function normalizedSlotDraft(values) {
  return { ...values, x: Number(values.x), y: Number(values.y), scale: Number(values.scale), rotation: Number(values.rotation || 0), layer: Number(values.layer) };
}

function validateSlotDraft(values) {
  const slot = normalizedSlotDraft(values);
  return ![slot.x, slot.y, slot.scale, slot.rotation, slot.layer].every(Number.isFinite) || slot.x < 0 || slot.x > 100 || slot.y < 0 || slot.y > 100 || slot.scale < 0.1 || slot.scale > 5 || Math.abs(slot.rotation) > 3600 || slot.layer < 1 || !Number.isInteger(slot.layer)
    ? "Vị trí phải từ 0–100%, kích thước từ 0,1–5, góc xoay trong ±3600° và lớp hiển thị là số nguyên dương."
    : "";
}

function ImageFields({ values, onImage, assets, prefix, hasBackground, onBackgroundChange, onUploadBackground, uploadDisabled }) {

  function selectBackground(value, asset) {
    const backgroundMode = !value
      ? "none"
      : value === `page-background:${prefix.replace(/^page-/, "")}`
        ? "native"
        : "asset";
    const backgroundUrl = backgroundMode === "native" ? asset?.url || values.backgroundUrl || "" : "";
    onBackgroundChange(value === values.backgroundAssetId
      ? { backgroundAssetId: value, backgroundMode, backgroundUrl }
      : { backgroundAssetId: value, backgroundMode, backgroundUrl, backgroundOffsetX: 0, backgroundOffsetY: 0, backgroundScale: 1 });
  }

  return <section className="story-background-section story-image-fields" aria-label="Thư viện ảnh trang">
    <div className="story-background-section-body" id={`story-background-picker-${prefix}`}>
      <div className="story-add-image">
        <AssetPicker id={prefix+"-overlay"} label="Thêm ảnh phụ" triggerLabel="Thêm ảnh phụ" hideLabel assets={assets} allowEmpty={false} allowLocalAssets={featureApiModes.content!=="real"} disabled={uploadDisabled} showUploadHint={false} emptyLabel="" onChange={onImage}/>
      </div>
      <AssetPicker dragToStage assets={assets} id={`story-editor-${prefix}-background`} label="Thư viện ảnh" category="background" value={values.backgroundAssetId} onChange={selectBackground} uploadFile={onUploadBackground} disabled={uploadDisabled} emptyLabel="Kho ảnh chưa có hình nào." presentation="gallery" showUploadHint={false} />
      <small className="editor-help">Bấm ảnh để đặt nền hoặc kéo vào trang để thêm ảnh phụ.</small>
      <BackgroundTransformControls values={values} onChange={onBackgroundChange} disabled={!hasBackground} />
    </div>
  </section>;
}

function BackgroundTransformControls({ values, onChange, disabled }) {
  const scale = Number(values.backgroundScale || 1);
  return <section className="story-background-controls" aria-label="Căn chỉnh ảnh nền">
    <div className="story-background-controls-heading"><strong>Căn chỉnh trên khung</strong><button className="workspace-button workspace-button-quiet" type="button" onClick={() => onChange({ backgroundOffsetX: 0, backgroundOffsetY: 0, backgroundScale: 1 })} disabled={disabled || (scale === 1 && !values.backgroundOffsetX && !values.backgroundOffsetY)}>Đặt lại</button></div>

    <label><span><strong>Thu phóng</strong><output>{Math.round(scale * 100)}%</output></span><input type="range" min="1" max="3" step="0.01" value={scale} onChange={(event) => onChange({ backgroundScale: Number(event.target.value) })} disabled={disabled} /></label>
    <label><span><strong>Căn ngang</strong><output>{Math.round(Number(values.backgroundOffsetX || 0))}%</output></span><input type="range" min="-100" max="100" step="1" value={values.backgroundOffsetX || 0} onChange={(event) => onChange({ backgroundOffsetX: Number(event.target.value) })} disabled={disabled} /></label>
    <label><span><strong>Căn dọc</strong><output>{Math.round(Number(values.backgroundOffsetY || 0))}%</output></span><input type="range" min="-100" max="100" step="1" value={values.backgroundOffsetY || 0} onChange={(event) => onChange({ backgroundOffsetY: Number(event.target.value) })} disabled={disabled} /></label>
  </section>;
}
function SlotFields({ values, assets, onChange }) {
  return <div className="editor-form slot-properties-form">
    <div className="editor-field"><AssetPicker assets={assets} id="story-editor-character-pose" label="Ảnh đang chọn" category={values.id?.startsWith("image-") ? "background" : "character"} value={values.assetId} onChange={(value) => onChange("assetId", value)} allowEmpty={false} emptyLabel="" showUploadHint={false} /></div>
    <div className="editor-form-grid story-slot-position-fields">
      <EditorField label="Vị trí ngang (%)" name="selected-slot-x" type="number" min="0" max="100" step="0.5" required value={values.x} onChange={(value) => onChange("x", value)} />
      <EditorField label="Vị trí dọc (%)" name="selected-slot-y" type="number" min="0" max="100" step="0.5" required value={values.y} onChange={(value) => onChange("y", value)} />
      <EditorField label="Kích thước" name="selected-slot-scale" type="number" min="0.1" max="5" step="0.1" required value={values.scale} onChange={(value) => onChange("scale", value)} />
      <EditorField label="Góc xoay (°)" name="selected-slot-rotation" type="number" min="-3600" max="3600" step="1" required value={values.rotation} onChange={(value) => onChange("rotation", value)} />
      <EditorField label="Lớp hiển thị" name="selected-slot-layer" type="number" min="1" required value={values.layer} onChange={(value) => onChange("layer", value)} />
    </div>
    <label className="editor-checkbox"><input type="checkbox" checked={values.flip} onChange={(event) => onChange("flip", event.target.checked)} /> Lật ảnh</label>
  </div>;
}

function AudioSequence({ children, values, assets, audioDurations, onChange, onUpload, onDuration, isUploading, uploadBlocked, uploadError }) {
  const audioAssets = assets.filter((asset) => asset.kind === "audio" && asset.url && asset.processingStatus !== "failed");
  function updateTrack(index, patch) {
    onChange(values.map((track, trackIndex) => trackIndex === index ? { ...track, ...patch } : track));
  }
  return <section className="story-sequence-section" aria-label="Âm thanh trang này">
    <div className="story-sequence-heading"><div className="story-sequence-add-audio"><label className="sr-only" htmlFor="story-add-audio">Thêm âm thanh</label><div className="story-audio-library-picker"><SpeakerHigh size={18} aria-hidden="true" /><select id="story-add-audio" value="" onChange={(event) => {
      const assetId = event.target.value;
      if (!assetId) return;
      const asset = audioAssets.find((item) => item.id === assetId);
      onChange([...values, { id: uid("audio"), assetId, name: asset?.name || "Âm thanh", type: "voiceover", startMs: 0, ...(Number(asset?.duration) > 0 ? { durationMs: Math.round(Number(asset.duration) * 1000) } : {}), volume: 1 }]);
      event.target.value = "";
    }} disabled={!audioAssets.length}>
      <option value="">{audioAssets.length ? "Chọn âm thanh" : "Chưa có âm thanh trong kho"}</option>
      {audioAssets.map((asset) => <option key={asset.id} value={asset.id}>{asset.name}</option>)}
    </select><CaretDown className="story-audio-library-chevron" size={16} aria-hidden="true" /></div><label className="workspace-button workspace-button-quiet story-audio-upload"><input type="file" hidden accept="audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/ogg,audio/webm,audio/mp4,audio/aac" disabled={isUploading || uploadBlocked} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) onUpload(file); }} /><UploadSimple size={15} aria-hidden="true" />{isUploading ? "Đang tải…" : "Tải âm thanh lên"}</label></div></div>
    {children}
    {uploadError && <p className="editor-field-error" role="alert">{uploadError}</p>}
    {values.length > 0 && <ol className="story-audio-track-list">{values.map((track, index) => {
      const asset = assets.find((item) => item.id === track.assetId);
      const audioName = asset?.name || track.name || "Âm thanh không khả dụng";
      const fullDurationMs = Number(asset?.duration) > 0 ? Number(asset.duration) * 1000 : Number(audioDurations?.[track.id]) || 0;
      const durationValue = Number(track.durationMs) > 0 ? Number(track.durationMs) : fullDurationMs;
      return <li className="story-audio-track" key={track.id}>
        <span className="story-audio-track-order">{String(index + 1).padStart(2, "0")}</span>
        <div className="story-audio-track-main"><div className="story-audio-track-heading"><strong title={audioName}>{compactAudioFilename(audioName)}</strong><div className="story-audio-track-actions"><button className="icon-button icon-button-danger" type="button" aria-label={`Xóa âm thanh ${audioName}`} title="Xóa âm thanh" onClick={() => onChange(values.filter((_, trackIndex) => trackIndex !== index))}><Trash size={17} aria-hidden="true" /></button></div></div>{asset?.url ? <audio controls preload="metadata" src={asset.url} aria-label={`Nghe ${asset.name}`} onLoadedMetadata={(event) => { const length = event.currentTarget.duration; if (Number.isFinite(length) && length > 0) onDuration?.(track.id, Math.round(length * 1000)); }} /> : <small className="editor-field-error">Không tải được tệp. Hãy chọn âm thanh khác trong thư viện.</small>}
          <div className="story-audio-timing"><label>Bắt đầu (s)<input type="number" min="0" step="0.1" value={(Number(track.startMs || 0) / 1000).toFixed(1)} onChange={(event) => updateTrack(index, { startMs: Math.max(0, Number(event.target.value) * 1000 || 0) })} /></label><label>Thời lượng (s)<input type="number" min="0.1" max={fullDurationMs ? Math.max(0.1, fullDurationMs / 1000) : undefined} step="0.1" placeholder={fullDurationMs ? (fullDurationMs / 1000).toFixed(1) : "Tự động"} value={durationValue ? (durationValue / 1000).toFixed(1) : ""} onChange={(event) => updateTrack(index, { durationMs: event.target.value ? Math.max(100, Number(event.target.value) * 1000 || 100) : undefined })} /></label><label className="story-audio-volume">Âm lượng <span>{Math.round((Number(track.volume ?? 1)) * 100)}%</span><input type="range" min="0" max="100" step="1" value={Math.round((Number(track.volume ?? 1)) * 100)} style={{ "--audio-volume": `${Math.round((Number(track.volume ?? 1)) * 100)}%` }} aria-label={`Âm lượng ${audioName}`} onChange={(event) => updateTrack(index, { volume: Number(event.target.value) / 100 })} /></label></div>
        </div>

      </li>;
    })}</ol>}
  </section>;
}

export default function StoryPagesPage() {
  const { user } = useAuth();
  const confirmToast = useConfirmToast();
  const queryClient = useQueryClient();
  const { story, storyId, editorDirty, setEditorDirty, refetchStory, onPublish, isPublishing, publishError, validation } = useStoryEditorData();
  const assetsQuery = useContentAssets();
  const pendingAssetUploads = useIsMutating({ mutationKey: ["content-upload", storyId] });
  const [dismissedAssetErrorAt, setDismissedAssetErrorAt] = useState(null);
  const [dismissedSlotWarningPageId, setDismissedSlotWarningPageId] = useState("");
  const [searchParams] = useSearchParams();
  const recoveryMigrationKey = `sketchtale.story-draft.v1:${user.id}:${storyId}`;
  const recoveryKey = `sketchtale.story-draft.v2:${user.id}:${storyId}`;
  const [recovery] = useState(() => readEditorRecovery(recoveryKey, story));
  const expectedRecovery = useRef(recovery?.raw ?? null);
  const [tabConflict, setTabConflict] = useState(false);
  const conflictRef = useRef(false);
  const markConflict = useCallback(() => {
    conflictRef.current = true;
    setTabConflict(true);
  }, []);

  function hasDraftConflict() {
    if (conflictRef.current) return true;
    try {
      if (localStorage.getItem(recoveryKey) !== expectedRecovery.current) markConflict();
    } catch { /* Storage may be unavailable during a manual server save. */ }
    return conflictRef.current;
  }

  function ensureCurrentDraft() {
    if (hasDraftConflict()) throw new Error("Chưa gửi cập nhật vì tab khác đã sửa bản nháp.");
  }

  const [legacyRecovery] = useState(() => readLegacyStoryDraft(recoveryMigrationKey, story));
  const recoveredDrafts = recovery && !recovery.conflict ? recovery : legacyRecovery;
  const [recoveredPageDrafts] = useState(() => Object.fromEntries(Object.entries(recoveredDrafts.pageDrafts).map(([pageId, values]) => {
    const original = story.pages.find((page) => page.id === pageId);
    const subtitles = Object.hasOwn(values, "subtitles") ? values.subtitles : pageValues(original).subtitles;
    return [pageId, { ...values, subtitles, text: values.text ?? (subtitles?.length ? rawTextFromSubtitles(subtitles) : original?.rawText ?? "") }];
  })));
  const [selectedPageId, setSelectedPageId] = useState(() => {
    const requested = searchParams.get("pageId");
    return story.pages.find(page => page.id === requested)?.id || story.pages[0]?.id || "";
  });
  const [selectedSlotId, setSelectedSlotId] = useState(() => {
    const requested = searchParams.get("slotId");
    return requested && story.roles.some(role => role.slots?.some(slot => slot.id === requested && slot.pageId === selectedPageId)) ? requested : "";
  });
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [subtitlePanelTab, setSubtitlePanelTab] = useState("subtitles");
  const [vocabularyPrefillWord, setVocabularyPrefillWord] = useState("");
  const subtitleSelectionRef = useRef("");
  const [selectedClipId, setSelectedClipId] = useState("");
  const [selectedPathPoint, setSelectedPathPoint] = useState(null);
  const [activeTool, setActiveTool] = useState(searchParams.get("tool") === "branches" ? "branches" : "images");
  const layout = useStudioLayout(user.id);
  const [timelineCollapsed, setTimelineCollapsed] = useState(false);
  const [branchEditing, setBranchEditing] = useState(false);
  const previousTool = useRef("images");
  const branching = activeTool === "branches" && !!story.pages.length;
  function enterBranches() {
    if (branching) return;
    previousTool.current = activeTool;
    stopPreview();
    setIsDrawingPath(false);
    setActiveTool("branches");
  }
  function exitBranches() { setActiveTool(previousTool.current); }
  const [animationTab, setAnimationTab] = useState("effects");
  const [animationError, setAnimationError] = useState("");
  const [pageDrafts, setPageDrafts] = useState(recoveredPageDrafts);
  const [slotDrafts, setSlotDrafts] = useState(recoveredDrafts.slotDrafts);
  const [undoCount, setUndoCount] = useState(0);
  const [redoCount, setRedoCount] = useState(0);
  const [editingCharacter, setEditingCharacter] = useState(null);
  const [quickCharacterOpen, setQuickCharacterOpen] = useState(false);
  const [quickCharacterName, setQuickCharacterName] = useState("");
  const [quickCharacterCategory, setQuickCharacterCategory] = useState("");
  const [quickCharacterCanFly, setQuickCharacterCanFly] = useState(false);
  const [quickCharacterCanSwim, setQuickCharacterCanSwim] = useState(false);
  const [quickCharacterCustom, setQuickCharacterCustom] = useState(true);
  const [quickCharacterAssetId, setQuickCharacterAssetId] = useState("");
  const [quickCharacterFile, setQuickCharacterFile] = useState(null);
  const [quickCharacterError, setQuickCharacterError] = useState("");
  const [quickCharacterBusy, setQuickCharacterBusy] = useState(false);
  const [quickCharacterNeedsReload, setQuickCharacterNeedsReload] = useState(false);
  const [pendingRoleToPlace, setPendingRoleToPlace] = useState(null);
  const [localError, setLocalError] = useState("");
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [saveStep, setSaveStep] = useState("");
  const [importBusy, setImportBusy] = useState(false);
  const [draggedPageId, setDraggedPageId] = useState("");
  const [dropTargetPageId, setDropTargetPageId] = useState("");
  const [filmstripCanScrollPrev, setFilmstripCanScrollPrev] = useState(false);
  const [filmstripCanScrollNext, setFilmstripCanScrollNext] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playToken, setPlayToken] = useState(0);
  const [clock] = useState(createClock);
  const [pausedAt,setPausedAt] = useState(0);
  const playheadMs = pausedAt;
  const setPlayheadMs = clock.paint;
  const playheadRef = useRef(0);
  const lastPaintedPlayheadRef = useRef(0);
  const [isDrawingPath, setIsDrawingPath] = useState(false);
  const [characterMenu, setCharacterMenu] = useState(null);
  const [pathDrawingMode, setPathDrawingMode] = useState("freehand");
  const [audioDurations, setAudioDurations] = useState({});
  const [subtitleImportMessage, setSubtitleImportMessage] = useState(null);
  const subtitleFileInputRef = useRef(null);
  const audioPlayersRef = useRef(new Map());
  const playStartRef = useRef(0);
  const playheadStartRef = useRef(0);
  const workspaceRef = useRef(null);
  const emptyPageActionRef = useRef(null);
  const focusEmptyPageAfterDeleteRef = useRef(false);
  const keyboardDeleteActionsRef = useRef({});
  const draftStateRef = useRef({ pageDrafts: recoveredPageDrafts, slotDrafts: recoveredDrafts.slotDrafts });
  const undoStackRef = useRef([]);
  const redoStackRef = useRef([]);
  const undoGroupRef = useRef({ key: "", started: false });
  const lastUndoEditRef = useRef({ key: "", at: 0 });
  const draggedPageRef = useRef("");
  const pageMenu = useRef(null);
  const filmstripViewportRef = useRef(null);
  const saveCycleInProgressRef = useRef(false);
  const saveAllDraftsRef = useRef(null);

  function commitDraftChange(update, { key = "", recordUndo = true } = {}) {
    const current = draftStateRef.current;
    const next = update(current);
    if (current === next) return;
    // Unchanged pages and slots retain their references, even during a drag.
    const sameDrafts = (a,b) => a === b || (Object.keys(a).length === Object.keys(b).length &&
      Object.keys(a).every(id => Object.hasOwn(b,id) && (a[id] === b[id] || JSON.stringify(a[id]) === JSON.stringify(b[id]))));
    if (sameDrafts(current.pageDrafts,next.pageDrafts) && sameDrafts(current.slotDrafts,next.slotDrafts)) return;
    setLocalError("");

    if (recordUndo) {
      redoStackRef.current = [];
      setRedoCount(0);
      const edit = groupEdit(key, undoGroupRef.current, lastUndoEditRef.current);
      if (edit.snapshot) undoStackRef.current = [...undoStackRef.current, current].slice(-100);
      undoGroupRef.current = edit.group;
      lastUndoEditRef.current = edit.lastEdit;
    }

    draftStateRef.current = next;
    setPageDrafts(next.pageDrafts);
    setSlotDrafts(next.slotDrafts);
    setUndoCount(undoStackRef.current.length);
  }

  function beginUndoGroup(key) {
    undoGroupRef.current = { key, started: false };
  }

  function endUndoGroup(key) {
    if (undoGroupRef.current.key !== key) return;
    undoGroupRef.current = { key: "", started: false };
    lastUndoEditRef.current = { key: "", at: 0 };
  }

  function undoDraftChange() {
    const previous = undoStackRef.current.pop();
    if (!previous) return;
    redoStackRef.current.push(draftStateRef.current);
    setRedoCount(redoStackRef.current.length);
    draftStateRef.current = previous;
    setPageDrafts(previous.pageDrafts);
    setSlotDrafts(previous.slotDrafts);
    setUndoCount(undoStackRef.current.length);
    undoGroupRef.current = { key: "", started: false };
    lastUndoEditRef.current = { key: "", at: 0 };
  }

  function redoDraftChange() {
    const next = redoStackRef.current.pop();
    if (!next) return;
    undoStackRef.current.push(draftStateRef.current);
    draftStateRef.current = next;
    setPageDrafts(next.pageDrafts);
    setSlotDrafts(next.slotDrafts);
    setUndoCount(undoStackRef.current.length);
    setRedoCount(redoStackRef.current.length);
    undoGroupRef.current = { key: "", started: false };
    lastUndoEditRef.current = { key: "", at: 0 };
  }

  function rebaseUndoHistory(transform) {
    const rebase = (stack) => {
      const rebased = [];
      for (const snapshot of stack) {
        const next = transform(snapshot);
        if (!rebased.length || JSON.stringify(rebased.at(-1)) !== JSON.stringify(next)) rebased.push(next);
      }
      return rebased;
    };
    const rebasedUndo = rebase(undoStackRef.current);
    if (rebasedUndo.length && JSON.stringify(rebasedUndo.at(-1)) === JSON.stringify(draftStateRef.current)) rebasedUndo.pop();
    const rebasedRedo = rebase(redoStackRef.current);
    undoStackRef.current = rebasedUndo;
    redoStackRef.current = rebasedRedo;
    undoGroupRef.current = { key: "", started: false };
    lastUndoEditRef.current = { key: "", at: 0 };
    setUndoCount(rebasedUndo.length);
    setRedoCount(rebasedRedo.length);
  }

  const runStoryMutation = ({ currentStory, action, pageId, roleId, slotId, payload, revision }) => {
    if (action === "choice") return contentService.saveChoice({ currentStory, storyId, pageId, ...payload });
    if (action === "add") return contentService.addPage({ storyId, revision, currentStory, ...payload });
    if (action === "update") return contentService.updatePage({ beforeWrite: ensureCurrentDraft, storyId, pageId, revision, currentStory: queryClient.getQueryData(queryKeys.story(user.id, storyId)), onProgress: setSaveStep, ...payload });
    if (action === "delete-page") return contentService.deletePage({ currentStory, storyId, pageId, revision });
    if (action === "update-role") return contentService.updateRole({ currentStory, storyId, roleId, revision, ...payload });
    if (action === "add-role") return contentService.addRole({ currentStory, storyId, revision, ...payload });
    if (action === "add-slot") return contentService.addSlot({ currentStory, storyId, roleId, revision, ...payload });
    if (action === "update-slot") return contentService.updateSlot({ storyId, roleId, slotId, revision, currentStory: queryClient.getQueryData(queryKeys.story(user.id, storyId)), ...payload });
    if (action === "delete-slot") return contentService.deleteSlot({ currentStory, storyId, roleId, slotId, revision });
    return contentService.reorderPages({ currentStory, storyId, pageIds: payload, revision });
  };
  const mutation = useStoryEditorMutation(runStoryMutation);
  const importMutation = useStoryEditorMutation(runStoryMutation);
  const uploadBackgroundMutation = useStoryEditorMutation(({ pageId, payload, revision }) =>
    contentService.updatePage({ beforeWrite: ensureCurrentDraft, storyId, pageId, revision, currentStory: queryClient.getQueryData(queryKeys.story(user.id, storyId)), ...payload }),
  );
  const uploadAudioMutation = useMutation({
    scope: { id: `content-story-${storyId}` },
    retry: false,
    mutationFn: async ({ file, pageId, duration }) => {
      const validationErrors = validateAssetFile(file, "audio");
      if (Object.keys(validationErrors).length) throw new Error(Object.values(validationErrors)[0]);
      const page = (queryClient.getQueryData(queryKeys.story(user.id, storyId)) || story).pages.find((item) => item.id === pageId);
      if (!page) throw new Error("Không tìm thấy trang cần thêm âm thanh.");
      if (featureApiModes.content === "real") {
        const draft = draftStateRef.current.pageDrafts[pageId];
        // The server can regenerate narration on the next text edit. Persist the
        // matching cues with the file, leaving unrelated timeline edits local.
        const changedText = draft?.text?.trim() && draft.text !== page.rawText;
        const parsed = parseStoryComposition(page.compositionJson);
        let compositionJson = page.compositionJson;
        if (changedText && parsed.kind === "supported") {
          compositionJson = JSON.stringify({ ...parsed.value, subtitles: draft.subtitles ?? null });
          const checked = parseStoryComposition(compositionJson);
          if (checked.kind !== "supported" || checked.issues.length) throw new Error("Kiểm tra lại phụ đề trước khi tải bản thu.");
        }
        const nextStory = await contentService.updatePage({
          ...(changedText ? { text: draft.text } : {}),
          beforeWrite: ensureCurrentDraft,
          storyId, pageId, currentStory: queryClient.getQueryData(queryKeys.story(user.id, storyId)) || story, onProgress: setSaveStep,
          ...(typeof compositionJson === "string" ? { compositionJson, compositionMode: compositionJson === page.compositionJson ? "preserve" : "replace", expectedCompositionJson: page.compositionJson } : {}),
          audioFile: file,
        });
        const saved = nextStory.pages.find((item) => item.id === pageId);
        if (!saved?.audioNarrationUrl) throw new Error("Máy chủ chưa trả về đường dẫn lời kể sau khi tải lên.");
        return { asset: { id: `page-audio:${pageId}`, name: file.name, kind: "audio", mimeType: file.type || "audio/*", size: file.size, duration, url: saved.audioNarrationUrl, source: "backend", readOnly: true }, pageId, story: nextStory, serverSaved: true };
      }
      return { asset: await contentService.uploadContentAudio({ file }), pageId, serverSaved: false };
    },
    onSuccess: async ({ asset, pageId, story: savedStory, serverSaved }) => {
      // A PUT may finish after another tab takes over the draft. Keep this
      // tab's timeline frozen and fetch the accepted recording on reopen.
      if (hasDraftConflict()) {
        if (savedStory) {
          await Promise.all([queryKeys.story(user.id, storyId), queryKeys.storyPreview(user.id, storyId), queryKeys.assets(user.id)]
            .map(queryKey => queryClient.invalidateQueries({ queryKey, refetchType: "none" })));
        }
        return;
      }
      queryClient.setQueryData(queryKeys.assets(user.id), (current) => current ? { ...current, items: [...(current.items || []).filter((item) => item.id !== asset.id), asset] } : current);
      if (savedStory) queryClient.setQueryData(queryKeys.story(user.id, storyId), savedStory);
      await queryClient.invalidateQueries({ queryKey: queryKeys.assets(user.id) });
      if (hasDraftConflict()) return;
      commitDraftChange((current) => {
        const page = (savedStory || story).pages.find((item) => item.id === pageId);
        if (!page) return current;
        const draft = current.pageDrafts[pageId] || pageValues(page);
        const track = { id: serverSaved ? `page-audio-track:${pageId}` : uid("audio"), assetId: asset.id, name: asset.name, type: "voiceover", startMs: 0, ...(Number(asset.duration) > 0 ? { durationMs: Math.round(Number(asset.duration) * 1000) } : {}), volume: 1 };
        const tracks = (draft.audioTracks || []).filter((item) => item.assetId !== asset.id && (!serverSaved || item.type !== "voiceover"));
        return { ...current, pageDrafts: { ...current.pageDrafts, [pageId]: { ...draft, audioTracks: [...tracks, track] } } };
      }, { key: `page:${pageId}:audioTracks` });
    },
  });
  const assets = assetsQuery.data?.items || EMPTY_ASSETS;
  const mutationOutcomeBlocked = tabConflict || Boolean(mutation.error?.mutationAccepted || mutation.error?.mutationOutcomeUnknown || uploadBackgroundMutation.error?.mutationAccepted || uploadBackgroundMutation.error?.mutationOutcomeUnknown || uploadAudioMutation.error?.mutationAccepted || uploadAudioMutation.error?.mutationOutcomeUnknown);
  const publishOutcomeBlocked = Boolean(publishError?.mutationAccepted || publishError?.mutationOutcomeUnknown);
  const selectedPage = story.pages.find((page) => page.id === selectedPageId) || story.pages[0];
  const slotsUnavailable = Boolean(selectedPage?.slotsUnavailable);
  const selectedPageIndex = selectedPage ? story.pages.findIndex((page) => page.id === selectedPage.id) : -1;
  useEffect(() => {
    const viewport = filmstripViewportRef.current;
    if (!viewport) return undefined;
    const updateNavigation = () => {
      const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
      setFilmstripCanScrollPrev(viewport.scrollLeft > 2);
      setFilmstripCanScrollNext(maxScroll - viewport.scrollLeft > 2);
    };
    updateNavigation();
    viewport.addEventListener("scroll", updateNavigation, { passive: true });
    window.addEventListener("resize", updateNavigation);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateNavigation);
    observer?.observe(viewport);
    if (viewport.firstElementChild) observer?.observe(viewport.firstElementChild);
    return () => {
      viewport.removeEventListener("scroll", updateNavigation);
      window.removeEventListener("resize", updateNavigation);
      observer?.disconnect();
    };
  }, [story.pages.length, branching]);
  function scrollFilmstrip(direction) {
    const viewport = filmstripViewportRef.current;
    if (!viewport) return;
    viewport.scrollBy({ left: direction * Math.max(160, viewport.clientWidth * 0.85), behavior: "smooth" });
  }
  useEffect(() => {
    if (story.pages.length || !focusEmptyPageAfterDeleteRef.current) return;
    focusEmptyPageAfterDeleteRef.current = false;
    emptyPageActionRef.current?.focus();
  }, [story.pages.length]);
  const selectedPageKey = selectedPage?.id;
  const selectedPageKeyRef = useRef(selectedPageKey);
  useLayoutEffect(()=>{
    filmstripViewportRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({block:"nearest",inline:"nearest"});
  },[selectedPageKey,selectedPageIndex,branching,layout.focus]);
  useLayoutEffect(() => { selectedPageKeyRef.current = selectedPageKey; }, [selectedPageKey]);
  if (subtitleImportMessage && subtitleImportMessage.pageId !== selectedPageKey) setSubtitleImportMessage(null);
  const selectedPageDraft = selectedPage ? pageDrafts[selectedPage.id] : undefined;
  const pageDraft = useMemo(() => selectedPageDraft || pageValues(selectedPage), [selectedPage, selectedPageDraft]);
  const selectedImage = (pageDraft.imageObjects || []).find((item) => item.id === selectedSlotId);
  const animationClips = useMemo(() => pageAnimationClips(pageDraft), [pageDraft]);
  const pageDurationMs = useMemo(() => animationDuration(pageDraft, audioDurations), [pageDraft, audioDurations]);
  const selectedSlotRecord = useMemo(() => story.roles.flatMap((role) => (role.slots || []).map((slot) => ({ role, slot }))).find(({ slot }) => slot.id === selectedSlotId && !slotDrafts[slot.id]?.__deleted), [selectedSlotId, slotDrafts, story.roles]);
  const slotDraft = selectedSlotRecord ? slotDrafts[selectedSlotRecord.slot.id] || slotValues(selectedSlotRecord.slot) : emptySlot;
  const pageSlots = useMemo(() => story.roles.flatMap((role) => (role.slots || []).filter((slot) => slot.pageId === selectedPage?.id && !slotDrafts[slot.id]?.__deleted).map((slot) => ({ role, slot }))), [selectedPage, slotDrafts, story.roles]);
  const motionTargets = useMemo(()=>[
    ...pageSlots.map(({role,slot})=>({role,slot:{...slot,...slotDrafts[slot.id]}})),
    ...(pageDraft.imageObjects||[]).map(slot=>({role:{name:slot.name||"Ảnh phụ"},slot}))
  ],[pageSlots,slotDrafts,pageDraft.imageObjects]);
  const motionTarget=motionTargets.find(item=>item.slot.id===selectedSlotId);
  const selectedSlotPosition = motionTarget ? evaluateSlotAnimation(motionTarget.slot, animationClips, playheadMs) : null;
  const selectedPathPointIndex = selectedPathPoint?.clipId === selectedClipId ? selectedPathPoint.index : -1;
  const draftsDirty = useMemo(() => Object.entries(pageDrafts).some(([id, values]) => JSON.stringify(values) !== JSON.stringify(pageValues(story.pages.find((page) => page.id === id))))
    || Object.entries(slotDrafts).some(([id, values]) => {
      const original = story.roles.flatMap((role) => role.slots || []).find((slot) => slot.id === id);
      return original && (values?.__deleted || JSON.stringify(values) !== JSON.stringify(slotValues(original)));
    }), [pageDrafts, slotDrafts, story.pages, story.roles]);
  const dirty = uploadBackgroundMutation.isPending || pendingAssetUploads > 0 || mutation.isPending || isAutoSaving || quickCharacterBusy || quickCharacterOpen || uploadAudioMutation.isPending || draftsDirty;
  useEditorSaveState({ onSave: () => saveAllDraftsRef.current?.(), dirty: importBusy || dirty, isSaving: importBusy || pendingAssetUploads > 0 || uploadBackgroundMutation.isPending || mutation.isPending || uploadAudioMutation.isPending, error: mutation.error || uploadBackgroundMutation.error || uploadAudioMutation.error, onDirtyChange: setEditorDirty });

  const recoveryWriteRef = useRef(null);
  useEffect(() => {
    recoveryWriteRef.current = () => {
      if (tabConflict) return;
      try {
        const result = writeEditorRecovery(recoveryKey, story, { pageDrafts, slotDrafts }, expectedRecovery.current);
        if (result.conflict) markConflict();
        else expectedRecovery.current = result.raw;
      }
      catch { setLocalError("Kh\u00f4ng th\u1ec3 l\u01b0u b\u1ea3n nh\u00e1p tr\u00ean thi\u1ebft b\u1ecb. H\u00e3y l\u01b0u l\u00ean m\u00e1y ch\u1ee7 tr\u01b0\u1edbc khi r\u1eddi trang."); }
    };
    const timer = window.setTimeout(() => recoveryWriteRef.current?.(), 500);
    return () => window.clearTimeout(timer);
  }, [recoveryKey, story, pageDrafts, slotDrafts, tabConflict, markConflict]);
  useEffect(() => {
    function onDraftChange(event) {
      if (event.storageArea === localStorage && event.key === recoveryKey && event.newValue !== expectedRecovery.current) {
        markConflict();
      }
    }
    window.addEventListener("storage", onDraftChange);
    return () => window.removeEventListener("storage", onDraftChange);
  }, [recoveryKey, markConflict]);
  useEffect(() => {
    const flush = () => recoveryWriteRef.current?.();
    window.addEventListener("pagehide", flush);
    return () => { window.removeEventListener("pagehide", flush); flush(); };
  }, []);

  useEffect(() => {
    if (!legacyRecovery.shouldClear) return;
    try {
      const recovery = localStorage.getItem(recoveryMigrationKey);
      if (recovery) localStorage.setItem(`${recoveryMigrationKey}:backup`, recovery);
      localStorage.removeItem(recoveryMigrationKey);
    } catch { /* retain recovery if backup cannot be written */ }
  }, [legacyRecovery.shouldClear, recoveryMigrationKey]);

  const composedRoles = useMemo(() => story.roles.map(role => ({
    ...role,
    slots: (role.slots || []).filter(slot => !slotDrafts[slot.id]?.__deleted).map(slot => slotDrafts[slot.id] ? {...slot,...slotDrafts[slot.id]} : slot)
  })),[story.roles,slotDrafts]);
  const thumbnailStory = useMemo(()=>({roles:composedRoles}),[composedRoles]);
  const composedStory = useMemo(() => ({
    ...story,
    pages: story.pages.map((page) => pageDrafts[page.id] ? { ...page, ...pageDrafts[page.id] } : page),
    roles: composedRoles,
  }), [pageDrafts, composedRoles, story]);
  const composedPage = composedStory.pages.find((page) => page.id === selectedPage?.id);

  const syncPreviewAudio = useCallback((time, playing) => {
    syncStoryAudio(audioPlayersRef.current, pageDraft.audioTracks || [], assets, time, playing, undefined, (id, length) => setAudioDurations((previous) => previous[id] === length ? previous : { ...previous, [id]: length }));
  }, [pageDraft.audioTracks, assets]);

  function updatePlayhead(value) {
    const next = Number(value);
    if (!Number.isFinite(next)) return;
    playheadRef.current = next;
    setPlayheadMs(next);
    setPausedAt(next);
  }

  useEffect(() => () => {
    stopStoryAudio(audioPlayersRef.current);
  }, []);

  useEffect(() => {
    if (!isPlaying) return undefined;
    playStartRef.current = performance.now();
    playheadStartRef.current = playheadRef.current;
    lastPaintedPlayheadRef.current = playStartRef.current - 1000;
    let frame = 0;
    const duration = pageDurationMs;
    const tick = (now) => {
      const current = playheadStartRef.current + now - playStartRef.current;
      if (current >= duration) {
        playheadRef.current = duration;
        setPlayheadMs(duration);
        setPausedAt(duration);
        setIsPlaying(false);
        syncPreviewAudio(duration, false);
        return;
      }
      playheadRef.current = current;
      syncPreviewAudio(current, true);
      // Audio remains synced each RAF. Paint the stage at 30 Hz to avoid
      // committing the entire editor twice as often on high-refresh screens.
      if (now - lastPaintedPlayheadRef.current >= 1000 / 30) {
        lastPaintedPlayheadRef.current = now;
        setPlayheadMs(current);
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [isPlaying, selectedPage?.id, pageDurationMs, pageDraft.audioTracks, assets, syncPreviewAudio, setPlayheadMs]);

  useEffect(() => {
    if (isPlaying) return;
    syncPreviewAudio(playheadMs, false);
  }, [isPlaying, selectedPage?.id, pageDraft.audioTracks, assets, playheadMs, syncPreviewAudio]);

  useEffect(() => {
    if (!selectedPageKey) return;
    try { localStorage.setItem("sketchtale.content.lastPage.v1", JSON.stringify({ storyId, pageId: selectedPageKey })); } catch { /* storage can be unavailable in private browsing */ }
  }, [selectedPageKey, storyId]);

  function updatePageField(name, value) {
    if (!selectedPage) return;
    const pageId = selectedPage.id;
    commitDraftChange((current) => {
      const nextPage = { ...pageValues(selectedPage), ...current.pageDrafts[pageId], [name]: value };
      if (name === "subtitles") nextPage.text = rawTextFromSubtitles(value);
      return { ...current, pageDrafts: { ...current.pageDrafts, [pageId]: nextPage } };
    }, { key: `page:${pageId}:${name}` });
  }

  function openVocabularyTab() {
    const active = document.activeElement;
    const selectedText = active?.tagName === "TEXTAREA" && active.closest(".story-subtitle-editor")
      ? active.value.slice(active.selectionStart, active.selectionEnd).trim()
      : subtitleSelectionRef.current;
    subtitleSelectionRef.current = "";
    setVocabularyPrefillWord(selectedText);
    setSubtitlePanelTab("vocabulary");
  }

  async function importSubtitleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !selectedPage) return;
    if (!file.name.toLowerCase().endsWith(".srt")) {
      setSubtitleImportMessage({ pageId: selectedPageKeyRef.current, type: "error", text: "Hãy chọn file có đuôi .srt." });
      return;
    }
    if (file.size > 1024 * 1024) {
      setSubtitleImportMessage({ pageId: selectedPageKeyRef.current, type: "error", text: "File SRT vượt quá giới hạn 1 MB." });
      return;
    }

    const pageId = selectedPage.id;
    try {
      const parsedCues = parseSrtSubtitles(await readSrtFile(file));
      if (subtitlesOverlap(parsedCues)) throw new Error("Các phụ đề trong tệp bị trùng thời gian. Hãy chỉnh lại trước khi nhập.");
      if (parsedCues.length > STORY_COMPOSITION_MAX_SUBTITLES) throw new Error(`Mỗi trang hỗ trợ tối đa ${STORY_COMPOSITION_MAX_SUBTITLES} dòng phụ đề.`);
      if (selectedPageKeyRef.current !== pageId) {
        setSubtitleImportMessage({ pageId: selectedPageKeyRef.current, type: "error", text: "Trang đã thay đổi trong lúc đọc file. Hãy chọn lại trang rồi nhập SRT." });
        return;
      }
      if ((pageDraft.subtitles || []).length && !window.confirm("Thay toàn bộ phụ đề hiện tại của trang này bằng nội dung trong file SRT?")) return;

      const cues = parsedCues.map((cue) => ({ id: uid("subtitle"), ...cue }));
      const composition = serializeCompositionString({ ...pageDraft, subtitles: cues }, assets, pageDraft.compositionData || parseStoryComposition(selectedPage.compositionJson).value);
      if (!composition.ok) throw new Error(composition.issues[0]?.message || "Không thể nhập phụ đề vào bố cục trang hiện tại.");
      updatePageField("subtitles", cues);
      setSelectedMedia({ field: "subtitles", id: cues[0].id });
      updatePlayhead(cues[0].startMs);
      setSubtitleImportMessage({ pageId: selectedPageKeyRef.current, type: "success", text: `Đã nhập ${cues.length} dòng phụ đề từ ${file.name}. Hãy lưu trang để đồng bộ lên máy chủ.` });
    } catch (error) {
      setSubtitleImportMessage({ pageId: selectedPageKeyRef.current, type: "error", text: error?.message || "Không thể đọc file SRT." });
    }
  }

  function updateBackgroundTransform(patch) {
    if (!selectedPage || conflictRef.current) return;
    const pageId = selectedPage.id;
    commitDraftChange((current) => ({ ...current, pageDrafts: { ...current.pageDrafts, [pageId]: { ...pageValues(selectedPage), ...current.pageDrafts[pageId], ...patch } } }), { key: `page:${pageId}:backgroundTransform` });
  }

  async function uploadPageBackground(file) {
    if (!selectedPage) throw new Error("Hãy chọn trang trước khi tải ảnh nền lên.");
    const pageId = selectedPage.id;
    const parsed = parseStoryComposition(selectedPage.compositionJson);
    if (["invalid", "unsupported"].includes(parsed.kind) || parsed.issues.length) throw new Error(parsed.issues[0]?.message || "Không thể thay ảnh nền vì bố cục trang cần được khôi phục trước.");
    const backgroundComposition = serializeCompositionString({
      ...pageValues(selectedPage),
      backgroundAssetId: `page-background:${pageId}`,
      backgroundMode: "native",
      backgroundUrl: selectedPage.backgroundUrl || "",
    }, assets, parsed.value);
    if (!backgroundComposition.ok) throw new Error(backgroundComposition.issues[0]?.message || "Không thể chuẩn bị bố cục ảnh nền.");
    const nextStory = await uploadBackgroundMutation.mutateAsync({
      pageId,
      payload: {
        text: selectedPage.text || "",
        status: selectedPage.status,
        compositionJson: backgroundComposition.json,
        compositionMode: "replace",
        expectedCompositionJson: selectedPage.compositionJson ?? null,
        backgroundFile: file,
      },
    });
    const savedPage = nextStory.pages.find((page) => page.id === pageId);
    if (!savedPage?.backgroundUrl) {
      throw new Error("Máy chủ chưa trả về ảnh nền sau khi tải lên. Hãy tải lại truyện để kiểm tra trạng thái.");
    }
    return {
      id: savedPage.backgroundAssetId || `page-background:${pageId}`,
      name: file.name || `Ảnh nền trang ${savedPage.order || ""}`.trim(),
      kind: "image",
      category: "background",
      mimeType: file.type || "image/*",
      size: file.size || 0,
      url: savedPage.backgroundUrl,
      readOnly: true,
      source: "backend",
    };
  }

  function beginBackgroundTransform() {
    if (selectedPage) beginUndoGroup(`page:${selectedPage.id}:backgroundTransform`);
  }

  function endBackgroundTransform() {
    if (selectedPage) endUndoGroup(`page:${selectedPage.id}:backgroundTransform`);
  }

  function updateAudioTrack(trackId, patch) {
    updatePageField("audioTracks", (pageDraft.audioTracks || []).map((track) => track.id === trackId ? { ...track, ...patch } : track));
  }

  function updateSlotField(name, value) {
    if (!selectedSlotRecord) return;
    const slotId = selectedSlotRecord.slot.id;
    commitDraftChange((current) => ({ ...current, slotDrafts: { ...current.slotDrafts, [slotId]: { ...slotValues(selectedSlotRecord.slot), ...current.slotDrafts[slotId], [name]: value } } }), { key: `slot:${slotId}:${name}` });
  }

  function placeImage(assetId, asset, position = {}, copy = null) {
    if (!asset?.url || !selectedPage || conflictRef.current || mutationOutcomeBlocked) return;
    const id = uid("image");
    const pageId=selectedPage.id;
    if((pageDraft.imageObjects?.length||0)>=STORY_COMPOSITION_MAX_IMAGES){
      setLocalError("Trang này đã có tối đa "+STORY_COMPOSITION_MAX_IMAGES+" ảnh phụ.");return;
    }
    commitDraftChange(current=>{
      const draft=current.pageDrafts[pageId]||pageValues(selectedPage);
      const images=draft.imageObjects||[];
      const layer=1+Math.max(0,...images.map(image=>Number(image.layer)||1),...pageSlots.map(({slot})=>Number(current.slotDrafts[slot.id]?.layer??slot.layer)||1));
      const image={x:50,y:50,scale:1,rotation:0,anchor:"center",flip:false,...copy,...position,id,assetId,layer,name:asset.name||"Ảnh phụ"};
      return {...current,pageDrafts:{...current.pageDrafts,[pageId]:{...draft,imageObjects:[...images,image]}}};
    },{key:id});
    if(selectedPageKeyRef.current===pageId){
      stopPreview();setActiveTool("images");selectSlot(id);setSelectedClipId("");
    }
  }

  function copyImage() {
    if(!selectedImage)return;
    const shift=n=>Number(n)>94?Number(n)-5:Number(n)+5;
    placeImage(selectedImage.assetId,assets.find(a=>a.id===selectedImage.assetId),{x:shift(selectedImage.x),y:shift(selectedImage.y)},selectedImage);
  }

  function deleteImage() {
    if(!selectedImage || !selectedPage)return;
    const id=selectedImage.id;
    commitDraftChange(current=>{
      const pageId=selectedPage.id;
      const draft=current.pageDrafts[pageId]||pageValues(selectedPage);
      return {...current,pageDrafts:{...current.pageDrafts,[pageId]:{...draft,
        imageObjects:draft.imageObjects.filter(image=>image.id!==id),
        animationClips:pageAnimationClips(draft).filter(clip=>clip.targetId!==id),
        sequence:(draft.sequence||[]).filter(item=>item.slotId!==id)
      }}};
    },{key:"remove:"+id});
    setSelectedSlotId("");setSelectedClipId("");setSelectedPathPoint(null);
  }

  function selectPage(page) {
    subtitleSelectionRef.current = "";
    setSelectedMedia(null);
    stopPreview();
    setSelectedPageId(page.id);
    setSelectedSlotId("");
    setSelectedClipId("");
    setSelectedPathPoint(null);
    updatePlayhead(0);
    setIsDrawingPath(false);
    setAnimationError("");
    setLocalError("");
  }

  function selectPageBackground(event) {
    if (event.button !== 0 || isPlaying || isDrawingPath || activeTool === "motion") return;
    if (event.target.closest('[data-slot-id], button, input, select, textarea, [role="button"]')) return;
    setSelectedSlotId("");
    setSelectedClipId("");
    setSelectedPathPoint(null);
    setSelectedMedia(null);
    setActiveTool("images");
  }

  function selectSlot(slotId) {
    setSelectedMedia(null);
    setSelectedSlotId(slotId);
    if (selectedClipId && !animationClips.some((clip) => clip.id === selectedClipId && clip.targetId === slotId)) setSelectedClipId("");
    if (activeTool !== "motion" && activeTool !== "images" && activeTool !== "layers") setActiveTool("images");
    setLocalError("");
  }

  function openCharacterMenu(slotId, x, y) {
    const record = pageSlots.find(({ slot }) => slot.id === slotId);
    if (!record || mutation.isPending || mutationOutcomeBlocked) return;
    stopPreview();
    setIsDrawingPath(false);
    selectSlot(slotId);
    setCharacterMenu({ slotId, x, y, name: record.role.name });
  }

  function characterMenuAction(action, id = characterMenu?.slotId) {
    const record = pageSlots.find(({ slot }) => slot.id === id);
    setCharacterMenu(null);
    if (!record || mutation.isPending || mutationOutcomeBlocked) return;
    const slot = { ...record.slot, ...slotDrafts[record.slot.id] };
    if (action === "delete") { removeCharacterFromDraft(record); return; }
    if (action === "flip") changeCanvasTransform(slot.id, { flip: !slot.flip });
    if (action === "front" || action === "back") {
      const layers = pageSlots.map(({ slot: item }) => Number(slotDrafts[item.id]?.layer ?? item.layer ?? 1));
      if (action === "front") changeCanvasTransform(slot.id, { layer: Math.max(...layers) + 1 });
      else commitDraftChange((current) => {
        const next = { ...current.slotDrafts };
        for (const { slot: item } of pageSlots) next[item.id] = { ...slotValues(item), ...next[item.id], layer: item.id === slot.id ? 1 : Number(next[item.id]?.layer ?? item.layer ?? 1) + 1 };
        return { ...current, slotDrafts: next };
      }, { key: `slot:${slot.id}:layer` });
    }
    if (action === "effects" || action === "path") {
      setActiveTool("motion");
      setAnimationTab(action);
      setSelectedClipId("");
      setSelectedPathPoint(null);
      if (action === "path") {
        updatePlayhead(nextAnimationStart(animationClips, slot.id, clock.read()));
        setIsDrawingPath(true);
      }
    }
  }

  function removeCharacterFromDraft(record) {
    if (!record || !selectedPage) return;
    const { slot } = record;
    const pageId = selectedPage.id;
    commitDraftChange((current) => {
      const currentPage = current.pageDrafts[pageId] || pageValues(selectedPage);
      return {
        ...current,
        pageDrafts: {
          ...current.pageDrafts,
          [pageId]: {
            ...pageValues(selectedPage),
            ...currentPage,
            sequence: (currentPage.sequence || []).filter((item) => item.slotId !== slot.id),
            animationClips: pageAnimationClips(currentPage).filter((clip) => clip.targetId !== slot.id),
          },
        },
        slotDrafts: { ...current.slotDrafts, [slot.id]: { __deleted: true } },
      };
    }, { key: `slot:${slot.id}:delete` });
    setSelectedSlotId("");
    setSelectedClipId("");
    setSelectedPathPoint(null);
    setAnimationError("");
  }

  useEffect(() => {
    keyboardDeleteActionsRef.current = { updatePageField, removeCharacterFromDraft };
  });

  function addPage(insertAt = null) {
    if (mutation.isPending || importBusy || mutationOutcomeBlocked) return;
    if (isPlaying) stopPreview();
    mutation.mutate({ action: "add", payload: { ...emptyPage, text: "", backgroundUrl: "", compositionJson: "", currentStory: story } }, { onSuccess: (nextStory) => {
      const added = nextStory.pages.filter(page=>!story.pages.some(old=>old.id===page.id));
      if(added.length!==1) return setLocalError("Chưa xác định được trang mới. Hãy tải lại để kiểm tra.");
      const next = added[0];
      if (next) {
        selectPage(next);
        if(Number.isInteger(insertAt) && nextStory.pages[insertAt]?.id!==next.id){
          const ordered=nextStory.pages.filter(p=>p.id!==next.id).map(p=>p.id);
          ordered.splice(insertAt,0,next.id);
          const ids=featureApiModes.content==="real" ? reorderWithHiddenPages(ordered,nextStory.reorderablePageIds||[]) : ordered;
          if(!ids)return setLocalError("Đã tạo trang, nhưng chưa xác nhận được thứ tự. Hãy tải lại trước khi di chuyển.");
          mutation.mutate({action:"reorder",payload:ids},{onError:()=>setLocalError("Đã tạo trang. Hãy kiểm tra lại vị trí trang trước khi sắp xếp tiếp.")});
        }
        updatePlayhead(0); setIsDrawingPath(false); setAnimationError("");
      }
    } });
  }

  useRestrictedField(mutation.error);
  const rejectedPage = useRef(null);
  async function saveAllDrafts(automatic = false) {
    if(!navigator.onLine){if(!automatic)setLocalError("Mất kết nối. Hãy kết nối lại trước khi lưu.");return false;}
    if (saveCycleInProgressRef.current || mutation.isPending || pendingAssetUploads > 0 || uploadBackgroundMutation.isPending || uploadAudioMutation.isPending || mutationOutcomeBlocked) return false;
    if (hasDraftConflict()) return false;
    const pendingPages = Object.entries(draftStateRef.current.pageDrafts).filter(([pageId, values]) => {
      const original = story.pages.find((page) => page.id === pageId);
      return original && JSON.stringify(values) !== JSON.stringify(pageValues(original));
    });
    if (automatic && pendingPages.some(([id, values]) => rejectedPage.current?.id === id && rejectedPage.current.text === values.text)) return false;
    const pendingSlots = Object.entries(draftStateRef.current.slotDrafts).filter(([slotId, values]) => {
      const original = story.roles.flatMap((role) => role.slots || []).find((slot) => slot.id === slotId);
      return original && (values?.__deleted || JSON.stringify(values) !== JSON.stringify(slotValues(original)));
    });
    for (const [pageId, values] of pendingPages) {
      const slots = story.roles.flatMap((role) => (role.slots || []).filter((slot) => slot.pageId === pageId).map((slot) => ({ role, slot })));
        const error = validatePageDraft(values, slots, assets, audioDurations, Boolean(story.pages.find((page) => page.id === pageId)?.slotsUnavailable));
      if (error) { setSelectedPageId(pageId); setSubtitlePanelTab("subtitles"); setActiveTool(/phụ đề/i.test(error)?"subtitles":/âm thanh/i.test(error)?"audio":/chuyển động|clip/i.test(error)?"motion":"images"); setLocalError(error); return false; }
    }
    for (const [slotId, values] of pendingSlots) {
      if (values?.__deleted) continue;
      const error = validateSlotDraft(values);
      if (error) {
        const record = story.roles.flatMap((role) => (role.slots || []).map((slot) => ({ role, slot }))).find(({ slot }) => slot.id === slotId);
        if (record) { setSelectedPageId(record.slot.pageId); setSelectedSlotId(slotId); setActiveTool("images"); }
        setLocalError(error); return false;
      }
    }
    if (featureApiModes.content === "real") {
      const affected = pendingPages.flatMap(([id, draft]) => {
        const original = story.pages.find(page => page.id === id);
        return original?.audioNarrationUrl && draft.text.trim() !== original.rawText?.trim() ? [original.order] : [];
      });
      if (affected.length && !window.confirm(`Lưu phụ đề ở trang ${affected.join(", ")} có thể thay hoặc làm mất bản thu hiện tại. Chọn Hủy để giữ bản nháp và tải lại bản thu cùng phụ đề. Tiếp tục lưu?`)) return false;
    }
    setLocalError("");
    saveCycleInProgressRef.current = true;
    setIsAutoSaving(true);
    setSaveStep("Đang chuẩn bị thay đổi…");
    const timing = import.meta.env.DEV ? measureEditorSave(pendingPages.length, pendingSlots.length) : null;
    try {
      for (const [pageId, values] of pendingPages) {
        setSaveStep(`Đang xử lý trang ${story.pages.find((page) => page.id === pageId)?.order || ""}…`);
        const originalPage = story.pages.find((page) => page.id === pageId);
        const original = pageValues(originalPage);
        if (featureApiModes.content === "real") {
          const mockFields = {};
          let apiChanged = false;
          let compositionChanged = false;
          const remoteAudio = (tracks) => (tracks || []).filter((track) => {
            const asset = assets.find((item) => item.id === track.assetId);
            return Boolean(asset?.url && asset.source !== "mock" && !asset.local && !/^(blob:|data:)/i.test(asset.url));
          });
          const remoteOriginalAudio = remoteAudio(original.audioTracks);
          const remoteDraftAudio = remoteAudio(values.audioTracks);
          const hasLocalAudio = remoteDraftAudio.length !== (values.audioTracks || []).length;
          const compositionKeys = ["subtitles", "imageObjects", "backgroundAssetId", "backgroundMode", "backgroundUrl", "backgroundOffsetX", "backgroundOffsetY", "backgroundScale", "audioTracks", "sequence", "animationClips", "narration"];
          for (const [key, value] of Object.entries(values)) {
            if (JSON.stringify(value) === JSON.stringify(original[key])) continue;
            if (key === "text" || key === "status") apiChanged = true;
            else if (key === "audioTracks") {
              if (JSON.stringify(remoteDraftAudio) !== JSON.stringify(remoteOriginalAudio)) compositionChanged = true;
              if (hasLocalAudio) mockFields.audioTracks = value;
            } else if (compositionKeys.includes(key)) compositionChanged = true;
            else if (!["compositionJson", "compositionState", "compositionData"].includes(key)) mockFields[key] = value;
          }
          let compositionJson = originalPage?.compositionJson;
          if (compositionChanged) {
            const endSerialization = timing?.startSerialization();
            const parsed = parseStoryComposition(originalPage?.compositionJson);
            if (["invalid", "unsupported"].includes(parsed.kind) || parsed.issues.length) {
              throw new Error(parsed.issues[0]?.message || "Không thể ghi đè bố cục chưa được hỗ trợ.");
            }
            const encoded = serializeCompositionString({ ...values, audioTracks: remoteDraftAudio }, assets, parsed.value);
            if (!encoded.ok) {
              const issue = encoded.issues[0];
              setSelectedPageId(pageId);
              if (issue?.code?.startsWith("composition.animation")) {
                setActiveTool("motion");
                setSelectedClipId(issue.entityId || "");
              }
              throw new Error(`Trang ${originalPage.order}: ${issue?.message || "Bố cục trang chưa hợp lệ."}`);
            }
            compositionJson = encoded.json;
            endSerialization?.();
            apiChanged = true;
          }
          if (apiChanged) {
            await mutation.mutateAsync({
              action: "update", pageId,
              payload: {
                text: values.text,
                status: values.status,
                ...(compositionChanged ? { compositionJson, compositionMode: "replace", expectedCompositionJson: originalPage?.compositionJson ?? null } : {}),
                ...(!compositionChanged && typeof originalPage?.compositionJson === "string" ? { compositionJson: originalPage.compositionJson, compositionMode: "preserve", expectedCompositionJson: originalPage.compositionJson } : {}),
              },
            }).catch(error => {
              if (error?.code === "CONTENT_RESTRICTED_KEYWORD") {
                rejectedPage.current = { id: pageId, text: values.text };
                setSelectedPageId(pageId);
                setActiveTool(error.restrictedField === "prompt" ? "branches" : "subtitles");
              }
              throw error;
            });
            if (rejectedPage.current?.id === pageId) rejectedPage.current = null;
          }
          if (compositionChanged) {
            const clearedKeys = compositionKeys.filter((key) => key !== "audioTracks");
            const overlayDraft = readContentMockOverlay(user.id, storyId).pageDrafts[pageId] || {};
            // The mutation already fetched and verified the story. Only reload if
            // legacy overlay fields were masking that server result.
            const hadOverlay = clearedKeys.some((key) => Object.hasOwn(overlayDraft, key));
            if (hadOverlay) {
              removeMockPageDraftFields(user.id, storyId, pageId, clearedKeys);
              await refetchStory?.();
            }
          }
          if (Object.hasOwn(original, "audioTracks") && !hasLocalAudio && JSON.stringify(remoteDraftAudio) === JSON.stringify(remoteOriginalAudio)) {
            removeMockPageDraftFields(user.id, storyId, pageId, ["audioTracks"]);
          }
          if (Object.keys(mockFields).length) {
            saveMockPageDraft(user.id, storyId, pageId, mockFields);
            queryClient.setQueryData(queryKeys.story(user.id, storyId), (cached) => cached ? mergeContentMockOverlay(cached, user.id, storyId) : cached);
          }
        } else {
          await mutation.mutateAsync({ action: "update", pageId, payload: values });
        }
        if (JSON.stringify(draftStateRef.current.pageDrafts[pageId]) !== JSON.stringify(values)) continue;
        commitDraftChange((current) => { const nextPages = { ...current.pageDrafts }; delete nextPages[pageId]; return { ...current, pageDrafts: nextPages }; }, { recordUndo: false });
        rebaseUndoHistory((snapshot) => {
          const pageSnapshots = { ...snapshot.pageDrafts };
          if (!Object.prototype.hasOwnProperty.call(pageSnapshots, pageId)) pageSnapshots[pageId] = original;
          if (JSON.stringify(pageSnapshots[pageId]) === JSON.stringify(values)) delete pageSnapshots[pageId];
          return { ...snapshot, pageDrafts: pageSnapshots };
        });
      }
      for (const [slotId, values] of pendingSlots) {
        setSaveStep("Đang lưu vị trí nhân vật…");
        const record = story.roles.flatMap((role) => (role.slots || []).map((slot) => ({ role, slot }))).find(({ slot }) => slot.id === slotId);
        if (!record) continue;
        if (values?.__deleted) {
          await mutation.mutateAsync({ action: "delete-slot", roleId: record.role.id, slotId });
          if (draftStateRef.current.slotDrafts[slotId]?.__deleted) {
            commitDraftChange((current) => { const nextSlots = { ...current.slotDrafts }; delete nextSlots[slotId]; return { ...current, slotDrafts: nextSlots }; }, { recordUndo: false });
            rebaseUndoHistory((snapshot) => { const slotSnapshots = { ...snapshot.slotDrafts }; delete slotSnapshots[slotId]; return { ...snapshot, slotDrafts: slotSnapshots }; });
          }
          continue;
        }
        const payload = normalizedSlotDraft(values);
        const original = slotValues(record.slot);
        if (featureApiModes.content === "real") {
        let nextStory = queryClient.getQueryData(queryKeys.story(user.id, storyId)) || story;
        if (record.slot.source === "backend") {
          const backendKeys = ["x", "y", "scale", "flip"];
          const mockKeys = ["rotation", "layer", "anchor", "assetId"];
          const backendChanged = backendKeys.some((key) => JSON.stringify(payload[key]) !== JSON.stringify(original[key]));
          const mockFields = Object.fromEntries(mockKeys.filter((key) => JSON.stringify(payload[key]) !== JSON.stringify(original[key])).map((key) => [key, payload[key]]));
          if (backendChanged) {
            nextStory = await mutation.mutateAsync({ action: "update-slot", roleId: record.role.id, slotId, payload: {
              x: payload.x,
              y: payload.y,
              scale: payload.scale,
              flip: payload.flip,
              backendStatus: record.slot.backendStatus,
            } });
          }
          if (Object.keys(mockFields).length) {
            const page = nextStory.pages.find((item) => item.id === record.slot.pageId);
            const parsed = parseStoryComposition(page?.compositionJson);
            if (page && !["invalid", "unsupported"].includes(parsed.kind) && !parsed.issues.length) {
              const slotExtensions = { ...(parsed.value?.slotExtensions || {}) };
              slotExtensions[slotId] = { ...slotExtensions[slotId], ...mockFields };
              const encoded = serializeCompositionString({ ...pageValues(page), slotExtensions }, assets, parsed.value);
              if (!encoded.ok) throw new Error(encoded.issues[0]?.message || "Không thể lưu tùy chọn vị trí nhân vật.");
              nextStory = await mutation.mutateAsync({ action: "update", pageId: page.id, payload: { text: page.text, status: page.status,
                compositionJson: encoded.json, compositionMode: "replace", expectedCompositionJson: page.compositionJson ?? null,
              } });
              removeMockSlotDraftFields(user.id, storyId, slotId, Object.keys(mockFields));
              queryClient.setQueryData(queryKeys.story(user.id, storyId), mergeContentMockOverlay(nextStory, user.id, storyId));
            } else {
              saveMockSlotDraft(user.id, storyId, slotId, mockFields);
              queryClient.setQueryData(queryKeys.story(user.id, storyId), (cached) => cached ? mergeContentMockOverlay(cached, user.id, storyId) : cached);
            }
          }
        } else {
          saveMockSlotDraft(user.id, storyId, slotId, payload);
          queryClient.setQueryData(queryKeys.story(user.id, storyId), (cached) => cached ? mergeContentMockOverlay(cached, user.id, storyId) : cached);
        }
        } else {
          await mutation.mutateAsync({ action: "update-slot", roleId: record.role.id, slotId, payload });
        }
        if (JSON.stringify(draftStateRef.current.slotDrafts[slotId]) !== JSON.stringify(values)) continue;
        commitDraftChange((current) => { const nextSlots = { ...current.slotDrafts }; delete nextSlots[slotId]; return { ...current, slotDrafts: nextSlots }; }, { recordUndo: false });
        rebaseUndoHistory((snapshot) => {
          const slotSnapshots = { ...snapshot.slotDrafts };
          if (!Object.prototype.hasOwnProperty.call(slotSnapshots, slotId)) slotSnapshots[slotId] = original;
          if (JSON.stringify(slotSnapshots[slotId]) === JSON.stringify(payload)) delete slotSnapshots[slotId];
          return { ...snapshot, slotDrafts: slotSnapshots };
        });
      }
      // Unmatched legacy recovery is retained for manual recovery. Never erase it
      // because an unrelated save completed or a newer edit arrived in flight.
      if (!Object.keys(draftStateRef.current.pageDrafts).length && !Object.keys(draftStateRef.current.slotDrafts).length && (Object.keys(legacyRecovery.pageDrafts).length || Object.keys(legacyRecovery.slotDrafts).length)) {
        try {
          const recovery = localStorage.getItem(recoveryMigrationKey);
          if (recovery) localStorage.setItem(`${recoveryMigrationKey}:backup`, recovery);
          localStorage.removeItem(recoveryMigrationKey);
        } catch { /* keep recovery when backup cannot be written */ }
      }
      return true;
    } catch (error) {
      setLocalError(error?.message || "Không lưu được thay đổi. Kiểm tra kết nối rồi thử lưu lại.");
      return false;
    } finally {
      saveCycleInProgressRef.current = false;
      setIsAutoSaving(false);
      setSaveStep("");
      timing?.finish();
    }
  }

  async function saveBeforeVocabularyMutation() {
    const saved = await saveAllDrafts();
    if (!saved) return false;
    const remainingDraft = draftStateRef.current.pageDrafts[selectedPage?.id];
    return !remainingDraft || JSON.stringify(remainingDraft) === JSON.stringify(pageValues(selectedPage));
  }

  useEffect(() => { saveAllDraftsRef.current = saveAllDrafts; });

  useEffect(() => {
    if (!layout.online || importBusy || !dirty || localError || isAutoSaving || mutation.isPending || pendingAssetUploads > 0 || uploadBackgroundMutation.isPending || uploadAudioMutation.isPending || mutationOutcomeBlocked) return undefined;
    let timeoutId;
    const reset = () => { window.clearTimeout(timeoutId); timeoutId = window.setTimeout(() => { void saveAllDraftsRef.current?.(true); }, 60_000); };
    reset();
    const events = ["pointerdown", "pointermove", "keydown", "wheel"];
    events.forEach((name) => window.addEventListener(name, reset, { passive: true }));
    return () => { window.clearTimeout(timeoutId); events.forEach((name) => window.removeEventListener(name, reset)); };
  }, [layout.online, importBusy, dirty, pageDrafts, slotDrafts, localError, isAutoSaving, mutation.isPending, pendingAssetUploads, uploadBackgroundMutation.isPending, uploadAudioMutation.isPending, mutationOutcomeBlocked]);

  function uploadAudio(file) {
    if (selectedPage && !mutationOutcomeBlocked && !isSaving && !isPublishing) uploadAudioMutation.mutate({ file, pageId: selectedPage.id });
  }

  function addCharacter(role) {
    if (mutation.isPending || importBusy || mutationOutcomeBlocked) return;

    if (!role || !selectedPage) return;
    setLocalError("");
    const existingSlotIds = new Set((role.slots || []).map((slot) => slot.id));
    mutation.mutate({ action: "add-slot", roleId: role.id, payload: { ...emptySlot, pageId: selectedPage.id, assetId: role.defaultAssetId || "" } }, { onSuccess: (nextStory) => {
      const nextRole = nextStory.roles.find((item) => item.id === role.id);
      const slot = (nextRole?.slots || []).find((item) => item.pageId === selectedPage.id && !existingSlotIds.has(item.id));
      if (slot && selectedPageKeyRef.current === selectedPage.id) selectSlot(slot.id);
    } });
  }

  function openQuickCharacterDialog() {
    if (!selectedPage || slotsUnavailable || mutation.isPending || importBusy || mutationOutcomeBlocked) return;
    setEditingCharacter(null);
    setQuickCharacterName("");
    setQuickCharacterCategory("");
    setQuickCharacterCustom(true);
    setQuickCharacterCanFly(false);
    setQuickCharacterCanSwim(false);
    setQuickCharacterAssetId("");
    setQuickCharacterFile(null);
    setQuickCharacterError("");
    setPendingRoleToPlace(null);
    setQuickCharacterOpen(true);
  }

  function editCharacter(role) {
    openQuickCharacterDialog();
    setEditingCharacter(role);
    setQuickCharacterName(role.name || "");
    setQuickCharacterCategory(normalizeCharacterCategory(role.category) ?? "");
    setQuickCharacterCustom(role.custom !== false);
    setQuickCharacterCanFly(Boolean(role.canFly));
    setQuickCharacterCanSwim(Boolean(role.canSwim));
    setQuickCharacterAssetId(role.defaultAssetId || "");
  }

  function closeQuickCharacterDialog() {
    if (quickCharacterBusy) return;
    setQuickCharacterOpen(false);
    setQuickCharacterError("");
    setQuickCharacterFile(null);
    setPendingRoleToPlace(null);
  }

  function selectQuickCharacterFile(event) {
    const file = event.target.files?.[0] || null;
    event.target.value = "";
    if (!file) return;
    const errors = validateAssetFile(file, "image");
    if (Object.keys(errors).length) {
      setQuickCharacterError(Object.values(errors)[0]);
      setQuickCharacterFile(null);
      return;
    }
    setQuickCharacterError("");
    setQuickCharacterAssetId("");
    setQuickCharacterFile(file);
  }

  async function submitQuickCharacter(event) {
    event.preventDefault();
    if (!selectedPage || slotsUnavailable || mutation.isPending || importBusy || mutationOutcomeBlocked || quickCharacterNeedsReload) return;
    if (!pendingRoleToPlace && !quickCharacterName.trim()) {
      setQuickCharacterError("Nhập tên nhân vật.");
      return;
    }
    if (!pendingRoleToPlace && quickCharacterName.trim().length > 60) {
      setQuickCharacterError("Tên nhân vật tối đa 60 ký tự.");
      return;
    }

    if (!pendingRoleToPlace && normalizeCharacterCategory(quickCharacterCategory) == null) {
      setQuickCharacterError("Chọn nhóm nhân vật.");
      return;
    }
    setQuickCharacterBusy(true);
    setQuickCharacterError("");
    try {
      let role = pendingRoleToPlace;
      if (!role) {
        const previousRoleIds = new Set(story.roles.map((item) => item.id));
        const nextStory = await mutation.mutateAsync({
          action: editingCharacter ? "update-role" : "add-role",
          roleId: editingCharacter?.id,
          payload: {
            status: editingCharacter?.status,
            description: editingCharacter?.description,
            name: quickCharacterName.trim(),
            custom: quickCharacterCustom,
            category: normalizeCharacterCategory(quickCharacterCategory),
            canFly: quickCharacterCanFly,
            canSwim: quickCharacterCanSwim,
            sensitive: false,
            storyRoleType: editingCharacter ? editingCharacter.storyRoleType : 0,
            defaultAssetId: featureApiModes.content === "real" ? "" : quickCharacterAssetId,
            defaultAssetFile: featureApiModes.content === "real" ? quickCharacterFile || undefined : undefined,
            defaultAssetUrl: !quickCharacterFile ? assets.find((asset) => asset.id === quickCharacterAssetId)?.url || editingCharacter?.defaultAssetUrl : undefined,
          },
        });
        if (editingCharacter) {
          setQuickCharacterOpen(false);
          setEditingCharacter(null);
          setQuickCharacterFile(null);
          return;
        }
        role = nextStory.roles.find((item) => !previousRoleIds.has(item.id));
        if (!role) {
          setQuickCharacterNeedsReload(true);
          throw new Error("Nhân vật đã được tạo nhưng chưa tải lại được danh sách. Hãy tải lại truyện để kiểm tra trước khi tạo thêm.");
        }
        setPendingRoleToPlace(role);
      }

      const nextStory = await mutation.mutateAsync({
        action: "add-slot",
        roleId: role.id,
        payload: { ...emptySlot, pageId: selectedPage.id, assetId: role.defaultAssetId || quickCharacterAssetId || "" },
      });
      const placedRole = nextStory.roles.find((item) => item.id === role.id);
      const slot = [...(placedRole?.slots || [])].reverse().find((item) => item.pageId === selectedPage.id);
      if (!slot) throw new Error("Nhân vật đã được tạo nhưng chưa xác nhận được vị trí trên trang. Hãy thử đặt lại.");
      setSelectedSlotId(slot.id);

      setQuickCharacterOpen(false);
      setPendingRoleToPlace(null);
      setQuickCharacterName("");
      setQuickCharacterFile(null);
      setQuickCharacterAssetId("");
    } catch (error) {
      setQuickCharacterError(error?.message || "Không thể tạo hoặc đặt nhân vật lên trang.");
    } finally {
      setQuickCharacterBusy(false);
    }
  }

  function reorderPages(draggedId, targetId) {
    const fromIndex = story.pages.findIndex((page) => page.id === draggedId);
    const toIndex = story.pages.findIndex((page) => page.id === targetId);
    if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex || mutation.isPending || importBusy || mutationOutcomeBlocked) return;
    const next = [...story.pages];
    const [movedPage] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, movedPage);
    const visiblePageIds = next.map((page) => page.id);
    const serverPageIds = featureApiModes.content === "real" ? story.reorderablePageIds : visiblePageIds;
    const orderedPageIds = reorderWithHiddenPages(visiblePageIds, serverPageIds || []);
    if (!orderedPageIds) {
      setLocalError("Không thể xác định đầy đủ thứ tự trang từ dữ liệu máy chủ. Hãy tải lại truyện rồi thử lại.");
      return;
    }
    mutation.mutate({ action: "reorder", payload: orderedPageIds });
  }

  function moveSelectedPage(offset) {
    if (!selectedPage || mutation.isPending || importBusy || mutationOutcomeBlocked) return;
    const target = story.pages[selectedPageIndex + offset];
    if (target) reorderPages(selectedPage.id, target.id);
  }

  async function deleteSelectedPage() {
    if (!selectedPage || isSaving || mutationOutcomeBlocked) return;
    const pageId = selectedPage.id;
    const currentIndex = selectedPageIndex;
    const incoming = story.pages.filter(p => p.outgoingChoices?.some(c => c.targetPageId === pageId));
    if (incoming.length || selectedPage.outgoingChoices?.length || (selectedPage.isStartPage && story.pages.length > 1)) {
      setActiveTool("branches");
      setLocalError([
        incoming.length ? "Gỡ liên kết từ trang " + incoming.map(p => p.order).join(", ") + "." : "",
        selectedPage.outgoingChoices?.length ? "Gỡ các lựa chọn đi tiếp." : "",
        selectedPage.isStartPage && story.pages.length > 1 ? "Chọn trang bắt đầu khác trước khi xóa." : "",
      ].join(" "));
      return;
    }
    const persistedSlots = story.roles.flatMap((role) => (role.slots || [])
      .filter((slot) => slot.pageId === pageId)
      .map((slot) => ({ role, slot })));
    const affectedVocabulary = story.vocabulary.filter((item) => item.pageId === pageId);
    const affectedQuizzes = story.quizzes.filter((item) => item.pageId === pageId);
    if (featureApiModes.content === "real" && affectedQuizzes.length) {
      setLocalError("Trang này đang có câu hỏi gắn kèm. Hãy xóa câu hỏi trước khi xóa trang. Câu hỏi đã lưu không thể chuyển trang.");
      return;
    }
    const affectedImageIds = new Set();
    if (pageDraft.backgroundAssetId) affectedImageIds.add(pageDraft.backgroundAssetId);
    else if (selectedPage.backgroundUrl) affectedImageIds.add(`page-background:${pageId}`);
    persistedSlots.forEach(({ role, slot }) => {
      const slotAssetId = slotDrafts[slot.id]?.assetId ?? slot.assetId ?? role.defaultAssetId ?? (role.defaultAssetUrl ? `role-default:${role.id}` : "");
      if (slotAssetId) affectedImageIds.add(slotAssetId);
    });
    const pageHasUnsavedChanges = Boolean(pageDrafts[pageId] && JSON.stringify(pageDrafts[pageId]) !== JSON.stringify(pageValues(selectedPage)))
      || persistedSlots.some(({ slot }) => {
        const draft = slotDrafts[slot.id];
        return draft && (draft.__deleted || JSON.stringify(draft) !== JSON.stringify(slotValues(slot)));
      });
    const pageLabel = `Trang ${selectedPageIndex + 1}`;
    const details = [
      { label: "Nhân vật", value: persistedSlots.length },
      { label: "Chuyển động", value: pageAnimationClips(pageDraft).length },
      { label: "Âm thanh", value: (pageDraft.audioTracks || []).length },
      { label: "Từ vựng", value: affectedVocabulary.length },
      { label: "Câu hỏi", value: affectedQuizzes.length },
      { label: "Hình ảnh", value: affectedImageIds.size },
    ].filter((item) => item.value > 0);
    if (!await confirmToast({
      title: `Xóa ${pageLabel.toLowerCase()}?`,
      message: "Trang này sẽ được gỡ khỏi câu chuyện. Bạn có muốn tiếp tục?",
      details,
      note: "Các tệp trong thư viện dùng chung vẫn được giữ lại.",
      warning: pageHasUnsavedChanges ? "Thay đổi chưa lưu trên trang này sẽ bị mất." : "",
      confirmLabel: "Xóa trang",
      cancelLabel: "Giữ lại trang",
      tone: "danger",
    })) return;

    focusEmptyPageAfterDeleteRef.current = story.pages.length === 1;
    stopPreview();
    setLocalError("");
    mutation.mutate({ action: "delete-page", pageId }, { onSuccess: (nextStory) => {
      const deletedSlotIds = persistedSlots.map(({ slot }) => slot.id);
      const deletedQuizIds = affectedQuizzes.map((quiz) => quiz.id);
      try { removeMockPage(user.id, storyId, pageId, deletedSlotIds, deletedQuizIds); } catch { /* local overlay cleanup is best effort */ }
      const stripPageData = (snapshot) => {
        const nextPageDrafts = { ...snapshot.pageDrafts };
        delete nextPageDrafts[pageId];
        const nextSlotDrafts = { ...snapshot.slotDrafts };
        deletedSlotIds.forEach((slotId) => delete nextSlotDrafts[slotId]);
        return { ...snapshot, pageDrafts: nextPageDrafts, slotDrafts: nextSlotDrafts };
      };
      commitDraftChange(stripPageData, { recordUndo: false });
      rebaseUndoHistory(stripPageData);
      const nextPage = nextStory.pages[Math.min(currentIndex, nextStory.pages.length - 1)];
      setSelectedPageId(nextPage?.id || "");
      setSelectedSlotId("");
      setSelectedClipId("");
      setSelectedPathPoint(null);
      setActiveTool("images");
      setIsDrawingPath(false);
      setAnimationError("");
      updatePlayhead(0);
    } });
  }

  async function openPreview(event,pageId) {
    event.preventDefault();
    const preview=window.open("about:blank","_blank");
    if(!preview) return setLocalError("Trình duyệt đã chặn cửa sổ xem trước. Hãy cho phép mở cửa sổ mới.");
    preview.opener=null;
    try {
      stopPreview();
      await saveContentEditorChanges();
      preview.location.href="/content/stories/"+storyId+"/preview"+(pageId?"?page="+encodeURIComponent(pageId):"");
    } catch(error){preview.close();setLocalError(error.message)}
  }

  function stopPreview() {
    setPausedAt(clock.read());
    stopStoryAudio(audioPlayersRef.current);
    setIsPlaying(false);
  }

  function playPreview() {
    if (!selectedPage) return;
    setLocalError("");
    if (isPlaying) { setPausedAt(clock.read()); syncPreviewAudio(clock.read(), false); setIsPlaying(false); return; }
    const startAt = playheadMs >= animationDuration(pageDraft, audioDurations) ? 0 : playheadMs;
    if (startAt === 0) updatePlayhead(0);
    setPlayToken((token) => token + 1);
    syncPreviewAudio(startAt, true);
    setIsPlaying(true);
  }

  function commitPath(points) {
    const slot = motionTarget?.slot;
    setIsDrawingPath(false);
    const cleanPoints = points.reduce((result, point) => {
      const next = { x: Math.round(Number(point.x) * 100) / 100, y: Math.round(Number(point.y) * 100) / 100 };
      const last = result.at(-1);
      if (!last || Math.hypot(next.x - last.x, next.y - last.y) > 0.2) result.push(next);
      return result;
    }, []);
    const length = cleanPoints.slice(1).reduce((sum, point, index) => sum + Math.hypot(point.x - cleanPoints[index].x, point.y - cleanPoints[index].y), 0);
    if (!slot || cleanPoints.length < 2 || length < 1) { setAnimationError("Hãy chọn nhân vật và kéo một đường đi rõ ràng trên cảnh."); return; }
    const clip = { id: createId("path"), targetId: slot.id, kind: "path", startMs: nextAnimationStart(animationClips, slot.id, clock.read()), durationMs: 2000, easing: "ease-in-out", points: cleanPoints };
    const previousPose = evaluateSlotAnimation(slot, animationClips, clip.startMs);
    if (Math.hypot(clip.points[0].x - previousPose.x, clip.points[0].y - previousPose.y) > .2) {
      clip.points = [{ x: previousPose.x, y: previousPose.y }, ...clip.points.slice(1)];
    }
    commitDraftChange((current) => ({ ...current, pageDrafts: { ...current.pageDrafts, [selectedPage.id]: { ...pageValues(selectedPage), ...current.pageDrafts[selectedPage.id], animationClips: [...pageAnimationClips(current.pageDrafts[selectedPage.id] || selectedPage), clip] } } }), { key: `page:${selectedPage.id}:animationClips` });
    setSelectedClipId(clip.id);
    updatePlayhead(clip.startMs + clip.durationMs);
    setActiveTool("motion");
    setAnimationError("");
  }

  function updatePathPoint(clipId, pointIndex, patch) {
    if (!selectedPage) return;
    const source = draftStateRef.current.pageDrafts[selectedPage.id] || selectedPage;
    const clips = pageAnimationClips(source);
    const point = clips.find((clip) => clip.id === clipId)?.points?.[pointIndex];
    if (!point) return;
    const nextPoint = { ...point, x: Math.round(Math.max(0, Math.min(100, Number(patch.x ?? point.x))) * 100) / 100, y: Math.round(Math.max(0, Math.min(100, Number(patch.y ?? point.y))) * 100) / 100 };
    commitDraftChange((current) => ({ ...current, pageDrafts: { ...current.pageDrafts, [selectedPage.id]: { ...pageValues(selectedPage), ...current.pageDrafts[selectedPage.id], animationClips: pageAnimationClips(current.pageDrafts[selectedPage.id] || selectedPage).map((clip) => clip.id !== clipId ? clip : { ...clip, points: clip.points.map((item, index) => index === pointIndex ? nextPoint : item) }) } } }), { key: `page:${selectedPage.id}:path:${clipId}:point:${pointIndex}` });
  }

  function addPathPoint(clipId) {
    if (!selectedPage) return;
    const clip = animationClips.find((item) => item.id === clipId && item.kind === "path");
    if (!clip || clip.points.length >= 160) return;
    const afterIndex = selectedPathPoint?.clipId === clipId ? selectedPathPoint.index : clip.points.length - 2;
    const nextIndex = Math.max(0, Math.min(clip.points.length - 2, afterIndex));
    const first = clip.points[nextIndex];
    const second = clip.points[nextIndex + 1];
    const point = { x: Math.round((Number(first.x) + Number(second.x)) / 2 * 100) / 100, y: Math.round((Number(first.y) + Number(second.y)) / 2 * 100) / 100 };
    const points = [...clip.points];
    points.splice(nextIndex + 1, 0, point);
    updatePageField("animationClips", animationClips.map((item) => item.id === clipId ? { ...item, points } : item));
    setSelectedPathPoint({ clipId, index: nextIndex + 1 });
  }

  function beginCanvasTransform(slotId) {
    if (isPlaying) stopPreview();
    selectSlot(slotId);
    beginUndoGroup(`slot:${slotId}:transform`);
  }

  function changeCanvasTransform(slotId, patch) {
    if ((pageDraft.imageObjects || []).some((item) => item.id === slotId)) {
      commitDraftChange((current) => {
        const draft = current.pageDrafts[selectedPage.id] || pageValues(selectedPage);
        return { ...current, pageDrafts: { ...current.pageDrafts, [selectedPage.id]: { ...draft, imageObjects: draft.imageObjects.map((item) => item.id === slotId ? { ...item, ...patch } : item) } } };
      }, { key: `slot:${slotId}:transform` });
      return;
    }
    commitDraftChange((current) => {
      const slot = story.roles.flatMap((role) => role.slots || []).find((item) => item.id === slotId);
      return slot ? { ...current, slotDrafts: { ...current.slotDrafts, [slotId]: { ...slotValues(slot), ...current.slotDrafts[slotId], ...patch } } } : current;
    }, { key: `slot:${slotId}:transform` });
  }

  const animationEditorProps = {
    page: pageDraft,
    slots: motionTargets,
    assets,
    audioDurations,
    clips: animationClips,
    onChange: (value) => updatePageField("animationClips", value),
    onAudioChange: updateAudioTrack,
    selectedMedia,
    onMediaSelect: (field, id) => { if(field==="subtitles") setSubtitlePanelTab("subtitles"); setSelectedMedia({ field, id }); setSelectedClipId(""); setSelectedSlotId(""); setActiveTool(field === "subtitles" ? "subtitles" : "audio"); },
    onSubtitleChange: (id, patch) => updatePageField("subtitles", updateSubtitleTiming(pageDraft.subtitles || [], id, patch)),
    selectedSlotId,
    onSlotSelect: selectSlot,
    playheadMs,
    onPlayheadChange: (value) => { if (isPlaying) stopPreview(); updatePlayhead(value); },
    isPlaying,
    onTogglePlayback: playPreview,
    selectedClipId,
    onClipSelect: (id) => { setSelectedMedia(null); setSelectedClipId(id); setSelectedPathPoint(null); },
    selectedPathPointIndex,
    onPathPointChange: updatePathPoint,
    onPathPointAdd: addPathPoint,
    pathDrawingMode,
    onPathDrawingModeChange: (mode) => {
      if (isPlaying) stopPreview();
      setPathDrawingMode((current) => current === mode ? "freehand" : mode);
      setSelectedPathPoint(null);
      if (motionTarget) updatePlayhead(nextAnimationStart(animationClips, motionTarget.slot.id, clock.read()));
      setIsDrawingPath(Boolean(motionTarget));
    },
    onPathStart: () => { if (isPlaying) stopPreview(); if (motionTarget) updatePlayhead(nextAnimationStart(animationClips, motionTarget.slot.id, clock.read())); setIsDrawingPath(true); },

    pageDurationMs,
    tab: animationTab,
    onTabChange: (tab) => { setActiveTool("motion"); setAnimationTab(tab); },
    animationError,
    onAnimationErrorChange: setAnimationError,
  };

  const isUploadingMedia = pendingAssetUploads > 0 || uploadBackgroundMutation.isPending || uploadAudioMutation.isPending;
  const isSaving = importBusy || isAutoSaving || mutation.isPending || isUploadingMedia;
  const hasSaveError = Boolean(localError || mutation.error || uploadBackgroundMutation.error || uploadAudioMutation.error);
  const hasLocalOnlyChanges = featureApiModes.content === "real" && Boolean(story.localOnlyChanges?.hasChanges);
  const saveStatus = !layout.online ? "Mất kết nối" : tabConflict ? "Đã dừng tự lưu" : importBusy ? "Đang tải demo…" : isUploadingMedia ? "Đang tải tư liệu…" : isSaving ? saveStep || "Đang lưu…" : hasSaveError ? "Lỗi lưu" : dirty ? "Chờ tự lưu…" : editorDirty ? "Biểu mẫu chưa lưu" : hasLocalOnlyChanges ? "Chỉ lưu trên thiết bị" : "Đã lưu";
  const inspectorTitle = activeTool === "branches" ? "Rẽ nhánh" : activeTool === "images" ? "Hình ảnh" : activeTool === "audio" ? "Âm thanh" : activeTool === "subtitles" ? "Phụ đề" : activeTool === "quiz" ? "Quiz" : activeTool === "motion" ? "Chuyển động" : "Nhân vật";


  const canSaveNow = (dirty || editorDirty) && !branchEditing && layout.online && !isSaving && !mutationOutcomeBlocked;
  async function saveNow() {
    if (!canSaveNow) return;
    setLocalError("");
    try {
      await saveContentEditorChanges();
    } catch (error) {
      setLocalError(current => current || error.message);
    }
  }

  const handleStudioShortcut = useEffectEvent((event) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.closest(".story-branches")) return;
      if(event.defaultPrevented || event.isComposing || branching || document.querySelector('[aria-modal="true"],dialog[open]'))return;
      const isEditing = target instanceof HTMLElement && (target.isContentEditable || target.closest("input, textarea, select, [contenteditable='true'], [role='textbox'],[role='combobox']"));
      if (isEditing || characterMenu || quickCharacterOpen) return;
      if ((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="d" && selectedImage){
        event.preventDefault();
        if(!event.repeat&&!isSaving&&!mutationOutcomeBlocked)copyImage();
        return;
      }
      if ((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="s"){
        event.preventDefault();
        if (!event.repeat) void saveNow();
        return;
      }
      if(!event.altKey&&!event.ctrlKey&&!event.metaKey){
        if(event.key==="Escape"){
          if(isDrawingPath){setIsDrawingPath(false);return}
          layout.setFocus(false);layout.setPan(false);setSelectedSlotId("");setSelectedMedia(null);setSelectedClipId("");setSelectedPathPoint(null);return;
        }
        if(event.key===" " && !target.closest("button,a,summary,[role=button]")){
          event.preventDefault();if(!event.repeat&&selectedPage)playPreview();return;
        }
        const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
        if(direction && selectedSlotId && activeTool!=="motion" && !isPlaying && !isSaving && !mutationOutcomeBlocked && !target.closest(".story-canvas-transform-handle,.story-studio-panel,.story-timeline,.story-filmstrip-shell")){
          const item=selectedImage||slotDraft;
          const step=event.shiftKey?5:0.5;
          const move=(value,n)=>Math.min(100,Math.max(0,Number(value)+step*n));
          event.preventDefault();changeCanvasTransform(selectedSlotId,{x:move(item.x,direction[0]),y:move(item.y,direction[1])});return;
        }
      }
      if ((event.ctrlKey || event.metaKey) && ["z", "y"].includes(event.key.toLowerCase()) && !event.altKey) {
        if (mutation.isPending || mutationOutcomeBlocked || isEditing) return;
        event.preventDefault();
        if (event.shiftKey || event.key.toLowerCase() === "y") redoDraftChange();
        else undoDraftChange();
        return;
      }
      if (mutation.isPending || mutationOutcomeBlocked || isEditing || event.ctrlKey || event.metaKey || event.altKey || !["Backspace", "Delete"].includes(event.key)) return;
      if (selectedMedia) {
        event.preventDefault();
        keyboardDeleteActionsRef.current.updatePageField(selectedMedia.field, (pageDraft[selectedMedia.field] || []).filter((item) => item.id !== selectedMedia.id));
        setSelectedMedia(null);
        return;
      }
      if (selectedImage && !selectedClipId) {
        event.preventDefault();
        deleteImage();
        setSelectedSlotId(""); return;
      }
      const selectedClip = animationClips.find((clip) => clip.id === selectedClipId);
      if (selectedClip) {
        event.preventDefault();
        keyboardDeleteActionsRef.current.updatePageField("animationClips", animationClips.filter((clip) => clip.id !== selectedClip.id));
        setSelectedClipId("");
        setSelectedPathPoint(null);
        setAnimationError("");
      } else if (selectedSlotRecord?.slot.pageId === selectedPage?.id) {
        event.preventDefault();
        keyboardDeleteActionsRef.current.removeCharacterFromDraft(selectedSlotRecord);
      }
  });
  useEffect(() => {
    const handler = event => handleStudioShortcut(event);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  useLayoutEffect(() => {
    workspaceRef.current?.querySelector("#story-inspector")?.scrollTo(0, 0);
  }, [activeTool, selectedSlotId, selectedPageKey]);

  return <section className="story-editor-panel story-studio-page">
    {tabConflict && <div className="editor-mutation-message editor-mutation-error" role="alert">
      <span>Bản nháp đã thay đổi ở tab khác. {draftsDirty ? "Tải bản sao của tab này trước khi tải lại trang để tránh mất chỉnh sửa." : "Tải lại trang để mở bản mới. Nếu đã gửi tệp, hãy kiểm tra lại tệp trên trang."}</span>
      {draftsDirty && <button type="button" className="workspace-button workspace-button-quiet" onClick={() => {
        const snapshot = { version: 2, baseline: recoveryBaseline(story), ...draftStateRef.current };
        const url = URL.createObjectURL(new Blob([JSON.stringify(snapshot)], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "story-" + storyId + "-local.json";
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }}>Tải bản nháp của tab này</button>}
    </div>}
    {recovery?.conflict && <details className="editor-help"><summary>{"C\u00f3 b\u1ea3n nh\u00e1p c\u0169 tr\u00ean thi\u1ebft b\u1ecb"}</summary><p>{"B\u1ea3n nh\u00e1p c\u0169 \u0111\u01b0\u1ee3c gi\u1eef ri\u00eang. B\u1ea1n c\u00f3 th\u1ec3 ti\u1ebfp t\u1ee5c ch\u1ec9nh s\u1eeda ho\u1eb7c quay l\u1ea1i kho truy\u1ec7n."}</p>{recovery.raw && <button type="button" className="workspace-button workspace-button-quiet" onClick={() => {
      const url = URL.createObjectURL(new Blob([recovery.raw], { type: "application/json" }));
      const link = document.createElement("a"); link.href = url; link.download = `story-${storyId}-recovery.json`; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }}>{"T\u1ea3i b\u1ea3n nh\u00e1p c\u0169"}</button>}</details>}
    <header className="story-studio-topbar">
      <Link className="story-studio-back" to="/content/stories" aria-label="Quay lại kho truyện"><ArrowLeft size={17} aria-hidden="true" /><span>Truyện</span></Link>
      <div className="story-studio-identity"><small>{{draft:"Bản nháp",published:"Đã xuất bản",pending:"Đang chờ",hidden:"Đã ẩn",archived:"Lưu trữ"}[story.status] || "Dựng truyện"}</small><strong title={story.title}>{story.title}</strong><span className={editorDirty || dirty || isSaving || hasSaveError || hasLocalOnlyChanges ? "is-dirty" : ""} role="status" aria-live="polite">{branchEditing && !isSaving ? "Đang soạn nhánh" : saveStatus}</span></div>
      <div className="story-studio-topbar-actions"><button type="button" className="workspace-button workspace-button-quiet" onClick={saveNow} disabled={!canSaveNow}>Lưu ngay</button>
        <button className="workspace-button workspace-button-quiet story-studio-undo" type="button" title="Hoàn tác thay đổi gần nhất (Ctrl+Z / ⌘Z)" aria-label="Hoàn tác thay đổi gần nhất" disabled={!undoCount || mutation.isPending || uploadAudioMutation.isPending || mutationOutcomeBlocked} onClick={undoDraftChange}><ArrowCounterClockwise size={16} aria-hidden="true" /> Hoàn tác</button>
        <button className="workspace-button workspace-button-quiet" type="button" title="Làm lại (Ctrl+Shift+Z / Ctrl+Y)" disabled={!redoCount || mutation.isPending || uploadAudioMutation.isPending || mutationOutcomeBlocked} onClick={redoDraftChange}>Làm lại</button>
        {featureApiModes.content === "real" && <StoryGraph story={story} onOpen={enterBranches} active={branching} disabled={!selectedPage || isSaving || mutationOutcomeBlocked || isPublishing}
          publishError={publishError} selectPage={page => { selectPage(page); enterBranches(); }} />}
        <details className="story-studio-section-menu studio-more" onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();e.currentTarget.open=false;e.currentTarget.querySelector("summary").focus()}}}><summary className="workspace-button workspace-button-quiet">Thêm</summary><nav aria-label="Công cụ khác">
        <button type="button" disabled={!selectedPage} onClick={e=>openPreview(e,selectedPage.id)}>Xem từ trang hiện tại</button>
        <button type="button" onClick={()=>{layout.reset();setTimelineCollapsed(false)}}>Khôi phục bố cục</button>
        <details><summary>Phím tắt</summary><p>Ctrl + S · Lưu<br/>Ctrl + D · Nhân bản ảnh phụ<br/>Ctrl + Z · Hoàn tác<br/>Ctrl + Y hoặc Ctrl + Shift + Z · Làm lại<br/>Space · Phát hoặc dừng<br/>Mũi tên · Di chuyển, giữ Shift để đi nhanh<br/>Delete · Xóa lựa chọn<br/>Esc · Bỏ chọn hoặc thoát tập trung</p></details>
        <StoryPackageImport disabled={branching || isSaving || pendingAssetUploads > 0 || quickCharacterBusy || mutationOutcomeBlocked || featureApiModes.content !== "real"} onBusy={setImportBusy} onBeforeImport={async () => {
          const saved = await saveAllDraftsRef.current?.();
          if (!saved) throw new Error("Chưa lưu được chỉnh sửa hiện tại. Hãy kiểm tra thông báo lỗi rồi thử nhập lại; gói đã chọn vẫn được giữ.");
        }} onImport={async (pages, progress, roles, resume) => {
          const savedStory = queryClient.getQueryData(queryKeys.story(user.id, storyId)) || story;
          if (roles) {
            await importManifestStory({ bundle: { pages, roles }, story: savedStory, mutate: (variables) => importMutation.mutateAsync(variables), progress, resume });
            await refetchStory?.();
            return;
          }
          let currentStory = savedStory;
          for (let index = 0; index < pages.length; index += 1) {
            const { name, subtitles, ...payload } = pages[index];
            const previousIds = new Set(currentStory.pages.map((page) => page.id));
            currentStory = await importMutation.mutateAsync({ action: "add", payload: { ...payload, currentStory } });
            const added = currentStory.pages.filter((page) => !previousIds.has(page.id));
            if (added.length !== 1 || !added[0].backgroundUrl || (payload.audioFile && !added[0].audioNarrationUrl)) throw new Error(`Chưa xác nhận đủ media của trang ${name}`);
            const saved = parseStoryComposition(added[0].compositionJson);
            if (saved.kind !== "supported" || JSON.stringify(saved.value?.subtitles) !== JSON.stringify(subtitles)) throw new Error(`Chưa xác nhận phụ đề của trang ${name}`);
            if (payload.audioFile) {
              const page = added[0];
              const asset = { id: `page-audio:${page.id}`, kind: "audio", name: payload.audioFile.name, url: page.audioNarrationUrl, mimeType: payload.audioFile.type };
              const encoded = serializeCompositionString({ ...pageValues(page), audioTracks: [{ id: `page-audio-track:${page.id}`, assetId: asset.id, name: "Lời kể", type: "voiceover", startMs: 0, volume: 1 }] }, [asset], saved.value);
              if (!encoded.ok) throw new Error(encoded.issues[0].message);
              currentStory = await importMutation.mutateAsync({ action: "update", pageId: page.id, payload: { text: payload.text, status: page.status, compositionJson: encoded.json, compositionMode: "replace", expectedCompositionJson: page.compositionJson } });
            }
            progress(index + 1);
          }
          await refetchStory?.();
        }} />
        </nav></details>
        <Link className="workspace-button workspace-button-quiet" to={`/content/stories/${storyId}/preview`} target="_blank" rel="noreferrer" onClick={async (event) => {
          event.preventDefault();
          return openPreview(event);
        }}><Eye size={16} aria-hidden="true" /> Xem trước</Link>
        <details className="story-studio-section-menu"><summary className="workspace-button workspace-button-quiet">Đi tới mục</summary><nav aria-label="Chuyển phần chỉnh sửa"><Link to={`/content/stories/${storyId}/pages`}>Dựng truyện</Link><Link to={`/content/stories/${storyId}`}>Thông tin truyện</Link><Link to={`/content/stories/${storyId}/roles`}>Nhân vật</Link><Link to={`/content/stories/${storyId}/vocabulary`}>Từ vựng</Link><Link to={`/content/stories/${storyId}/quizzes`}>Câu hỏi</Link><Link to={`/content/stories/${storyId}/preview`}>Xem thử</Link></nav></details>
        <button className="workspace-button" type="button" onClick={() => onPublish(page => { if (branching) exitBranches(); selectPage(page); setActiveTool("audio"); setTimelineCollapsed(false); layout.setFocus(false); })} disabled={!layout.online || branchEditing || tabConflict || isSaving || !onPublish || publishOutcomeBlocked || isPublishing || story.hasUnverifiedComposition}><CheckCircle size={16} aria-hidden="true" />{isPublishing ? "Đang xuất bản…" : "Xuất bản"}</button>
      </div>
    </header>

    {validation && !(hasLocalOnlyChanges && validation.message.includes("chỉ được lưu trên thiết bị")) && <p className={`story-studio-validation${validation.type === "error" ? " is-error" : ""}`} role="status">{validation.message}</p>}
    <PublishIssues error={publishError} onPageIssue={(index,field)=>{
      const page=story.pages[index];
      if(!page||branchEditing)return;
      selectPage(page);
      const tool=/choice|branch|ending|startpage/i.test(field)?"branches":/audio|narration/i.test(field)?"audio":/slot|role/i.test(field)?"layers":/motion|animation/i.test(field)?"motion":/text|subtitle/i.test(field)?"subtitles":"images";
      if(tool==="subtitles")setSubtitlePanelTab("subtitles");
      if(tool==="branches")enterBranches();else setActiveTool(tool);
      requestAnimationFrame(()=>workspaceRef.current?.querySelector("#story-inspector textarea, #story-inspector input:not([type=hidden])")?.focus());
    }} />
    <EditorMutationMessage mutation={mutation} showSuccess={false} />
    <EditorMutationMessage mutation={uploadBackgroundMutation} showSuccess={false} />
    <EditorMutationMessage mutation={uploadAudioMutation} showSuccess={false} />
    {localError && <div className="editor-mutation-message editor-mutation-error" role="alert"><span>{localError}</span><button className="workspace-button workspace-button-quiet story-retry-button" type="button" onClick={() => { setLocalError(""); void saveAllDraftsRef.current?.(); }} disabled={mutation.isPending || uploadAudioMutation.isPending || mutationOutcomeBlocked}>Thử lại</button><DismissButton onClick={() => setLocalError("")} /></div>}
    {assetsQuery.isLoading && <p className="editor-help">Đang tải thư viện tư liệu…</p>}
    {assetsQuery.isError && dismissedAssetErrorAt !== assetsQuery.errorUpdatedAt && <div className="editor-mutation-message editor-mutation-error" role="alert"><span>Không thể tải thư viện tư liệu: {assetsQuery.error?.message}</span><button className="workspace-text-link" type="button" onClick={() => { setDismissedAssetErrorAt(null); void assetsQuery.refetch(); }}>Thử lại</button><DismissButton onClick={() => setDismissedAssetErrorAt(assetsQuery.errorUpdatedAt)} /></div>}
    <div style={{"--studio-height":layout.height+"px"}} className={`story-studio-workspace${layout.focus && !branching ? " studio-focus" : ""}${branching ? " is-branching" : ""}${activeTool && selectedPage ? "" : " has-no-panel"}${timelineCollapsed ? " is-timeline-collapsed" : ""}`} ref={workspaceRef} inert={mutationOutcomeBlocked}>
      <nav className="story-tool-rail" aria-label="Công cụ dựng truyện">
        {storyTools.map(([id, label, Icon]) => <button key={id} title={!selectedPage ? "Tạo trang để dùng công cụ" : branchEditing ? "Hoàn tất chỉnh sửa nhánh" : label} type="button" className={activeTool === id ? "active" : ""} aria-pressed={activeTool === id} aria-controls="story-inspector" disabled={!selectedPage || branchEditing} onClick={() => { if (id === "branches") return branching ? exitBranches() : enterBranches(); if ((id === "audio" || id === "motion") && timelineCollapsed) { setTimelineCollapsed(false); if (activeTool === id) return; } setActiveTool((current) => { const next = current === id ? "" : id; if (next !== "motion") setIsDrawingPath(false); return next; }); }}><Icon size={21} aria-hidden="true" /><span>{label}</span></button>)}
      </nav>
      {branching && <StoryBranches key={storyId} story={composedStory} page={selectedPage} assets={assets} Thumbnail={StoryThumbnail}
          userId={user.id} onDirtyChange={setEditorDirty} onEditing={setBranchEditing} exit={exitBranches}
          createPage={() => mutation.mutateAsync({ action: "add", payload: { ...emptyPage, text: "", backgroundUrl: "", compositionJson: "" } })}
          disabled={isSaving || isPublishing || mutationOutcomeBlocked || featureApiModes.content !== "real"}
          beforeSave={() => !dirty || saveAllDrafts()} selectPage={selectPage}
          write={({ pageId, patch, ...payload }) => mutation.mutateAsync(patch
            ? { action: "update", pageId, payload: { branchPatch: patch } }
            : { action: "choice", pageId, payload })} />}
      <aside style={branching?{display:"none"}:undefined} id="story-inspector" className={`story-studio-panel${activeTool && selectedPage ? "" : " is-collapsed"}`} aria-label={`${activeTool === "branches" ? "Rẽ nhánh" : activeTool === "motion" ? "Chuyển động" : activeTool === "audio" ? "Âm thanh" : activeTool === "subtitles" ? "Phụ đề" : activeTool === "quiz" ? "Quiz" : activeTool === "layers" ? "Nhân vật" : "Hình ảnh"}`}>
        {activeTool && <div className="story-inspector-header"><h2>{inspectorTitle}</h2><button type="button" className="icon-button story-inspector-close" aria-label="Đóng bảng công cụ" onClick={() => { workspaceRef.current?.querySelector('.story-tool-rail button[aria-pressed="true"]')?.focus(); setActiveTool(""); setIsDrawingPath(false); }}><X size={15} aria-hidden="true" /></button></div>}
        {activeTool === "images" && selectedPage && (selectedImage || selectedSlotRecord) && <div className="story-image-object-fields"><div className="story-studio-panel-heading story-inspector-section-heading"><h3>{selectedImage?.name || selectedSlotRecord?.role.name}</h3></div>
        {selectedImage && <div className="studio-image-tools">
          <button type="button" onClick={copyImage} disabled={isSaving}>Nhân bản</button>
          <button type="button" onClick={()=>setActiveTool("motion")}>Hiệu ứng</button>
          <button type="button" onClick={deleteImage} disabled={isSaving}>Gỡ ảnh phụ</button>
        </div>}{selectedImage ? <SlotFields values={selectedImage} assets={assets} onChange={(name, value) => changeCanvasTransform(selectedImage.id, { [name]: ["x","y","layer","rotation","scale"].includes(name)?Number(value):value })} /> : <SlotFields key={selectedSlotRecord.slot.id} values={slotDraft} assets={assets} onChange={updateSlotField} />}</div>}
        {activeTool === "images" && selectedPage && <ImageFields key={selectedPage.id} onImage={placeImage} values={pageDraft} assets={assets} hasBackground={Boolean(pageDraft.backgroundMode !== "none" && (assets.some((asset) => asset.id === pageDraft.backgroundAssetId && asset.url) || selectedPage.backgroundUrl))} onBackgroundChange={updateBackgroundTransform} onUploadBackground={featureApiModes.content === "mock" ? undefined : uploadPageBackground} uploadDisabled={importBusy || mutation.isPending || uploadBackgroundMutation.isPending || mutationOutcomeBlocked} prefix={`page-${selectedPage.id}`} />}
        {activeTool === "audio" && selectedPage && <AudioSequence values={pageDraft.audioTracks || []} assets={assets} audioDurations={audioDurations} onDuration={(id, length) => setAudioDurations((previous) => previous[id] === length ? previous : { ...previous, [id]: length })} onChange={(value) => updatePageField("audioTracks", value)} onUpload={uploadAudio} isUploading={importBusy || uploadAudioMutation.isPending} uploadBlocked={mutationOutcomeBlocked || isSaving || isPublishing}
          uploadError={uploadAudioMutation.error && `Chưa xác nhận được lời kể. ${uploadAudioMutation.error.message}`}>
          {featureApiModes.content === "real" && <NarrationPreview
            key={JSON.stringify([selectedPage.id, pageDraft.text, selectedPage.audioNarrationUrl])}
            text={pageDraft.text || ""} playing={isPlaying} onListen={stopPreview}
            replacing={!!selectedPage.audioNarrationUrl || pageDraft.audioTracks?.some(track => track.type === "voiceover")}
            disabled={isSaving || isPublishing || mutationOutcomeBlocked}
            onApply={async (file, duration) => {
              stopPreview();
              try {
                await uploadAudioMutation.mutateAsync({ file, duration, pageId: selectedPage.id });
                return !hasDraftConflict();
              } catch { return false; } // Upload errors are shown by AudioSequence.
            }} />}
        </AudioSequence>}
        {activeTool === "subtitles" && selectedPage && <>
          <div className="story-inspector-tabs" role="tablist" aria-label="Phụ đề và từ vựng">
            <button id="story-subtitles-tab" type="button" role="tab" aria-controls="story-subtitles-panel" aria-selected={subtitlePanelTab === "subtitles"} className={subtitlePanelTab === "subtitles" ? "active" : ""} onClick={() => setSubtitlePanelTab("subtitles")}>Phụ đề</button>
            <button id="story-vocabulary-tab" type="button" role="tab" aria-controls="story-vocabulary-panel" aria-selected={subtitlePanelTab === "vocabulary"} className={subtitlePanelTab === "vocabulary" ? "active" : ""} onClick={openVocabularyTab}>Từ vựng <span>{story.vocabulary.filter((item) => item.pageId === selectedPage.id).length}</span></button>
          </div>
          <section id="story-subtitles-panel" role="tabpanel" aria-labelledby="story-subtitles-tab" className="story-subtitle-editor" aria-label="Chỉnh sửa phụ đề" hidden={subtitlePanelTab !== "subtitles"}>
          <input ref={subtitleFileInputRef} className="story-srt-input" type="file" accept=".srt,application/x-subrip,text/plain" aria-label="Chọn file phụ đề SRT" onChange={importSubtitleFile} />
          <div className="story-subtitle-actions"><button type="button" className="workspace-button" onClick={() => { const cue = { id: uid("subtitle"), text: "", startMs: nextSubtitleStart(pageDraft.subtitles || [], Math.round(clock.read())), durationMs: 2000 }; updatePageField("subtitles", [...(pageDraft.subtitles || []), cue]); setSelectedMedia({ field: "subtitles", id: cue.id }); }}> <Plus size={16} /> Thêm phụ đề</button><button type="button" className="workspace-button workspace-button-quiet" disabled={mutation.isPending || importBusy || mutationOutcomeBlocked} onClick={() => subtitleFileInputRef.current?.click()}><UploadSimple size={16} aria-hidden="true" /> Nhập SRT</button></div>
          <SubtitleComposer key={selectedPage.id} page={pageDraft} durations={audioDurations} limit={STORY_COMPOSITION_MAX_SUBTITLES} onApply={cues=>{updatePageField("subtitles",cues.map(cue=>({...cue,id:uid("subtitle")})));setSelectedMedia(null);stopPreview();updatePlayhead(0)}}/>
          {pageDraft.audioTracks?.length>0 && pageDraft.text!==pageValues(selectedPage).text && <p className="editor-help">Lời kể đã thay đổi. Hãy nghe lại để kiểm tra giọng đọc.</p>}
          {subtitleImportMessage && <p className={`story-subtitle-import-status${subtitleImportMessage.type === "error" ? " is-error" : ""}`} role={subtitleImportMessage.type === "error" ? "alert" : "status"}>{subtitleImportMessage.text}</p>}
          {(pageDraft.subtitles || []).map((cue, index) => <CueRow key={cue.id} clock={clock} cue={cue} selected={selectedMedia?.id===cue.id}>
            <div className="story-cue-heading"><button type="button" onClick={() => { setSelectedMedia({ field: "subtitles", id: cue.id }); animationEditorProps.onPlayheadChange(cue.startMs); }}>Phụ đề {index + 1}</button><button type="button" className="icon-button" aria-label={`Xóa phụ đề ${index + 1}`} onClick={() => updatePageField("subtitles", pageDraft.subtitles.filter((item) => item.id !== cue.id))}><Trash size={16} /></button></div>
             <textarea aria-label={`Nội dung phụ đề ${index + 1}`} rows="2" value={cue.text} onSelect={(event) => { subtitleSelectionRef.current = event.currentTarget.value.slice(event.currentTarget.selectionStart, event.currentTarget.selectionEnd).trim(); }} onChange={(event) => animationEditorProps.onSubtitleChange(cue.id, { text: event.target.value })} />
            <div className="story-cue-timing"><label>Từ (s)<input type="number" min="0" step="0.1" value={cue.startMs / 1000} onChange={(event) => animationEditorProps.onSubtitleChange(cue.id, { startMs: Math.max(0, Number(event.target.value) * 1000) })} /></label><label>Đến (s)<input type="number" min={(cue.startMs + 100) / 1000} step="0.1" value={(cue.startMs + cue.durationMs) / 1000} onChange={(event) => animationEditorProps.onSubtitleChange(cue.id, { durationMs: Math.max(100, Number(event.target.value) * 1000 - cue.startMs) })} /></label></div>
          </CueRow>)}
          </section>
        </>}

        <div id="story-vocabulary-panel" className="story-tool-embedded-panel" role={activeTool === "subtitles" && subtitlePanelTab === "vocabulary" ? "tabpanel" : undefined} aria-labelledby={activeTool === "subtitles" && subtitlePanelTab === "vocabulary" ? "story-vocabulary-tab" : undefined} hidden={!(activeTool === "subtitles" && subtitlePanelTab === "vocabulary")}>
          <StoryVocabularyPage embedded selectedPageId={selectedPage?.id || ""} rawText={pageDraft.text || ""} onBeforeSave={saveBeforeVocabularyMutation} prefillWord={vocabularyPrefillWord} onPrefillConsumed={() => setVocabularyPrefillWord("")} />
        </div>
        <div className="story-tool-embedded-panel" hidden={activeTool !== "quiz"}>
          <StoryQuizPage embedded selectedPageId={selectedPage?.id || ""} />
        </div>

        {activeTool === "layers" && <>
          {pageDraft.imageObjects?.length > 0 && <div className="story-inspector-image-objects" aria-label="Ảnh phụ trên trang">{pageDraft.imageObjects.map((item) => <button className="workspace-button workspace-button-quiet story-inspector-asset-name" type="button" key={item.id} title={item.name} onClick={() => selectSlot(item.id)}>{compactAssetName(item.name)}</button>)}</div>}{pageSlots.length ? <ul className="story-character-list">{pageSlots.map(({ role, slot }) => {
            const portrait = assets.find((asset) => asset.id === (slot.assetId || role.defaultAssetId))?.url || role.defaultAssetUrl;
            const selected = selectedSlotId === slot.id;
            return <li key={slot.id} className={selected ? "is-selected" : ""}>
              <button type="button" className="story-character-select" aria-pressed={selected} onClick={() => selectSlot(slot.id)}>
                <span className="story-character-portrait">{portrait ? <img src={portrait} alt="" /> : <UserPlus size={24} />}</span>
                <span className="story-character-summary"><strong>{role.name}</strong><small>{["Lớp "+(slotDrafts[slot.id]?.layer??slot.layer??1),role.canFly&&"Bay",role.canSwim&&"Bơi",role.custom!==false&&"Có thể thay"].filter(Boolean).join(" · ")}</small></span>
              </button>
              <button type="button" className="story-character-edit" aria-label={`Chỉnh sửa nhân vật ${role.name}`} onClick={() => editCharacter(role)} disabled={mutation.isPending || importBusy || mutationOutcomeBlocked || slotsUnavailable}>Sửa</button>
            </li>;
          })}</ul> : <p className="editor-help">{selectedPage.slotsUnavailable ? "Không tải được vị trí nhân vật của trang này." : "Trang chưa có nhân vật."}</p>}<CharacterShelf key={selectedPageKey} pageId={selectedPageKey} roles={story.roles} assets={assets} add={addCharacter} disabled={isSaving || mutationOutcomeBlocked || slotsUnavailable || !layout.online}/></>}
        {activeTool === "layers" && <button className="workspace-button workspace-button-quiet story-quick-character-trigger" type="button" onClick={openQuickCharacterDialog} disabled={!selectedPage || slotsUnavailable || mutation.isPending || importBusy || mutationOutcomeBlocked}><UserPlus size={16} aria-hidden="true" /> Tạo nhân vật mới</button>}
        {activeTool === "motion" && <ClockView clock={clock} component={StoryAnimationEditor} {...animationEditorProps} showPanel showTimeline={false} />}
      </aside>
      {!branching && <><div className="story-studio-canvas">
        {selectedPage && composedPage ? <>
          <div className="story-pages-canvas-toolbar"><span className="story-canvas-page-label">Trang {selectedPageIndex + 1} / {story.pages.length}</span><ViewControls layout={layout} pages={composedStory.pages} selectPage={selectPage} story={composedStory} assets={assets} current={selectedPage.id} Thumbnail={StoryThumbnail}/><div className="story-canvas-actions"><div className="story-page-order-actions" aria-label="Sắp xếp trang"><button className="workspace-button workspace-button-quiet" type="button" aria-label="Đưa trang trước" title="Đưa trang trước" disabled={selectedPageIndex <= 0 || mutation.isPending || importBusy || mutationOutcomeBlocked} onClick={() => moveSelectedPage(-1)}><CaretLeft size={15} aria-hidden="true" /> Trước</button><button className="workspace-button workspace-button-quiet" type="button" aria-label="Đưa trang sau" title="Đưa trang sau" disabled={selectedPageIndex < 0 || selectedPageIndex >= story.pages.length - 1 || mutation.isPending || importBusy || mutationOutcomeBlocked} onClick={() => moveSelectedPage(1)}><CaretRight size={15} aria-hidden="true" /> Sau</button></div><button className="workspace-button workspace-button-quiet workspace-button-danger story-page-delete" type="button" aria-label="Xóa trang hiện tại" title="Xóa trang hiện tại" disabled={isSaving || mutationOutcomeBlocked} onClick={deleteSelectedPage}><Trash size={15} aria-hidden="true" /> Xóa trang</button><button className="workspace-button workspace-button-quiet story-timeline-toggle" type="button" aria-controls="story-timeline" aria-expanded={!timelineCollapsed} onClick={() => setTimelineCollapsed((value) => !value)}>{timelineCollapsed ? "Mở timeline" : "Thu gọn timeline"}</button></div></div>
          {selectedPage.slotsUnavailable && dismissedSlotWarningPageId !== selectedPage.id && <div className="story-slot-load-warning" role="status"><span>Không tải được vị trí nhân vật của trang này. Bạn vẫn có thể chỉnh sửa các phần khác của truyện.</span><button className="workspace-button workspace-button-quiet" type="button" onClick={() => { setDismissedSlotWarningPageId(""); void refetchStory?.(); }}>Thử tải lại</button><DismissButton onClick={() => setDismissedSlotWarningPageId(selectedPage.id)} /></div>}{isDrawingPath && <div className="story-path-mode-banner"><span>Đang vẽ đường đi cho {motionTarget?.role.name || "đối tượng đã chọn"}. {pathDrawingMode === "polyline" ? "Bấm lần lượt các điểm trên cảnh, rồi chọn Hoàn tất." : "Kéo đến điểm kết thúc, rồi thả để lưu đường."}</span><button type="button" className="workspace-button workspace-button-quiet" onClick={() => setIsDrawingPath(false)}>Hủy</button></div>}
        <StudioStage onAsset={(id,point)=>{if(!isSaving)placeImage(id,assets.find(asset=>asset.kind==="image"&&asset.id===id),point)}} layout={layout} onSelect={selectPageBackground} pageId={selectedPage.id} onFile={async file=>{
            if(isSaving || mutationOutcomeBlocked || featureApiModes.content !== "real" || !layout.online) return setLocalError("Chưa thể tải ảnh nền lúc này.");
            const errors=Object.values(validateAssetFile(file,"image"));
            if(errors.length) return setLocalError(errors.join(" "));
            if(!await confirmToast({title:"Đặt ảnh nền cho trang "+(selectedPageIndex+1)+"?",message:file.name,confirmLabel:"Đặt ảnh nền"}))return;
            try{
              const bitmap=await createImageBitmap(file).catch(()=>null);
              if(!bitmap)return setLocalError("Không đọc được ảnh. Hãy chọn tệp khác.");
              bitmap.close();
              if(selectedPageKeyRef.current!==selectedPage.id)return;
              const asset=await uploadPageBackground(file);
              if(selectedPageKeyRef.current===selectedPage.id) updateBackgroundTransform({backgroundAssetId:asset.id,backgroundUrl:asset.url,backgroundMode:"native",backgroundOffsetX:0,backgroundOffsetY:0,backgroundScale:1});
            }catch(error){setLocalError(error.message)}
          }}><ClockView clock={clock} component={StoryPageRenderer}
            quickActions={selectedSlotRecord && !isPlaying && !isDrawingPath && activeTool!=="motion" && !layout.pan ? <div className="studio-quick" role="toolbar" aria-label="Thao tác nhân vật">
              {[["front","Lên trước"],["back","Ra sau"],["flip","Lật"],["effects","Thêm hiệu ứng"]].map(([action,label])=><button key={action} type="button" disabled={isSaving||mutationOutcomeBlocked} onClick={()=>characterMenuAction(action,selectedSlotId)}>{label}</button>)}
            </div> : null} story={composedStory} page={composedPage} assets={assets} showBranding={false} selectedSlotId={selectedSlotId} onSlotContextMenu={openCharacterMenu} onSlotSelect={(slotId) => { setSelectedClipId(""); setSelectedPathPoint(null); selectSlot(slotId); if (activeTool === "motion" && animationTab === "path" && pathDrawingMode !== "freehand") { if (isPlaying) stopPreview(); setIsDrawingPath(true); } }} onSlotPositionStart={activeTool !== "motion" ? beginCanvasTransform : undefined} onSlotPositionEnd={activeTool !== "motion" ? (slotId) => endUndoGroup(`slot:${slotId}:transform`) : undefined} onSlotTransformChange={activeTool !== "motion" ? changeCanvasTransform : undefined} onBackgroundTransformChange={activeTool === "images" && !selectedSlotRecord && !selectedImage ? updateBackgroundTransform : undefined} onBackgroundTransformStart={beginBackgroundTransform} onBackgroundTransformEnd={endBackgroundTransform} isPlaying={isPlaying} playToken={playToken} playheadMs={playheadMs} isDrawingPath={isDrawingPath} pathDrawingMode={pathDrawingMode} pathStartPoint={selectedSlotPosition ? { x: selectedSlotPosition.x, y: selectedSlotPosition.y } : undefined} onPathCommit={commitPath} onPathCancel={() => setIsDrawingPath(false)} onPathPointChange={activeTool === "motion" ? updatePathPoint : undefined} onPathPointStart={(clipId, index) => beginUndoGroup(`page:${selectedPage.id}:path:${clipId}:point:${index}`)} onPathPointEnd={(clipId, index) => endUndoGroup(`page:${selectedPage.id}:path:${clipId}:point:${index}`)} onPathPointSelect={(index) => setSelectedPathPoint({ clipId: selectedClipId, index })} selectedPathPointIndex={selectedPathPointIndex} selectedAnimationClipId={selectedClipId} /></StudioStage>
          <dialog ref={pageMenu} className="studio-page-menu" aria-label="Tùy chọn trang">
            <form method="dialog"><strong>Trang {selectedPageIndex+1}</strong><button aria-label="Đóng tùy chọn trang"><X/></button></form>
            <button disabled={isSaving||mutationOutcomeBlocked} onClick={()=>{pageMenu.current.close();addPage(selectedPageIndex)}}>Chèn trang trống trước</button>
            <button disabled={isSaving||mutationOutcomeBlocked} onClick={()=>{pageMenu.current.close();addPage(selectedPageIndex+1)}}>Chèn trang trống sau</button>
            <button onClick={event=>{pageMenu.current.close();openPreview(event,selectedPage.id)}}>Xem từ trang này</button>
            <button disabled={isSaving||mutationOutcomeBlocked} onClick={()=>{pageMenu.current.close();void deleteSelectedPage()}}>Xóa trang</button>
          </dialog>
          <div className="story-filmstrip-shell">
            {filmstripCanScrollPrev && <button className="story-filmstrip-navigation-button" type="button" onClick={() => scrollFilmstrip(-1)} aria-label="Xem các trang trước" title="Xem các trang trước"><CaretLeft size={19} aria-hidden="true" /></button>}
            <div className="story-filmstrip-viewport" onWheel={e=>{if(!e.ctrlKey&&!e.deltaX&&e.deltaY)e.currentTarget.scrollLeft+=e.deltaY}} ref={filmstripViewportRef} role="region" aria-label="Chọn và kéo thả để sắp xếp trang truyện" tabIndex={0}>
              <div className="story-filmstrip">
                {story.pages.map((page, index) => <button type="button" key={page.id} draggable={!importBusy && !mutation.isPending && !mutationOutcomeBlocked} className={`${selectedPage.id === page.id ? "active" : ""}${draggedPageId === page.id ? " is-dragging" : ""}${dropTargetPageId === page.id ? " is-drop-target" : ""}`} aria-current={selectedPage.id === page.id ? "page" : undefined} aria-label={`Chọn trang ${index + 1}${selectedPage.id === page.id ? ", đang mở" : ""}. Kéo để sắp xếp.`} onClick={() => selectPage(page)} onContextMenu={event=>{event.preventDefault();selectPage(page);pageMenu.current.showModal()}} onDragStart={(event) => { draggedPageRef.current = page.id; setDraggedPageId(page.id); event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", page.id); }} onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; setDropTargetPageId(page.id); }} onDrop={(event) => { event.preventDefault(); const draggedId = draggedPageRef.current || event.dataTransfer.getData("text/plain"); reorderPages(draggedId, page.id); draggedPageRef.current = ""; setDraggedPageId(""); setDropTargetPageId(""); }} onDragEnd={() => { draggedPageRef.current = ""; setDraggedPageId(""); setDropTargetPageId(""); }}><span className="story-page-thumbnail" aria-hidden="true"><StoryThumbnail story={thumbnailStory} page={composedStory.pages[index]} assets={assets} /><b className="studio-number">{index+1}{page.slotsUnavailable?" !":""}</b>{branchLabel(page) && <span className="branch-badge">{branchLabel(page)}</span>}</span></button>)}
                <button type="button" className="story-filmstrip-add" onClick={()=>addPage()} disabled={mutation.isPending || importBusy || mutationOutcomeBlocked} aria-label="Thêm trang" title="Thêm trang"><Plus size={22} aria-hidden="true" /></button>
              </div>
            </div>
            {filmstripCanScrollNext && <button className="story-filmstrip-navigation-button" type="button" onClick={() => scrollFilmstrip(1)} aria-label="Xem các trang tiếp theo" title="Xem các trang tiếp theo"><CaretRight size={19} aria-hidden="true" /></button>}
          </div>
        </> : <div className="editor-empty"><button ref={emptyPageActionRef} className="workspace-button" type="button" onClick={()=>addPage()} disabled={mutation.isPending || importBusy || mutationOutcomeBlocked} aria-busy={mutation.isPending}>{mutation.isPending ? "Đang tạo trang…" : <><Plus size={16} aria-hidden="true" /> Tạo trang đầu tiên</>}</button></div>}
      </div>
      <ClockView clock={clock} component={StoryAnimationEditor} grip={<TimelineGrip height={layout.height} setHeight={layout.setHeight}/>} {...animationEditorProps} showPanel={false} showTimeline={!timelineCollapsed} />
      </>}
    </div>
    {characterMenu && <CharacterContextMenu {...characterMenu} onAction={characterMenuAction} onClose={() => { setCharacterMenu(null); workspaceRef.current?.querySelector(`[data-slot-id="${characterMenu.slotId}"]`)?.focus(); }} />}
    {quickCharacterOpen && <div className="asset-picker-dialog-backdrop story-character-create-backdrop" role="presentation" onKeyDown={(event) => { if (event.key === "Escape") closeQuickCharacterDialog(); }} onMouseDown={(event) => { if (event.target === event.currentTarget) closeQuickCharacterDialog(); }}>
      <section className="asset-picker-dialog story-character-create-dialog" role="dialog" aria-modal="true" aria-labelledby="story-quick-character-title">
        <div className="asset-picker-dialog-heading story-character-create-heading"><div className="story-character-create-heading-main"><span className="story-character-create-mark" aria-hidden="true"><UserPlus size={23} /></span><div><p className="workspace-eyebrow">NHÂN VẬT TRONG TRUYỆN</p><h2 id="story-quick-character-title">{editingCharacter ? "Chỉnh sửa nhân vật" : "Tạo nhân vật"}</h2><p className="story-character-create-description">{editingCharacter ? "Thay đổi áp dụng cho nhân vật trên toàn bộ truyện." : "Thêm nhân vật vào câu chuyện của bạn."}</p></div></div><button className="icon-button" type="button" onClick={closeQuickCharacterDialog} aria-label="Đóng hộp tạo nhân vật" disabled={quickCharacterBusy}><X size={18} aria-hidden="true" /></button></div>
        <form className="story-character-quick-form" onSubmit={submitQuickCharacter}>
          {pendingRoleToPlace ? <div className="story-character-quick-created" role="status"><strong>{pendingRoleToPlace.name}</strong> đã được tạo. Thử đặt nhân vật này lên trang hiện tại.</div> : <div className="story-character-create-columns">
          <div className="story-character-details-column">
            <h3>Thông tin nhân vật</h3>
            <label><span>Tên nhân vật <strong className="editor-required-mark" aria-hidden="true">*</strong></span><input id="quick-character-name" autoFocus required maxLength={60} value={quickCharacterName} onChange={(event) => setQuickCharacterName(event.target.value)} placeholder="Ví dụ: Mèo Mướp" disabled={quickCharacterBusy} /></label>
            <label><span>Nhóm nhân vật <strong className="editor-required-mark">*</strong></span><select required value={quickCharacterCategory} onChange={(event) => setQuickCharacterCategory(event.target.value)} disabled={quickCharacterBusy || Boolean(pendingRoleToPlace)}><option value="">Chọn nhóm nhân vật</option>{CHARACTER_CATEGORIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label className="editor-checkbox"><input type="checkbox" checked={quickCharacterCustom} onChange={(event) => setQuickCharacterCustom(event.target.checked)} disabled={quickCharacterBusy || Boolean(pendingRoleToPlace)} /> Cho phép trẻ thay bằng nhân vật của mình</label>
            <label className="editor-checkbox"><input type="checkbox" checked={quickCharacterCanFly} onChange={(event) => setQuickCharacterCanFly(event.target.checked)} disabled={quickCharacterBusy || Boolean(pendingRoleToPlace)} /> Có thể bay</label>
            <label className="editor-checkbox"><input type="checkbox" checked={quickCharacterCanSwim} onChange={(event) => setQuickCharacterCanSwim(event.target.checked)} disabled={quickCharacterBusy || Boolean(pendingRoleToPlace)} /> Có thể bơi</label>
          </div>
          <div className="story-character-image-column">
            <h3>Hình ảnh nhân vật</h3>
            <div className="story-character-quick-asset"><AssetPicker assets={assets} id="story-quick-character-asset" label="Ảnh nhân vật từ kho tư liệu" category="" value={quickCharacterAssetId} allowUpload={false} allowEmpty={false} disabled={quickCharacterBusy} showUploadHint={false} onChange={(assetId) => { setQuickCharacterAssetId(assetId); setQuickCharacterFile(null); setQuickCharacterError(""); }} /></div>
            {featureApiModes.content === "real" && <><div className="story-character-file-field"><span>Hoặc tải ảnh từ máy</span><div className={`story-character-file-control${quickCharacterBusy ? " is-disabled" : ""}`}><input id="story-quick-character-file" className="story-character-file-input" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={selectQuickCharacterFile} disabled={quickCharacterBusy} /><label className="story-character-file-trigger" htmlFor="story-quick-character-file"><UploadSimple size={15} aria-hidden="true" />{quickCharacterFile ? "Đổi ảnh" : "Chọn ảnh"}</label><span className="story-character-file-name" aria-live="polite">{quickCharacterFile?.name || "Chưa chọn tệp ảnh"}</span></div></div>{quickCharacterFile && <div className="story-character-quick-preview"><LocalImagePreview file={quickCharacterFile} alt={`Nhân vật ${quickCharacterName.trim() || "mới"}`} /></div>}</>}
          </div>
          </div>}
          {quickCharacterError && <p className="editor-field-error" role="alert">{quickCharacterError}</p>}
          {quickCharacterNeedsReload && <p className="editor-help" role="status">Tải lại truyện để đồng bộ danh sách nhân vật trước khi tiếp tục.</p>}
          <div className="asset-picker-dialog-actions"><button className="workspace-button workspace-button-quiet" type="button" onClick={closeQuickCharacterDialog} disabled={quickCharacterBusy}>Hủy</button><button className="workspace-button" type="submit" disabled={quickCharacterBusy || mutation.isPending || importBusy || mutationOutcomeBlocked || slotsUnavailable || quickCharacterNeedsReload}>{quickCharacterBusy ? "Đang lưu…" : editingCharacter ? "Lưu thay đổi" : pendingRoleToPlace ? "Thử đặt lên trang" : "Tạo và đặt lên trang"}</button></div>
        </form>
      </section>
    </div>}
  </section>;
}
