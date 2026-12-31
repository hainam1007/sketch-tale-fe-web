import { useState, useRef, useMemo, useEffect } from "react";
import {
  Flag,
  Plus,
  PencilSimple,
  Play,
  TreeStructure,
  ListBullets,
  SidebarSimple,
  ArrowLeft,
  WarningCircle,
  CheckCircle,
  LinkSimple,
} from "@phosphor-icons/react";
import { useRestrictedField } from "../hooks/useRestrictedField";
import { useEditorSaveState } from "../hooks/useEditorSaveState";
import { validateAssetFile } from "../services/assetService";
import { choiceError, changeStart } from "../services/storyBranches";
import {
  abilities,
  describe,
  mapModel,
  sequencePreview,
  skill,
  trial,
} from "../services/branchMap";
import { contentService } from "../services/contentService";
import BranchCanvas, { Thumb } from "./BranchCanvas";
import { BranchForm, PageSearch, Skills } from "./BranchForms";
import "./storyBranches.css";

function fileFrom(data, field) {
  const file = data.get(field);
  if (!file?.name) return;
  const message = Object.values(
    validateAssetFile(file, field === "iconFile" ? "image" : "audio"),
  )[0];
  if (message) throw new Error(message);
  return file;
}

export default function StoryBranches(props) {
  if (
    props.story.pages.some(
      (p) =>
        typeof p.isStartPage !== "boolean" ||
        typeof p.isEndingPage !== "boolean" ||
        !Array.isArray(p.outgoingChoices) ||
        p.outgoingChoices.some((c) => !c?.id),
    )
  )
    return (
      <div className="story-branches">
        <p>Chưa tải đủ dữ liệu rẽ nhánh. Hãy tải lại truyện để kiểm tra.</p>
        <button onClick={props.exit}>Về nội dung</button>
      </div>
    );
  return <Workspace {...props} />;
}
function Workspace({
  story,
  page: current,
  disabled,
  beforeSave,
  write,
  createPage,
  selectPage,
  exit,
  userId,
  assets,
  Thumbnail,
  onDirtyChange,
  onEditing,
}) {
  const model = useMemo(() => mapModel(story), [story]);
  const media = useMemo(
    () => ({ story, assets, Thumbnail }),
    [story, assets, Thumbnail],
  );
  const { pages, byId, incoming, issues, warnings, count, ends, isolated } =
    model;
  const [editor, setEditor] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(null);
  const [list, setList] = useState(() => window.innerWidth <= 720),
    [collapsed, setCollapsed] = useState(false);
  const [panel, setPanel] = useState("page"),
    [focus, setFocus] = useState(null);
  const [mode, setMode] = useState(0),
    [trail, setTrail] = useState(null);
  const [server, setServer] = useState(null),
    [checking, setChecking] = useState(false);
  const lock = useRef(false),
    request = useRef(null),
    aside = useRef(null);
  const published = story.status === "published",
    blocked = disabled || busy || published;
  const sim = useMemo(() => trial(pages, mode), [pages, mode]);
  const page =
    byId.get(editor?.source || trail?.at(-1)?.id) || byId.get(current.id);
  const choices = page.outgoingChoices;
  const start = pages.find((p) => p.isStartPage);
  const plan = useMemo(() => sequencePreview(pages), [pages]);
  const title = editor
    ? {
        choice: editor.choice ? "Sửa lựa chọn" : "Thêm lựa chọn",
        prompt: "Câu dẫn",
        linear: "Nối theo thứ tự",
      }[editor.kind]
    : {
        page: "Trang " + page.pageNumber,
        menu: "Thao tác · Trang " + page.pageNumber,
        summary: "Tổng quan",
        trial: "Thử đường đi",
      }[panel];
  useRestrictedField(error);
  useEditorSaveState({ dirty: !!editor, isSaving: busy, onDirtyChange });
  useEffect(() => {
    onEditing(!!editor || busy);
    return () => onEditing(false);
  }, [editor, busy, onEditing]);
  useEffect(() => {
    aside.current?.scrollTo(0, 0);
  }, [editor, panel, page.id]);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      request.current?.abort();
    };
  }, []);
  // Do not continue a multi-step operation after leaving this story.
  function persist(step) {
    if (!mounted.current) throw new Error("Đã rời truyện đang chỉnh sửa.");
    return write(step);
  }
  function show(kind) {
    setCollapsed(false);
    setPanel(kind);
    setError(null);
  }
  function pick(id, jump = false) {
    if (trail || editor) return;
    if (id && id !== current.id) selectPage(byId.get(id));
    show(id ? "page" : "summary");
    if (jump) setFocus({ id });
  }
  function content(id) {
    if (editor || busy || trail) return;
    if (id !== current.id) selectPage(byId.get(id));
    exit();
  }
  function open(kind, options = {}) {
    show("page");
    setEditor({ kind, source: page.id, ...options });
  }
  function link(id, target) {
    if (blocked || editor || trail) return;
    pick(id);
    const p = byId.get(id);
    const message = choiceError(pages, p, {
      choiceText: "Đi tiếp",
      targetPageId: target,
      displayOrder: [1, 2, 3].find(
        (n) => !p.outgoingChoices.some((c) => c.displayOrder === n),
      ),
    });
    if (message) setError(new Error(message));
    else open("choice", { target, source: id });
  }
  function edit(id, c) {
    if (editor || trail) return;
    pick(id);
    open("choice", { choice: c, source: id });
  }
  async function run(task) {
    if (blocked || lock.current || (editor && editor.source !== page.id))
      return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      if (!(await beforeSave()))
        throw new Error("Hãy lưu xong chỉnh sửa hiện tại rồi thử lại.");
      if (mounted.current && (await task()) !== false) {
        setEditor(null);
        setPanel("page");
      }
    } catch (e) {
      setError(e);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const pageId = page.id;
  function remove(c) {
    if (
      window.confirm(
        "Xóa lựa chọn “" + c.choiceText + "”? Trang đích vẫn được giữ lại.",
      )
    )
      void run(() => write({ pageId, choiceId: c.id, remove: true }));
  }
  function ending() {
    if (
      !page.isEndingPage &&
      (page.choicePromptText || page.choicePromptAudioUrl) &&
      !window.confirm(
        "Đặt kết thúc sẽ xóa câu dẫn và âm thanh câu dẫn. Tiếp tục?",
      )
    )
      return;
    void run(() =>
      write({ pageId, patch: { isEndingPage: !page.isEndingPage } }),
    );
  }
  function submit(data, ability, target) {
    void run(async () => {
      if (editor.kind === "linear") {
        for (const step of plan.steps) await persist(step);
        return;
      }
      const audioFile = fileFrom(data, "audioFile");
      if (editor.kind === "prompt") {
        const patch = {},
          text = data.get("prompt").trim();
        if (text !== (page.choicePromptText ?? ""))
          patch.choicePromptText = text;
        if (
          page.choicePromptAudioUrl &&
          patch.choicePromptText != null &&
          !audioFile &&
          !window.confirm("Thay câu dẫn có thể làm mất bản thu. Tiếp tục?")
        )
          return false;
        if (audioFile) patch.choicePromptAudioFile = audioFile;
        if (Object.keys(patch).length) await write({ pageId, patch });
        return;
      }
      const c = editor.choice;
      const choice = {
        targetPageId: target,
        choiceText: data.get("text").trim(),
        displayOrder: Number(data.get("order")),
        requiredCanFly: !!(ability & 1),
        requiredCanSwim: !!(ability & 2),
        audioFile,
        iconFile: fileFrom(data, "iconFile"),
      };
      const creating = editor.newPage && !editor.created;
      const message = choiceError(
        creating ? [...pages, { id: "new" }] : pages,
        page,
        creating ? { ...choice, targetPageId: "new" } : choice,
        c?.id,
      );
      if (message) throw new Error(message);
      if (
        c?.choiceAudioUrl &&
        choice.choiceText !== c.choiceText &&
        !audioFile &&
        !window.confirm("Thay lựa chọn có thể làm mất bản thu. Tiếp tục?")
      )
        return false;
      if (creating) {
        const next = await createPage();
        const added = next.pages.filter((p) => !byId.has(p.id));
        if (added.length !== 1)
          throw Object.assign(
            new Error(
              "Không xác định được trang vừa tạo. Tải lại truyện để kiểm tra.",
            ),
            { mutationAccepted: true },
          );
        choice.targetPageId = added[0].id;
        setEditor({ ...editor, created: added[0].id });
      }
      await persist({ pageId, choice, choiceId: c?.id });
    });
  }
  async function check() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setChecking(true);
    try {
      const graph = await contentService.getStoryGraph({
        storyId: story.id,
        signal: controller.signal,
      });
      setServer({ story, graph });
    } catch {
      if (!controller.signal.aborted) setServer({ story, failed: true });
    } finally {
      request.current = null;
      setChecking(false);
    }
  }
  function travel(next) {
    setTrail(next);
    setFocus({ id: next?.at(-1)?.id || current.id });
    show(next ? "trial" : "page");
  }
  const add = (
    <button
      className="bm-primary"
      disabled={blocked}
      onClick={() => open("choice")}
    >
      <Plus /> Thêm lựa chọn
    </button>
  );
  const newPage = (
    <button
      disabled={blocked}
      onClick={() => open("choice", { newPage: true })}
    >
      Tạo trang mới và nối
    </button>
  );
  const stat =
    pages.length + " trang · " + count + " lựa chọn · " + ends + " kết thúc";
  const issueButton = (i, index) => (
    <button
      key={index}
      onClick={() => {
        const id = byId.has(i.pageId) ? i.pageId : pageId;
        pick(id, true);
        if (i.choice) edit(id, i.choice);
      }}
    >
      {i.message.replace(/ \(Is(?:Start|Ending)Page = true\)/g, "")}
    </button>
  );
  const frozen = !!editor || !!trail;
  return (
    <div className="story-branches" id="story-inspector">
      <div className="bm-main">
        <div className="bm-tools">
          <button title="Về nội dung" disabled={frozen || busy} onClick={exit}>
            <ArrowLeft /> Nội dung
          </button>
          <button
            aria-pressed={!list}
            aria-label="Xem sơ đồ"
            title="Sơ đồ"
            onClick={() => setList(false)}
          >
            <TreeStructure />
          </button>
          <button
            aria-pressed={list}
            aria-label="Danh sách"
            title="Danh sách"
            onClick={() => setList(true)}
          >
            <ListBullets />
          </button>
          {!frozen && (
            <PageSearch
              label="Tìm trang…"
              pages={pages}
              media={media}
              choose={(id) => pick(id, true)}
            />
          )}
          {!!count && !frozen && (
            <button
              title="Nối theo thứ tự trang"
              disabled={blocked}
              onClick={() => open("linear")}
            >
              <LinkSimple /> Nối nhanh
            </button>
          )}
          <button
            className="bm-dark"
            disabled={!!editor || busy}
            onClick={() =>
              trail ? travel(null) : travel([{ id: sim.start?.id || pageId }])
            }
          >
            <Play weight="fill" />
            {trail ? "Dừng thử" : "Thử đường đi"}
          </button>
          <button
            aria-label="Bảng cấu hình"
            aria-pressed={!collapsed}
            onClick={() => setCollapsed(!collapsed)}
          >
            <SidebarSimple />
          </button>
        </div>
        {!count && !frozen && !published && (
          <div className="bm-hint">
            {pages.length === 1
              ? "Tạo thêm trang để bắt đầu rẽ nhánh."
              : "Kéo từ dấu + sang trang khác để tạo đường đi."}
            {pages.length > 1 ? (
              <>
                <button disabled={blocked} onClick={() => open("linear")}>
                  Nối theo thứ tự trang
                </button>
                <button
                  disabled={blocked || page.isEndingPage}
                  onClick={() => open("choice")}
                >
                  Tự tạo nhánh
                </button>
              </>
            ) : (
              !page.isEndingPage && newPage
            )}
          </div>
        )}
        <BranchCanvas
          model={model}
          media={media}
          storageKey={"sketchtale.map:" + userId + ":" + story.id}
          selected={panel === "summary" ? null : pageId}
          focus={focus}
          edge={editor?.choice}
          trail={trail}
          list={list}
          locked={blocked || frozen}
          onPick={pick}
          onEdit={edit}
          onContent={content}
          onLink={link}
          onMenu={(id) => {
            pick(id);
            show("menu");
          }}
        />
        <div className="bm-bottom">
          <span>{stat}</span>
          <button
            disabled={frozen}
            onClick={() => pick(null)}
            className={issues.length ? "bm-danger" : "bm-good"}
          >
            {issues.length ? (
              <>
                <WarningCircle />
                {issues.length} lỗi cần sửa
              </>
            ) : (
              <>
                <CheckCircle /> Luồng hợp lệ
              </>
            )}
            {warnings.length ? " · " + warnings.length + " cảnh báo" : ""}
          </button>
        </div>
      </div>

      <aside
        className="bm-panel"
        hidden={collapsed}
        ref={aside}
        aria-label="Rẽ nhánh"
      >
        <div className="bm-heading">
          <strong>{title}</strong>
          <button aria-label="Thu gọn bảng" onClick={() => setCollapsed(true)}>
            <SidebarSimple />
          </button>
        </div>
        {published && (
          <p>Hãy gỡ xuất bản trong kho truyện trước khi sửa nhánh.</p>
        )}
        {error && !editor && <p role="alert">{error.message}</p>}
        {editor ? (
          <BranchForm
            editor={editor}
            page={page}
            model={model}
            media={media}
            plan={plan}
            busy={busy}
            blocked={
              blocked ||
              error?.mutationAccepted ||
              error?.mutationOutcomeUnknown
            }
            error={error?.message}
            onCancel={() => {
              setEditor(null);
              show("page");
            }}
            onSave={submit}
            onRemove={remove}
          />
        ) : panel === "summary" ? (
          <>
            <strong>{stat}</strong>
            <p>{isolated.length} trang chưa kết nối</p>
            <button onClick={check} disabled={checking}>
              {checking ? "Đang kiểm tra…" : "Kiểm tra bản đã lưu"}
            </button>
            {server?.story === story && (
              <section>
                <strong>
                  {server.failed
                    ? "Chưa tải được bản đã lưu."
                    : server.graph.valid
                      ? "Luồng đã lưu hợp lệ"
                      : "Bản đã lưu cần sửa"}
                </strong>
                {server.graph?.issues.map(issueButton)}
              </section>
            )}
            <section>
              <strong>Lỗi cần sửa trước khi xuất bản · {issues.length}</strong>
              {issues.map(issueButton)}
            </section>
            {!!warnings.length && (
              <section>
                <strong>Cảnh báo tham khảo</strong>
                {warnings.map(issueButton)}
              </section>
            )}
            <button onClick={() => pick(start?.id || pageId, true)}>
              Về {start ? "trang bắt đầu" : "trang hiện tại"}
            </button>
          </>
        ) : panel === "trial" ? (
          <>
            <Skills
              value={mode}
              change={(i) => {
                setMode(i);
                travel([{ id: start?.id || pageId }]);
              }}
            />
            {sim.error ? (
              <p role="alert">{sim.error}</p>
            ) : (
              <>
                <Thumb p={page} media={media} />
                <strong>
                  Trang {page.pageNumber} · Bước {trail.length}
                </strong>
                <p>{page.text || page.rawText}</p>
                <strong>
                  {page.isEndingPage
                    ? "Đã tới kết thúc"
                    : page.choicePromptText || "Bạn đi hướng nào?"}
                </strong>
                {sim.edges.get(pageId)?.map((c, i) => (
                  <button
                    key={i}
                    disabled={!!c.reason}
                    onClick={() =>
                      travel([
                        ...trail,
                        { id: c.target, choice: choices[i].id },
                      ])
                    }
                  >
                    {c.text}
                    {c.reason &&
                      " · " +
                        c.reason +
                        (c.needs ? " Cần biết " + c.needs + "." : "")}
                  </button>
                ))}
                {!page.isEndingPage &&
                  !sim.edges.get(pageId)?.some((c) => !c.reason) && (
                    <p className="bm-warn">Chưa có đường đi tiếp phù hợp.</p>
                  )}
                <button
                  disabled={trail.length < 2}
                  onClick={() => travel(trail.slice(0, -1))}
                >
                  Bước trước
                </button>
                <button onClick={() => travel([{ id: start.id }])}>
                  Thử lại từ đầu
                </button>
              </>
            )}
            <button onClick={() => travel(null)}>Về sơ đồ</button>
          </>
        ) : (
          <>
            <select
              aria-label="Trang đang soạn nhánh"
              value={pageId}
              onChange={(e) => pick(e.target.value, true)}
            >
              {pages.map((p) => (
                <option key={p.id} value={p.id}>
                  Trang {p.pageNumber} · {describe(p)}
                </option>
              ))}
            </select>
            {panel === "menu" && (
              <section>
                {!page.isEndingPage && choices.length < 3 && (
                  <>
                    {pages.length > choices.length + 1 && (
                      <button onClick={() => open("choice")}>
                        Nối tới trang có sẵn
                      </button>
                    )}
                    {newPage}
                    {pages.length > choices.length + 1 && add}
                  </>
                )}
                <button disabled={blocked || !!choices.length} onClick={ending}>
                  {page.isEndingPage ? "Bỏ kết thúc" : "Đặt làm trang kết thúc"}
                </button>
                <button onClick={() => show("page")}>Xem cấu hình trang</button>
              </section>
            )}
            <div className="bm-destination">
              <Thumb p={page} media={media} />
              <button disabled={busy} onClick={() => content(pageId)}>
                <PencilSimple /> Sửa nội dung trang
              </button>
            </div>
            <div className="bm-flags">
              <button
                disabled={blocked || page.isStartPage}
                onClick={() => {
                  if (
                    !start ||
                    window.confirm(
                      "Chuyển điểm bắt đầu từ trang " +
                        start.pageNumber +
                        " sang trang " +
                        page.pageNumber +
                        "?",
                    )
                  )
                    void run(() => changeStart(start?.id, pageId, persist));
                }}
              >
                <Flag />
                {page.isStartPage ? "✓ Trang bắt đầu" : "Đặt làm trang bắt đầu"}
              </button>
              <label>
                <input
                  type="checkbox"
                  disabled={blocked || (!!choices.length && !page.isEndingPage)}
                  checked={page.isEndingPage}
                  onChange={ending}
                />{" "}
                Trang kết thúc
              </label>
            </div>
            {!!choices.length && (
              <small>Gỡ các lựa chọn đi tiếp để đặt kết thúc.</small>
            )}
            {!page.isEndingPage && (
              <section>
                {page.choicePromptText && <p>{page.choicePromptText}</p>}
                {page.choicePromptAudioUrl && (
                  <audio
                    controls
                    preload="none"
                    src={page.choicePromptAudioUrl}
                  />
                )}
                <button disabled={blocked} onClick={() => open("prompt")}>
                  {page.choicePromptText || page.choicePromptAudioUrl
                    ? "Sửa"
                    : "Thêm"}{" "}
                  câu dẫn
                </button>
              </section>
            )}
            {(!page.isEndingPage || !!choices.length) && (
              <section>
                <strong>Lựa chọn đi tiếp · {choices.length}/3</strong>
                {!!choices.length && choices.every(skill) && (
                  <p className="bm-warn">
                    Nhân vật thường chưa có lối đi.{" "}
                    <button
                      disabled={blocked}
                      onClick={() => edit(pageId, choices[0])}
                    >
                      Sửa điều kiện
                    </button>
                  </p>
                )}
                {choices.map((c) => {
                  const dest = byId.get(c.targetPageId);
                  return (
                    <article key={c.id}>
                      <details open>
                        <summary>
                          {c.choiceIconUrl && (
                            <img width="25" alt="" src={c.choiceIconUrl} />
                          )}{" "}
                          {c.displayOrder}. {c.choiceText}
                        </summary>
                        {dest ? (
                          <button onClick={() => pick(dest.id, true)}>
                            → Trang {dest.pageNumber} · {describe(dest)}
                          </button>
                        ) : (
                          <small>Thiếu trang đích</small>
                        )}
                        <small>{abilities[skill(c)]}</small>
                        {c.choiceAudioUrl && (
                          <audio
                            controls
                            preload="none"
                            src={c.choiceAudioUrl}
                          />
                        )}
                        <div>
                          <button
                            disabled={blocked}
                            onClick={() => edit(pageId, c)}
                          >
                            Sửa lựa chọn
                          </button>
                          <button
                            className="bm-danger"
                            disabled={blocked}
                            onClick={() => remove(c)}
                          >
                            Xóa
                          </button>
                        </div>
                      </details>
                    </article>
                  );
                })}
                {choices.length >= 3 ? (
                  <small>
                    Mỗi trang có tối đa 3 lựa chọn. Hãy sửa hoặc xóa một lựa
                    chọn để thêm mới.
                  </small>
                ) : (
                  panel !== "menu" &&
                  !page.isEndingPage && (
                    <>
                      {pages.length > choices.length + 1 && add}
                      {pages.length > 1 && newPage}
                    </>
                  )
                )}
              </section>
            )}
            <section>
              <strong>Đi tới từ · {incoming.get(pageId).length}</strong>
              {incoming.get(pageId).map((p) => (
                <button key={p.id} onClick={() => pick(p.id, true)}>
                  Trang {p.pageNumber} · {describe(p)}
                </button>
              ))}
              <button onClick={() => pick(null)}>Xem tổng quan và lỗi</button>
            </section>
          </>
        )}
      </aside>
    </div>
  );
}
