import { useRouteError } from "react-router-dom";
import { isChunkLoadError } from "./chunkRecovery";

export default function RouteErrorPage() {
  const error = useRouteError();
  const chunkFailed = isChunkLoadError(error);
  return (
    <main id="main" style={{ maxWidth: 640, margin: "12vh auto", padding: 24 }}>
      <h1>{chunkFailed ? "Không thể tải trang" : "Trang gặp sự cố"}</h1>
      <p role="alert">
        {chunkFailed
          ? "Phiên bản ứng dụng có thể đã được cập nhật hoặc kết nối bị gián đoạn. Vui lòng kiểm tra kết nối và thử lại."
          : "Đã xảy ra lỗi khi mở trang. Vui lòng thử lại."}
      </p>
      <button type="button" onClick={() => window.location.reload()}>Tải lại trang</button>
      {" "}<a href="/">Về trang chủ</a>
    </main>
  );
}
