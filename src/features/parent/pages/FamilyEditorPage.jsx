import {
  memo,
  useLayoutEffect,
  useMemo,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Link, useBlocker, useParams } from "react-router-dom";
import { useConfirmToast } from "../../../components/feedback/useConfirmToast";
import { onlineManager, skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../auth/useAuth";
import { moduleApiModes } from "../../../lib/api/featureApi";
import { ErrorState, LoadingState } from "../../../components/feedback/States";
import { markOpenDraft } from "../services/familyDraftLock";
import { createParentSessionGuard } from "../services/parentSession";
import {
  newRow,
  sections,
  checkGraph,
  deletionBlock,
  draftOperation,
  loadDraft,
  records,
  renderDraft,
  reorder,
  saveDraft,
  sameDraftId,
  verified,
} from "../services/familyEditor";
import FamilyDraftFields from "../components/FamilyDraftFields";
import ParentReaderStage from "../components/ParentReaderStage";
import "../parent-library.css";
import "../parent-library-redesign.css";
import "./family-editor.css";

export default function FamilyEditorPage() {
  const { user } = useAuth();
  const { storyId } = useParams();
  const live = moduleApiModes.parentCatalog === "real";
  const scope = ["family-draft", user.id, storyId];
  const query = useQuery({
    queryKey: scope,
    enabled: live,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: ({ signal }) => loadDraft(user.id, storyId, signal),
  });
  return (
    <div className="parent-page family-editor">
      <Link className="parent-text-link" to="/parent/library?shelf=family">
        ← Truyện gia đình
      </Link>
      {!live ? (
        <p>Chưa bật thư viện gia đình.</p>
      ) : query.isPending ? (
        <LoadingState label="Đang kiểm tra bản nháp…" />
      ) : query.isError ? (
        <ErrorState
          message={query.error.message}
          onRetry={() => query.refetch()}
        />
      ) : (
        <Studio key={JSON.stringify(scope)} scope={scope} data={query.data} />
      )}
    </div>
  );
}

function label(row, data) {
  return (
    row.roleName ||
    row.questionText ||
    row.wordVi ||
    row.choiceText ||
    data.role.find((role) => role.id === row.storyRoleCustomId)?.roleName ||
    "Trang " + row.pageNumber
  );
}

function audioWarning(before, after) {
  const pairs = [
    ["rawText", "audioNarrationUrl"],
    ["choicePromptText", "choicePromptAudioUrl"],
    ["questionText", "questionAudioUrl"],
    ["choiceText", "choiceAudioUrl"],
    ["wordVi", "audioUrlVi"],
    ["wordEn", "audioUrlEn"],
  ];
  return pairs.some(
    ([text, audio]) =>
      after?.[text] &&
      before?.[text] !== after[text] &&
      (!after[audio] || before?.[audio] === after[audio]),
  );
}

function buildPreview(data, editingPage, editedSlot) {
  if (!editingPage) return null;
  try {
    const slot = editedSlot
      ? data.slot.map((s) => (s.id === editedSlot.id ? editedSlot : s))
      : data.slot;
    return renderDraft({ ...data, slot }, editingPage);
  } catch {
    return null;
  }
}

const DraftPreview = memo(function DraftPreview({ data, page, slot }) {
  const preview = buildPreview(data, page, slot);
  if (!preview)
    return (
      <p>
        {page
          ? "Kiểm tra lại nội dung trước khi xem thử."
          : "Thêm trang để bắt đầu."}
      </p>
    );
  return (
    <div className="parent-reader-shell">
      <ParentReaderStage story={preview} page={preview.pages[0]} />
    </div>
  );
});

const createIdKey = (key, attempt) => ["family-create-id", key, attempt];
const mismatchedCreate = "Phản hồi tạo mới không khớp với yêu cầu. Hãy kiểm tra danh sách trước khi tạo lại.";
const reusedCreateId = "Mã trả về đã tồn tại trước khi tạo. Hãy kiểm tra danh sách trước khi tạo lại.";
const missingCreateId = "Chưa có mã mục vừa tạo. Hãy kiểm tra lại và tránh tạo lại cùng nội dung.";

function createIssue(op) {
  if (op.responseMismatch) return mismatchedCreate;
  if (op.reusedId) return reusedCreateId;
  return missingCreateId;
}

function Studio({ scope, data }) {
  const online = useSyncExternalStore(onlineManager.subscribe, () =>
    onlineManager.isOnline(),
  );
  const client = useQueryClient();
  const [, userId, storyId] = scope;
  const key = JSON.stringify(scope);
  const [guard] = useState(() => createParentSessionGuard());
  const [saved] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(key));
    } catch {
      return null;
    }
  });
  const [pageId, setPageId] = useState(() =>
    data.page.find(item => sameDraftId(item.id, saved?.pageId))?.id ||
    saved?.pageId || data.page[0]?.id || "",
  );
  const [kind, setKind] = useState(saved?.kind || "story");
  const [selected, setSelected] = useState(saved?.id || "");
  const [history, setHistory] = useState({
    past: [],
    value: saved?.row,
    future: [],
  });
  // File objects cannot survive a reload. Null marks a replacement still awaiting selection.
  const [files, setFiles] = useState(() => {
    if (saved?.pending || !Array.isArray(saved?.fileFields)) return {};
    return Object.fromEntries(saved.fileFields.map(name => [name, null]));
  });
  const missingFiles = Object.values(files).includes(null);
  const [version, setVersion] = useState(0);
  const [draftWriteFailed, setDraftWriteFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(saved?.pending);
  // Only the ID is held in memory if a late response cannot update sessionStorage.
  const idKey = createIdKey(key, pending?.attempt);
  const { data: lateId } = useQuery({ queryKey: idKey, queryFn: skipToken });
  const storageFailed = draftWriteFailed || Boolean(lateId);
  const [message, setMessage] = useState(
    saved?.pending
      ? "Chưa xác nhận lưu. Chọn Kiểm tra lại để đọc kết quả mà không gửi lại."
      : saved ? "Đã mở lại bản nháp của tab này." : "",
  );
  const discarding = useRef(false);
  const lock = useRef(false);
  const active = useRef(true);
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const page = data.page.find((p) => p.id === pageId);
  const list = records(data, kind, pageId);
  const original =
    selected === "new"
      ? null
      : list.find((item) => sameDraftId(item.id, selected)) || list[0];
  const row = history.value || original;
  const dirty = Boolean(history.value || Object.keys(files).length);
  const baseline = useMemo(() => JSON.stringify(data), [data]);
  const [writeConflict, setWriteConflict] = useState(false);
  const conflict = writeConflict || Boolean(
    saved && version === 0 && saved.baseline !== baseline && !pending,
  );
  const blocked = busy || Boolean(pending) || conflict;
  const hasDraft = dirty || Boolean(pending);
  useEffect(() => {
    if (hasDraft) return markOpenDraft(userId, storyId);
  }, [hasDraft, userId, storyId]);
  const confirm = useConfirmToast();
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    (dirty || busy || Boolean(pending)) &&
    currentLocation.pathname !== nextLocation.pathname &&
    !nextLocation.pathname.startsWith("/auth/")
  );
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    let current = true;
    confirm({
      title: "Rời trang chỉnh sửa?",
      message: busy || pending
        ? "Chưa xác nhận kết quả lưu. Hãy kiểm tra lại trước khi gửi thay đổi khác."
        : "Thay đổi chưa được lưu lên máy chủ.",
      note: storageFailed
        ? "Rời trang sẽ mất phần chỉnh sửa chưa lưu tạm. Hãy ở lại và sao chép nội dung cần giữ."
        : Object.keys(files).length ? "Nếu rời trang, bạn cần chọn lại tệp khi quay lại." : "",
      confirmLabel: "Rời trang",
      cancelLabel: "Ở lại",
    }).then(leave => {
      if (!current) return;
      if (leave) blocker.proceed();
      else blocker.reset();
    });
    return () => { current = false; };
  }, [blocker, confirm, busy, pending, files, storageFailed]);
  const issues = useMemo(() => checkGraph(data), [data]);
  const reason =
    original && kind !== "story" && deletionBlock(data, kind, original, page);
  const editingPage = kind === "page" && row?.id ? row : page;
  const editedSlot = kind === "slot" && row?.id ? row : null;

  useEffect(() => {
    if (!dirty && !pending) return;
    const warn = (e) => {
      if (discarding.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, pending]);

  function remember(value, operation, attachments = files) {
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify({
          pageId,
          kind,
          id: selected,
          row: value,
          fileFields: Object.keys(attachments),
          pending: operation && {
            ...operation,
            body: operation.kind === "order" ? operation.body : undefined,
          },
          baseline,
        }),
      );
      setDraftWriteFailed(false);
      return true;
    } catch {
      setDraftWriteFailed(true);
      return false;
    }
  }
  function retryStorage() {
    let operation = pending;
    if (lateId) {
      const stored = JSON.parse(sessionStorage.getItem(key))?.pending;
      if (stored?.attempt !== pending?.attempt) {
        setMessage("Bản tạm đã thay đổi. Hãy tải lại trước khi tiếp tục.");
        return;
      }
      operation = { ...pending, id: lateId };
    }
    if (!remember(history.value, operation)) return;
    if (lateId) {
      setPending(operation);
      client.setQueryData(idKey, null);
    }
    setMessage("Đã lưu tạm trên tab này. Chưa xác nhận lưu trên máy chủ.");
  }
  function clearDraft() {
    if (lateId) client.setQueryData(idKey, null);
    setDraftWriteFailed(false);
    sessionStorage.removeItem(key);
  }
  function attach(name, file) {
    const next = { ...files };
    if (file !== undefined) next[name] = file;
    else delete next[name];
    setFiles(next);
    setMessage("");
    if (history.value || Object.keys(next).length) remember(history.value, undefined, next);
    else clearDraft();
  }
  function update(next) {
    setMessage("");
    setHistory(next);
    if (next.value || Object.keys(files).length) remember(next.value);
    else clearDraft();
  }
  function change(field, value) {
    update({
      past: [...history.past.slice(-39), row],
      value: { ...row, [field]: value },
      future: [],
    });
  }
  function choose(section, id = "", target = pageId, value = null) {
    setKind(section);
    setSelected(id);
    setPageId(target);
    setHistory({ past: [], value, future: [] });
    setFiles({});
    setVersion((v) => v + 1);
    setMessage("");
    setPending(null);
    clearDraft();
  }
  function refresh(next, op) {
    if (op.responseMismatch) throw new Error(mismatchedCreate);
    if (op.reusedId) throw new Error(reusedCreateId);
    if (op.method === "POST" && !op.id)
      throw new Error("Chưa xác nhận được thay đổi. " + missingCreateId);
    if (!verified(next, op))
      throw new Error(
        "Chưa xác nhận được thay đổi. Hãy kiểm tra lại trước khi tiếp tục.",
      );
    const after =
      op.kind !== "order" &&
      records(next, op.kind, op.pageId).find((item) => sameDraftId(item.id, op.id));
    const target =
      op.kind === "page" && after
        ? after.id
        : next.page.find(p => sameDraftId(p.id, pageId))?.id || next.page[0]?.id || "";
    client.setQueryData(scope, next);
    choose(kind, after?.id || "", target);
    setMessage(
      audioWarning(original, after)
        ? "Đã lưu chữ. Âm thanh chưa thay đổi hoặc còn thiếu, hãy nghe lại trước khi xuất bản."
        : "Đã lưu và kiểm tra lại.",
    );
  }
  async function submit(make) {
    if (lock.current || conflict) return;
    lock.current = true;
    setBusy(true);
    setMessage("");
    let sent = false;
    let op = pending;
    let receipt;
    // A queued write can wake up after the user has left and reopened this story.
    function checkEditor() {
      if (!active.current) throw new Error("Đã rời trang chỉnh sửa.");
      guard();
    }
    try {
      guard();
      if (pending) {
        const latest = await loadDraft(userId, storyId);
        checkEditor();
        // The original editor may have received the POST response after this one opened.
        if (pending.method === "POST" && !pending.id && pending.attempt) {
          const stored = JSON.parse(sessionStorage.getItem(key))?.pending;
          if (stored?.attempt === pending.attempt) {
            const id = stored.id || client.getQueryData(idKey);
            if (stored.responseMismatch) op = { ...pending, responseMismatch: true };
            else if (stored.reusedId) op = { ...pending, reusedId: true };
            else if (id) op = { ...pending, id };
          }
        }
        refresh(latest, op);
      } else {
        op = make();
        if (op.method === "POST")
          op.attempt = crypto.getRandomValues(new Uint32Array(4)).join("-");
        const next = await saveDraft(
          userId,
          data,
          op,
          () => sent ? guard() : checkEditor(),
          () => {
            if (!remember(row, op))
              throw new Error(
                "Không lưu được bản tạm để đối soát. Chưa gửi thay đổi.",
              );
            sent = true;
            if (op.method === "POST") receipt = sessionStorage.getItem(key);
          },
          (created) => {
            // Preserve a late create ID only for the original pending operation.
            if (sessionStorage.getItem(key) !== receipt) return;
            if (!remember(row, created) && created.id)
              client.setQueryData(createIdKey(key, created.attempt), created.id);
          },
        );
        checkEditor();
        refresh(next, op);
      }
    } catch (error) {
      if (!active.current) return;
      // The HTTP client also uses 409 when the login changes after sending.
      // In that case the server may have already saved the change.
      if (sent && error.phase === "write" && error.code !== "SESSION_CHANGED" && [409, 412].includes(error.status)) {
        // A rejected write needs a new baseline, not verification of a pending save.
        remember(row);
        setWriteConflict(true);
        return;
      }
      const rejected =
        sent &&
        [400, 401, 403, 404, 413, 415, 422].includes(error.status) &&
        error.phase === "write";
      if (sent && !rejected) {
        setPending(op);
        remember(row, op);
        setMessage(
          op.method === "POST" && !op.id
            ? "Chưa xác nhận lưu. " + createIssue(op)
            : "Chưa xác nhận lưu. Chỉ tải lại dữ liệu để kiểm tra, không gửi lại.",
        );
      } else {
        if (rejected) remember(row);
        setMessage(
          /credit/i.test(error.serverMessage || "")
            ? "Không đủ credit để chỉnh sửa."
            : error.message,
        );
      }
    } finally {
      if (sent) {
        client.invalidateQueries({
          queryKey: ["family-preview", userId, storyId],
        });
        client.invalidateQueries({
          queryKey: ["parent-family-stories", userId],
        });
      }
      lock.current = false;
      setBusy(false);
    }
  }
  function move(delta) {
    const ids = data.page.map((p) => p.id);
    const i = ids.indexOf(pageId);
    [ids[i], ids[i + delta]] = [ids[i + delta], ids[i]];
    submit(() => reorder(data, ids));
  }
  const index = data.page.indexOf(page);
  const canAdd =
    kind !== "story" &&
    (kind !== "slot" || data.role.length > 0) &&
    (kind !== "choice" || data.page.length > 1);
  return (
    <section className="story-editor-panel story-studio-page">
      <header>
        <div>
          <small>TRUYỆN GIA ĐÌNH · BẢN NHÁP</small>
          <h1>{data.story.title}</h1>
        </div>
        <Link
          className="workspace-button workspace-button-quiet"
          to={
            "/parent/custom-stories/" + encodeURIComponent(storyId) + "/preview"
          }
        >
          Đọc thử bản đã lưu
        </Link>
        {!dirty && !blocked && (
          <Link
            className="workspace-button"
            to={
              "/parent/custom-stories/" +
              encodeURIComponent(storyId) +
              "/release"
            }
          >
            Rà soát xuất bản
          </Link>
        )}
      </header>
      {!online && (
        <p role="status">
          {pending
            ? "Đang ngoại tuyến. Khi có mạng, hãy chọn Kiểm tra lại."
            : "Đang ngoại tuyến. Bạn vẫn có thể sửa chữ. Khi có mạng, hãy bấm lưu để gửi thay đổi."}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      {storageFailed && (
        <div>
          <p role="alert">
            Không lưu được bản tạm trong trình duyệt.{" "}
            {lateId
              ? "Mã mục mới chỉ còn trong bộ nhớ. Hãy kiểm tra lại hoặc thử lưu tạm trước khi tải lại trang."
              : "Hãy sao chép nội dung cần giữ trước khi rời trang hoặc giải phóng dung lượng rồi thử lại."}
          </p>
          <button
            disabled={busy}
            onClick={retryStorage}
          >
            Thử lưu tạm lại
          </button>
        </div>
      )}
      {pending && (
        <button disabled={busy || !online} onClick={() => submit()}>
          Kiểm tra lại
        </button>
      )}
      {conflict && (
        <p role="alert">
          {writeConflict ? "Máy chủ từ chối lưu do xung đột." : "Bản trên máy chủ đã thay đổi."}{" "}
          Hãy sao chép phần cần giữ rồi bỏ bản tạm
          để mở bản mới.
          {Object.keys(files).length > 0 && " Bạn cần chọn lại tệp sau khi mở bản mới."}
        </p>
      )}
      {(pending || conflict) && (
        <button
          disabled={busy}
          onClick={() => {
            const question = pending
              ? "Bỏ bản tạm không hủy yêu cầu đã gửi. Máy chủ vẫn có thể lưu thay đổi. Bạn muốn bỏ bản tạm và tải lại?"
              : "Bỏ phần sửa tạm và tải lại từ máy chủ?";
            if (window.confirm(question)) {
              clearDraft();
              discarding.current = true;
              window.location.reload();
            }
          }}
        >
          Bỏ bản tạm và tải lại
        </button>
      )}
      <nav aria-label="Công cụ chỉnh sửa">
        {Object.entries(sections).map(([id, title]) => (
          <button
            key={id}
            aria-pressed={id === kind}
            disabled={
              blocked ||
              dirty ||
              (!page && !["story", "role", "page"].includes(id))
            }
            onClick={() => choose(id, id === "page" ? pageId : "")}
          >
            {title}
          </button>
        ))}
      </nav>
      <div className="draft-studio">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (online && !blocked && dirty && !missingFiles)
              submit(() => draftOperation(data, kind, pageId, row, files));
          }}
        >
          <h2>{sections[kind]}</h2>
          {kind !== "story" && kind !== "page" && list.length > 0 && (
            <label>
              Chọn mục
              <select
                disabled={dirty || blocked}
                value={original?.id || ""}
                onChange={(e) => choose(kind, e.target.value)}
              >
                {!original && <option value="">Mục mới</option>}
                {list.map((item) => (
                  <option key={item.id} value={item.id}>
                    {label(item, data)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {canAdd && (
            <button
              type="button"
              disabled={blocked || dirty}
              onClick={() =>
                choose(kind, "new", pageId, newRow(kind, data, pageId))
              }
            >
              + Thêm {sections[kind].toLowerCase()}
            </button>
          )}
          {!row ? (
            <p>
              {canAdd
                ? "Chưa có mục nào."
                : kind === "slot"
                  ? "Hãy thêm vai trước."
                  : "Cần ít nhất hai trang để tạo nhánh."}
            </p>
          ) : (
            <fieldset disabled={blocked} key={version}>
              <FamilyDraftFields
                {...{ kind, data, row, pageId, change }}
                attach={attach}
                files={conflict ? {} : files}
              />
              <div className="draft-actions">
                <button
                  type="button"
                  disabled={!history.past.length}
                  onClick={() =>
                    update({
                      past: history.past.slice(0, -1),
                      value: history.past.at(-1),
                      future: [row, ...history.future],
                    })
                  }
                >
                  Hoàn tác
                </button>
                <button
                  type="button"
                  disabled={!history.future.length}
                  onClick={() =>
                    update({
                      past: [...history.past, row],
                      value: history.future[0],
                      future: history.future.slice(1),
                    })
                  }
                >
                  Làm lại
                </button>
                <button
                  type="button"
                  disabled={!dirty}
                  onClick={() => choose(kind, original?.id, pageId)}
                >
                  Hủy sửa
                </button>
                <button className="draft-save" disabled={!dirty || !online || missingFiles}>
                  {busy ? "Đang lưu…" : "Lưu thay đổi"}
                </button>
              </div>
              {dirty && (
                <small>Lưu hoặc hủy thay đổi trước khi chuyển mục.</small>
              )}
              {kind !== "story" && original && (
                <>
                  <button
                    className="draft-delete"
                    type="button"
                    disabled={!online || dirty || !!reason}
                    onClick={() => {
                      if (
                        window.confirm(
                          "Xóa " + label(original, data) + " khỏi bản nháp?",
                        )
                      )
                        submit(() =>
                          draftOperation(
                            data,
                            kind,
                            pageId,
                            original,
                            {},
                            true,
                          ),
                        );
                    }}
                  >
                    Xóa {sections[kind].toLowerCase()}
                  </button>
                  {reason && <small>{reason}</small>}
                </>
              )}
            </fieldset>
          )}
        </form>
        <div className="draft-stage">
          <nav aria-label="Danh sách trang">
            {data.page.map((p) => (
              <button
                key={p.id}
                disabled={blocked || dirty}
                aria-pressed={p.id === pageId}
                onClick={() => choose(kind, kind === "page" ? p.id : "", p.id)}
              >
                Trang {p.pageNumber}
              </button>
            ))}
          </nav>
          <DraftPreview
            key={pageId}
            data={data}
            page={editingPage}
            slot={editedSlot}
          />
          {page && (
            <div className="draft-actions">
              <button
                disabled={!online || blocked || dirty || index <= 0}
                onClick={() => move(-1)}
              >
                ← Đưa trang lên
              </button>
              <button
                disabled={
                  !online || blocked || dirty || index >= data.page.length - 1
                }
                onClick={() => move(1)}
              >
                Đưa trang xuống →
              </button>
            </div>
          )}
          <details>
            <summary>Kiểm tra mạch truyện đã lưu ({issues.length})</summary>
            {issues.length ? (
              <ul>
                {issues.map((issue) => (
                  <li key={issue.message}>{issue.message}</li>
                ))}
              </ul>
            ) : (
              <p>Các trang đã liên kết hợp lệ.</p>
            )}
          </details>
        </div>
      </div>
    </section>
  );
}
