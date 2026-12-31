import { subtitleBounds } from "../utils/storySubtitles";
import { PATH_DRAWING_TOOLS } from "../utils/storyPathDrawing";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowsInLineHorizontal, SkipBack, BezierCurve, Clock, Minus, Pause, Play, Plus, Trash } from "@phosphor-icons/react";
import DismissButton from "../../../components/feedback/DismissButton";
import { clipsConflict, createId, nextAnimationStart } from "../utils/storyAnimation";
import { ANIMATION_PRESETS } from "../utils/storyAnimationPresets";
import { compactAudioFilename } from "../utils/storyAudio";

const presetOptions = ANIMATION_PRESETS.map(({ id, label, description, glyph }) => [id, label, description, glyph]);
function seconds(value) { return (Number(value || 0) / 1000).toFixed(2); }

function TimelineClip({ clip, width, onSelect, onMove, onResize, selected, minStart = 0, maxEnd = Infinity }) {
  const dragRef = useRef(null);
  const [delta, setDelta] = useState(0);
  const [edge, setEdge] = useState("");
  function snappedDelta(event,drag){
    const dx=event.clientX-drag.x;
    if(Math.abs(dx)<2)return 0;
    const offset=dx/width*1000;
    const base=drag.original+(drag.edge==="end"?drag.duration:0);
    const grid=Math.round(offset/100)*100;
    if(event.altKey)return grid;
    const nearest=drag.marks.reduce((best,t)=>Math.abs(t-base-offset)<Math.abs(best-base-offset)?t:best,Infinity);
    return Math.abs(nearest-base-offset)*width/1000<=5 ? nearest-base : grid;
  }
  const baseLeft = Number(clip.startMs || 0) / 1000 * width;
  const minimumWidth = clip.mediaType === "is-subtitle" ? 1 : 24;
  const baseWidth = Math.max(minimumWidth, Number(clip.durationMs || 900) / 1000 * width);
  return <button
    data-clip-start={clip.startMs||0} data-clip-end={Number(clip.startMs||0)+Number(clip.durationMs||900)} className={`story-timeline-clip ${clip.mediaType || ""}${selected ? " is-selected" : ""}${clip.kind === "path" ? " is-path" : ""}`}
    type="button"
    style={{ left: `${Math.max(0, baseLeft + (edge === "start" ? delta : 0))}px`, width: `${Math.max(minimumWidth, baseWidth + (edge === "start" ? -delta : edge === "end" ? delta : 0))}px`, transform: edge ? undefined : `translateX(${delta}px)` }}
    title={`${clip.name || (clip.kind === "path" ? "Đường đi" : clip.kind === "keyframes" ? "Chuyển động" : presetOptions.find(([key]) => key === clip.preset)?.[1] || "Hiệu ứng")} · ${seconds(clip.startMs)}–${seconds(Number(clip.startMs || 0) + Number(clip.durationMs || 900))} giây`}
    onPointerDown={(event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.focus();
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      const handle = event.target.closest("[data-resize-edge]");
      const marks=[...event.currentTarget.closest(".story-timeline-content").querySelectorAll("[data-clip-start]")].filter(el=>el!==event.currentTarget).flatMap(el=>[Number(el.dataset.clipStart),Number(el.dataset.clipEnd)]);
      dragRef.current = { marks, pointerId: event.pointerId, x: event.clientX, original: Number(clip.startMs || 0), duration: Number(clip.durationMs || 900), edge: handle?.dataset.resizeEdge || "move" };
      setEdge(dragRef.current.edge === "move" ? "" : dragRef.current.edge);
      onSelect(clip.id);
    }}
    onPointerMove={(event) => {
      if (dragRef.current?.pointerId === event.pointerId) {
        const drag = dragRef.current;
        const requested = snappedDelta(event,drag);
        event.currentTarget.title=seconds(Math.max(0,drag.original+requested+(drag.edge==="end"?drag.duration:0)))+" s";
        const min = drag.edge === "end" ? 100 - drag.duration : minStart - drag.original;
        const max = drag.edge === "start" ? drag.duration - 100 : maxEnd - drag.original - drag.duration;
        setDelta(Math.max(min, Math.min(max, requested)) / 1000 * width);
      }
    }}
    onPointerUp={(event) => {
      if (dragRef.current?.pointerId !== event.pointerId) return;
      const pointerDelta = event.clientX - dragRef.current.x;
      const step = snappedDelta(event,dragRef.current);
      const drag = dragRef.current;
      dragRef.current = null;
      setDelta(0);
      setEdge("");
      if(Math.abs(pointerDelta)<2 || !step)return;
      if (drag.edge === "start") {
        const nextStart = Math.max(minStart, Math.min(drag.original + drag.duration - 100, drag.original + step));
        onResize(clip.id, { startMs: nextStart, durationMs: drag.original + drag.duration - nextStart });
      } else if (drag.edge === "end") onResize(clip.id, { durationMs: Math.max(100, Math.min(maxEnd - drag.original, drag.duration + step)) });
      else onMove(clip.id, Math.max(minStart, Math.min(maxEnd - drag.duration, drag.original + step)));
    }}
    onKeyDown={(event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const amount = (event.shiftKey ? 1000 : 100) * (event.key === "ArrowLeft" ? -1 : 1);
      onMove(clip.id, Math.max(0, Math.round((Number(clip.startMs || 0) + amount) / 100) * 100));
    }}
    onPointerCancel={() => { dragRef.current = null; setDelta(0); setEdge(""); }}
    onClick={() => onSelect(clip.id)}
  ><span>{clip.name || (clip.kind === "path" ? "Đường đi" : clip.kind === "keyframes" ? "Chuyển động" : presetOptions.find(([key]) => key === clip.preset)?.[1] || "Hiệu ứng")}</span><i className="story-timeline-resize-handle is-start" data-resize-edge="start" aria-hidden="true" /><i className="story-timeline-resize-handle is-end" data-resize-edge="end" aria-hidden="true" /></button>;
}

export default function StoryAnimationEditor({ grip, page, slots, assets, audioDurations, clips, onChange, onAudioChange, selectedMedia, onMediaSelect, onSubtitleChange, selectedSlotId, onSlotSelect, playheadMs, onPlayheadChange, isPlaying, onTogglePlayback, selectedClipId, onClipSelect, onPathStart, pathDrawingMode = "freehand", onPathDrawingModeChange, selectedPathPointIndex = -1, onPathPointChange, pageDurationMs, showPanel = true, showTimeline = true, tab = "effects", onTabChange, animationError = "", onAnimationErrorChange }) {
  const [zoom, setZoom] = useState(100);
  const [effectGroup, setEffectGroup] = useState("");
  const [effectSearch, setEffectSearch] = useState("");
  const normalizeSearch = (value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase();
  const visiblePresets = presetOptions.filter(([, label, description], i) => (!effectGroup || ANIMATION_PRESETS[i].properties.includes(effectGroup)) && normalizeSearch(`${label} ${description}`).includes(normalizeSearch(effectSearch.trim())));
  const timelineRef = useRef(null);
  const target = slots.find(({ slot }) => slot.id === selectedSlotId);
  const selectedClip = clips.find((clip) => clip.id === selectedClipId);
  const durationMs = Math.max(pageDurationMs || 3000, ...clips.map((clip) => Number(clip.startMs || 0) + Number(clip.durationMs || 0)), 3000);
  const width = zoom;
  const tickStep = Math.max(1,Math.ceil(42 / width));
  useEffect(()=>{
    const el=timelineRef.current;
    if(!isPlaying || !el)return;
    const x=playheadMs/1000*width;
    if(x<el.scrollLeft || x+198>el.scrollLeft+el.clientWidth)el.scrollLeft=Math.max(0,x-20);
  },[isPlaying,playheadMs,width]);
  const selectedPathPoint = selectedClip?.kind === "path" && selectedPathPointIndex >= 0 ? selectedClip.points?.[selectedPathPointIndex] : null;
  const activeTab = tab === "path" ? "path" : "effects";
  const audioById = useMemo(() => new Map((assets || []).map((asset) => [asset.id, asset])), [assets]);

  function addPreset(preset) {
    if (!target) return onAnimationErrorChange("Hãy chọn nhân vật trên canvas hoặc trong track trước.");
    const candidate = { id: createId("clip"), targetId: target.slot.id, kind: "preset", preset, startMs: nextAnimationStart(clips, target.slot.id, playheadMs), durationMs: 900, easing: "ease-in-out", params: { distance: 12 } };
    onAnimationErrorChange(""); onChange([...clips, candidate]); onClipSelect(candidate.id); onPlayheadChange(candidate.startMs + candidate.durationMs);
  }

  function moveClip(id, startMs) {
    const clip = clips.find((item) => item.id === id);
    if (!clip) return;
    const next = { ...clip, startMs };
    if (clipsConflict(clips, next, id)) return onAnimationErrorChange("Không thể đặt clip chồng lên một clip đang điều khiển cùng thuộc tính.");
    onAnimationErrorChange(""); onChange(clips.map((item) => item.id === id ? next : item));
  }

  function updateClip(id, patch) {
    const clip = clips.find((item) => item.id === id);
    if (!clip) return;
    const next = { ...clip, ...patch };
    if (clipsConflict(clips, next, id)) return onAnimationErrorChange("Thay đổi này làm clip trùng thuộc tính với một chuyển động khác.");
    onAnimationErrorChange(""); onChange(clips.map((item) => item.id === id ? next : item));
  }

  function deleteSelectedClip() {
    if (!selectedClip) return;
    onChange(clips.filter((clip) => clip.id !== selectedClip.id));
    onClipSelect("");
    onAnimationErrorChange("");
  }

  function seekFromPointer(event) {
    const rect = timelineRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(0, Math.min(width * durationMs / 1000, event.clientX - rect.left + timelineRef.current.scrollLeft - 184));
    onPlayheadChange(Math.min(durationMs, Math.round((x / width * 1000) / 100) * 100));
  }

  return <>
    {showPanel && <div className="story-animation-panel">
      <div className="story-animation-panel-heading"><div><h3>{target?.role.name || "Chọn nhân vật"}</h3></div><span className="story-animation-time"><Clock size={15} aria-hidden="true" /> {seconds(playheadMs)} s</span></div>
      {selectedClip && <button type="button" className="workspace-button workspace-button-danger story-animation-delete-button" aria-label="Xóa chuyển động đã chọn" title="Xóa chuyển động đã chọn" onClick={deleteSelectedClip}><Trash size={16} aria-hidden="true" /> Xóa chuyển động</button>}
      <div className="story-animation-tabs" role="tablist" aria-label="Công cụ chuyển động">
        {[ ["effects", "Hiệu ứng"], ["path", "Đường đi"] ].map(([id, label]) => <button key={id} id={`story-animation-tab-${id}`} role="tab" aria-selected={activeTab === id} aria-controls="story-animation-tabpanel" type="button" onClick={() => onTabChange(id)}>{label}</button>)}
      </div>
      <div className="story-animation-tabpanel" id="story-animation-tabpanel" role="tabpanel" aria-labelledby={`story-animation-tab-${activeTab}`}>
        {activeTab === "effects" && <>
          {selectedClip?.kind === "preset" && <div className="story-animation-fields"><label>Thời điểm (giây)<input type="number" min="0" step="0.1" value={seconds(selectedClip.startMs)} onChange={(event) => moveClip(selectedClip.id, Math.max(0, Number(event.target.value) * 1000 || 0))} /></label><label>Thời lượng (giây)<input type="number" min="0.1" step="0.1" value={seconds(selectedClip.durationMs)} onChange={(event) => updateClip(selectedClip.id, { durationMs: Math.max(100, Number(event.target.value) * 1000 || 100) })} /></label><label>Đối tượng<select value={selectedClip.targetId} onChange={(event) => updateClip(selectedClip.id, { targetId: event.target.value })}>{slots.map(({ role, slot }) => <option value={slot.id} key={slot.id}>{role.name}</option>)}</select></label><label>Chuyển động<select value={selectedClip.easing || "ease-in-out"} onChange={(event) => updateClip(selectedClip.id, { easing: event.target.value })}><option value="linear">Đều</option><option value="ease-in">Nhanh dần</option><option value="ease-out">Chậm dần</option><option value="ease-in-out">Nhanh rồi chậm</option></select></label></div>}
          <select className="story-effect-search" aria-label="Nhóm hiệu ứng" value={effectGroup} onChange={(event) => setEffectGroup(event.target.value)}>
            <option value="">Tất cả hiệu ứng</option>
            <option value="opacity">Hiện và ẩn</option>
            <option value="x">Di chuyển ngang</option>
            <option value="y">Di chuyển dọc</option>
            <option value="rotation">Xoay và lắc</option>
            <option value="scale">Thay đổi kích thước</option>
          </select>
          <input className="story-effect-search" type="search" aria-label="Tìm hiệu ứng" value={effectSearch} onChange={(event) => setEffectSearch(event.target.value)} placeholder="Tìm hiệu ứng…" />

          <div className="story-preset-grid">{visiblePresets.map(([id, label, description, glyph]) => <button type="button" key={id} title={description} onClick={() => addPreset(id)} disabled={!target} aria-label={`Thêm hiệu ứng ${label}`}><span className={`story-preset-glyph preset-${id}`} aria-hidden="true">{glyph}</span><strong>{label}</strong></button>)}</div>
          {!visiblePresets.length && <p className="editor-help" role="status">Không tìm thấy hiệu ứng. Thử từ khóa khác.</p>}

        </>}
        {activeTab === "path" && <>
          <button type="button" className="workspace-button story-draw-path-button" disabled={!target} onClick={onPathStart}><BezierCurve size={17} aria-hidden="true" /> Vẽ</button>
          <div className="story-path-tool-grid" role="group" aria-label="Kiểu đường đi">
            {PATH_DRAWING_TOOLS.map(({ id: mode, label, icon: path, hint }) => <button key={mode} type="button" title={hint} aria-pressed={pathDrawingMode === mode} onClick={() => onPathDrawingModeChange?.(mode)}><svg width="32" height="24" viewBox="0 0 32 24" aria-hidden="true"><path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg><span>{label}</span></button>)}
          </div>
          <p className="editor-help">{!target ? "Chọn nhân vật trên cảnh để vẽ đường đi." : (PATH_DRAWING_TOOLS.find((tool) => tool.id === pathDrawingMode)?.hint || "Kéo trên cảnh để vẽ tự do. Chọn một kiểu bên dưới hoặc bấm lại kiểu đang chọn để tắt.")}</p>
          {selectedClip?.kind === "path" && <div className="story-animation-fields"><label>Thời điểm (giây)<input type="number" min="0" step="0.1" value={seconds(selectedClip.startMs)} onChange={(event) => moveClip(selectedClip.id, Math.max(0, Number(event.target.value) * 1000 || 0))} /></label><label>Thời lượng (giây)<input type="number" min="0.1" step="0.1" value={seconds(selectedClip.durationMs)} onChange={(event) => updateClip(selectedClip.id, { durationMs: Math.max(100, Number(event.target.value) * 1000 || 100) })} /></label><label>Chuyển động<select value={selectedClip.easing || "ease-in-out"} onChange={(event) => updateClip(selectedClip.id, { easing: event.target.value })}><option value="linear">Đều</option><option value="ease-in">Nhanh dần</option><option value="ease-out">Chậm dần</option><option value="ease-in-out">Nhanh rồi chậm</option></select></label>{selectedPathPoint && <div className="story-path-point-fields"><strong>Điểm {selectedPathPointIndex + 1}</strong><label>X (%)<input type="number" min="0" max="100" step="0.1" value={Number(selectedPathPoint.x).toFixed(1)} onChange={(event) => onPathPointChange?.(selectedClip.id, selectedPathPointIndex, { x: event.target.value })} /></label><label>Y (%)<input type="number" min="0" max="100" step="0.1" value={Number(selectedPathPoint.y).toFixed(1)} onChange={(event) => onPathPointChange?.(selectedClip.id, selectedPathPointIndex, { y: event.target.value })} /></label></div>}<button type="button" className="workspace-button workspace-button-quiet" onClick={() => updateClip(selectedClip.id, { points: [...selectedClip.points].reverse() })}>Đảo chiều đường đi</button></div>}
        </>}
        {animationError && <p className="story-animation-error" role="alert"><span>{animationError}</span><DismissButton onClick={() => onAnimationErrorChange?.("")} /></p>}
      </div>
    </div>}
    {showTimeline && <div id="story-timeline" className="story-timeline">{grip}
      <div className="story-timeline-transport"><div className="story-timeline-heading"><strong>Dòng thời gian</strong><span className="story-timecode">{seconds(playheadMs)} / {seconds(durationMs)} s</span></div><div className="story-timeline-actions">
        <button type="button" className="icon-button" title="Về đầu" aria-label="Về đầu" onClick={()=>{onPlayheadChange(0);timelineRef.current.scrollLeft=0}}><SkipBack size={16}/></button>
        <button type="button" className="icon-button" title="Vừa dòng thời gian" aria-label="Vừa dòng thời gian" onClick={()=>{setZoom(Math.max(1,Math.floor((timelineRef.current.clientWidth-192)*1000/durationMs)));timelineRef.current.scrollLeft=0}}><ArrowsInLineHorizontal size={16}/></button><button type="button" className="icon-button" aria-label={isPlaying ? "Tạm dừng" : "Phát thử"} onClick={onTogglePlayback}>{isPlaying ? <Pause size={17} /> : <Play size={17} />}</button><button type="button" className="icon-button" aria-label="Thu nhỏ timeline" onClick={() => setZoom((value) => Math.max(1, value - 20))}><Minus size={16} /></button><span>{zoom}%</span><button type="button" className="icon-button" aria-label="Phóng to timeline" onClick={() => setZoom((value) => Math.min(2000, value + 20))}><Plus size={16} /></button></div></div>
      <div className="story-timeline-scroll" ref={timelineRef}>
        <div className="story-timeline-content" style={{ width: `${184 + durationMs / 1000 * width}px`, minWidth: "100%", "--timeline-second": `${width}px` }}>
          <div className="story-timeline-ruler" onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); seekFromPointer(event); }} onPointerMove={(event) => { if (event.buttons) seekFromPointer(event); }}>
            {Array.from({ length: Math.floor(durationMs / 1000 / tickStep) + 1 }, (_, i) => i*tickStep).map(second => <span key={second} style={{ left: `${184 + second * width}px` }}>{second.toFixed(0)} s</span>)}
          </div>
          {slots.map(({ role, slot }) => {
            const slotClips = clips.filter((clip) => clip.targetId === slot.id);
            return <div className={`story-timeline-track${slot.id === selectedSlotId ? " is-active" : ""}`} key={slot.id}>
              <button className="story-timeline-track-label" type="button" onClick={() => onSlotSelect(slot.id)}>{role.name}<small>{slotClips.length} chuyển động</small></button>
              <div className="story-timeline-lane" onPointerDown={(event) => { if (event.target === event.currentTarget) seekFromPointer(event); }}>
                {slotClips.map((clip) => <TimelineClip key={clip.id} clip={clip} width={width} selected={clip.id === selectedClipId} onSelect={(id) => { onSlotSelect(clip.targetId); onClipSelect(id); onTabChange(clip.kind === "path" ? "path" : "effects"); }} onMove={moveClip} onResize={updateClip} />)}
              </div>
            </div>;
          })}
          {(page.audioTracks || []).map((track) => {
            const asset = audioById.get(track.assetId);
            const audioName = asset?.name || track.name || "Âm thanh";
            const sourceLength = Number(asset?.duration) * 1000 || Number(audioDurations?.[track.id]) || Number(track.durationMs) || 3000;
            const length = Number(track.durationMs) > 0 ? Number(track.durationMs) : sourceLength;
            return <div className="story-timeline-track story-timeline-audio-track" key={track.id}>
              <span className="story-timeline-track-label"><span className="story-timeline-audio-name" title={audioName}>{compactAudioFilename(audioName)}</span><small>Âm thanh</small></span>
              <div className="story-timeline-lane"><TimelineClip
                clip={{ ...track, durationMs: length, name: audioName, mediaType: "is-audio" }}
                width={width}
                selected={selectedMedia?.id === track.id}
                onSelect={(id) => onMediaSelect("audioTracks", id)}
                onMove={(id, startMs) => onAudioChange(id, { startMs })}
                onResize={(id, patch) => {
                  const next = {};
                  if (patch.startMs !== undefined) next.startMs = patch.startMs;
                  if (patch.durationMs !== undefined) next.durationMs = Math.min(sourceLength, patch.durationMs);
                  onAudioChange(id, next);
                }}
              /></div>
            </div>;
          })}
          {(page.subtitles || []).length > 0 && <div className="story-timeline-track"><button type="button" className="story-timeline-track-label" onClick={() => onMediaSelect("subtitles", page.subtitles[0].id)}>T · Phụ đề<small>{page.subtitles.length} phụ đề</small></button><div className="story-timeline-lane">{page.subtitles.map((cue) => <TimelineClip key={cue.id} clip={{ ...cue, name: cue.text || "Phụ đề", mediaType: "is-subtitle" }} width={width} selected={selectedMedia?.id === cue.id} {...subtitleBounds(page.subtitles, cue.id)} onSelect={(id) => onMediaSelect("subtitles", id)} onMove={(id, startMs) => onSubtitleChange(id, { startMs })} onResize={onSubtitleChange} />)}</div></div>}
          <div className="story-timeline-playhead" style={{ left: `${184 + playheadMs / 1000 * width}px` }} aria-hidden="true" />
        </div>
      </div>
      {!slots.length && !(page.audioTracks || []).length && !(page.subtitles || []).length && <p className="story-timeline-empty">Thêm nhân vật, âm thanh hoặc phụ đề để chỉnh thời gian.</p>}
    </div>}
  </>;
}
