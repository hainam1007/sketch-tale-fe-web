import { ArrowClockwise } from "@phosphor-icons/react";

export default function AdminRefreshButton({
  onClick,
  isRefreshing = false,
  disabled = false,
  className = "",
}) {
  const unavailable = disabled || isRefreshing;

  return (
    <button
      className={`workspace-button workspace-button-quiet admin-refresh-button ${className}`.trim()}
      type="button"
      onClick={onClick}
      disabled={unavailable}
      aria-label={isRefreshing ? "Đang làm mới dữ liệu" : "Làm mới dữ liệu"}
    >
      <ArrowClockwise
        size={17}
        aria-hidden="true"
        className={isRefreshing ? "admin-refresh-icon-spinning" : undefined}
      />
      {isRefreshing ? "Đang làm mới…" : "Làm mới"}
    </button>
  );
}
