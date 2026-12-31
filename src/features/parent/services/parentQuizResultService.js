import { ApiError } from "../../../lib/api/errors";
import { moduleApiRequest, moduleApiModes } from "../../../lib/api/featureApi";

function read(value, camelName, pascalName = `${camelName[0].toUpperCase()}${camelName.slice(1)}`) {
  return value?.[camelName] ?? value?.[pascalName];
}

function invalidResponse() {
  return new ApiError({
    status: 502,
    code: "PARENT_QUIZ_RESULTS_RESPONSE_INVALID",
    message: "Chưa thể tải lịch sử câu hỏi của bé. Vui lòng thử lại.",
  });
}

function finiteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function mapAnswer(answer, childProfileId) {
  const id = read(answer, "id");
  const answerChildId = read(answer, "childProfileId");
  const readingLogId = read(answer, "readingLogId");
  // GET history aliases custom question ids to storyQuizTemplateId.
  // A removed question can leave only the recorded answer and an empty GUID.
  const rawId = read(answer, "storyQuizTemplateId");
  const questionId = rawId === "00000000-0000-0000-0000-000000000000" ? null : rawId;
  const selectedOptionIndex = read(answer, "selectedOptionIndex");
  const correctOptionIndex = read(answer, "correctOptionIndex");
  const responseTimeSeconds = read(answer, "responseTimeSeconds");
  const options = read(answer, "options");
  const questionText = read(answer, "questionText");
  const questionPicUrl = read(answer, "questionPicUrl");
  const isCorrect = read(answer, "isCorrect");
  const missingQuestion = Array.isArray(options) && !options.length && !questionText;
  if (
    typeof id !== "string" || !id.trim() ||
    typeof answerChildId !== "string" ||
    answerChildId.toLowerCase() !== childProfileId.toLowerCase() ||
    typeof readingLogId !== "string" || !readingLogId.trim() ||
    (!(missingQuestion && questionId == null) && (typeof questionId !== "string" || !questionId.trim())) ||
    !Number.isInteger(selectedOptionIndex) ||
    !Number.isInteger(correctOptionIndex) ||
    selectedOptionIndex < 0 ||
    correctOptionIndex < 0 ||
    !Number.isInteger(responseTimeSeconds) ||
    responseTimeSeconds < 0 ||
    typeof questionText !== "string" && questionText != null ||
    typeof questionPicUrl !== "string" && questionPicUrl != null ||
    typeof isCorrect !== "boolean" ||
    !Array.isArray(options) ||
    options.some((option) => typeof option !== "string") ||
    (!missingQuestion && (selectedOptionIndex >= options.length || correctOptionIndex >= options.length))
  ) {
    throw invalidResponse();
  }

  return {
    id,
    readingLogId,
    questionId,
    optionsMatchResult: !missingQuestion && (selectedOptionIndex === correctOptionIndex) === isCorrect,
    questionText: questionText ?? "",
    questionPicUrl: questionPicUrl ?? "",
    options,
    selectedOptionIndex,
    correctOptionIndex,
    isCorrect,
    responseTimeSeconds,
  };
}

// The API rounds to one decimal place. Allow both midpoint conventions.
function matchesPercent(value, count, total) {
  return Math.abs(value - (total ? count * 100 / total : 0)) <= 0.05000001;
}

function mapSummary(summary, childProfileId) {
  const readingLogId = read(summary, "readingLogId");
  const responseChildId = read(summary, "childProfileId");
  const totalQuestions = read(summary, "totalQuestions");
  const totalAnswered = read(summary, "totalAnswered");
  const totalCorrectAnswers = read(summary, "totalCorrectAnswers");
  const completionPercentage = read(summary, "completionPercentage");
  const accuracyPercentage = read(summary, "accuracyPercentage");
  const stars = read(summary, "stars");
  const rawAnswers = read(summary, "answers");
  if (
    typeof readingLogId !== "string" || !readingLogId.trim() ||
    typeof responseChildId !== "string" ||
    responseChildId.toLowerCase() !== childProfileId.toLowerCase() ||
    !Number.isInteger(totalQuestions) ||
    !Number.isInteger(totalAnswered) ||
    !Number.isInteger(totalCorrectAnswers) ||
    totalQuestions < 0 ||
    totalAnswered < 0 ||
    totalCorrectAnswers < 0 ||
    totalCorrectAnswers > totalAnswered ||
    totalAnswered > totalQuestions ||
    !finiteNumber(completionPercentage) ||
    !finiteNumber(accuracyPercentage) ||
    completionPercentage < 0 ||
    completionPercentage > 100 ||
    accuracyPercentage < 0 ||
    accuracyPercentage > 100 ||
    !Number.isInteger(stars) ||
    stars < 0 ||
    stars > 3 ||
    typeof read(summary, "isQuizCompleted") !== "boolean" ||
    !Array.isArray(rawAnswers)
  ) {
    throw invalidResponse();
  }

  const answers = rawAnswers.map((answer) => mapAnswer(answer, childProfileId));
  const questionIds = answers.filter(answer => answer.questionId).map(answer => answer.questionId.toLowerCase());
  if (
    answers.length !== totalAnswered ||
    answers.filter(answer => answer.isCorrect).length !== totalCorrectAnswers ||
    answers.some(answer => answer.readingLogId.toLowerCase() !== readingLogId.toLowerCase()) ||
    new Set(answers.map(answer => answer.id.toLowerCase())).size !== answers.length ||
    new Set(questionIds).size !== questionIds.length ||
    !matchesPercent(accuracyPercentage, totalCorrectAnswers, totalAnswered) ||
    !matchesPercent(completionPercentage, totalAnswered, totalQuestions) ||
    read(summary, "isQuizCompleted") !== (totalQuestions > 0 && totalAnswered === totalQuestions)
  ) throw invalidResponse();
  return {
    readingLogId,
    totalQuestions,
    totalAnswered,
    totalCorrectAnswers,
    completionPercentage,
    accuracyPercentage,
    isQuizCompleted: read(summary, "isQuizCompleted"),
    stars,
    answers,
  };
}

export const parentQuizResultService = {
  async listForChild({ childProfileId, signal }) {
    if (moduleApiModes.parentQuizResults !== "real") {
      throw new ApiError({
        status: 503,
        code: "PARENT_QUIZ_RESULTS_API_DISABLED",
        message: "Kết quả bài tập của bé hiện chưa khả dụng. Vui lòng thử lại sau.",
      });
    }
    if (typeof childProfileId !== "string" || !childProfileId) {
      throw new ApiError({ status: 400, code: "CHILD_PROFILE_ID_MISSING", message: "Không tìm thấy hồ sơ bé cần tải kết quả quiz." });
    }

    const response = await moduleApiRequest("parentQuizResults", {
      path: `/child-quiz-answers/child-profiles/${encodeURIComponent(childProfileId)}`,
      signal,
    });
    if (!Array.isArray(response)) throw invalidResponse();
    const summaries = response.map(summary => mapSummary(summary, childProfileId));
    if (new Set(summaries.map(item => item.readingLogId.toLowerCase())).size !== summaries.length) throw invalidResponse();
    return summaries;
  },
};
