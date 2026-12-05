import { useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CheckCircle, Clock, XCircle } from "@phosphor-icons/react";
import { useAuth } from "../../auth/useAuth";
import "../parent-plan.css";

export default function ParentPaymentReturnPage() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { status, user, refreshUser } = useAuth();
  const wasCancelled = pathname === "/payment/cancel";
  const returnParams = new URLSearchParams(search);
  const paymentReportedSuccessful = !wasCancelled
    && returnParams.get("code") === "00"
    && returnParams.get("status")?.toUpperCase() === "PAID"
    && returnParams.get("cancel") !== "true";
  const isParent = status === "authenticated" && user?.role === "parent";
  const workspacePath = isParent ? "/parent" : "/auth/login";
  const parentPlanPath = isParent ? "/parent/plan" : "/auth/login";
  const profileRefresh = useMutation({ mutationFn: refreshUser, retry: false });
  const refreshProfile = profileRefresh.mutate;

  useEffect(() => {
    if (wasCancelled || !isParent) return;
    refreshProfile();
    if (paymentReportedSuccessful) {
      navigate("/parent/plan", { replace: true });
    }
  }, [isParent, navigate, paymentReportedSuccessful, refreshProfile, wasCancelled]);

  return (
    <div className="payment-return-page container">
      <section className="payment-return-card" role="status">
        <span className={`payment-return-icon ${wasCancelled ? "is-cancelled" : paymentReportedSuccessful ? "is-success" : ""}`} aria-hidden="true">
          {wasCancelled
            ? <XCircle size={34} weight="duotone" />
            : paymentReportedSuccessful
              ? <CheckCircle size={34} weight="fill" />
              : <Clock size={34} weight="duotone" />}
        </span>
        <p className="workspace-eyebrow">SKETCHTALE · PAYOS</p>
        <h1>{wasCancelled
          ? "Bạn đã quay lại từ PayOS"
          : paymentReportedSuccessful
            ? "Thanh toán thành công"
            : "Đang chờ xác nhận giao dịch"}</h1>
        {!wasCancelled && (
          <>
            <p>{paymentReportedSuccessful
              ? "Đang chuyển bạn đến trang Gói sử dụng."
              : "PayOS đã chuyển bạn về SketchTale. Trang quay về chưa xác nhận giao dịch hoặc quyền lợi mới."}</p>
            <p className="payment-return-note">
              {profileRefresh.isPending
                ? "Đang tải lại hồ sơ để kiểm tra gói hiện tại…"
                : profileRefresh.isError
                  ? "Chưa tải được trạng thái gói. Hãy thử lại hoặc mở trang Gói sử dụng."
                  : paymentReportedSuccessful
                    ? "Đang chuyển đến trang Gói sử dụng…"
                    : "Mở trang Gói sử dụng để xem trạng thái mới nhất trước khi thanh toán lại."}
            </p>
            {profileRefresh.isSuccess && <p role="status">{paymentReportedSuccessful
              ? "Hồ sơ đã được tải lại. Đang chuyển đến trang Gói sử dụng…"
              : "Hồ sơ đã được tải lại từ Backend. Vui lòng kiểm tra trạng thái gói hiện tại."}</p>}
            {isParent && (
              <button className="workspace-button workspace-button-quiet" type="button" onClick={() => refreshProfile()} disabled={profileRefresh.isPending}>Kiểm tra lại quyền lợi</button>
            )}
          </>
        )}
        {wasCancelled && (
          <>
            <p>Trang quay về chưa thể xác nhận đơn đã được hủy trong hệ thống. Hãy kiểm tra trạng thái gói trước khi thử thanh toán lại.</p>
            <p className="payment-return-note">
              Trạng thái đơn có thể cập nhật chậm. Hãy kiểm tra gói hiện tại trước khi tạo giao dịch mới.
            </p>
          </>
        )}
        <div className="payment-return-actions">
          <Link className="workspace-button" to={workspacePath}>
            {isParent ? "Vào không gian" : "Đăng nhập để vào không gian"}
          </Link>
          <Link className="workspace-button workspace-button-quiet" to={parentPlanPath}>
            {isParent ? "Trạng thái gói" : "Đăng nhập để xem gói"}
          </Link>
        </div>
      </section>
    </div>
  );
}
