import { useEffect, useRef, useState } from "react";
import { SpeakerHigh } from "@phosphor-icons/react";
import { generateNarration } from "../services/narrationPreview";
import "./narration-preview.css";

function previewError(error) {
  if (error.status === 404) return "Giọng đọc tạm thời chưa khả dụng. Bạn có thể tải âm thanh lên.";
  if (error.status === 504) return "Tạo giọng đọc mất quá lâu. Hãy thử lại sau hoặc tải âm thanh lên.";
  if (error.status === 413) return "Phụ đề quá dài. Hãy rút ngắn nội dung rồi thử lại.";
  return error.message || "Không tạo được giọng đọc. Hãy thử lại.";
}

export default function NarrationPreview({ text, replacing, disabled, onApply, onListen, playing }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(null);
  const [duration, setDuration] = useState(0);
  const request = useRef(null);
  const player = useRef(null);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    const audio = player.current;
    return () => {
      audio?.pause();
      if (preview) URL.revokeObjectURL(preview.url);
    };
  }, [preview]);
  useEffect(() => { if (playing) player.current?.pause(); }, [playing]);

  function close() {
    request.current?.abort();
    request.current = null;
    setPending(false);
    setPreview(null);
    setError("");
    setDuration(0);
    setOpen(false);
  }

  async function generate() {
    if (request.current || !text.trim()) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError("");
    setPreview(null);
    setDuration(0);
    try {
      const file = await generateNarration(text, controller.signal);
      if (!controller.signal.aborted) setPreview({ file, url: URL.createObjectURL(file) });
    } catch (err) {
      if (!controller.signal.aborted) setError(previewError(err));
    } finally {
      if (request.current === controller) {
        request.current = null;
        setPending(false);
      }
    }
  }

  if (applying) return <p role="status">Đang lưu lời kể…</p>;
  if (!open) return <div className="narration-preview">
    <button type="button" className="workspace-button" disabled={disabled || !text.trim()} onClick={() => setOpen(true)}>
      <SpeakerHigh size={18} aria-hidden="true" /> Tạo giọng đọc
    </button>
    {!text.trim() && <small>Thêm phụ đề để tạo giọng đọc.</small>}
  </div>;

  return <section className="narration-preview is-open" aria-label="Tạo giọng đọc từ phụ đề">
    <strong>Giọng Hoài My · Tiếng Việt</strong>
    <p className="narration-preview-text">{text}</p>
    {pending && <span role="status">Đang tạo giọng đọc…</span>}
    {error && <span role="alert" className="editor-field-error">{error}</span>}
    {preview && <>
      <audio ref={player} controls preload="auto" src={preview.url} aria-label="Nghe thử lời kể"
        onPlay={onListen}
        onCanPlay={event => {
          const seconds = event.currentTarget.duration;
          if (Number.isFinite(seconds) && seconds > 0) setDuration(seconds);
          else setError("Không xác định được thời lượng. Hãy tạo lại.");
        }}
        onError={() => { setDuration(0); setError("Không phát được bản MP3. Hãy tạo lại."); }} />
      {replacing && <small>Áp dụng sẽ thay lời kể hiện tại của trang.</small>}
      <button type="button" className="workspace-button" disabled={disabled || !duration || !!error}
        onClick={async () => {
          player.current?.pause();
          setApplying(true);
          if (await onApply(preview.file, duration)) close();
          setApplying(false);
        }}>{replacing ? "Thay lời kể" : "Áp dụng vào trang"}</button>
    </>}
    <div className="narration-actions">
      {!pending && <button type="button" className="workspace-button workspace-button-quiet" disabled={disabled} onClick={generate}>{preview || error ? "Tạo lại" : "Tạo bản nghe thử"}</button>}
      <button type="button" className="workspace-button workspace-button-quiet" onClick={close}>Hủy</button>
    </div>
  </section>;
}
