import { useRef, useState, useSyncExternalStore } from "react";
import { sentenceTiming } from "../utils/sentenceTiming";

export function CueRow({ clock, cue, selected, children }) {
  const active = useSyncExternalStore(
    clock.subscribe,
    () =>
      clock.read() >= cue.startMs &&
      clock.read() < cue.startMs + cue.durationMs,
  );
  return (
    <article
      className={
        "story-cue" +
        (selected ? " is-selected" : "") +
        (active ? " cue-now" : "")
      }
    >
      {children}
    </article>
  );
}

export default function SubtitleComposer({ page, durations, limit, onApply }) {
  const dialog = useRef();
  const [draft, setDraft] = useState(null);
  const track = page.audioTracks?.[0];
  const length = track?.durationMs || durations[track?.id] || 0;
  const cues = sentenceTiming(draft ?? "", length);
  const replacing = !!page.subtitles?.length;
  return (
    <>
      <button
        className="workspace-button workspace-button-quiet"
        type="button"
        onClick={() => {
          setDraft(page.text || "");
          dialog.current.showModal();
        }}
      >
        Chia câu từ lời kể
      </button>
      <dialog
        className="studio-compose"
        ref={dialog}
        aria-label="Chia câu từ lời kể"
        onClose={() => setDraft(null)}
      >
        <h3>Chia câu từ lời kể</h3>
        <p>
          Thời gian ước tính theo độ dài câu{length ? " và âm thanh" : ""}.
          Xuống dòng để tách thêm câu.
        </p>
        <textarea
          autoFocus
          aria-label="Toàn bộ lời kể"
          rows={5}
          value={draft ?? ""}
          onChange={(e) => setDraft(e.target.value)}
        />
        {cues.length > limit ? (
          <p role="alert">Tối đa {limit} đoạn phụ đề.</p>
        ) : (
          <ol>
            {cues.map((cue, i) => (
              <li key={i}>
                <b>{(cue.startMs / 1000).toFixed(2)} s</b> {cue.text}
              </li>
            ))}
          </ol>
        )}
        {replacing && (
          <p>
            Áp dụng sẽ thay toàn bộ phụ đề và thời gian đã chỉnh trên trang này.
          </p>
        )}
        <footer>
          <button
            className="workspace-button workspace-button-quiet"
            type="button"
            onClick={() => dialog.current.close()}
          >
            Hủy
          </button>
          <button
            type="button"
            className="workspace-button"
            disabled={!cues.length || cues.length > limit}
            onClick={() => {
              onApply(
                cues.map((c) => ({
                  ...c,
                  startMs: c.startMs + Number(track?.startMs || 0),
                })),
              );
              dialog.current.close();
            }}
          >
            {replacing ? "Thay phụ đề" : "Tạo phụ đề"}
          </button>
        </footer>
      </dialog>
    </>
  );
}
