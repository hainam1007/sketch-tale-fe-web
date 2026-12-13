import { ApiError } from "../../../lib/api/errors";
import { apiRequest } from "../../../lib/api/httpClient";
import { moduleApiModes } from "../../../lib/api/featureApi";
import { getCurrentParentPlan, hasProPlan, isPlanDowngrade } from "./currentParentPlan";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function requiredCheckoutMode() {
  if (import.meta.env.VITE_API_MODE !== "real" || moduleApiModes.parentPayment !== "real") {
    throw new ApiError({
      status: 503,
      code: "PARENT_PAYMENT_API_DISABLED",
      message: "Thanh toán trực tuyến hiện chưa khả dụng. Vui lòng quay lại sau.",
    });
  }
}

function checkoutUrlFrom(response) {
  const rawUrl = response?.checkoutUrl ?? response?.CheckoutUrl;
  if (typeof rawUrl !== "string") {
    throw new ApiError({
      status: 502,
      code: "PAYMENT_CHECKOUT_URL_MISSING",
      message: "Chưa thể mở trang thanh toán. Vui lòng thử lại.",
    });
  }

  let checkoutUrl;
  try {
    checkoutUrl = new URL(rawUrl);
  } catch {
    throw new ApiError({
      status: 502,
      code: "PAYMENT_CHECKOUT_URL_INVALID",
      message: "Chưa thể mở trang thanh toán. Vui lòng thử lại.",
    });
  }

  if (checkoutUrl.protocol !== "https:" || checkoutUrl.hostname !== "pay.payos.vn") {
    throw new ApiError({
      status: 502,
      code: "PAYMENT_CHECKOUT_HOST_INVALID",
      message: "Chưa xác minh được liên kết thanh toán. Vui lòng thử tạo lại liên kết.",
    });
  }

  return checkoutUrl.toString();
}

export const parentPaymentService = {
  async createCheckout({ plan, user, signal } = {}) {
    requiredCheckoutMode();

    const subscriptionPlanId = plan?.backendId;
    if (typeof subscriptionPlanId !== "string" || !uuidPattern.test(subscriptionPlanId)) {
      throw new ApiError({
        status: 400,
        code: "PAYMENT_PLAN_ID_INVALID",
        message: "Chưa xác định được gói cần thanh toán. Hãy tải lại danh sách và chọn gói một lần nữa.",
      });
    }
    if (!Number.isFinite(plan.price) || plan.price <= 0) {
      throw new ApiError({
        status: 400,
        code: "PAYMENT_PLAN_NOT_PAYABLE",
        message: "Gói này chưa có mức giá thanh toán hợp lệ.",
      });
    }

    const profileResponse = await apiRequest({ path: "/auth/profile", signal, forceReal: true });
    const parentProfile = profileResponse?.user ?? profileResponse;
    if (hasProPlan(parentProfile)) {
      throw new ApiError({
        status: 409,
        code: "PARENT_PRO_ALREADY_ACTIVE",
        message: "Gia đình đã đăng ký Pro nên không thể đăng ký gói khác.",
      });
    }
    const currentPlan = getCurrentParentPlan(parentProfile);
    if (isPlanDowngrade(plan, currentPlan)) {
      throw new ApiError({
        status: 409,
        code: "PARENT_PLAN_DOWNGRADE_NOT_ALLOWED",
        message: `Gia đình đang dùng gói ${currentPlan.name} nên không thể đăng ký gói thấp hơn là ${plan.name}.`,
      });
    }

    const buyerName = user?.fullName ?? user?.displayName ?? user?.name;
    const buyerEmail = user?.email;
    const response = await apiRequest({
      path: "/payments/create-checkout",
      method: "POST",
      body: {
        subscriptionPlanId,
        ...(typeof buyerName === "string" && buyerName.trim() && buyerName !== buyerEmail
          ? { buyerName: buyerName.trim() }
          : {}),
        ...(typeof buyerEmail === "string" && buyerEmail.trim()
          ? { buyerEmail: buyerEmail.trim() }
          : {}),
        description: `Dang ky goi ${plan.name}`.slice(0, 25),
      },
      signal,
      forceReal: true,
    });

    return { checkoutUrl: checkoutUrlFrom(response) };
  },
};
