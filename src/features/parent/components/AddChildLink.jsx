import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useConfirmToast } from "../../../components/feedback/useConfirmToast";
import { moduleApiModes } from "../../../lib/api/featureApi";
import { useAuth } from "../../auth/useAuth";
import { publicService } from "../../public/services/publicService";
import { getCurrentParentPlan } from "../services/currentParentPlan";
import { parentProfileService } from "../services/parentProfileService";

export default function AddChildLink({ children, ...props }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const confirm = useConfirmToast();
  const checking = useRef(false);
  const [busy, setBusy] = useState(false);

  async function open(event) {
    event.preventDefault();
    if (checking.current) return;
    checking.current = true;
    setBusy(true);
    try {
      if (moduleApiModes.parentProfile === "real") {
        const [profiles, availability] = await Promise.all([
          parentProfileService.list({ user }),
          publicService.getPlanAvailability(),
        ]);
        const current = getCurrentParentPlan(user);
        const plan = availability.plans.find((item) => current.id
          ? String(item.backendId || item.id).toLowerCase() === String(current.id).toLowerCase()
          : current.name && item.name.trim().toLowerCase() === String(current.name).trim().toLowerCase());
        const profile = user?.parentProfile ?? user?.ParentProfile;
        const currentPlan = profile?.subscriptionPlan ?? profile?.SubscriptionPlan;
        const limit = currentPlan?.childProfileLimit ?? currentPlan?.ChildProfileLimit ?? plan?.profileLimit;
        if (!Number.isInteger(limit) || limit < 0) throw new Error("Chưa tải được hạn mức hồ sơ bé. Vui lòng thử lại.");
        if (profiles.length >= limit) {
          const upgrade = await confirm({
            title: "Đã đạt giới hạn hồ sơ bé",
            message: "Gia đình đã đạt giới hạn hồ sơ bé của gói hiện tại. Hãy nâng cấp gói để thêm bé.",
            confirmLabel: "Nâng cấp gói",
            cancelLabel: "Đóng",
          });
          if (upgrade) navigate("/parent/plan");
          return;
        }
      }
      navigate("/parent/children/new");
    } catch (error) {
      const retry = await confirm({ title: "Chưa thể kiểm tra hạn mức", message: error.message || "Vui lòng thử lại.", confirmLabel: "Thử lại", cancelLabel: "Đóng" });
      if (retry) {
        checking.current = false;
        return open(event);
      }
    } finally {
      checking.current = false;
      setBusy(false);
    }
  }

  return <Link {...props} to="/parent/children/new" onClick={open} aria-busy={busy}>{children}</Link>;
}
