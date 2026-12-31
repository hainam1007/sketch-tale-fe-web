import ReaderActivityRetry from "../../content/components/ReaderActivityRetry";
import ReaderActivityAudio from "../../content/components/ReaderActivityAudio";
import { useLayoutEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle, Sparkle, XCircle } from "@phosphor-icons/react";
import { useAuth } from "../../auth/useAuth";
import { getReaderQuizzes } from "../services/parentReaderActivities";

// Practice only. No reading-log/scoring mutation or Child impersonation.
export default function ParentReaderActivities({ story, page, isLastPage, isPageComplete = false }) {
  const { user } = useAuth();
  const quizzes = useQuery({
    queryKey: ["reader-quizzes", user.id, story.id, story.pages.map(item => [item.id, item.compositionJson])],
    queryFn: ({ signal }) => getReaderQuizzes({ story, signal }),
    staleTime: 30_000,
  });
  // A failed refetch leaves the previous data in cache. Keep local progress, but
  // don't let an outdated modal cover the retry action or accept more answers.
  const loading = quizzes.isPending || (quizzes.isError && quizzes.isFetching);
  return <>
    <ReaderActivityRetry
      status={quizzes.isPaused ? "Sẽ tải lại câu hỏi khi có mạng." : loading ? "Đang tải câu hỏi…" : ""}
      error={quizzes.isError ? "Không tải được câu hỏi." : ""}
      label="Thử tải lại câu hỏi"
      buttonClass="parent-text-link"
      successTarget={button => button.closest(".parent-reader-shell")?.querySelector(".parent-reader-playback")}
      onRetry={() => quizzes.refetch({ cancelRefetch: false })}
    />
    <ReaderQuizActivities quizzes={quizzes.data || []} page={page} isLastPage={isLastPage}
      isPageComplete={isPageComplete && !quizzes.isError} />
  </>;
}

// A question can be edited without changing its ID.
function quizVersion(quiz) {
  return JSON.stringify([quiz.id, quiz.question, quiz.options, quiz.correctIndex, quiz.imageUrl, quiz.audioUrl]);
}

// A delayed quiz should not interrupt replay, pronunciation or another control.
function readerIsBusy(dialog) {
  const shell = dialog.closest(".parent-reader-shell");
  const focus = document.activeElement;
  if (focus !== document.body && !(shell?.contains(focus) &&
      focus.matches(".parent-reader-playback, .parent-video-screen, [data-reader-play]"))) return true;
  return Boolean(shell?.querySelector('[data-reader-playing="true"]')) ||
    Array.from(shell?.querySelectorAll("audio") ?? []).some(audio => !audio.paused && !audio.ended);
}

// Shared presentation for saved Content previews and published Parent stories.
export function ReaderQuizActivities({ quizzes, page, isLastPage, isPageComplete = false }) {
  const [answer, setAnswer] = useState(null);
  const [currentId, setCurrentId] = useState(null);
  const [completed, setCompleted] = useState(() => new Map());
  const [mode, setMode] = useState("open");
  const explicitOpen = useRef(false);
  const dialogRef = useRef(null);
  const resumeRef = useRef(null);
  const preferredOption = useRef(null);
  const returnTarget = useRef(null);
  const visibleQuizzes = quizzes.filter(quiz => quiz.pageId?.toLowerCase() === page.id?.toLowerCase() || (!quiz.pageId && isLastPage));
  // Keep the current question through reordering. Visit other unfinished items in server order.
  const pending = visibleQuizzes.filter(quiz => !completed.has(quiz.id) || completed.get(quiz.id) !== quizVersion(quiz));
  const activeQuiz = pending.find(quiz => quiz.id === currentId) ?? pending[0];
  const nextId = activeQuiz?.id ?? null;
  if (isPageComplete && currentId !== nextId) setCurrentId(nextId);
  const questionKey = activeQuiz && quizVersion(activeQuiz);
  const progress = visibleQuizzes.length - pending.length;
  const hasAnswered = answer !== null && answer.key === questionKey;
  if (answer && !hasAnswered) setAnswer(null);
  const isCorrect = hasAnswered && answer.index === Number(activeQuiz.correctIndex);
  const available = isPageComplete && Boolean(activeQuiz);
  const showQuiz = available && mode === "open";
  const canResume = available && !showQuiz;

  useLayoutEffect(() => {
    if (!showQuiz) {
      if (mode === "ready") return;
      if (resumeRef.current && mode === "paused") resumeRef.current.focus();
      else if (document.activeElement === document.body) returnTarget.current?.focus();
      return;
    }
    const dialog = dialogRef.current;
    if (!explicitOpen.current && readerIsBusy(dialog)) {
      setMode("ready");
      return;
    }
    explicitOpen.current = false;
    if (!returnTarget.current?.isConnected) {
      const source = document.activeElement;
      returnTarget.current = source !== document.body && !dialog.contains(source)
        ? source : dialog.closest(".parent-reader-shell")?.querySelector(".parent-video-screen");
    }
    dialog.dispatchEvent(new Event("reader-quiz-open", { bubbles: true }));
    dialog.showModal();
    return () => dialog.close();
  }, [showQuiz, canResume, mode]);

  useLayoutEffect(() => {
    if (showQuiz && dialogRef.current?.open) preferredOption.current?.focus();
  }, [showQuiz, questionKey, hasAnswered]);

  function openPractice() {
    explicitOpen.current = true;
    setMode("open");
  }

  function answerQuiz(index) {
    setAnswer({ key: questionKey, index });
  }

  function continueQuiz() {
    if (!isCorrect) {
      setAnswer(null);
      return;
    }
    setCompleted(previous => new Map(previous).set(activeQuiz.id, questionKey));
    setAnswer(null);
    if (pending.length === 1) setMode("complete");
  }

  return <section className="parent-reader-activities" aria-label="Cùng bé ôn lại">
    {canResume && <button className="workspace-button" type="button" ref={resumeRef} onClick={openPractice}>
      {mode === "ready" ? "Bắt đầu ôn tập" : "Tiếp tục ôn tập"}
    </button>}
    {showQuiz && <dialog className="parent-reader-quiz-backdrop" ref={dialogRef}
      aria-labelledby="parent-reader-quiz-title" aria-describedby="parent-reader-quiz-question"
      onCancel={event => { event.preventDefault(); setMode("paused"); }}
      onMouseDown={event => { if (event.target === event.currentTarget) setMode("paused"); }}>
      <section className="parent-reader-quiz-dialog">
        <div className="parent-reader-quiz-heading">
          <span className="parent-reader-quiz-icon"><Sparkle size={23} weight="fill" aria-hidden="true" /></span>
          <span className="parent-reader-quiz-count">Câu {progress + 1} / {visibleQuizzes.length}</span>
        </div>
        <p className="parent-reader-quiz-eyebrow">CÙNG BÉ ÔN LẠI</p>
        <h2 id="parent-reader-quiz-title">Bé nhớ câu chuyện chứ?</h2>
        <p className="parent-reader-quiz-question" id="parent-reader-quiz-question">{activeQuiz.question}</p>
        {activeQuiz.imageUrl && <img className="parent-reader-quiz-image" src={activeQuiz.imageUrl} alt="Minh họa cho câu hỏi" />}
        {activeQuiz.audioUrl && <ReaderActivityAudio
          key={JSON.stringify([activeQuiz.id, activeQuiz.audioUrl])}
          className="parent-reader-quiz-audio"
          src={activeQuiz.audioUrl}
          label={`Nghe câu hỏi ${activeQuiz.question}`}
          errorMessage="Không phát được âm thanh câu hỏi."
        />}
        <div className="parent-reader-quiz-options">
          {activeQuiz.options.map((option, index) => {
            const selected = hasAnswered && answer.index === index;
            const correct = index === Number(activeQuiz.correctIndex);
            const resultClass = hasAnswered && selected ? (isCorrect ? " is-correct" : " is-incorrect") : "";
            return <button className={`parent-reader-quiz-option${resultClass}`} key={`${activeQuiz.id}-${index}`} type="button" ref={index === (hasAnswered ? answer.index : 0) ? preferredOption : null} aria-pressed={selected} onClick={() => answerQuiz(index)}>
              <span className="parent-reader-quiz-option-letter">{String.fromCharCode(65 + index)}</span>
              <span>{option}</span>
              {hasAnswered && selected && (isCorrect ? <CheckCircle size={21} weight="fill" aria-hidden="true" /> : <XCircle size={21} weight="fill" aria-hidden="true" />)}
              {hasAnswered && !isCorrect && correct && <CheckCircle className="parent-reader-quiz-correct-hint" size={20} weight="fill" aria-label="Đáp án đúng" />}
            </button>;
          })}
        </div>
        {hasAnswered && <div className={`parent-reader-quiz-feedback${isCorrect ? " is-correct" : " is-incorrect"}`} role="status" aria-live="polite">
          {isCorrect ? <CheckCircle size={23} weight="fill" aria-hidden="true" /> : <XCircle size={23} weight="fill" aria-hidden="true" />}
          <div><strong>{isCorrect ? "Tuyệt lắm, chính xác rồi!" : "Chưa đúng, mình thử lại nhé!"}</strong><span>{isCorrect ? (activeQuiz.feedback || "Bé nhớ rất tốt nội dung câu chuyện.") : "Bé chọn một đáp án khác nha."}</span></div>
        </div>}
        <div className="parent-reader-quiz-actions">
          <button className="workspace-button workspace-button-quiet" type="button" onClick={() => setMode("paused")}>Để sau</button>
          {hasAnswered && <button className="workspace-button" type="button" onClick={continueQuiz}>
            {isCorrect ? (pending.length > 1 ? "Câu tiếp theo" : "Hoàn thành") : "Thử lại"}
          </button>}
        </div>
      </section>
    </dialog>}
  </section>;
}
