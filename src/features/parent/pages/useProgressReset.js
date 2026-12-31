import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { childLearningService } from "../services/childLearningService";
import { createParentSessionGuard } from "../services/parentSession";

const sameId = (a, b) => typeof a === "string" && a.toLowerCase() === b.toLowerCase();
const fullLimits = row => ["dailyTimeLimitMinutes", "dailyCharacterLimit"].every(
  key => Number.isInteger(row?.[key]) && row[key] >= 0
) && row.remainingTimeLimitMinutes === row.dailyTimeLimitMinutes &&
  row.remainingCharacterLimit === row.dailyCharacterLimit;
const cleared = row => row?.isLearned === false && row.totalListenCount === 0;

const limits = {
  queries: ["child-daily-usage-today", "child-daily-usage", "child-daily-usage-date"],
  send: childId => childLearningService.resetDailyLimits({ childId }),
  verify(ack, childId, target, current) {
    if (!sameId(ack?.childProfileId, childId) || !ack.logDate || !fullLimits(ack)) {
      return "Không thể xác nhận phản hồi khôi phục hạn mức cho bé đang xem.";
    }
    if (!fullLimits(current) || current.logDate !== ack.logDate ||
        current.remainingTimeLimitMinutes !== ack.remainingTimeLimitMinutes ||
        current.remainingCharacterLimit !== ack.remainingCharacterLimit) {
      return "Hạn mức đọc lại chưa khớp với kết quả khôi phục. Hãy kiểm tra số liệu hiện tại trước khi tiếp tục.";
    }
  },
  success: "Đã khôi phục hạn mức hôm nay.",
  retry: "Kiểm tra lại hạn mức",
};

const word = {
  queries: ["child-vocabulary-progress", "child-vocabulary-detail", "child-vocabulary-story", "child-vocabulary-page"],
  send: (_, target) => childLearningService.resetVocabulary({ progressId: target.id }),
  verify(ack, childId, target, current, detail) {
    const matches = row => sameId(row?.childProfileId, childId) &&
      sameId(row.id, target.id) && sameId(row.vocabularyTemplateId, target.vocabularyTemplateId);
    if (!matches(ack) || !cleared(ack)) {
      return "Không thể xác nhận phản hồi đặt lại cho từ đã chọn.";
    }
    const row = current?.vocabularies.find(matches);
    if (!cleared(row) || (detail && !cleared(detail))) {
      return "Tiến độ đọc lại chưa khớp với kết quả đặt lại. Hãy kiểm tra từ đã chọn trước khi tiếp tục.";
    }
  },
  success: "Đã đặt lại tiến độ từ vựng.",
  retry: "Kiểm tra lại tiến độ",
};

export function useProgressReset(kind, userId, childId) {
  const client = useQueryClient();
  const [checkSession] = useState(createParentSessionGuard);
  const action = kind === "limits" ? limits : word;
  const key = name => [name, userId, childId];
  const mutation = useMutation({
    retry: false,
    mutationFn: async ({ target, accepted }) => {
      checkSession();
      // Once PUT returns, retry only the reads, even if the response body was empty.
      const ack = accepted ? accepted.ack : await action.send(childId, target);
      checkSession();
      const keys = action.queries.map(key);
      await Promise.all(keys.map(queryKey => client.invalidateQueries({ queryKey })));
      checkSession();
      const primary = client.getQueryState(keys[0]);
      const detailKey = target && [...keys[1], target.vocabularyTemplateId];
      const detailQuery = detailKey && client.getQueryCache().find({ queryKey: detailKey });
      const detail = detailQuery?.isActive() ? detailQuery.state : null;
      const warning = primary?.status !== "success" || primary.isInvalidated || (detail && (detail.status !== "success" || detail.isInvalidated))
        ? "Máy chủ đã nhận yêu cầu nhưng chưa tải lại được dữ liệu. Hãy kiểm tra lại."
        : action.verify(ack, childId, target, primary.data, detail?.data);
      return { ack, target, warning };
    },
  });
  const warning = mutation.data?.warning;
  return {
    blocked: mutation.isPending || Boolean(warning) || mutation.error?.code === "SESSION_CHANGED",
    submit: target => mutation.mutate({ target }),
    retry: () => mutation.mutate({ target: mutation.data.target, accepted: mutation.data }),
    dismiss: mutation.reset,
    retryLabel: action.retry,
    warning,
    error: mutation.error?.message,
    status: mutation.isPending ? "Đang kiểm tra kết quả…" : mutation.isSuccess && !warning ? action.success : "",
  };
}
