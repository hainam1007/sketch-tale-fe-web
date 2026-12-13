import { useQuery } from "@tanstack/react-query";
import { Coins, Clock, MagicWand } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/useAuth";
import { apiRequest } from "../../../lib/api/httpClient";
import { moduleApiModes } from "../../../lib/api/featureApi";
import { childLearningService } from "../services/childLearningService";
import "../parent-management.css";

const number = (value) => value !== null && value !== undefined && Number.isFinite(Number(value))
  ? new Intl.NumberFormat("vi-VN").format(Number(value)) : "Chưa có dữ liệu";

export default function ParentUsageSummary({ child, preview = false }) {
  const { user } = useAuth();
  const profile = user?.parentProfile ?? user?.ParentProfile;
  const profileId = profile?.id ?? profile?.Id;
  const live = !preview && moduleApiModes.parentProfile === "real";
  const balance = useQuery({
    queryKey: ["parent-usage-balance", user.id, profileId],
    queryFn: ({ signal }) => apiRequest({ path: `/parent-profiles/${encodeURIComponent(profileId)}`, signal, forceReal: true }),
    enabled: live && !child && Boolean(profileId),
    staleTime: 30_000,
  });
  const usage = useQuery({
    queryKey: ["child-daily-usage-today", user.id, child?.id],
    queryFn: ({ signal }) => childLearningService.usageToday({ childId: child.id, signal }),
    enabled: live && Boolean(child?.id),
    staleTime: 30_000,
  });
  const account = balance.data ?? profile;
  return (
    <section className={`parent-usage-summary ${child ? "is-child" : "is-parent"}`} aria-label="Hạn mức sử dụng">
      {child && <div>
        <MagicWand className="usage-symbol" size={24} aria-hidden="true" />
        <span>Lượt tạo nhân vật còn lại</span>
        <strong>{usage.isFetching && !usage.data ? "Đang tải…" : usage.isError ? "Chưa tải được" : number(usage.data?.remainingCharacterLimit ?? child.remainingCharacterLimit)}</strong>
        {usage.isError && <button type="button" onClick={() => usage.refetch()}>Thử lại</button>}
      </div>}
      {child ? <div>
        <Clock className="usage-symbol" size={24} aria-hidden="true" />
        <span>Số phút còn lại</span>
        <strong>{usage.isFetching && !usage.data ? "Đang tải…" : usage.isError ? "Chưa tải được" : number(usage.data?.remainingTimeLimitMinutes ?? child.remainingTimeLimit)}</strong>
        {usage.isError && <button type="button" onClick={() => usage.refetch()}>Thử lại</button>}
      </div> : <div className="parent-balance-content">
        <Coins className="usage-symbol" size={28} weight="duotone" aria-hidden="true" />
        <span>Token còn lại của phụ huynh</span>
        <strong>{balance.isFetching && !balance.data ? "Đang tải…" : balance.isError ? "Chưa tải được" : number(account?.remainingMonthlyCredit ?? account?.RemainingMonthlyCredit)}</strong>
        <small>Dùng chung cho các bé trong gia đình</small>
        {balance.isError && <button type="button" onClick={() => balance.refetch()}>Thử lại</button>}
        <Link className="parent-balance-link" to="/parent/plan">Xem gói sử dụng →</Link>
      </div>}
    </section>
  );
}
