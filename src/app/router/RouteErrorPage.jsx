import { useEffect, useState } from "react";
import { useRouteError } from "react-router-dom";
import { isChunkLoadError } from "./chunkRecovery";

export default function RouteErrorPage() {
  const error = useRouteError();
  const chunkFailed = isChunkLoadError(error);
  const [offlineLibrary] = useState(() =>
    chunkFailed && !navigator.onLine && /^\/parent\/library(?:\/[^/]+\/read)?\/?$/.test(window.location.pathname),
  );
  useEffect(() => {
    if (!offlineLibrary) return;
    // A rejected lazy import stays rejected until the document is reloaded.
    const reload = () => window.location.reload();
    if (navigator.onLine) {
      // The connection returned between the first render and this effect.
      const frame = requestAnimationFrame(reload);
      return () => cancelAnimationFrame(frame);
    }
    window.addEventListener("online", reload, { once: true });
    return () => window.removeEventListener("online", reload);
  }, [offlineLibrary]);
  return (
    <main id="main" style={{ maxWidth: 640, margin: "12vh auto", padding: 24 }}>
      <h1>{chunkFailed ? "Không thể tải trang" : "Trang gặp sự cố"}</h1>
      <p role="alert">
        {offlineLibrary
          ? "Mất kết nối mạng. Trang sẽ tự tải lại khi có mạng."
          : chunkFailed
          ? "Phiên bản ứng dụng có thể đã được cập nhật hoặc kết nối bị gián đoạn. Vui lòng kiểm tra kết nối và thử lại."
          : "Đã xảy ra lỗi khi mở trang. Vui lòng thử lại."}
      </p>
      <button type="button" onClick={() => window.location.reload()}>Tải lại trang</button>
      {" "}<a href="/">Về trang chủ</a>
    </main>
  );
}
