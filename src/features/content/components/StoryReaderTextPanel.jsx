import ReaderActivityRetry from "./ReaderActivityRetry";
import ReaderActivityAudio from "./ReaderActivityAudio";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { X } from "@phosphor-icons/react";
import { activeSubtitleIndices, storyPageNarration, storyPageSubtitles } from "../utils/storySubtitles";
import { matchStoryVocabulary, vocabularyForStoryPage } from "../utils/storyReaderText";

export default function StoryReaderTextPanel({
  page,
  vocabulary = [],
  isPlaying = false,
  playheadMs = 0,
  vocabularyLoading = false,
  vocabularyPaused = false,
  vocabularyError = "",
  onRetryVocabulary,
}) {
  const [selection, setSelection] = useState(null);
  const opener = useRef(null);
  const closeButton = useRef(null);
  const [textSize, setTextSize] = useState(1);
  const narrationRef = useRef(null);
  const cueRefs = useRef(new Map());
  const narration = useMemo(() => storyPageNarration(page), [page]);
  const subtitles = useMemo(() => storyPageSubtitles(page), [page]);
  const pageVocabulary = useMemo(() => vocabularyError ? [] : vocabularyForStoryPage(vocabulary, page?.id), [vocabulary, page?.id, vocabularyError]);
  const activeIndices = useMemo(() => (isPlaying || playheadMs > 0
    ? activeSubtitleIndices(page, playheadMs)
    : []), [page, isPlaying, playheadMs]);
  const activeCueKey = activeIndices.join(",");
  const renderedNarration = useMemo(() => narration.map((cue, index) => ({
    ...cue,
    index,
    segments: matchStoryVocabulary(cue.text, pageVocabulary),
  })), [narration, pageVocabulary]);

  useEffect(() => {
    if (!activeCueKey || !narrationRef.current) return;
    const activeIndex = Number(activeCueKey.split(",").at(-1));
    const activeCue = cueRefs.current.get(activeIndex);
    if (!activeCue) return;
    const viewport = narrationRef.current.getBoundingClientRect();
    const target = activeCue.getBoundingClientRect();
    const scrollBy = target.top < viewport.top
      ? target.top - viewport.top
      : target.bottom > viewport.bottom ? target.bottom - viewport.bottom : 0;
    if (scrollBy) narrationRef.current.scrollBy({ top: scrollBy, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [activeCueKey]);

  // Resolve the exact occurrence against the latest text and vocabulary.
  const occurrence = selection && renderedNarration.find(cue => cue.id === selection.cueId)
    ?.segments[selection.index]?.vocabulary;
  const selectedVocabulary = occurrence?.id === selection?.id ? occurrence : null;

  if (selection && !selectedVocabulary) setSelection(null);

  function closeVocabulary() {
    setSelection(null);
    if (opener.current?.isConnected) opener.current.focus();
  }

  useLayoutEffect(() => {
    if (selection) {
      closeButton.current?.focus();
    } else if (opener.current) {
      // The server may remove the word and its close button together.
      if (document.activeElement === document.body) narrationRef.current?.focus();
      opener.current = null;
    }
  }, [selection]);

  useEffect(() => {
    if (!selection) return undefined;
    const closeOnEscape = event => {
      if (event.key !== "Escape" || event.defaultPrevented || document.querySelector("dialog:modal")) return;
      closeVocabulary();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selection]);

  function renderSegment(segment, cueId, index) {
    if (segment.type !== "vocabulary") return segment.text;
    const item = segment.vocabulary;
    const selected = selection?.cueId === cueId && selection.index === index && selectedVocabulary === item;
    return <button
      className={`story-reader-vocabulary-word${selected ? " is-selected" : ""}`}
      key={`${cueId}:${index}`}
      type="button"
      aria-label={`Mở nghĩa của từ ${item.word}`}
      aria-expanded={Boolean(selected)}
      onClick={event => {
        opener.current = event.currentTarget;
        setSelection({ cueId, index, id: item.id });
      }}
    >{segment.text}</button>;
  }

  return <section className={`story-reader-text-panel story-reader-text-size-${textSize}`} aria-label="Lời kể và từ vựng của trang">
    <header className="story-reader-text-heading">
      <div>
        <span className="story-reader-text-kicker">NỘI DUNG TRANG</span>
        <h2>Lời kể</h2>
      </div>
      {subtitles.length > 0 && <span className="story-reader-caption-count">{subtitles.length} câu phụ đề</span>}
    </header>

    <div className="story-reader-reading-tools">
      <span className="story-reader-reading-hint">{renderedNarration.some(cue => cue.segments.some(segment => segment.type === "vocabulary")) ? "Chọn từ gạch chân để xem nghĩa" : "Đọc cùng câu chuyện"}</span>
      <div className="story-reader-font-controls" role="group" aria-label="Cỡ chữ lời kể">
        <button type="button" aria-label="Giảm cỡ chữ" disabled={textSize === 0} onClick={() => setTextSize(size => Math.max(0, size - 1))}>A−</button>
        <button type="button" aria-label="Tăng cỡ chữ" disabled={textSize === 2} onClick={() => setTextSize(size => Math.min(2, size + 1))}>A+</button>
      </div>
    </div>

    <div className="story-reader-narration" ref={narrationRef} tabIndex={0} aria-label="Lời kể đầy đủ của trang">
      {renderedNarration.length ? renderedNarration.map((cue) => {
        const isActive = activeIndices.includes(cue.index);
        return <p
          className={`story-reader-narration-line${isActive ? " is-current" : ""}`}
          key={cue.id}
          ref={(element) => {
            if (element) cueRefs.current.set(cue.index, element);
            else cueRefs.current.delete(cue.index);
          }}
          aria-current={isActive ? "true" : undefined}
        >{cue.segments.map((segment, index) => renderSegment(segment, cue.id, index))}</p>;
      }) : <p className="story-reader-narration-empty">Trang này chưa có lời kể.</p>}
    </div>

    <ReaderActivityRetry
      status={vocabularyPaused ? "Sẽ tải lại từ vựng khi có mạng." : vocabularyLoading ? "Đang tải từ vựng của trang…" : ""}
      error={vocabularyError}
      label="Thử tải lại từ vựng"
      statusClass="story-reader-vocabulary-status"
      errorClass="story-reader-vocabulary-error"
      buttonClass="workspace-text-link"
      successTarget={() => narrationRef.current}
      onRetry={onRetryVocabulary}
    />

    {selectedVocabulary && <aside className="story-reader-vocabulary-detail" aria-label={`Nghĩa của ${selectedVocabulary.word}`}>
      <div className="story-reader-vocabulary-detail-heading">
        <div><span>TỪ VỰNG</span><h3>{selectedVocabulary.word}</h3></div>
        <button type="button" aria-label="Đóng chi tiết từ vựng" ref={closeButton} onClick={closeVocabulary}><X size={18} aria-hidden="true" /></button>
      </div>
      <p>{selectedVocabulary.meaning || "Chưa có giải nghĩa cho từ này."}</p>
      {selectedVocabulary.audioUrl && <ReaderActivityAudio
        key={JSON.stringify([selectedVocabulary.id, selectedVocabulary.audioUrl])}
        src={selectedVocabulary.audioUrl}
        label={`Nghe cách đọc ${selectedVocabulary.word}`}
        errorMessage="Không phát được âm thanh từ vựng."
      />}
    </aside>}
  </section>;
}
