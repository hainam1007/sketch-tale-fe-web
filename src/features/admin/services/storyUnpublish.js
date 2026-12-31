import { onlineManager } from "@tanstack/react-query";
import { apiRequest } from "../../../lib/api/httpClient";
import { adminService } from "./adminService";

const matches = (a, b) =>
  typeof a === "string" &&
  !!a.trim() &&
  typeof b === "string" &&
  a.toLowerCase() === b.toLowerCase();
const changed =
  "Nội dung đã thay đổi. Hãy làm mới dữ liệu và kiểm tra lại trước khi gỡ.";
const request = (path, options) =>
  apiRequest({ path, forceReal: true, ...options });
const isDraft = (value) => [0, "Draft", "draft", "0"].includes(value);
export const isActiveStory = (value) =>
  [2, "Active", "active", "2"].includes(value);

export function unpublishKey(userId, id) {
  return JSON.stringify(["admin-unpublish", userId, id.toLowerCase()]);
}

async function checkReport(report, story, signal) {
  const latest = await adminService.getContentReportRecord({
    reportId: report.id,
    signal,
  });
  const fields = [
    "targetType",
    "targetId",
    "reason",
    "status",
    "updatedAt",
    "createdAt",
    "createBy",
    "targetOwnerId",
  ];
  if (fields.some((key) => latest[key] !== report[key]))
    throw new Error(changed);
  if (latest.targetType === 1 && matches(latest.targetId, story.id)) return;
  if (latest.targetType !== 2) throw new Error(changed);
  const page = await request(
    "/storypage-template/page/" + encodeURIComponent(latest.targetId),
    { signal },
  );
  if (
    !matches(page?.id ?? page?.Id, latest.targetId) ||
    !matches(page?.storyTemplateId ?? page?.StoryTemplateId, story.id) ||
    (page.pageNumber ?? page.PageNumber) !== story.pageNumber ||
    (page.updatedAt ?? page.UpdatedAt) !== story.pageUpdatedAt
  )
    throw new Error(changed);
}

export function unpublishStory(options) {
  const key = unpublishKey(options.userId, options.story.id);
  if (!navigator.locks) return runUnpublish(options);
  return navigator.locks.request(key, { ifAvailable: true }, (lock) => {
    if (!lock)
      throw new Error(
        "Một tab khác đang xử lý truyện này. Hãy làm mới trước khi tiếp tục.",
      );
    return runUnpublish(options);
  });
}

async function runUnpublish({
  userId,
  story,
  report,
  guard,
  signal,
  verifyOnly,
}) {
  const key = unpublishKey(userId, story.id);
  const path = "/story-template/stories/" + encodeURIComponent(story.id);
  const check = () => {
    guard();
    signal.throwIfAborted();
    if (!onlineManager.isOnline() || navigator.onLine === false)
      throw new Error("Bạn đang ngoại tuyến. Hãy kiểm tra lại khi có mạng.");
  };
  check();
  let sent = false;
  let confirmed = false;
  if (!verifyOnly && !sessionStorage.getItem(key)) {
    if (report) await checkReport(report, story, signal);
    check();
    const current = await request(path, { signal });
    check();
    if (
      !matches(current?.id ?? current?.Id, story.id) ||
      !isActiveStory(current.status ?? current.Status) ||
      (current.title ?? current.Title) !== story.title ||
      (story.updatedAt &&
        (current.updatedAt ??
          current.UpdatedAt ??
          current.createdAt ??
          current.CreatedAt) !== story.updatedAt)
    )
      throw new Error(changed);
    if (sessionStorage.getItem(key))
      throw new Error("Đang chờ kiểm tra lần gỡ trước.");
    // Persist before sending so a reload can only recheck, never replay the POST.
    sessionStorage.setItem(key, "pending");
    sent = true;
    try {
      const result = await request(
        "/story-template/" + encodeURIComponent(story.id) + "/unpublish",
        { method: "POST", skipRefresh: true },
      );
      confirmed =
        matches(result?.storyTemplateId ?? result?.StoryTemplateId, story.id) &&
        isDraft(result.status ?? result.Status);
    } catch (error) {
      // A session change after sending does not confirm rejection by the server.
      if (error.code === "SESSION_CHANGED") throw error;
      if ([400, 401, 403, 404, 409].includes(error.status)) {
        sessionStorage.removeItem(key);
        if (error.status === 409) throw new Error(changed);
        throw error;
      }
      // A timeout or gateway error does not establish whether the write succeeded.
    }
  }
  guard();
  const saved = await request(path);
  guard();
  if (
    !matches(saved?.id ?? saved?.Id, story.id) ||
    !isDraft(saved.status ?? saved.Status)
  )
    throw new Error("Chưa xác nhận được trạng thái bản nháp.");
  sessionStorage.removeItem(key);
  return sent && confirmed
    ? "Đã chuyển về bản nháp."
    : "Truyện hiện ở trạng thái bản nháp.";
}
