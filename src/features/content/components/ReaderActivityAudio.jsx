import { useLayoutEffect, useRef, useState } from "react";

export default function ReaderActivityAudio({ src, label, errorMessage, retryLabel, className }) {
  const audioRef = useRef(null);
  const [status, setStatus] = useState("idle");

  useLayoutEffect(() => {
    const audio = audioRef.current;
    audio.src = src;
    return () => {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    };
  }, [src]);

  function retry() {
    const audio = audioRef.current;
    setStatus("loading");
    audio.focus();
    audio.load();
    audio.play().catch(error => {
      if (error.name !== "AbortError" && audioRef.current === audio) setStatus("error");
    });
  }

  function waiting(event) {
    const audio = event.currentTarget;
    if (!audio.paused && audio.readyState < 3) setStatus("loading");
  }

  return <>
    <audio ref={audioRef} className={className} controls preload="none" aria-label={label}
      onPlay={waiting} onWaiting={waiting}
      onPlaying={() => setStatus("idle")}
      onPause={() => setStatus(current => current === "loading" ? "idle" : current)}
      onError={event => { if (event.currentTarget.error) setStatus("error"); }}
    />
    {status === "loading" && <p role="status">Đang tải âm thanh…</p>}
    {status === "error" && <p className="reader-activity-audio-error" role="alert">
      {errorMessage} <button className="workspace-text-link" type="button" aria-label={retryLabel} onClick={retry}>Thử phát lại</button>
    </p>}
  </>;
}
