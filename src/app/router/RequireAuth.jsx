import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../features/auth/useAuth";
import { ErrorState, LoadingState } from "../../components/feedback/States";

export default function RequireAuth() {
  const { status, user, retryRestore } = useAuth();
  const location = useLocation();

  if (status === "loading") return <LoadingState label="Đang khôi phục phiên làm việc" fullPage />;
  if (status === "error") return <ErrorState title="Không thể khôi phục phiên" message="Máy chủ đang tạm thời không phản hồi. Hãy thử lại." onRetry={retryRestore} />;
  if (!user) {
    const state = { from: location.pathname };
    // Only a fresh story link can resume after login, never a previous session's entry.
    if (!location.state?.libraryOwner && !window.history.state?.sketchTaleLibraryOwner) {
      const reader = location.pathname.match(/^\/parent\/library\/([^/]+)\/read\/?$/);
      if (reader) state.readerId = reader[1];
      else if (location.pathname === "/parent/library") {
        state.previewId = new URLSearchParams(location.search).get("story");
      }
    }
    return <Navigate to="/auth/login" replace state={state} />;
  }
  return <Outlet />;
}
