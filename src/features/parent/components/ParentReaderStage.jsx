import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowsOut, ArrowsIn, Pause, Play, SpeakerHigh, SpeakerX } from "@phosphor-icons/react";
import "./parent-reader-stage.css";
import StoryPageRenderer from "../../content/components/StoryPageRenderer";
import { animationDuration } from "../../content/utils/storyAnimation";
import { syncStoryAudio, stopStoryAudio } from "../../content/utils/storyAudio";
import { subtitleAt } from "../../content/utils/storySubtitles";

function formatTime(milliseconds) {
  const totalSeconds = Math.floor(Math.max(0, milliseconds) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

// Key this component by page and session to dispose playback on navigation.
export default function ParentReaderStage({ story, page, onFinished, onStageReady, renderNarration }) {
  const stage = useRef(null);
  useLayoutEffect(() => { onStageReady?.(stage.current); }, [onStageReady]);
  const [playing, setPlaying] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const expandButton = useRef(null);
  useLayoutEffect(() => {
    if (expandButton.current === document.activeElement) {
      expandButton.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [expanded]);
  useEffect(() => {
    if (!expanded) return undefined;
    const onKeyDown = (event) => { if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector("dialog:modal")) setExpanded(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [expanded]);
  const [time, setTime] = useState(0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [durations, setDurations] = useState({});
  const [error, setError] = useState("");
  const players = useRef(new Map());
  const failedTracks = useRef(new Set());
  const silent = useRef(false);
  const position = useRef(0);
  const mounted = useRef(true);
  const duration = animationDuration(page, durations);
  const sync = useCallback((next, play) => {
    const wasSilent = silent.current;
    silent.current = muted || volume === 0;
    if (wasSilent && !silent.current) failedTracks.current.clear();
    const tracks = (page.audioTracks || []).filter(track => !failedTracks.current.has(track.id));
    syncStoryAudio(players.current, tracks.map(track => ({ ...track, volume: (track.volume ?? 1) * volume })), page.assets || [], next, play,
      (name, id, reason) => {
        if (!mounted.current) return;
        failedTracks.current.add(id);
        if (silent.current) return;
        if (reason === "unseekable") {
          setError(`Không thể tua âm thanh “${name}”. Hãy tua về đầu rồi bấm Phát hoặc tắt tiếng để đọc tiếp.`);
          if (!players.current.size) setPlaying(false);
        } else if (players.current.size) {
          setError(`Không phát được âm thanh “${name}”. Các âm thanh khác vẫn dùng được. Tạm dừng rồi bấm Phát để thử lại.`);
        } else {
          setError("Không phát được âm thanh. Bấm Phát để thử lại hoặc tắt tiếng để tiếp tục đọc.");
          setPlaying(false);
        }
      },
      (id, ms) => { if (mounted.current) setDurations(current => current[id] === ms ? current : { ...current, [id]: ms }); }, muted);
  }, [page, volume, muted]);
  useEffect(() => {
    mounted.current = true;
    const audio = players.current;
    return () => {
      mounted.current = false;
      stopStoryAudio(audio);
    };
  }, []);
  useEffect(() => {
    sync(position.current, playing);
    if (!playing) return;
    const start = performance.now(), offset = position.current;
    let frame;
    function tick(now) {
      const next = Math.min(duration, offset + now - start);
      position.current = next;
      setTime(next);
      sync(next, next < duration);
      if (next < duration) frame = requestAnimationFrame(tick);
      else { setPlaying(false); onFinished?.(); }
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, duration, sync, onFinished]);
  function seek(next) {
    position.current = next;
    setTime(next);
    setPlaying(false);
    sync(next, false);
  }
  useEffect(() => {
    const shell = stage.current.closest(".parent-reader-shell");
    let activeAudio;
    function pauseOthers(event) {
      const next = event.target instanceof HTMLAudioElement ? event.target : null;
      if (!next && event.type === "play") return;
      activeAudio = next;
      setPlaying(false);
      shell.querySelectorAll("audio").forEach(audio => { if (audio !== next) audio.pause(); });
    }
    shell?.addEventListener("play", pauseOthers, true);
    shell?.addEventListener("reader-quiz-open", pauseOthers);
    return () => {
      shell?.removeEventListener("play", pauseOthers, true);
      shell?.removeEventListener("reader-quiz-open", pauseOthers);
      activeAudio?.pause();
    };
  }, []);
  function togglePlayback() {
    if (!playing) stage.current.closest(".parent-reader-shell")?.querySelectorAll("audio").forEach(audio => audio.pause());
    if (!playing && !muted && volume > 0) failedTracks.current.clear();
    setError("");
    if (!playing && time >= duration) { position.current = 0; setTime(0); }
    setPlaying(!playing);
    sync(position.current, !playing);
  }
  const pageIndex = story.pages?.indexOf(page) ?? -1;
  const pageNumber = page.pageNumber ?? (pageIndex >= 0 ? pageIndex + 1 : null);
  const progress = duration ? Math.min(100, time / duration * 100) : 0;
  return <div className={`parent-reader-spread-grid${expanded ? " is-expanded" : ""}${renderNarration ? "" : " is-image-only"}`}>
    <section ref={stage} data-reader-playing={playing} tabIndex={-1} className="parent-reader-playback" aria-label={pageNumber == null ? "Trang truyện" : `Trang ${pageNumber}`}>
    <div className="parent-video-player">
      <button className="parent-video-screen" type="button" onClick={togglePlayback} aria-label={playing ? "Tạm dừng truyện" : "Phát truyện"}>
        <StoryPageRenderer story={story} page={page} assets={page.assets} playheadMs={time} isPlaying={playing} showBranding={false} showPageText={false} stageSubtitle={expanded ? subtitleAt(page, time) : ""} />
      </button>
      <div className="parent-reader-controls" aria-label="Điều khiển trình phát">
        <input
          className="parent-reader-progress"
          type="range"
          aria-label="Tiến độ truyện"
          min="0"
          max={duration}
          step="50"
          value={time}
          style={{ "--playback-progress": `${progress}%` }}
          onChange={event => seek(Number(event.target.value))}
        />
        <div className="parent-reader-control-row">
          <button type="button" className="parent-reader-icon-button" data-reader-play="" onClick={togglePlayback} aria-label={playing ? "Tạm dừng" : "Phát"} title={playing ? "Tạm dừng" : "Phát"}>
            {playing ? <Pause size={22} weight="fill" aria-hidden="true" /> : <Play size={22} weight="fill" aria-hidden="true" />}
          </button>
          <span className="parent-reader-time" aria-live="off">{formatTime(time)} <span>/</span> {formatTime(duration)}</span>
          <div className="parent-reader-volume">
            <button type="button" className="parent-reader-icon-button" onClick={() => {
              if (muted || volume === 0) { if (volume === 0) setVolume(0.5); setMuted(false); }
              else { setError(""); setMuted(true); }
            }} aria-label={muted || volume === 0 ? "Bật tiếng" : "Tắt tiếng"} title={muted || volume === 0 ? "Bật tiếng" : "Tắt tiếng"}>
              {muted || volume === 0 ? <SpeakerX size={21} aria-hidden="true" /> : <SpeakerHigh size={21} aria-hidden="true" />}
            </button>
            <input type="range" aria-label="Âm lượng" min="0" max="1" step="0.05" value={muted ? 0 : volume} style={{ "--volume-progress": `${muted ? 0 : volume * 100}%` }} onChange={event => { const next = Number(event.target.value); if (!next) setError(""); setMuted(false); setVolume(next); }} />
          </div>
          <button ref={expandButton} type="button" className="parent-reader-icon-button" onClick={() => setExpanded(value => !value)} aria-label={expanded ? "Thu nhỏ màn hình" : "Mở rộng màn hình"} title={expanded ? "Thu nhỏ màn hình (Esc)" : "Mở rộng màn hình"} aria-pressed={expanded}>
            {expanded ? <ArrowsIn size={21} aria-hidden="true" /> : <ArrowsOut size={21} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </div>
      {error && <p role="alert">{error}</p>}
    </section>
    <div className="parent-reader-narration-panel" hidden={expanded}>{renderNarration?.({ isPlaying: playing, playheadMs: time })}</div>
  </div>;
}
