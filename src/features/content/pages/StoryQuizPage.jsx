import { quizAnswerError } from "../../../lib/quizAnswers";
import { useRestrictedField } from "../hooks/useRestrictedField";
import { featureApiModes } from "../../../lib/api/featureApi";
import { sortByName } from "../../../lib/sort";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { CheckCircle, FloppyDisk, PencilSimple, Question, Trash, X } from "@phosphor-icons/react";
import { useConfirmToast } from "../../../components/feedback/useConfirmToast";
import { EditorField, EditorMutationMessage, EditorPanel } from "../components/StoryEditorParts";
import { useStoryEditorData, useStoryEditorMutation } from "../hooks/useStoryEditor";
import { useEditorSaveState } from "../hooks/useEditorSaveState";
import { contentService } from "../services/contentService";

const emptyQuiz = (pageId = "") => ({ pageId, question: "", options: ["", "", ""], correctIndex: null, feedback: "", audioUrl: "", questionPicUrl: "" });

export default function StoryQuizPage({ embedded = false, selectedPageId } = {}) {
  const { story, storyId, setEditorDirty } = useStoryEditorData();
  const confirmToast = useConfirmToast();
  const defaultPageId = selectedPageId || story.pages[0]?.id || "";
  const [values, setValues] = useState(() => emptyQuiz(defaultPageId));
  const [baseline, setBaseline] = useState(() => emptyQuiz(defaultPageId));
  const submitting = useRef(false);
  const [fileKey, setFileKey] = useState(0);
  const [editingId, setEditingId] = useState(null);
  const [validationError, setValidationError] = useState("");
  const [previewChoice, setPreviewChoice] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [quizFormOpen, setQuizFormOpen] = useState(false);
  const mutation = useStoryEditorMutation(({ action, quizId, payload, revision, currentStory }) => {
    if (action === "add") return contentService.addQuiz({ currentStory, storyId, revision, ...payload });
    if (action === "update") return contentService.updateQuiz({ currentStory, storyId, quizId, revision, ...payload });
    if (action === "delete") return contentService.deleteQuiz({ currentStory, storyId, quizId, revision });
    throw new Error("Thao tác câu hỏi không được hỗ trợ.");
  });
  useEffect(() => {
    if (quizFormOpen) document.getElementById("story-editor-quiz-question")?.focus();
  }, [quizFormOpen]);
  useEffect(() => {
    if (!embedded || !quizFormOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [embedded, quizFormOpen]);

  const dirty = JSON.stringify(values) !== JSON.stringify(baseline);
  const formPageId = embedded && !dirty && !editingId ? defaultPageId : values.pageId;
  const quizItems = sortByName(embedded && selectedPageId ? story.quizzes.filter((quiz) => quiz.pageId === selectedPageId) : story.quizzes, (quiz) => quiz.question);
  useRestrictedField(mutation.error);
  const mutationOutcomeBlocked = Boolean(mutation.error?.mutationAccepted || mutation.error?.mutationOutcomeUnknown);
  useEditorSaveState({ onSave: () => saveQuiz(), dirty, isSaving: mutation.isPending, error: mutation.error, onDirtyChange: setEditorDirty });

  function update(name, value) {
    setValidationError("");
    setPreviewChoice(null);
    setValues((current) => ({ ...current, ...(embedded && !dirty && !editingId ? { pageId: defaultPageId } : {}), [name]: value }));
  }

  function updateOption(index, value) {
    setValidationError("");
    setPreviewChoice(null);
    setValues((current) => ({ ...current, ...(embedded && !dirty && !editingId ? { pageId: defaultPageId } : {}), options: current.options.map((option, optionIndex) => optionIndex === index ? value : option) }));
  }

  function openNewQuizForm() {
    const blank = emptyQuiz(defaultPageId);
    setValues(blank);
    setBaseline(blank);
    setEditingId(null);
    setValidationError("");
    setPreviewChoice(null);
    setPreviewOpen(false);
    setQuizFormOpen(true);
  }

  async function resetForm(force = false) {
    if (!force && dirty && !await confirmToast({ title: "Hủy sửa câu hỏi?", message: "Các thay đổi chưa lưu trong câu hỏi sẽ bị bỏ.", confirmLabel: "Hủy sửa", tone: "danger" })) return;
    const blank = emptyQuiz(defaultPageId);
    setFileKey(key => key + 1);
    setValues(blank);
    setBaseline(blank);
    setEditingId(null);
    setValidationError("");
    setPreviewChoice(null);
    setQuizFormOpen(false);
  }

  async function saveQuiz() {
    if (submitting.current || mutation.isPending || mutationOutcomeBlocked) return false;
    const options = values.options.map((option) => option.trim());
    if (!formPageId) return setValidationError("Chọn trang chứa câu hỏi này.");
    if (!values.question.trim()) return setValidationError("Nhập câu hỏi.");
    const correctIndex = values.correctIndex === null || values.correctIndex === "" ? null : Number(values.correctIndex);
    const answerError = quizAnswerError(options, correctIndex);
    if (answerError) return setValidationError(answerError);
    const payload = {
      ...values,
      pageId: formPageId,
      question: values.question.trim(),
      options,
      feedback: values.feedback.trim(),
      audioUrl: values.audioUrl.trim(),
      correctIndex,
    };
    const action = editingId ? "update" : "add";
    submitting.current = true;
    try {
      if (featureApiModes.content === "real" && baseline.audioUrl && !payload.audioFile &&
          baseline.question.trim() !== payload.question &&
          !await confirmToast({ title: "Thay lời đọc câu hỏi?", message: "Sửa câu hỏi có thể làm mất bản thu hiện tại. Hủy để đính kèm lại tệp trước khi lưu.", confirmLabel: "Tiếp tục lưu" })) return false;
      return await mutation.mutateAsync({ action, quizId: editingId, payload }, { onSuccess: () => resetForm(true) });
    } catch {
      return false;
    } finally {
      submitting.current = false;
    }
  }

  async function beginEdit(quiz) {
    if (editingId === quiz.id) return;
    if (dirty && editingId !== quiz.id && !await confirmToast({ title: "Mở câu hỏi khác?", message: "Các thay đổi chưa lưu trong biểu mẫu hiện tại sẽ bị bỏ.", confirmLabel: "Mở câu hỏi", tone: "danger" })) return;
    const next = {
      pageId: quiz.pageId || "",
      question: quiz.question || "",
      options: Array.isArray(quiz.options) ? [...quiz.options] : [],
      correctIndex: Number.isInteger(quiz.correctIndex) ? quiz.correctIndex : null,
      feedback: quiz.feedback || "",
      audioUrl: quiz.audioUrl || "",
      questionPicUrl: quiz.questionPicUrl || "",
      ...(quiz.status === undefined ? {} : { status: quiz.status }),
    };
    setEditingId(quiz.id);
    setValues(next);
    setBaseline(next);
    setValidationError("");
    setPreviewChoice(null);
    setQuizFormOpen(true);
  }

  async function deleteQuiz(quiz) {
    const message = dirty && editingId === quiz.id
      ? `Xóa câu hỏi “${quiz.question || "chưa có nội dung"}” khỏi truyện? Thay đổi chưa lưu trong form cũng sẽ bị bỏ.`
      : `Xóa câu hỏi “${quiz.question || "chưa có nội dung"}” khỏi truyện?`;
    if (!await confirmToast({ title: "Xóa câu hỏi?", message, confirmLabel: "Xóa câu hỏi", tone: "danger" })) return;
    mutation.mutate({ action: "delete", quizId: quiz.id }, { onSuccess: () => { if (editingId === quiz.id) resetForm(true); } });
  }

  const quizForm = <div className={`editor-form-card${embedded ? " story-quiz-dialog-card" : ""}`} hidden={embedded && !quizFormOpen} inert={embedded && mutation.isPending ? true : undefined} role={embedded && quizFormOpen ? "dialog" : undefined} aria-modal={embedded && quizFormOpen ? "true" : undefined} aria-labelledby={embedded ? "story-quiz-dialog-title" : undefined} onKeyDown={(event) => { if (event.key === "Escape" && embedded && !mutation.isPending) void resetForm(); }}>
      {embedded && <div className="story-quiz-dialog-heading"><div><span className="workspace-eyebrow">QUIZ TRÊN TRANG</span><h2 id="story-quiz-dialog-title">{editingId ? "Sửa câu hỏi" : "Tạo câu hỏi"}</h2><p>Viết câu hỏi, thêm lựa chọn và đánh dấu đáp án đúng.</p></div><button type="button" className="icon-button" onClick={() => { void resetForm(); }} aria-label="Đóng biểu mẫu câu hỏi" disabled={mutation.isPending}><X size={18} aria-hidden="true" /></button></div>}
      <div className="editor-form-card-heading"><div><h3>{editingId ? "Sửa câu hỏi" : "Thêm câu hỏi"}</h3></div>{editingId && !embedded && <button className="workspace-text-link" type="button" onClick={() => { void resetForm(); }}><X size={15} aria-hidden="true" /> Hủy sửa</button>}</div>
      <div className="editor-form-grid">
        <EditorField label="Trang có câu hỏi" name="quiz-page" required value={formPageId} onChange={(value) => update("pageId", value)}><select id="story-editor-quiz-page" required value={formPageId} disabled={embedded || Boolean(editingId)} onChange={(event) => update("pageId", event.target.value)}><option value="">Chọn trang</option>{story.pages.map((page) => <option key={page.id} value={page.id}>Trang {page.order}</option>)}</select></EditorField>
        {editingId && <small className="editor-help">Câu hỏi đã lưu không thể chuyển sang trang khác.</small>}
        {featureApiModes.content === "real" && <div key={editingId || fileKey} className="editor-field editor-field-wide">
          <label>Ảnh câu hỏi <input type="file" accept="image/*" onChange={event => update("questionFile", event.target.files[0])} /></label>
          <label>Âm thanh câu hỏi <input type="file" accept="audio/*" onChange={event => update("audioFile", event.target.files[0])} /></label>
        </div>}
        <div className="editor-field editor-field-wide"><label htmlFor="story-editor-quiz-question">Câu hỏi <span className="editor-required-mark" aria-hidden="true">*</span></label><textarea id="story-editor-quiz-question" required rows="3" value={values.question} onChange={(event) => update("question", event.target.value)} placeholder="Bé vừa nhìn thấy điều gì?" /></div>
        <div className="editor-field editor-field-wide quiz-correct-answer-label"><span>Đáp án đúng <span className="editor-required-mark" aria-hidden="true">*</span></span><small>Chọn một lựa chọn làm đáp án chính xác.</small></div>
        {values.options.map((option, index) => <div className="editor-field editor-field-wide quiz-option-field" key={index}><label className="quiz-answer-label" htmlFor={`story-editor-quiz-option-${index}`}><span className="quiz-answer-index">{index + 1}</span> Đáp án {index + 1} <span className="editor-required-mark" aria-hidden="true">*</span></label><div className="quiz-option-input"><input id={`story-editor-quiz-option-${index}`} required value={option} onChange={(event) => updateOption(index, event.target.value)} placeholder="Nhập đáp án" /><label className={`quiz-correct-radio${values.correctIndex !== null && Number(values.correctIndex) === index ? " is-correct" : ""}`}><input type="radio" required name="quiz-correct-answer" aria-label={`Chọn đáp án ${index + 1} là đáp án đúng`} checked={values.correctIndex !== null && Number(values.correctIndex) === index} onChange={() => update("correctIndex", index)} /> Đúng</label></div></div>)}
        <div className="editor-field editor-field-wide"><label htmlFor="story-editor-quiz-feedback">Lời giải thích sau khi trả lời</label><textarea id="story-editor-quiz-feedback" rows="3" value={values.feedback} onChange={(event) => update("feedback", event.target.value)} placeholder="Một lời động viên ngắn cho bé." /></div>
      </div>
      {validationError && <p className="editor-field-error" role="alert">{validationError}</p>}
      {previewOpen && values.options.some(Boolean) && <div id="quiz-live-preview" className="quiz-live-preview"><div><p className="workspace-eyebrow">THỬ CÂU HỎI</p><strong>{values.question || "Câu hỏi chưa có nội dung"}</strong></div><div className="quiz-live-options">{values.options.map((option, index) => <button aria-pressed={previewChoice === index} disabled={!option.trim()} className={previewChoice === index ? "selected" : ""} type="button" key={index} onClick={() => setPreviewChoice(index)}>{option || `Lựa chọn ${index + 1}`}</button>)}</div>{previewChoice !== null && <p role="status" className={previewChoice === Number(values.correctIndex) && values.correctIndex !== null ? "quiz-preview-feedback quiz-preview-correct" : "quiz-preview-feedback"}>{previewChoice === Number(values.correctIndex) && values.correctIndex !== null ? "Chính xác! " + (values.feedback || "") : values.correctIndex === null ? "Hãy chọn đáp án đúng trong biểu mẫu." : "Hãy thử lại nhé!"}</p>}</div>}
      <div className="quiz-form-actions"><button className="workspace-button" type="button" onClick={saveQuiz} disabled={mutation.isPending || mutationOutcomeBlocked || !story.pages.length}><FloppyDisk size={16} aria-hidden="true" /> {mutation.isPending ? "Đang lưu..." : editingId ? "Lưu câu hỏi" : "Thêm câu hỏi"}</button><button className="workspace-button workspace-button-quiet" type="button" onClick={() => { setPreviewOpen((open) => !open); setPreviewChoice(null); }} aria-expanded={previewOpen} aria-controls="quiz-live-preview" disabled={!values.options.some(Boolean)}>{previewOpen ? "Đóng bản thử" : "Thử câu hỏi"}</button></div>
    </div>;

  return <EditorPanel className={`story-collection-editor${embedded ? " story-editor-embedded" : ""}`} isSaving={mutation.isPending} eyebrow="CÂU HỎI" title="Câu hỏi sau khi đọc" action={<span className="story-editor-count"><Question size={17} aria-hidden="true" /> {story.quizzes.length} câu</span>} hideHeading={embedded}>
    {!story.pages.length ? <div className="editor-empty"><h3>Tạo trang trước khi thêm câu hỏi</h3><Link className="workspace-button" to={`/content/stories/${storyId}/pages`}>Tạo trang đầu tiên</Link></div> : <>
      {embedded && <button className="workspace-button story-quiz-add-trigger" type="button" onClick={openNewQuizForm}><Question size={16} aria-hidden="true" /> Thêm câu hỏi</button>}
      {embedded && quizFormOpen && createPortal(<div className="story-quiz-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !mutation.isPending) void resetForm(); }}>{quizForm}</div>, document.body)}
      {!embedded && quizForm}
    </>}
    <EditorMutationMessage mutation={mutation} showSuccess={false} />
    {quizItems.length ? <div className="editor-list" aria-label="Danh sách câu hỏi">{quizItems.map((quiz) => {
      const answerIsValid = Number.isInteger(quiz.correctIndex) && quiz.correctIndex >= 0 && quiz.correctIndex < quiz.options.length;
      const page = story.pages.find((candidate) => candidate.id === quiz.pageId);
      return <article className="editor-item quiz-item" key={quiz.id}><div><span className="editor-item-index">{page ? `Trang ${page.order}` : "Trang chưa được gắn"}</span><h3>{quiz.question || "Câu hỏi chưa có nội dung"}</h3><ol>{quiz.options.map((option, index) => <li className={index === quiz.correctIndex ? "quiz-answer-correct" : ""} key={`${quiz.id}-${index}`}>{option}{index === quiz.correctIndex && <CheckCircle size={15} aria-label="Đáp án đúng" />}</li>)}</ol>{!answerIsValid && <p className="editor-field-error">Cần chọn một đáp án đúng trước khi lưu hoặc xuất bản.</p>}{quiz.linkConflict && <p className="editor-field-error">Liên kết trang chưa rõ. Hãy kiểm tra dữ liệu trước khi chỉnh sửa.</p>}{quiz.questionPicUrl && <img src={quiz.questionPicUrl} alt="Minh họa câu hỏi" width="120" loading="lazy" />}{quiz.feedback && <p>{quiz.feedback}</p>}{quiz.audioUrl && <audio controls preload="none" src={quiz.audioUrl} aria-label={`Nghe câu hỏi ${quiz.question || "trắc nghiệm"}`} />}</div><div className="editor-item-actions"><button className="icon-button" type="button" aria-label={`Sửa câu hỏi ${quiz.question || "chưa có nội dung"}`} onClick={() => beginEdit(quiz)} disabled={quiz.linkConflict || mutation.isPending || mutationOutcomeBlocked}><PencilSimple size={17} aria-hidden="true" /></button><button className="icon-button" type="button" aria-label={`Xóa câu hỏi ${quiz.question || "chưa có nội dung"}`} onClick={() => deleteQuiz(quiz)} disabled={quiz.linkConflict || mutation.isPending || mutationOutcomeBlocked}><Trash size={17} aria-hidden="true" /></button></div></article>;
    })}</div> : story.pages.length ? <div className="editor-empty"><p>Truyện chưa có câu hỏi.</p></div> : null}
  </EditorPanel>;
}
