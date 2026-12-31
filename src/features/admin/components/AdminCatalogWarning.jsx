export default function AdminCatalogWarning({
  warning, retry, retryLabel = "Làm mới danh sách", reading, acceptCurrent,
}) {
  if (!warning) return null;
  return (
    <div className="admin-refresh-note admin-catalog-warning" role="alert">
      {warning}{" "}
      {retry && <button type="button" onClick={retry} disabled={reading}>{retryLabel}</button>}
      {acceptCurrent && (
        <div>
          Dữ liệu vẫn khác. Nếu đã kiểm tra, bạn có thể tiếp tục mà không gửi lại yêu cầu.{" "}
          <button type="button" onClick={acceptCurrent}>Dùng danh sách hiện tại</button>
        </div>
      )}
    </div>
  );
}
