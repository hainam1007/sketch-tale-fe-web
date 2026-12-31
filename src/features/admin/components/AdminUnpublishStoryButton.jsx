import { useEffect, useId, useRef, useState } from "react";
import {
  useIsMutating,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useAuth } from "../../auth/useAuth";
import { ROLES } from "../../../lib/permissions/roles";
import { createSessionGuard } from "../../../lib/api/sessionGuard";
import {
  isActiveStory,
  unpublishKey,
  unpublishStory,
} from "../services/storyUnpublish";
import "./admin-unpublish.css";

function pending(key) {
  try {
    return !!sessionStorage.getItem(key);
  } catch {
    return false;
  }
}

export default function AdminUnpublishStoryButton({
  story,
  report,
  disabled,
  onResult,
}) {
  const { user } = useAuth();
  if (
    user.role !== ROLES.ADMIN ||
    typeof story?.id !== "string" ||
    !story.id.trim() ||
    typeof story.title !== "string" ||
    !story.title.trim()
  )
    return null;
  const id = unpublishKey(user.id, story.id);
  if (!isActiveStory(story.status) && !pending(id)) return null;
  return (
    <Action
      key={id}
      storageKey={id}
      userId={user.id}
      story={story}
      report={report}
      disabled={disabled}
      onResult={onResult}
    />
  );
}

function Action({ storageKey, userId, story, report, disabled, onResult }) {
  const client = useQueryClient();
  const dialog = useRef(null);
  const controller = useRef(null);
  const heading = useId();
  const [guard] = useState(() => createSessionGuard());
  const [snapshot, setSnapshot] = useState(null);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const mutationKey = ["admin-unpublish", userId, story.id.toLowerCase()];
  const busy = useIsMutating({ mutationKey }) > 0;
  const verifyOnly = pending(storageKey);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!snapshot) return;
    dialog.current.showModal();
    dialog.current.querySelector("button").focus();
  }, [snapshot]);

  const mutation = useMutation({
    mutationKey,
    retry: false,
    networkMode: "always",
    mutationFn: unpublishStory,
    onSuccess: (text, variables) => {
      if (!variables.signal.aborted) {
        setDone(true);
        onResult(story.title + " · " + text);
      }
      for (const key of [
        ["stories", userId],
        ["admin-reader-story", userId, story.id],
        ["admin-overview", userId],
        ["admin-audit", userId],
        ["backend-content-report-enrichment", userId],
      ]) {
        void client.invalidateQueries({ queryKey: key });
      }
    },
    onError: (error) => {
      setMessage(
        pending(storageKey)
          ? "Chưa xác nhận kết quả. Kiểm tra lại chỉ đọc trạng thái truyện."
          : error.message || "Không thể gỡ xuất bản.",
      );
    },
    onSettled: () => {
      controller.current = null;
    },
  });

  function run(reviewed) {
    if (controller.current || busy || disabled) return;
    setMessage("");
    controller.current = new AbortController();
    mutation.mutate({
      story,
      ...reviewed,
      userId,
      guard,
      signal: controller.current.signal,
      verifyOnly: !reviewed,
    });
  }
  if (done) return null;
  return (
    <div className="admin-unpublish">
      <button
        type="button"
        className="workspace-button workspace-button-danger"
        disabled={disabled || busy || mutation.isPending}
        onClick={() =>
          verifyOnly ? run(null) : setSnapshot({ story, report })
        }
      >
        {busy ? "Đang kiểm tra…" : verifyOnly ? "Kiểm tra lại" : "Gỡ xuất bản"}
        <span className="sr-only"> {story.title}</span>
      </button>
      {(message || (verifyOnly && !busy)) && (
        <p role="alert">{message || "Lần gỡ trước chưa được xác nhận."}</p>
      )}
      {snapshot && (
        <dialog
          ref={dialog}
          aria-labelledby={heading}
          onClose={() => setSnapshot(null)}
        >
          <h2 id={heading}>Gỡ xuất bản truyện?</h2>
          <strong>{snapshot.story.title}</strong>
          {snapshot.story.pageNumber != null && (
            <p>
              Báo cáo liên quan đến trang {snapshot.story.pageNumber}. Thao tác
              này áp dụng cho cả truyện.
            </p>
          )}
          <p>
            Toàn bộ truyện sẽ trở về bản nháp, gồm các trang, nhân vật và câu
            hỏi đã phát hành. Truyện sẽ rời thư viện chung.
          </p>
          {report && <p>Trạng thái báo cáo vẫn giữ nguyên.</p>}
          <footer>
            <button
              type="button"
              className="workspace-button workspace-button-quiet"
              onClick={() => dialog.current.close()}
            >
              Hủy
            </button>
            <button
              type="button"
              className="workspace-button workspace-button-danger"
              disabled={busy || disabled}
              onClick={() => {
                dialog.current.close();
                run(snapshot);
              }}
            >
              Xác nhận gỡ
            </button>
          </footer>
        </dialog>
      )}
    </div>
  );
}
