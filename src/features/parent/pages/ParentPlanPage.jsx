import { ArrowRight, ArrowSquareOut, CheckCircle, CreditCard, Crown, Package, X } from "@phosphor-icons/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ErrorState, LoadingState } from "../../../components/feedback/States";
import { queryKeys } from "../../../lib/api/queryKeys";
import { moduleApiModes } from "../../../lib/api/featureApi";
import { useAuth } from "../../auth/useAuth";
import { publicService } from "../../public/services/publicService";
import { parentPaymentService } from "../services/parentPaymentService";
import { parentSubscriptionService } from "../services/parentSubscriptionService";
import { getCurrentParentPlan, isPlanDowngrade } from "../services/currentParentPlan";
import "../parent-plan.css";

export default function ParentPlanPage() {
  const { user } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState(null);
  const selectionTriggerRef = useRef(null);
  const toastDialogRef = useRef(null);
  const closeToastButtonRef = useRef(null);
  const plansQuery = useQuery({
    queryKey: queryKeys.publicPlanAvailability(),
    queryFn: ({ signal }) => publicService.getPlanAvailability({ signal }),
    staleTime: 300_000,
  });
  const subscriptionsQuery = useQuery({
    queryKey: ["parent-subscriptions", user.id, moduleApiModes.parentSubscription],
    queryFn: ({ signal }) => parentSubscriptionService.listForCurrentParent({ user, signal }),
    enabled: moduleApiModes.parentSubscription === "real",
    staleTime: 60_000,
  });
  const checkoutMutation = useMutation({
    mutationFn: (plan) => parentPaymentService.createCheckout({ plan, user }),
    onSuccess: ({ checkoutUrl }) => window.location.assign(checkoutUrl),
    retry: false,
  });

  const availability = plansQuery.data;
  const plans = availability?.plans || [];
  const { id: currentPlanId, name: currentPlanName } = getCurrentParentPlan(user);
  const subscriptions = subscriptionsQuery.data || [];
  const currentSubscription = [...subscriptions].sort((left, right) => {
    const statusRank = { active: 0, pending_payment: 1, expired: 2, cancelled: 3 };
    const rankDifference = (statusRank[left.status] ?? 4) - (statusRank[right.status] ?? 4);
    if (rankDifference) return rankDifference;
    return new Date(right.startDate || 0).getTime() - new Date(left.startDate || 0).getTime();
  })[0] || null;
  const currentPlan = plans.find((plan) => {
    const planIdentity = plan.backendId || plan.id;
    return (currentPlanId && String(planIdentity).toLowerCase() === String(currentPlanId).toLowerCase())
      || (currentPlanName && String(plan.name).trim().toLowerCase() === String(currentPlanName).trim().toLowerCase());
  }) || { name: currentPlanName };
  const canPayForSelectedPlan = Boolean(
    selectedPlan
      && availability?.source === "backend"
      && availability.checkoutEnabled === true
      && selectedPlan.backendId
      && Number(selectedPlan.price) > 0,
  );

  useEffect(() => {
    if (!selectedPlan) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeToastButtonRef.current?.focus();
    function closeOnEscape(event) {
      if (event.key === "Escape" && !checkoutMutation.isPending) {
        event.preventDefault();
        closePlanToast();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = [...(toastDialogRef.current?.querySelectorAll("button:not(:disabled), a[href], [tabindex]:not([tabindex=\"-1\"])") || [])];
      if (focusable.length < 2) return;
      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [selectedPlan, checkoutMutation.isPending]);

  function openPlanToast(plan, event) {
    selectionTriggerRef.current = event.currentTarget;
    checkoutMutation.reset();
    setSelectedPlan(plan);
  }

  function closePlanToast() {
    if (checkoutMutation.isPending) return;
    setSelectedPlan(null);
    checkoutMutation.reset();
    requestAnimationFrame(() => selectionTriggerRef.current?.focus());
  }

  return (
    <div className="parent-plan-page">
      <header className="plan-page-heading">
        <div>
          <p className="workspace-eyebrow">
            <Package size={15} aria-hidden="true" /> PHỤ HUYNH / GÓI VÀ HẠN MỨC
          </p>
          <h1>Gói sử dụng</h1>
        </div>
        <span className="plan-heading-icon" aria-hidden="true">
          <Package size={27} />
        </span>
      </header>

      <section
        className="plan-current-card plan-summary-primary plan-current-card-unavailable"
        aria-labelledby="plan-options-title"
      >
        <div className="plan-current-main">
          <div className="plan-current-kicker">LỰA CHỌN CHO GIA ĐÌNH</div>
          <h2 id="plan-options-title">Chọn gói phù hợp với nhịp đọc</h2>
          <p>
            {currentPlanName
              ? `Gia đình hiện đang dùng gói ${currentPlanName}. So sánh quyền lợi và hạn mức của các gói khác.`
              : "So sánh quyền lợi và hạn mức của từng gói dành cho gia đình."}
          </p>
        </div>
        <dl className="plan-current-meta">
          <div>
            <dt>Trạng thái đăng ký{currentPlanName ? " " : ""}{currentPlanName && <span className="plan-status-name">{currentPlanName}</span>}</dt>
            <dd>
              {currentSubscription
                ? subscriptionStatusLabel(currentSubscription.status)
                : currentPlanId || currentPlanName
                  ? "Đang sử dụng"
                  : moduleApiModes.parentSubscription !== "real"
                    ? "Chưa khả dụng"
                    : subscriptionsQuery.isPending
                      ? "Đang tải"
                      : subscriptionsQuery.isError
                        ? "Chưa tải được"
                        : "Chưa có đăng ký"}
            </dd>
            {moduleApiModes.parentSubscription !== "real" && !(currentPlanId || currentPlanName) && <small>API này chưa được bật vì Backend chưa xác nhận quyền truy cập theo Parent.</small>}
            {moduleApiModes.parentSubscription === "real" && subscriptionsQuery.isError && <small>{subscriptionsQuery.error.message}</small>}
            {!currentSubscription && (currentPlanId || currentPlanName) && (
              <small>Theo gói đang áp dụng trong hồ sơ phụ huynh.</small>
            )}
          </div>
          {currentSubscription && (
            <div>
              <dt>Thời hạn đăng ký</dt>
              <dd>{formatSubscriptionDate(currentSubscription.startDate)} – {formatSubscriptionDate(currentSubscription.endDate)}</dd>
              {currentSubscription.planName && <small>{currentSubscription.planName}</small>}
            </div>
          )}
        </dl>
        {plansQuery.isSuccess && (
          <span className="plan-options-count plan-options-intro-count">
            {plans.length} gói
          </span>
        )}
      </section>

      <section
        className="plan-options-section"
        id="plan-options"
        aria-labelledby="plan-options-title"
      >
        {plansQuery.isLoading ? (
          <LoadingState label="Đang tải danh sách gói" />
        ) : plansQuery.isError ? (
          <ErrorState
            title="Không thể tải danh sách gói"
            message={plansQuery.error.message}
            onRetry={() => plansQuery.refetch()}
          />
        ) : plans.length ? (
          <div className="plan-option-grid">
            {plans.map((plan) => (
              <PlanOptionCard
                key={plan.id}
                plan={plan}
                currentPlanId={currentPlanId}
                currentPlan={currentPlan}
                onSelectPlan={openPlanToast}
                canCheckout={
                  availability?.source === "backend"
                    ? availability.checkoutEnabled === true
                    : true
                }
              />
            ))}
          </div>
        ) : (
          <p className="plan-catalog-empty" role="status">
            Hiện chưa có gói nào được công bố.
          </p>
        )}
      </section>

      {selectedPlan && (
        <div
          className="parent-plan-payment-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closePlanToast();
          }}
        >
          <section className="parent-plan-payment-toast" ref={toastDialogRef} role="dialog" aria-modal="true" aria-labelledby="selected-plan-toast-title" aria-describedby="selected-plan-toast-description">
            <button className="parent-plan-payment-close" ref={closeToastButtonRef} type="button" aria-label="Đóng thông tin gói" onClick={closePlanToast} disabled={checkoutMutation.isPending}>
              <X size={20} aria-hidden="true" />
            </button>
            <span className="parent-plan-payment-icon" aria-hidden="true"><CreditCard size={25} /></span>
            <p className="workspace-eyebrow">GÓI ĐÃ CHỌN</p>
            <h2 id="selected-plan-toast-title">Gói {selectedPlan.name}</h2>
            <p className="parent-plan-payment-description" id="selected-plan-toast-description">{getPlanDescription(selectedPlan)}</p>
            <p className="parent-plan-payment-price">
              {formatPlanPrice(selectedPlan)}
              {getPlanPeriod(selectedPlan) && <small>{getPlanPeriod(selectedPlan)}</small>}
            </p>
            <ul className="parent-plan-payment-benefits">
              {(selectedPlan.highlights || selectedPlan.limits || []).slice(0, 5).map((item) => (
                <li key={item}><CheckCircle size={18} aria-hidden="true" />{item}</li>
              ))}
            </ul>
            {checkoutMutation.isError && <p className="parent-plan-payment-error" role="alert">{checkoutMutation.error.message || "Chưa thể tạo liên kết thanh toán. Vui lòng thử lại."}</p>}
            {!canPayForSelectedPlan && !checkoutMutation.isError && (
              <p className="parent-plan-payment-unavailable" role="status">
                {selectedPlan.price == null
                  ? "Giá gói chưa được cấu hình để thanh toán."
                  : Number(selectedPlan.price) <= 0
                    ? "Gói này không cần thanh toán."
                    : "Thanh toán PayOS chưa được bật trong cấu hình hiện tại."}
              </p>
            )}
            <button className="workspace-button parent-plan-payment-submit" type="button" disabled={!canPayForSelectedPlan || checkoutMutation.isPending} onClick={() => checkoutMutation.mutate(selectedPlan)}>
              {checkoutMutation.isPending ? "Đang tạo liên kết thanh toán…" : "Thanh toán"}
              {!checkoutMutation.isPending && <ArrowSquareOut size={18} aria-hidden="true" />}
            </button>
          </section>
        </div>
      )}
    </div>
  );
}

function subscriptionStatusLabel(status) {
  return {
    active: "Đang hoạt động",
    pending_payment: "Chờ thanh toán",
    expired: "Đã hết hạn",
    cancelled: "Đã hủy",
  }[status] || "Không xác định";
}

function formatSubscriptionDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(date);
}

function PlanOptionCard({ plan, currentPlanId, currentPlan, canCheckout, onSelectPlan }) {
  const planIdentity = plan.backendId || plan.id;
  const isCurrent = Boolean(
    (currentPlanId && planIdentity && String(planIdentity).toLowerCase() === String(currentPlanId).toLowerCase())
      || (currentPlan?.name && String(plan.name).trim().toLowerCase() === String(currentPlan.name).trim().toLowerCase()),
  );
  const isDowngrade = !isCurrent && isPlanDowngrade(plan, currentPlan);
  const isFeatured = String(plan.name || "").trim().toLowerCase() === "plus";
  const configuredHighlights = plan.highlights?.length
    ? plan.highlights
    : plan.limits || [];
  const highlights = configuredHighlights.filter(
    (item) => {
      const normalizedItem = item.trim().toLowerCase();
      const isPlaceholderFreeDuration =
        plan.price === 0 && normalizedItem === "thời hạn 9999 ngày";
      const isSevenDayTrial = normalizedItem === "dùng thử 7 ngày";
      return !isPlaceholderFreeDuration && !isSevenDayTrial;
    },
  );
  return (
    <article
      className={`plan-option-card plan-option-card-${plan.styleKey || plan.id} ${isFeatured ? "plan-option-card-plus" : ""} ${isCurrent ? "is-current" : ""}`}
    >
      <div className="plan-option-topline">
        <span>
          {plan.name === "Free" ? "BẮT ĐẦU CƠ BẢN" : "GÓI SKETCHTALE"}
        </span>
        {isFeatured && (
          <span className="plan-option-highlight-badge" title="Gói Plus">
            <Crown size={16} weight="fill" aria-hidden="true" />
          </span>
        )}
        {isCurrent && <span className="plan-current-label">ĐANG SỬ DỤNG</span>}
      </div>
      <div className="plan-option-name">
        <h3>{plan.name}</h3>
        {isCurrent && (
          <CheckCircle size={19} weight="fill" aria-label="Gói hiện tại" />
        )}
      </div>
      <p className="plan-option-audience">
        {getPlanDescription(plan)}
      </p>
      <p className="plan-option-price">
        {formatPlanPrice(plan)}
        {getPlanPeriod(plan) && <small>{getPlanPeriod(plan)}</small>}
      </p>
      <ul className="plan-option-limits">
        {highlights.slice(0, 6).map((item) => (
          <li key={item}>
            <CheckCircle size={16} aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>
      <div className={`plan-option-action ${isDowngrade ? "is-locked" : ""}`}>
        {isCurrent ? (
          <span className="plan-option-disabled">
            <CheckCircle size={16} aria-hidden="true" /> Gói hiện tại
          </span>
        ) : isDowngrade ? (
          <span className="plan-option-locked" aria-label={`Không thể đăng ký gói ${plan.name} thấp hơn gói hiện tại`}>Đã khóa</span>
        ) : canCheckout ? (
          <button
            className="workspace-button"
            type="button"
            onClick={(event) => onSelectPlan(plan, event)}
          >
            Chọn {plan.name} <ArrowRight size={16} aria-hidden="true" />
          </button>
        ) : (
          <span className="plan-option-footnote">Thanh toán chưa khả dụng</span>
        )}
      </div>
    </article>
  );
}

function getPlanDescription(plan) {
  const audience = plan.audience?.trim();
  if (
    audience &&
    audience !== "Quyền lợi theo cấu hình hiện tại của gói."
  ) {
    return audience;
  }
  if (plan.price === 0) {
    return "Bắt đầu miễn phí, cùng bé khám phá truyện.";
  }
  if (plan.profileLimit >= 5) {
    return "Nhiều hồ sơ và credit hơn để cả gia đình cùng khám phá.";
  }
  if (plan.accessFullStories && plan.canExportStory) {
    return "Đọc toàn bộ truyện và lưu lại những câu chuyện của bé.";
  }
  return "Thêm credit để bé đọc truyện và sáng tạo nhiều hơn.";
}

function formatPlanPrice(plan) {
  if (plan.price === null || plan.price === undefined)
    return "Giá đang cập nhật";
  if (plan.price === 0) return "Miễn phí";
  if (!plan.currency)
    return "Giá đang cập nhật";
  const amount =
    plan.price;
  const value = new Intl.NumberFormat("vi-VN", {
    maximumFractionDigits: 0,
  }).format(amount);
  return plan.currency === "VND" ? `${value} ₫` : `${value} ${plan.currency}`;
}

function getPlanPeriod(plan) {
  if (!plan.price) return "";
  if (Number.isInteger(plan.durationDays)) {
    return plan.durationDays === 30
      ? "/tháng"
      : `/${plan.durationDays} ngày`;
  }
  return plan.cycle === "month" ? "/tháng" : "";
}
