import { useState } from "react";
import {
  Feather,
  Waves,
  MagnifyingGlass,
  ArrowRight,
} from "@phosphor-icons/react";
import { abilities, describe, skill } from "../services/branchMap";
import { Thumb } from "./BranchCanvas";

export function PageSearch({ pages, media, choose, label, selected }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const matches = pages.filter((p) =>
    ("Trang " + p.pageNumber + " " + describe(p))
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  return (
    <div
      className="bm-search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <MagnifyingGlass />
      <input
        type="search"
        aria-label={label}
        placeholder={selected ? "Đổi trang đích…" : label}
        value={query}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
          if (e.key === "ArrowDown") {
            e.preventDefault();
            e.currentTarget.parentElement.querySelector("button")?.focus();
          }
          if (e.key === "Enter") {
            e.preventDefault();
            if (matches.length) {
              choose(matches[0].id);
              setQuery("");
              setOpen(false);
            }
          }
        }}
      />
      {open && (
        <div className="bm-results">
          {matches.map((p) => (
            <button
              type="button"
              key={p.id}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                choose(p.id);
                setOpen(false);
                setQuery("");
              }}
            >
              <Thumb p={p} media={media} />
              Trang {p.pageNumber} · {describe(p)}
            </button>
          ))}
          {!matches.length && <small>Không có trang phù hợp.</small>}
        </div>
      )}
    </div>
  );
}

export function Skills({ value, change }) {
  return (
    <div className="bm-skills">
      {abilities.map((name, i) => (
        <button
          type="button"
          key={name}
          aria-pressed={value === i}
          onClick={() => change(i)}
        >
          {!!(i & 1) && <Feather />}
          {!!(i & 2) && <Waves />}
          {name}
        </button>
      ))}
    </div>
  );
}
export function BranchForm({
  editor,
  model,
  page,
  media,
  plan,
  blocked,
  error,
  busy,
  onSave,
  onCancel,
  onRemove,
}) {
  const c = editor.choice;
  const [mode, setMode] = useState(skill(c || {}));
  const [target, setTarget] = useState(editor.target || c?.targetPageId || "");
  const preview = model.byId.get(editor.created || target);
  const rank = (p) =>
    p.pageNumber === page.pageNumber + 1
      ? 0
      : !model.incoming.get(p.id).length
        ? 1
        : p.pageNumber === model.pages.length
          ? 2
          : 3;
  const targets = model.pages
    .filter(
      (p) =>
        p.id !== page.id &&
        !page.outgoingChoices.some(
          (o) => o.id !== c?.id && o.targetPageId === p.id,
        ),
    )
    .sort((a, b) => rank(a) - rank(b));
  const linear = editor.kind === "linear",
    prompt = editor.kind === "prompt";
  return (
    <div className="branch-dialog">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(new FormData(e.currentTarget), mode, editor.created || target);
        }}
      >
        <fieldset disabled={blocked}>
          {linear ? (
            <>
              <p>
                Chỉ nối những trang chưa có lựa chọn. Nếu bị gián đoạn, bạn có
                thể nối tiếp phần còn thiếu.
              </p>
              <strong>Thay đổi dự kiến · {plan.steps.length}</strong>
              {plan.steps.map((step) => (
                <div key={step.label}>{step.label}</div>
              ))}
              {!!plan.skipped.length && <strong>Giữ nguyên và bỏ qua</strong>}
              {plan.skipped.map((label) => (
                <small key={label}>{label}</small>
              ))}
            </>
          ) : prompt ? (
            <>
              <label>
                Nội dung câu dẫn
                <textarea
                  autoFocus
                  name="prompt"
                  rows={3}
                  defaultValue={page.choicePromptText || ""}
                  placeholder="Bạn muốn đi đâu tiếp theo?"
                />
              </label>
              <label>
                Âm thanh câu dẫn · tối đa 25 MB
                <input type="file" name="audioFile" accept="audio/*" />
              </label>
            </>
          ) : (
            <>
              <strong>
                Trang {page.pageNumber} <ArrowRight />{" "}
                {preview
                  ? "Trang " + preview.pageNumber
                  : editor.newPage
                    ? "Trang mới"
                    : "Chọn điểm đến"}
              </strong>
              {preview && (
                <div className="bm-destination">
                  <Thumb p={preview} media={media} />
                  {describe(preview)}
                </div>
              )}
              {editor.created ? (
                <small>Đã tạo trang. Lưu lại để nối tới trang này.</small>
              ) : (
                !editor.newPage && (
                  <PageSearch
                    label="Trang đích"
                    pages={targets}
                    media={media}
                    choose={setTarget}
                    selected={preview}
                  />
                )
              )}
              <label>
                Nội dung lựa chọn
                <input
                  autoFocus
                  name="text"
                  required
                  defaultValue={c?.choiceText}
                  placeholder="Ví dụ, đi vào khu rừng"
                />
              </label>
              <strong>Ai có thể đi đường này?</strong>
              <Skills value={mode} change={setMode} />
              {mode !== 0 &&
                !page.outgoingChoices.some(
                  (o) => o.id !== c?.id && !skill(o),
                ) && (
                  <small className="bm-warn">
                    Cần một lối đi cho mọi nhân vật trước khi xuất bản.
                  </small>
                )}
              <label>
                Thứ tự hiển thị
                <input
                  type="number"
                  name="order"
                  min="1"
                  max="2147483647"
                  required
                  defaultValue={
                    c?.displayOrder ??
                    [1, 2, 3].find(
                      (n) =>
                        !page.outgoingChoices.some((o) => o.displayOrder === n),
                    )
                  }
                />
              </label>
              <details>
                <summary>Biểu tượng và âm thanh</summary>
                {c?.choiceIconUrl && (
                  <img alt="" width="36" src={c.choiceIconUrl} />
                )}
                <label>
                  Biểu tượng · tối đa 5 MB
                  <input type="file" name="iconFile" accept="image/*" />
                </label>
                {c?.choiceAudioUrl && (
                  <audio controls preload="none" src={c.choiceAudioUrl} />
                )}
                <label>
                  Âm thanh lựa chọn · tối đa 25 MB
                  <input type="file" name="audioFile" accept="audio/*" />
                </label>
              </details>
              {c && (
                <button
                  className="bm-danger"
                  type="button"
                  onClick={() => onRemove(c)}
                >
                  Xóa liên kết
                </button>
              )}
            </>
          )}
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <div className="bm-actions">
          <button type="button" disabled={busy} onClick={onCancel}>
            Hủy
          </button>
          <button
            type="submit"
            className="bm-primary"
            disabled={blocked || (linear && !plan.steps.length)}
          >
            {busy
              ? "Đang lưu…"
              : linear
                ? "Xác nhận nối"
                : editor.newPage && !editor.created
                  ? "Tạo trang và nối"
                  : "Lưu thay đổi"}
          </button>
        </div>
      </form>
    </div>
  );
}
