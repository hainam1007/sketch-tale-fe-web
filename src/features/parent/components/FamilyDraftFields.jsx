import { useState } from "react";
import {
  EMPTY_STORY_COMPOSITION_JSON,
  parseStoryComposition,
} from "../../content/services/storyComposition";
import { MAX_ASSET_SIZE, MAX_AUDIO_SIZE, validateAssetFile } from "../../content/services/assetService";

function Captions({ row, change }) {
  const raw = row.compositionJson || EMPTY_STORY_COMPOSITION_JSON;
  const value = parseStoryComposition(raw).value;
  if (!value) return null;
  const cues = value.subtitles || [];
  const update = (subtitles) =>
    change(
      "compositionJson",
      JSON.stringify({
        ...value,
        subtitles: subtitles.length ? subtitles : null,
      }),
    );
  const end = cues.reduce(
    (n, cue) => Math.max(n, cue.startMs + cue.durationMs),
    0,
  );
  return (
    <details>
      <summary>Phụ đề theo thời gian ({cues.length})</summary>
      {cues.map((cue, i) => {
        const set = (patch) =>
          update(
            cues.map((item) => (item === cue ? { ...item, ...patch } : item)),
          );
        return (
          <div className="draft-cue" key={cue.id}>
            <label>
              Phụ đề {i + 1}
              <textarea
                required
                value={cue.text}
                onChange={(e) => set({ text: e.target.value })}
              />
            </label>
            <label>
              Bắt đầu (ms)
              <input
                type="number"
                min="0"
                required
                value={cue.startMs}
                onChange={(e) => set({ startMs: Number(e.target.value) })}
              />
            </label>
            <label>
              Thời lượng (ms)
              <input
                type="number"
                min="1"
                required
                value={cue.durationMs}
                onChange={(e) => set({ durationMs: Number(e.target.value) })}
              />
            </label>
            <button
              type="button"
              onClick={() => update(cues.filter((c) => c !== cue))}
            >
              Xóa phụ đề {i + 1}
            </button>
          </div>
        );
      })}
      <button
        type="button"
        onClick={() =>
          update([
            ...cues,
            {
              id: crypto.randomUUID(),
              text: "",
              startMs: end,
              durationMs: 3000,
            },
          ])
        }
      >
        Thêm phụ đề
      </button>
    </details>
  );
}

export default function FamilyDraftFields({
  kind,
  data,
  row,
  pageId,
  change,
  attach,
  files,
}) {
  const [fileErrors, setFileErrors] = useState({});
  const field = (key, title, required = false, type = "text", attrs = {}) => {
    const props = {
      required,
      value: row[key] ?? "",
      ...attrs,
      onChange: (e) =>
        change(
          key,
          type === "number" && e.target.value !== ""
            ? Number(e.target.value)
            : e.target.value,
        ),
    };
    return (
      <label>
        {title}
        {type === "textarea" ? (
          <textarea {...props} />
        ) : (
          <input type={type} {...props} />
        )}
      </label>
    );
  };
  const flag = (key, title) => (
    <label className="draft-check">
      <input
        type="checkbox"
        checked={Boolean(row[key])}
        onChange={(e) => change(key, e.target.checked)}
      />
      {title}
    </label>
  );
  const select = (key, title, labels) => (
    <label>
      {title}
      <select
        value={row[key]}
        onChange={(e) => change(key, Number(e.target.value))}
      >
        {labels.map((label, i) => (
          <option key={label} value={i}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
  const upload = (key, title, kind = "audio", url) => (
    <>
      <label>
        {title}
        {kind === "audio" && url && <audio controls preload="none" src={url} />}
        <input
          type="file"
          aria-label={title}
          aria-invalid={files[key] === null || undefined}
          aria-describedby={"family-limit-" + key + (files[key] === null ? " family-reselect-" + key : "")}
          accept={kind + "/*"}
          onChange={(event) => {
            const input = event.target;
            const file = input.files[0];
            const errors = file
              ? Object.values(validateAssetFile(file, kind))
              : [];
            setFileErrors(old => ({ ...old, [key]: errors.join(" ") }));
            if (errors.length) {
              input.value = "";
              attach(key, null);
              return;
            }
            attach(key, file);
          }}
        />
        <small id={"family-limit-" + key}>Tối đa {(kind === "audio" ? MAX_AUDIO_SIZE : MAX_ASSET_SIZE) / 1024 ** 2} MB</small>
      </label>
      {files[key] === null && (
        <div className="draft-reselect">
          <span id={"family-reselect-" + key} role="alert">
            {fileErrors[key] || "Chọn lại tệp sau khi tải lại trang hoặc bỏ thay đổi tệp này."}
          </span>
          <button type="button" aria-label={"Bỏ thay đổi tệp " + title} onClick={() => attach(key, undefined)}>
            Bỏ thay đổi tệp
          </button>
        </div>
      )}
    </>
  );
  const audio = (url) =>
    upload("audioFile", "Tệp âm thanh thay thế", "audio", url);
  if (kind === "story")
    return (
      <>
        {field("title", "Tên truyện", true)}
        {field("description", "Giới thiệu", false, "textarea")}
        {select("ageGroup", "Độ tuổi", ["6–7 tuổi", "8–10 tuổi", "11–12 tuổi"])}
        {field(
          "coverImageUrl",
          "Đường dẫn ảnh bìa",
          Boolean(data.story.coverImageUrl),
          "url",
        )}
      </>
    );
  if (kind === "role")
    return (
      <>
        {field("roleName", "Tên nhân vật", true)}
        {field("description", "Mô tả", false, "textarea")}
        {select("storyRoleType", "Vai trò", [
          "Nhân vật chính",
          "Bạn đồng hành",
          "Nhân vật phụ",
          "Khác",
        ])}
        {select("category", "Nhóm nhân vật", [
          "Động vật",
          "Phương tiện",
          "Con người",
          "Kỳ ảo",
          "Thiên nhiên và đồ vật",
        ])}
        {field("defaultAssetUrl", "Đường dẫn hình nhân vật", false, "url")}
        {flag("allowCustomCharacter", "Cho phép bé thay nhân vật")}
        {flag("canFly", "Có thể bay")}
        {flag("canSwim", "Có thể bơi")}
        {flag("requiresParentApproval", "Cần phụ huynh duyệt")}
      </>
    );
  if (kind === "page")
    return (
      <>
        {field("rawText", "Lời kể", false, "textarea")}
        <Captions row={row} change={change} />
        {flag("isStartPage", "Trang bắt đầu")}
        {flag("isEndingPage", "Trang kết thúc")}
        {upload("backgroundFile", "Ảnh nền mới", "image")}
        {audio(row.audioNarrationUrl)}
        {field("choicePromptText", "Lời dẫn chọn nhánh")}
        {upload(
          "choicePromptAudioFile",
          "Âm thanh lời dẫn",
          "audio",
          row.choicePromptAudioUrl,
        )}
      </>
    );
  if (kind === "slot")
    return (
      <>
        <label>
          Nhân vật
          <select
            required
            value={row.storyRoleCustomId}
            onChange={(e) => change("storyRoleCustomId", e.target.value)}
          >
            {data.role.map((r) => (
              <option key={r.id} value={r.id}>
                {r.roleName}
              </option>
            ))}
          </select>
        </label>
        {field("posX", "Vị trí ngang (%)", true, "number", {
          min: 0,
          max: 100,
          step: "any",
        })}
        {field("posY", "Vị trí dọc (%)", true, "number", {
          min: 0,
          max: 100,
          step: "any",
        })}
        {field("scale", "Tỉ lệ", true, "number", { min: 0.001, step: "any" })}
        {flag("flipHorizontal", "Lật ngang")}
      </>
    );
  if (kind === "choice")
    return (
      <>
        {field("choiceText", "Nội dung lựa chọn", true)}
        <label>
          Trang đích
          <select
            required
            value={row.targetPageId}
            onChange={(e) => change("targetPageId", e.target.value)}
          >
            {data.page
              .filter((p) => p.id !== pageId)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  Trang {p.pageNumber}
                </option>
              ))}
          </select>
        </label>
        {field("displayOrder", "Thứ tự", true, "number", { min: 0 })}
        {flag("requiredCanFly", "Cần biết bay")}
        {flag("requiredCanSwim", "Cần biết bơi")}
        {audio(row.choiceAudioUrl)}
        {upload("iconFile", "Biểu tượng mới", "image")}
      </>
    );
  if (kind === "quiz")
    return (
      <>
        {field("questionText", "Nội dung câu hỏi", true, "textarea")}
        {row.options.map((value, i) => (
          <label key={i}>
            Đáp án {i + 1}
            <input
              required
              value={value}
              onChange={(e) =>
                change(
                  "options",
                  row.options.map((v, j) => (i === j ? e.target.value : v)),
                )
              }
            />
          </label>
        ))}
        <button
          type="button"
          onClick={() => change("options", [...row.options, ""])}
        >
          Thêm đáp án
        </button>
        {row.options.length > 2 && (
          <button
            type="button"
            disabled={row.correctOptionIndex === row.options.length - 1}
            onClick={() => change("options", row.options.slice(0, -1))}
          >
            Bỏ đáp án cuối
          </button>
        )}
        {select(
          "correctOptionIndex",
          "Đáp án đúng",
          row.options.map((_, i) => "Đáp án " + (i + 1)),
        )}
        {audio(row.questionAudioUrl)}
        {upload("picFile", "Ảnh câu hỏi", "image")}
      </>
    );
  return (
    <>
      {field("wordVi", "Tiếng Việt", true)}
      {field("wordEn", "Tiếng Anh", true)}
      {field("meaning", "Nghĩa", true)}
      {field("ipa", "Phiên âm", true)}
      {upload("audioViFile", "Phát âm tiếng Việt", "audio", row.audioUrlVi)}
      {upload("audioEnFile", "Phát âm tiếng Anh", "audio", row.audioUrlEn)}
    </>
  );
}
