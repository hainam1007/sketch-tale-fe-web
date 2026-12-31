import { useEffect, useRef, useState } from "react";
import { Check, ShieldCheck, WarningCircle, X } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { EmptyState, ErrorState, LoadingState } from "../../../components/feedback/States";
import StatusBadge from "../../../components/ui/StatusBadge";
import { queryKeys } from "../../../lib/api/queryKeys";
import { createParentSessionGuard } from "../services/parentSession";
import { parentApprovalService } from "../services/parentApprovalService";

const statusLabels = { pending: "Chờ duyệt", approved: "Đã duyệt", rejected: "Đã từ chối" };
export default function ParentApprovalsLive({ child, userId }) {
  return <ApprovalInbox key={`${userId}:${child.id}`} child={child} userId={userId} />;
}

function ApprovalInbox({ child, userId }) {
  const queryClient = useQueryClient();
  const reviewRequest = useRef(null);
  const [checkSession] = useState(createParentSessionGuard);
  const [acceptedIds, setAcceptedIds] = useState([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const status = "pending";
  const selectedId = searchParams.get("approvalId");
  const query = useQuery({
    queryKey: [...queryKeys.childApprovals(userId, child.id, { status }), "real"],
    queryFn: ({ signal }) => parentApprovalService.list({ childId: child.id, status, signal }),
  });
  const mutation = useMutation({
    retry: false,
    mutationFn: async ({ characterId, nextStatus, reviewed, signal }) => {
      checkSession();
      const latest = await parentApprovalService.get({ characterId, childId: child.id, signal });
      signal.throwIfAborted();
      checkSession();
      const changed = ["characterName", "characterImageUrl", "originalDrawingImageUrl", "characterTypeName"]
        .some(field => latest[field] !== reviewed[field]);
      const pending = normalizeStatus(latest.parentApprovalStatus) === "pending";
      if (!pending || changed) {
        if (!pending) {
          void queryClient.invalidateQueries({ queryKey: ["child-approvals", userId, child.id] });
          void queryClient.invalidateQueries({ queryKey: ["parent-child-characters", userId, child.id] });
        }
        queryClient.setQueryData([...queryKeys.childApproval(userId, child.id, characterId), "real"], latest);
        throw new Error("Nhân vật đã thay đổi. Hãy xem lại thông tin trước khi quyết định.");
      }
      return parentApprovalService.updateStatus({ characterId, status: nextStatus });
    },
    onSuccess: async (_, { characterId }) => {
      setAcceptedIds((ids) => [...ids, characterId]);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["child-approvals", userId, child.id] }),
        queryClient.invalidateQueries({ queryKey: ["child-approval", userId, child.id, characterId] }),
        queryClient.invalidateQueries({ queryKey: ["parent-child-characters", userId, child.id] }),
      ]);
    },
    onSettled: () => { reviewRequest.current = null; },
    onError: (error) => {
      if (error.code === "SESSION_CHANGED") return;
      try { checkSession(); } catch { return; }
      if ([400, 409].includes(error?.status)) {
        void queryClient.invalidateQueries({ queryKey: ["child-approvals", userId, child.id] });
      }
    },
  });
  const items = query.data?.items ?? [];
  const selected = selectedId === null ? items[0] : items.find(item => item.id.toLowerCase() === selectedId.toLowerCase());
  const activeId = selected?.id;
  useEffect(() => () => reviewRequest.current?.abort(), [activeId]);
  const detail = useQuery({
    queryKey: [...queryKeys.childApproval(userId, child.id, selected?.id || ""), "real"],
    queryFn: ({ signal }) => parentApprovalService.get({ characterId: selected.id, childId: child.id, signal }),
    enabled: Boolean(selected?.id),
    refetchOnMount: "always",
  });
  const selectedDetail = detail.data || selected;
  const total = query.data?.total ?? 0;

  useEffect(() => {
    if (selected && selected.id !== selectedId) {
      const next = new URLSearchParams(searchParams);
      next.set("approvalId", selected.id);
      setSearchParams(next, { replace: true });
    }
  }, [selected, selectedId, searchParams, setSearchParams]);

  if (query.isPending) return <LoadingState label="Đang tải yêu cầu phê duyệt" />;
  if (query.isError) return <ErrorState title="Chưa tải được yêu cầu phê duyệt" message={query.error.message} onRetry={() => query.refetch()} />;

  function selectApproval(id) {
    mutation.reset();
    const next = new URLSearchParams(searchParams);
    next.set("approvalId", id);
    setSearchParams(next);
  }

  const childName = child.nickName || child.displayName || "bé";
  return (
    <div className="parent-approval-page">
      <header className="parent-feature-heading">
        <div>
          <p className="workspace-eyebrow">PHỤ HUYNH / PHÊ DUYỆT / {childName.toUpperCase()}</p>
          <h2>Duyệt nhân vật của bé</h2>
        </div>
        <span className="parent-feature-icon"><ShieldCheck size={27} aria-hidden="true" /></span>
      </header>
      <div className="approval-filter-row">
        <span>Yêu cầu đang chờ duyệt</span>
        <span className="approval-count">{total} yêu cầu</span>
      </div>
      {mutation.isError && <p className="approval-live-error" role="alert"><WarningCircle size={17} aria-hidden="true" /> {mutation.error.message}</p>}

      {items.length > 0 && !selected && <p role="status">Yêu cầu đã chọn không còn trong danh sách. Hãy chọn nhân vật cần xem.</p>}
      {items.length ? (
        <div className="approval-layout">
          <div className="approval-list" aria-label="Danh sách yêu cầu phê duyệt">
            {items.map((item) => {
              const itemStatus = normalizeStatus(item.parentApprovalStatus);
              const thumbnail = item.characterImageUrl || item.originalDrawingImageUrl;
              return (
                <button className={"approval-list-item " + (selected?.id === item.id ? "active" : "")} type="button" key={item.id} disabled={mutation.isPending} onClick={() => selectApproval(item.id)}>
                  {thumbnail ? <img src={thumbnail} alt="" width="52" height="52" /> : <span className="approval-list-placeholder" aria-hidden="true">{item.characterName?.slice(0, 1) || "?"}</span>}
                  <span><strong>{item.characterName || "Nhân vật chưa đặt tên"}</strong><small>{item.childNickName || childName}{item.characterTypeName && ` · Loại: ${item.characterTypeName}`}</small></span>
                  <StatusBadge value={statusLabels[itemStatus] || "Chưa rõ"} tone={itemStatus === "approved" ? "success" : itemStatus === "rejected" ? "danger" : "gold"} />
                </button>
              );
            })}
          </div>
          {selected && (
            <ApprovalDetail
              key={`${selected.id}:${selectedDetail.characterImageUrl || ""}`}
              item={selectedDetail}
              busy={mutation.isPending || mutation.error?.code === "SESSION_CHANGED" || query.isFetching || detail.isFetching || detail.isError || !detail.data || acceptedIds.includes(selected.id)}
              onDecision={(nextStatus) => {
                if (reviewRequest.current || acceptedIds.includes(selected.id) || detail.isError || !detail.data) return;
                reviewRequest.current = new AbortController();
                mutation.mutate({ characterId: selected.id, nextStatus, reviewed: detail.data, signal: reviewRequest.current.signal });
              }}
            />
          )}
        </div>
      ) : (
        <EmptyState icon={ShieldCheck} title={status === "pending" ? "Không có yêu cầu chờ duyệt" : "Chưa có lịch sử ở trạng thái này"} message={"Hồ sơ " + childName + " không có yêu cầu nào trong nhóm này."} />
      )}
      {detail.isError && <ErrorState title="Không thể tải chi tiết nhân vật" message={detail.error.message} onRetry={() => detail.refetch()} />}
      {detail.isFetching && <LoadingState label="Đang tải chi tiết nhân vật" />}
    </div>
  );
}

function ApprovalDetail({ item, busy, onDecision }) {
  const [imageState, setImageState] = useState(item.characterImageUrl ? "loading" : "missing");
  const [imageAttempt, setImageAttempt] = useState(0);
  const itemStatus = normalizeStatus(item.parentApprovalStatus);
  const isPending = itemStatus === "pending";
  const date = formatDate(item.createdAt);

  return (
    <article className="approval-detail-card">
      <div className="approval-detail-heading">
        <div><span className="workspace-eyebrow">NHÂN VẬT CỦA BÉ</span><h3>{item.characterName || "Nhân vật chưa đặt tên"}</h3><p>{item.childNickName} · {item.characterTypeName && `Loại nhân vật: ${item.characterTypeName} · `}Gửi {date}</p></div>
        <StatusBadge value={statusLabels[itemStatus] || "Chưa rõ"} tone={itemStatus === "approved" ? "success" : itemStatus === "rejected" ? "danger" : "gold"} />
      </div>
      <div className="approval-image-compare" style={{ gridTemplateColumns: item.originalDrawingImageUrl ? undefined : "1fr" }}>
        {item.originalDrawingImageUrl && <figure><img src={item.originalDrawingImageUrl} alt={"Tranh gốc của " + item.characterName} /><figcaption>Tranh bé gửi</figcaption></figure>}
        {item.originalDrawingImageUrl && <span aria-hidden="true">→</span>}
        <figure>
          {item.characterImageUrl ? (
            <img key={imageAttempt} src={item.characterImageUrl} alt={"Nhân vật " + item.characterName} onLoad={() => setImageState("ready")} onError={() => setImageState("failed")} />
          ) : (
            <div className="approval-image-placeholder" aria-hidden="true">Chưa có ảnh nhân vật</div>
          )}
          <figcaption>Nhân vật dùng trong truyện</figcaption>
        </figure>
      </div>
      {isPending && imageState !== "ready" && (
        <p className="approval-image-warning" role="status">
          {imageState === "failed" ? "Không tải được ảnh nhân vật; hãy thử lại trước khi quyết định." : imageState === "missing" ? "Nhân vật chưa có ảnh để xem trước; chưa thể đưa ra quyết định." : "Đang tải ảnh để phụ huynh xem trước khi quyết định."}
          {imageState === "failed" && <button type="button" className="approval-image-retry" onClick={() => { setImageState("loading"); setImageAttempt((attempt) => attempt + 1); }}>Tải lại ảnh</button>}
        </p>
      )}
      {isPending && (
        <div className="approval-actions">
          <button className="workspace-button workspace-button-quiet" type="button" disabled={busy || imageState !== "ready"} onClick={() => onDecision("rejected")}><X size={17} aria-hidden="true" /> Từ chối yêu cầu</button>
          <button className="workspace-button" type="button" disabled={busy || imageState !== "ready"} onClick={() => onDecision("approved")}><Check size={17} aria-hidden="true" /> Duyệt nhân vật</button>
        </div>
      )}
      {itemStatus === "approved" && <p className="workspace-inline-success" role="status"><Check size={17} aria-hidden="true" /> Nhân vật đã được duyệt và có thể dùng trong kho của bé.</p>}
      {itemStatus === "rejected" && <p className="approval-rejected-note" role="status"><X size={17} aria-hidden="true" /> Yêu cầu này đã bị từ chối.</p>}
    </article>
  );
}

function normalizeStatus(value) {
  if (typeof value === "number") return ["preview", "pending", "approved", "rejected", "hidden"][value] || "unknown";
  const normalized = String(value ?? "").replace(/[_\s-]/g, "").toLowerCase();
  return normalized === "notrequired" ? "not_required" : normalized || "unknown";
}

function formatDate(value) {
  if (!value) return "không rõ ngày";
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "không rõ ngày" : new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(date);
}
