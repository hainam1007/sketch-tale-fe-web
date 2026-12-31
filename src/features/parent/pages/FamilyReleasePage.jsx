import { useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../auth/useAuth";
import { moduleApiModes } from "../../../lib/api/featureApi";
import { LoadingState, ErrorState } from "../../../components/feedback/States";
import { createParentSessionGuard } from "../services/parentSession";
import { checkGraph } from "../services/familyEditor";
import {
  flags,
  readCredits,
  reviewBook,
  applyRelease,
  verifyRelease,
} from "../services/familyRelease";
import "./family-release.css";

const home = "/parent/library?shelf=family";
const labels = {
  publish: "Xuất bản lại",
  unpublish: "Gỡ xuất bản",
  remove: "Xóa bản nháp",
};
const outcomes = {
  publish: "Đã xuất bản lại và xác nhận số dư không đổi.",
  unpublish: "Đã chuyển truyện về bản nháp.",
  remove: "Đã xóa bản nháp khỏi thư viện.",
};
const money = (value) =>
  new Intl.NumberFormat("vi-VN").format(value) + " credit";

function Checklist({ draft, issues, checks, setChecks }) {
  const groups = useMemo(() => {
    const numbers = new Map(draft.page.map((p) => [p.id, p.pageNumber]));
    return [
      [
        "Trang truyện",
        draft.page.map(
          (p) =>
            "Trang " + p.pageNumber + " · " + (p.rawText || "Trang hình ảnh"),
        ),
      ],
      [
        "Lựa chọn nhánh",
        draft.choice.map(
          (c) => c.choiceText + " → Trang " + numbers.get(c.targetPageId),
        ),
      ],
      [
        "Từ vựng",
        draft.word.map((w) => w.wordVi + " · " + w.wordEn + " · " + w.meaning),
      ],
      [
        "Câu hỏi",
        draft.quiz.map(
          (q) =>
            q.questionText +
            " · Đáp án đúng: " +
            q.options[q.correctOptionIndex],
        ),
      ],
    ];
  }, [draft]);
  return (
    <>
      <h2>Kiểm tra nội dung</h2>
      {issues.length > 0 ? (
        <div role="alert">
          <strong>Cần sửa mạch truyện</strong>
          <ul>
            {issues.map((item) => (
              <li key={item.message}>{item.message}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p>Mạch truyện hợp lệ.</p>
      )}
      {groups.map(([title, rows], index) => (
        <div key={title} className="release-group">
          <details>
            <summary>
              {title} ({rows.length})
            </summary>
            {rows.length ? (
              <ol>
                {rows.map((text, i) => (
                  <li key={i}>{text}</li>
                ))}
              </ol>
            ) : (
              <p>Truyện chưa có mục này.</p>
            )}
          </details>
          <label>
            <input
              type="checkbox"
              checked={!!checks[flags[index]]}
              onChange={(e) =>
                setChecks({ ...checks, [flags[index]]: e.target.checked })
              }
            />
            Đã kiểm tra {title.toLowerCase()}
          </label>
        </div>
      ))}
      <label>
        <input
          type="checkbox"
          checked={!!checks.acceptResponsibility}
          onChange={(e) =>
            setChecks({ ...checks, acceptResponsibility: e.target.checked })
          }
        />
        Tôi chịu trách nhiệm về toàn bộ nội dung truyện khi xuất bản cho các bé
        trong gia đình.
      </label>
    </>
  );
}

function Credits({ query }) {
  if (query.isPending) return <LoadingState label="Đang kiểm tra credit…" />;
  if (query.isError)
    return (
      <ErrorState
        message={query.error.message}
        onRetry={() => query.refetch()}
      />
    );
  const { balance, cost, charge } = query.data;
  return (
    <>
      <h2>Credit của gia đình</h2>
      <p>
        Số dư <strong>{money(balance)}</strong>
      </p>
      <p>
        Phí niêm yết{" "}
        <strong>{cost === null ? "Chưa xác định" : money(cost)}</strong>
      </p>
      {charge ? (
        <p>
          Đã tìm thấy giao dịch cho bản truyện này. Phí xuất bản lại dự kiến{" "}
          <strong>0 credit</strong>.
        </p>
      ) : (
        <p role="status">
          Chưa có xác nhận phí cho lần xuất bản này. Tính năng xuất bản đang tạm
          khóa để tránh trừ credit ngoài ý muốn.
        </p>
      )}
    </>
  );
}

export default function FamilyReleasePage() {
  const { user } = useAuth();
  const { storyId } = useParams();
  const [params] = useSearchParams();
  const requested = params.get("action");
  const action = ["remove", "unpublish"].includes(requested)
    ? requested
    : "publish";
  if (moduleApiModes.parentCatalog !== "real")
    return <p>Thư viện gia đình chưa khả dụng.</p>;
  return (
    <div className="parent-page family-release">
      <Link className="parent-text-link" to={home}>
        ← Truyện gia đình
      </Link>
      <Review
        key={JSON.stringify([user.id, storyId, action])}
        userId={user.id}
        id={storyId}
        action={action}
      />
    </div>
  );
}

function Review({ userId, id, action }) {
  const client = useQueryClient();
  const [guard] = useState(() => createParentSessionGuard());
  const receiptKey = JSON.stringify(["release", userId, id]);
  const [receipt, setReceipt] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(receiptKey) || "null");
    } catch {
      return { action: "unknown" };
    }
  });
  const [checks, setChecks] = useState({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState("");
  const sending = useRef(false);
  const publish = action === "publish";
  const options = {
    gcTime: 0,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: false,
  };
  const review = useQuery({
    ...options,
    queryKey: ["family-release", userId, id, action],
    enabled: !receipt && !done,
    queryFn: ({ signal }) => reviewBook(userId, id, action, signal),
  });
  const credits = useQuery({
    ...options,
    queryKey: ["family-release-credit", userId, id],
    enabled: publish && review.isSuccess && !receipt && !done,
    queryFn: ({ signal }) => readCredits(userId, id, signal),
  });
  const issues = useMemo(
    () => (publish && review.data ? checkGraph(review.data) : []),
    [publish, review.data],
  );
  async function run() {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setMessage("");
    let sent = receipt;
    try {
      if (!sent)
        await applyRelease({
          userId,
          id,
          action,
          review: review.data,
          credits: credits.data,
          checks,
          guard,
          mark: (value) => {
            sessionStorage.setItem(receiptKey, JSON.stringify(value));
            sent = value;
            setReceipt(value);
          },
        });
      await verifyRelease(userId, id, sent, guard);
      sessionStorage.removeItem(receiptKey);
      setDone(outcomes[sent.action]);
    } catch (error) {
      setMessage(error.message || "Chưa thể kiểm tra trạng thái truyện.");
    } finally {
      if (sent) {
        for (const key of [
          ["parent-family-stories", userId],
          ["family-preview", userId, id],
          ["family-draft", userId, id],
        ]) {
          client.invalidateQueries({ queryKey: key });
        }
      }
      sending.current = false;
      setBusy(false);
    }
  }
  if (done)
    return (
      <section>
        <h1>{done}</h1>
        <Link to={home}>Mở thư viện gia đình</Link>
      </section>
    );
  if (receipt)
    return (
      <section>
        <h1>
          {busy ? "Đang đối soát thay đổi…" : "Chưa xác nhận được kết quả"}
        </h1>
        {message && <p role="alert">{message}</p>}
        <button
          type="button"
          className="workspace-button"
          disabled={busy || !Object.hasOwn(labels, receipt.action)}
          onClick={run}
        >
          Kiểm tra lại
        </button>
        {!busy && (
          <p>
            Web chỉ đọc lại dữ liệu.{" "}
            <Link
              to={home}
              onClick={() => sessionStorage.removeItem(receiptKey)}
            >
              Về thư viện để kiểm tra thủ công
            </Link>
          </p>
        )}
      </section>
    );
  if (review.isPending) return <LoadingState label="Đang kiểm tra truyện…" />;
  if (review.isError)
    return (
      <>
        <ErrorState
          message={review.error.message}
          onRetry={() => review.refetch()}
        />
        {publish && (
          <Link className="release-remove" to="?action=remove">
            Kiểm tra bản nháp để xóa
          </Link>
        )}
      </>
    );
  const draft = review.data;
  const root = "/parent/custom-stories/" + encodeURIComponent(id);
  const blocked = publish
    ? !credits.data?.charge ||
      !credits.isSuccess ||
      credits.isFetching ||
      issues.length > 0 ||
      !flags.every((key) => checks[key])
    : !checks.confirm;
  return (
    <>
      <h1>{publish ? "Rà soát xuất bản" : labels[action]}</h1>
      <h2>{draft.story.title}</h2>
      <p className="release-scope">
        {publish
          ? "Truyện sẽ có trong tủ truyện của tất cả các bé thuộc tài khoản này."
          : action === "remove"
            ? "Bản nháp sẽ bị gỡ khỏi thư viện gia đình. Thao tác này không đảm bảo xóa lịch sử đọc trước đây."
            : "Truyện sẽ trở về bản nháp và không còn trong danh sách truyện đã xuất bản của các bé."}
      </p>
      <fieldset disabled={busy}>
        {publish ? (
          <>
            <nav>
              <Link to={root + "/preview"}>Đọc thử</Link>
              <Link to={root + "/edit"}>Chỉnh sửa</Link>
            </nav>
            <Checklist
              issues={issues}
              draft={draft}
              checks={checks}
              setChecks={setChecks}
            />
            <Credits query={credits} />
          </>
        ) : (
          <label>
            <input
              type="checkbox"
              checked={!!checks.confirm}
              onChange={(e) => setChecks({ confirm: e.target.checked })}
            />
            Tôi xác nhận {labels[action].toLowerCase()} “{draft.story.title}”.
          </label>
        )}
        {message && <p role="alert">{message}</p>}
        <button
          type="button"
          className="workspace-button"
          disabled={blocked || busy}
          onClick={run}
        >
          {busy
            ? "Đang kiểm tra…"
            : publish && !credits.data?.charge
              ? "Xuất bản"
              : labels[action]}
        </button>
      </fieldset>
      {publish && !busy && (
        <Link className="release-remove" to="?action=remove">
          Xóa bản nháp
        </Link>
      )}
    </>
  );
}
