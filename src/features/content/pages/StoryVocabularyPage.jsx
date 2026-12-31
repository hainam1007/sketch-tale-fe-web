import { useRestrictedField } from "../hooks/useRestrictedField";
import { AUDIO_MIME_TYPES, validateAssetFile } from "../services/assetService";
import { sortByName } from "../../../lib/sort";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpenText, FloppyDisk, PencilSimple, Trash, X } from "@phosphor-icons/react";
import { useConfirmToast } from "../../../components/feedback/useConfirmToast";
import { EditorField, EditorMutationMessage, EditorPanel } from "../components/StoryEditorParts";
import { useStoryEditorData, useStoryEditorMutation } from "../hooks/useStoryEditor";
import { useEditorSaveState } from "../hooks/useEditorSaveState";
import { contentService } from "../services/contentService";
import { featureApiModes } from "../../../lib/api/featureApi";
import { vocabularyAppearsInRawText, vocabularyWordsEqualIgnoreCase } from "../services/vocabularyContract";

function PronunciationPreview({ file, onRemove, disabled }) {
  const player = useRef(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    player.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <div>
    <span style={{ overflowWrap: "anywhere" }}>{file.name}</span>
    <audio ref={player} controls aria-label="Nghe thử phát âm" style={{ width: "100%" }} />
    <button type="button" className="workspace-button workspace-button-quiet" disabled={disabled} onClick={onRemove}>Bỏ tệp</button>
  </div>;
}

const emptyVocabulary = (pageId = "") => ({ pageId, word: "", meaning: "", audioUrl: "" });

function rawTextParts(rawText, query) {
  if (!query.trim()) return [{ text: rawText, matched: false }];
  const normalizedQuery = query.normalize("NFC").trim().toLocaleLowerCase();
  const graphemes = typeof Intl.Segmenter === "function"
    ? Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(rawText), ({ segment, index }) => ({ segment, index }))
    : Array.from(rawText).reduce((segments, segment) => {
      const index = segments.length ? segments[segments.length - 1].index + segments[segments.length - 1].segment.length : 0;
      segments.push({ segment, index });
      return segments;
    }, []);
  let normalizedText = "";
  const sourceStarts = [];
  const sourceEnds = [];
  for (const { segment, index } of graphemes) {
    const normalizedSegment = segment.normalize("NFC").toLocaleLowerCase();
    normalizedText += normalizedSegment;
    for (let offset = 0; offset < normalizedSegment.length; offset += 1) {
      sourceStarts.push(index);
      sourceEnds.push(index + segment.length);
    }
  }

  const matches = [];
  let searchFrom = 0;
  while (searchFrom < normalizedText.length) {
    const matchAt = normalizedText.indexOf(normalizedQuery, searchFrom);
    if (matchAt < 0) break;
    const start = sourceStarts[matchAt];
    const end = sourceEnds[matchAt + normalizedQuery.length - 1];
    if (Number.isFinite(start) && Number.isFinite(end)) matches.push({ start, end });
    searchFrom = matchAt + normalizedQuery.length;
  }

  if (!matches.length) return [{ text: rawText, matched: false }];
  const parts = [];
  let cursor = 0;
  for (const match of matches) {
    if (match.start < cursor) continue;
    if (match.start > cursor) parts.push({ text: rawText.slice(cursor, match.start), matched: false });
    parts.push({ text: rawText.slice(match.start, match.end), matched: true });
    cursor = match.end;
  }
  if (cursor < rawText.length) parts.push({ text: rawText.slice(cursor), matched: false });
  return parts;
}

export default function StoryVocabularyPage({ embedded = false, selectedPageId, rawText = "", onBeforeSave, prefillWord = "", onPrefillConsumed } = {}) {
  const { story, storyId, setEditorDirty } = useStoryEditorData();
  const confirmToast = useConfirmToast();
  const isRealApi = featureApiModes.content === "real";
  const defaultPageId = selectedPageId || story.pages[0]?.id || "";
  const [values, setValues] = useState(() => emptyVocabulary(defaultPageId));
  const [baseline, setBaseline] = useState(() => emptyVocabulary(defaultPageId));
  const [editingId, setEditingId] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});
  const [isCheckingSavedText, setIsCheckingSavedText] = useState(false);
  const [openTextPage, setOpenTextPage] = useState(null);
  const rawTextRef = useRef(null);
  const submitLock = useRef(false);
  const mutation = useStoryEditorMutation(({ currentStory, action, vocabularyId, payload, revision }) => {
    if (action === "add") return contentService.addVocabulary({ currentStory, storyId, revision, ...payload });
    if (action === "update") return contentService.updateVocabulary({ currentStory, storyId, vocabularyId, revision, ...payload });
    if (action === "delete") return contentService.deleteVocabulary({ currentStory, storyId, vocabularyId, revision });
    throw new Error("Thao tác từ vựng không được hỗ trợ.");
  });
  useEffect(() => {
    if (editingId) document.getElementById("story-editor-vocabulary-word")?.focus();
  }, [editingId]);

  const dirty = JSON.stringify(values) !== JSON.stringify(baseline);
  const formPageId = embedded && !editingId && !dirty ? defaultPageId : values.pageId;
  const differentPage = embedded && formPageId !== defaultPageId;
  const formWord = embedded && !dirty && !editingId && prefillWord.trim() ? prefillWord.trim() : values.word;
  const selectedFormPage = story.pages.find((page) => page.id === formPageId);
  const formRawText = differentPage ? "" : embedded ? rawText : selectedFormPage?.text || selectedFormPage?.rawText || "";
  const hasRawText = Boolean(formRawText.trim());
  const canEnterVocabulary = !differentPage && (hasRawText || Boolean(editingId));
  const rawTextHighlights = rawTextParts(formRawText, formWord);
  const rawTextOpen = openTextPage === formPageId && hasRawText;
  if (openTextPage !== null && !rawTextOpen) setOpenTextPage(null);
  const vocabularyItems = sortByName(embedded && selectedPageId ? story.vocabulary.filter((item) => item.pageId === selectedPageId) : story.vocabulary, (item) => item.word);
  useRestrictedField(mutation.error);
  const mutationOutcomeBlocked = Boolean(mutation.error?.mutationAccepted || mutation.error?.mutationOutcomeUnknown);
  useEditorSaveState({ onSave: () => saveVocabulary(), dirty, isSaving: mutation.isPending || isCheckingSavedText, error: mutation.error, onDirtyChange: setEditorDirty });

  function update(name, value) {
    setValidationErrors({});
    const seedPrefill = embedded && !dirty && !editingId && Boolean(prefillWord.trim());
    setValues((current) => ({ ...current, ...(embedded && !dirty && !editingId ? { pageId: defaultPageId } : {}), ...(seedPrefill ? { word: prefillWord.trim() } : {}), [name]: value }));
    if (seedPrefill) onPrefillConsumed?.();
  }

  function captureRawTextSelection() {
    const selection = window.getSelection();
    if (!selection || !rawTextRef.current?.contains(selection.anchorNode) || !rawTextRef.current?.contains(selection.focusNode)) {
      return;
    }
    const selected = selection.toString().replace(/\s+/gu, " ").trim();
    if (selected && selected !== formWord && vocabularyAppearsInRawText(selected, formRawText)) update("word", selected);
  }

  function chooseRawTextWord(word) {
    update("word", word);
    setOpenTextPage(formPageId);
    document.getElementById("story-editor-vocabulary-word")?.focus();
  }

  function resetForm() {
    const blank = emptyVocabulary(defaultPageId);
    setValues(blank);
    setBaseline(blank);
    setEditingId(null);
    setValidationErrors({});
  }

  async function cancelEditing() {
    if (!dirty || await confirmToast({ title: "Hủy sửa từ vựng?", message: "Các thay đổi chưa lưu trong từ vựng sẽ bị bỏ.", confirmLabel: "Hủy sửa", tone: "danger" })) resetForm();
  }

  async function saveVocabulary() {
    if (submitLock.current || differentPage) return;
    if (!formRawText.trim() && !editingId) return;
    const prefilledWord = embedded && !dirty && !editingId ? prefillWord.trim() : "";
    if (prefilledWord) {
      setValues((current) => ({ ...current, pageId: defaultPageId, word: prefilledWord }));
      onPrefillConsumed?.();
    }
    const payload = { ...values, pageId: formPageId, word: (prefilledWord || values.word).trim(), meaning: values.meaning.trim(), audioUrl: values.audioUrl.trim() };
    if (payload.audioFile) payload.audioUrl = "";
    const errors = {};
    if (!payload.pageId) errors.pageId = "Chọn trang có từ này.";
    if (!payload.word) errors.word = "Nhập từ hoặc cụm từ.";
    if (payload.audioUrl && payload.audioUrl !== baseline.audioUrl && !/^https?:\/\/[^\s/]+/i.test(payload.audioUrl)) errors.audioUrl = "Nhập đường dẫn âm thanh bắt đầu bằng https:// hoặc http://.";
    if (!payload.meaning) errors.meaning = "Nhập nghĩa dễ hiểu cho bé.";
    if (Object.keys(errors).length) return setValidationErrors(errors);

    const wordDiffers = editingId
      ? !vocabularyWordsEqualIgnoreCase(payload.word, baseline.word)
      : true;
    const pageDiffers = Boolean(editingId && payload.pageId !== baseline.pageId);
    if (editingId && !wordDiffers && payload.word !== baseline.word) {
      return setValidationErrors({ word: "Nếu chỉ đổi chữ hoa/thường, hãy khôi phục cách viết cũ hoặc thay nội dung từ rồi lưu." });
    }

    if (editingId && wordDiffers && payload.audioUrl && payload.audioUrl === baseline.audioUrl) {
      if (!window.confirm("Đổi từ sẽ thay phát âm cũ bằng giọng tự tạo. Chọn Hủy để đính kèm bản thu khác. Tiếp tục?")) return;
      payload.audioUrl = "";
    }
    const action = editingId ? "update" : "add";
    submitLock.current = true;
    setIsCheckingSavedText(true);
    setValidationErrors({});
    try {
      if (wordDiffers || pageDiffers) {
        // The backend validates against persisted RawText. In the page editor,
        // save pending subtitle edits first so the author does not need to do it manually.
        if (onBeforeSave && !await onBeforeSave()) {
          setValidationErrors({ word: "Chưa lưu được trang. Hãy thử lại sau khi nội dung trang đã lưu xong." });
          return;
        }
        const rawText = await contentService.getSavedPageRawText({ storyId, pageId: payload.pageId });
        if (!rawText.trim()) {
          setValidationErrors({ word: "Trang chưa có nội dung đã lưu. Hãy lưu trang rồi quay lại thêm từ." });
          return;
        }
        if (!vocabularyAppearsInRawText(payload.word, rawText)) {
          setValidationErrors({ word: "Từ này chưa xuất hiện trong nội dung trang đã lưu. Hãy kiểm tra nội dung rồi thử lại." });
          return;
        }
      }
      await mutation.mutateAsync({ action, vocabularyId: editingId, payload });
      resetForm();
    } catch (error) {
      const message = error?.message || "Không thể lưu từ vựng.";
      if (error?.code === "CONTENT_RESTRICTED_KEYWORD") {
        setValidationErrors({ [error.restrictedField || "form"]: message });
      } else if (error?.status === 400 || error?.status === 422) {
        const lowered = `${message} ${error?.serverMessage || ""}`.toLowerCase();
        const field = error?.fieldErrors && Object.keys(error.fieldErrors).some((key) => /meaning/i.test(key))
          || /nghĩa/.test(lowered)
          ? "meaning"
          : error?.fieldErrors && Object.keys(error.fieldErrors).some((key) => /word|vocab/i.test(key))
            || /từ vựng|rawtext|nội dung văn bản/.test(lowered)
            ? "word"
            : "form";
        setValidationErrors({ [field]: field === "word" && /rawtext|nội dung văn bản/.test(lowered)
          ? "Từ này chưa xuất hiện trong nội dung trang đã lưu. Hãy kiểm tra rồi thử lại."
          : message });
      } else {
        setValidationErrors({ form: message });
      }
    } finally {
      submitLock.current = false;
      setIsCheckingSavedText(false);
    }
  }

  async function beginEdit(item) {
    if (editingId === item.id) return;
    if (dirty && editingId !== item.id && !await confirmToast({ title: "Mở từ vựng khác?", message: "Các thay đổi chưa lưu trong biểu mẫu hiện tại sẽ bị bỏ.", confirmLabel: "Mở từ vựng", tone: "danger" })) return;
    const next = { pageId: item.pageId || "", word: item.word || "", meaning: item.meaning || "", audioUrl: item.audioUrl || "" };
    setEditingId(item.id);
    setValues(next);
    setBaseline(next);
    setValidationErrors({});
  }

  async function deleteVocabulary(item) {
    const message = dirty && editingId === item.id
      ? `Xóa từ “${item.word}” khỏi truyện? Thay đổi chưa lưu trong form cũng sẽ bị bỏ.`
      : `Xóa từ “${item.word}” khỏi truyện?`;
    if (!await confirmToast({ title: "Xóa từ vựng?", message, confirmLabel: "Xóa từ", tone: "danger" })) return;
    mutation.mutate({ action: "delete", vocabularyId: item.id }, { onSuccess: () => { if (editingId === item.id) resetForm(); } });
  }

  return <EditorPanel className={`story-collection-editor${embedded ? " story-editor-embedded" : ""}`} isSaving={mutation.isPending || isCheckingSavedText} eyebrow="TỪ VỰNG" title="Từ vựng theo ngữ cảnh" action={<span className="story-editor-count"><BookOpenText size={17} aria-hidden="true" /> {story.vocabulary.length} từ</span>} hideHeading={embedded}>
    {!story.pages.length ? <div className="editor-empty"><h3>Tạo trang trước khi thêm từ vựng</h3><Link className="workspace-button" to={`/content/stories/${storyId}/pages`}>Tạo trang đầu tiên</Link></div> : <div className={embedded ? "story-vocabulary-embedded-form" : "editor-form-card"}>
      {!embedded && <div className="editor-form-card-heading"><div><h3>{editingId ? "Sửa từ vựng" : "Thêm từ vựng"}</h3></div>{editingId && <button className="workspace-text-link" type="button" onClick={() => { void cancelEditing(); }}><X size={15} aria-hidden="true" /> Hủy sửa</button>}</div>}
      {differentPage && <p className="editor-form-hint" role="status">
        {selectedFormPage ? "Bản nháp từ vựng thuộc trang " + selectedFormPage.order + ". Quay lại trang đó để tiếp tục hoặc hủy sửa." : "Trang của bản nháp không còn trong truyện. Hãy sao chép nội dung trước khi hủy sửa."}
      </p>}
      {embedded && (editingId || differentPage) && <div className="story-vocabulary-edit-actions"><button className="workspace-text-link" type="button" onClick={() => { void cancelEditing(); }}><X size={15} aria-hidden="true" /> Hủy sửa</button></div>}
      {!embedded && isRealApi && <p className="editor-form-hint">Bản nháp chưa lưu ở Dựng truyện không được tính khi kiểm tra từ vựng.</p>}
      <div className="editor-form-grid">
        {!embedded && <EditorField label="Trang có từ này" name="vocabulary-page" required value={formPageId} error={validationErrors.pageId} onChange={(value) => update("pageId", value)}><select id="story-editor-vocabulary-page" required value={formPageId} disabled={isRealApi && Boolean(editingId)} onChange={(event) => update("pageId", event.target.value)}><option value="">Chọn trang</option>{story.pages.map((page) => <option key={page.id} value={page.id}>Trang {page.order}</option>)}</select></EditorField>}

        <EditorField label="Từ / cụm từ" name="vocabulary-word" required value={formWord} error={validationErrors.word} onChange={(value) => update("word", value)}>
          <input id="story-editor-vocabulary-word" name="vocabulary-word" value={formWord} required disabled={!canEnterVocabulary} autoComplete="off" onFocus={() => setOpenTextPage(formPageId)} onChange={(event) => update("word", event.target.value)} aria-expanded={rawTextOpen && hasRawText} aria-controls={hasRawText ? "story-vocabulary-rawtext-picker" : undefined} />
        </EditorField>
        {rawTextOpen && hasRawText && <div id="story-vocabulary-rawtext-picker" className="story-vocabulary-rawtext-picker">
          <div className="story-vocabulary-rawtext-heading"><button type="button" className="story-vocabulary-rawtext-close" aria-label="Đóng nội dung trang" onClick={() => setOpenTextPage(null)}><X size={15} aria-hidden="true" /></button></div>
          <p ref={rawTextRef} className="story-vocabulary-rawtext" onMouseUp={captureRawTextSelection} onKeyUp={captureRawTextSelection}>
            {rawTextHighlights.map((part, index) => part.matched
              ? <button type="button" key={`${index}-${part.text}`} className="story-vocabulary-rawtext-match" title="Chọn cụm này" onMouseDown={(event) => event.preventDefault()} onClick={() => chooseRawTextWord(part.text)}>{part.text}</button>
              : <span key={`${index}-${part.text}`}>{part.text}</span>)}
          </p>
        </div>}
        <EditorField label="Nghĩa" name="vocabulary-meaning" required value={values.meaning} error={validationErrors.meaning} onChange={(value) => update("meaning", value)} placeholder="Giải thích ngắn, dễ hiểu" disabled={!canEnterVocabulary} />
        <EditorField label="Đường dẫn âm thanh (không bắt buộc)" name="vocabulary-audio" type="url" value={values.audioUrl} error={validationErrors.audioUrl} onChange={value => update("audioUrl", value)} disabled={!canEnterVocabulary || Boolean(values.audioFile)} />
        {isRealApi && <div className="editor-field">
          <label htmlFor="vocabulary-file">Tệp phát âm · tối đa 25 MB</label>
          <input id="vocabulary-file" type="file" accept={AUDIO_MIME_TYPES.join(",")}
            disabled={!canEnterVocabulary || isCheckingSavedText || mutationOutcomeBlocked}
            onChange={event => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              const issue = Object.values(validateAssetFile(file, "audio"))[0];
              if (issue) return setValidationErrors({ audioFile: issue });
              update("audioFile", file);
            }} />
          {validationErrors.audioFile && <p role="alert" className="editor-field-error">{validationErrors.audioFile}</p>}
          {values.audioFile && <PronunciationPreview file={values.audioFile} disabled={isCheckingSavedText} onRemove={() => update("audioFile", undefined)} />}
          {values.audioFile && values.audioUrl && <small>Tệp đã chọn sẽ thay thế đường dẫn âm thanh.</small>}
        </div>}
      </div>
      {validationErrors.form && <p className="editor-field-error" role="alert">{validationErrors.form}</p>}
      <div className="editor-form-actions"><button className="workspace-button" type="button" onClick={saveVocabulary} disabled={!canEnterVocabulary || mutation.isPending || isCheckingSavedText || mutationOutcomeBlocked || !story.pages.length}><FloppyDisk size={16} aria-hidden="true" /> {isCheckingSavedText ? embedded ? "Đang lưu trang..." : "Đang kiểm tra trang đã lưu..." : mutation.isPending ? "Đang lưu..." : editingId ? "Lưu từ" : "Thêm từ"}</button></div>
    </div>}
    {!(mutation.isError && [400, 422].includes(mutation.error?.status)) && <EditorMutationMessage mutation={mutation} showSuccess={false} />}
    {vocabularyItems.length ? <div className="editor-list" aria-label="Danh sách từ vựng">{vocabularyItems.map((item) => {
      const page = story.pages.find((candidate) => candidate.id === item.pageId);
      return <article className={`editor-item vocabulary-item${editingId === item.id ? " is-editing" : ""}`} key={item.id}>
        <div className="vocabulary-item-topline">
          <span className="vocabulary-page-chip"><BookOpenText size={13} aria-hidden="true" />{page ? `Trang ${page.order}` : "Trang không còn tồn tại"}</span>
          <div className="editor-item-actions">
            <button className="icon-button" type="button" aria-label={`Sửa từ ${item.word || "chưa có tên"}`} onClick={() => beginEdit(item)} disabled={mutation.isPending || mutationOutcomeBlocked}><PencilSimple size={16} aria-hidden="true" /></button>
            <button className="icon-button icon-button-danger" type="button" aria-label={`Xóa từ ${item.word || "chưa có tên"}`} onClick={() => deleteVocabulary(item)} disabled={mutation.isPending || mutationOutcomeBlocked}><Trash size={16} aria-hidden="true" /></button>
          </div>
        </div>
        <div className="vocabulary-item-copy">
          <h3>{item.word || "Từ chưa có nội dung"}</h3>
          <p>{item.meaning || "Chưa có nghĩa"}</p>
        </div>
        {item.audioUrl && <audio controls preload="none" src={item.audioUrl} aria-label={`Nghe cách đọc ${item.word || "từ vựng"}`} />}
      </article>;
    })}</div> : story.pages.length ? <div className="editor-empty"><p>Truyện chưa có từ vựng.</p></div> : null}
  </EditorPanel>;
}
