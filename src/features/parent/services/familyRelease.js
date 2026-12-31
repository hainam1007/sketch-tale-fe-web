import { withCleanDraft } from "./familyDraftLock";
import { requireFamilyConnection } from "./parentSession";
import { apiRequest } from "../../../lib/api/httpClient";
import { familyStoriesQuery } from "./familyStoryService";
import { parentProfileService } from "./parentProfileService";
import { checkGraph, loadDraft } from "./familyEditor";

const get = (path, signal) => apiRequest({ path, signal, forceReal: true });
const same = (id, expected) =>
  typeof id === "string" && id.toLowerCase() === expected.toLowerCase();
const fail = (message) => {
  throw new Error(message);
};
const pathFor = (id) => "/story-custom/" + encodeURIComponent(id);
const target = { publish: "Active", unpublish: "Draft", remove: "Inactive" };
export const flags = [
  "confirmStoryPages",
  "confirmChoices",
  "confirmVocabulary",
  "confirmQuiz",
  "acceptResponsibility",
];

async function readState(userId, id, signal) {
  const story = await get(pathFor(id), signal);
  if (
    !same(story?.id, id) ||
    !same(story.createBy, userId) ||
    typeof story.title !== "string"
  )
    fail("Không thể xác nhận truyện của tài khoản này.");
  const status = Number.isInteger(story.status)
    ? ["Draft", "Pending", "Active", "Inactive"][story.status]
    : story.status;
  return { ...story, status };
}

export async function reviewBook(userId, id, action, signal) {
  if (action === "publish") return loadDraft(userId, id, signal);
  const story = await readState(userId, id, signal);
  if (story.status !== (action === "remove" ? "Draft" : "Active"))
    fail("Trạng thái truyện đã thay đổi. Hãy mở lại thư viện.");
  return { story };
}

// This is a reference price, never a quote. Only an existing spend that
// satisfies the backend's HasCustomStoryChargeAsync predicate permits a replay.
export async function readCredits(userId, id, signal) {
  const profile = await get("/auth/profile", signal);
  const balance = profile?.parentProfile?.remainingMonthlyCredit;
  if (
    !same(profile?.id, userId) ||
    !same(profile.parentProfile?.id, userId) ||
    profile.role !== "Parent" ||
    !Number.isSafeInteger(balance) ||
    balance < 0
  )
    fail("Chưa xác minh được số dư của phụ huynh.");
  const [logs, costs] = await Promise.all([
    get(
      "/credit-transaction-logs/parent-profile/" + encodeURIComponent(userId),
      signal,
    ),
    get("/credit-costs", signal).catch(() => null),
  ]);
  if (
    !Array.isArray(logs) ||
    logs.some((row) => !same(row?.parentProfileId, userId))
  )
    fail("Không xác minh được lịch sử credit.");
  const marker = "(StoryCustomId: " + id.toLowerCase() + ")";
  const charges = logs.filter(
    (row) =>
      row.featureKey === "CustomStory" &&
      [1, "Spend"].includes(row.actionType) &&
      typeof row.description === "string" &&
      row.description.endsWith(marker),
  );
  const paid = charges[0];
  if (
    charges.length > 1 ||
    (paid &&
      (!paid.id ||
        !Number.isSafeInteger(paid.amount) ||
        paid.amount < 0 ||
        !Number.isSafeInteger(paid.creditBefore) ||
        !Number.isSafeInteger(paid.creditAfter) ||
        paid.creditBefore - paid.creditAfter !== paid.amount))
  )
    fail("Giao dịch chưa khớp. Vui lòng liên hệ hỗ trợ trước khi xuất bản.");
  const prices = Array.isArray(costs)
    ? costs.filter(
        (row) => row?.isActive === true && row.featureKey === "CustomStory",
      )
    : [];
  const cost =
    prices.length === 1 &&
    Number.isSafeInteger(prices[0].cost) &&
    prices[0].cost >= 0
      ? prices[0].cost
      : null;
  return { balance, cost, charge: paid?.id || null };
}

export async function applyRelease({
  userId,
  id,
  action,
  review,
  credits,
  checks,
  guard,
  mark,
}) {
  const run = async () => {
    guard();
    requireFamilyConnection();
    if (sessionStorage.getItem(JSON.stringify(["family-draft", userId, id])))
      fail("Hãy lưu hoặc hủy phần chỉnh sửa còn dở.");
    const latest = await reviewBook(userId, id, action);
    if (JSON.stringify(latest) !== JSON.stringify(review))
      fail("Truyện vừa thay đổi. Hãy tải lại và rà soát lại.");
    const publish = action === "publish";
    if (publish) {
      if (
        checkGraph(latest).length ||
        !flags.every((key) => checks[key] === true)
      )
        fail("Cần rà soát lại đầy đủ nội dung.");
      const now = await readCredits(userId, id);
      if (
        !now.charge ||
        now.charge !== credits?.charge ||
        now.balance !== credits.balance
      )
        fail(
          "Dữ liệu credit thay đổi hoặc chưa xác nhận được lần thanh toán trước. Hãy tải lại.",
        );
    }
    return withCleanDraft(userId, id, async () => {
      guard();
      if (sessionStorage.getItem(JSON.stringify(["family-draft", userId, id])))
        fail("Bản tạm vừa thay đổi, hãy kiểm tra lại.");
      const receipt = {
        action,
        charge: credits?.charge,
        balance: credits?.balance,
      };
      if (sessionStorage.getItem(JSON.stringify(["release", userId, id])))
        fail("Đang chờ đối soát lần gửi trước. Hãy tải lại trang.");
      requireFamilyConnection();
      mark(receipt);
      await apiRequest({
        path: pathFor(id) + (action === "remove" ? "" : "/" + action),
        method: action === "remove" ? "DELETE" : "POST",
        forceReal: true,
        skipRefresh: true,
        body: publish
          ? Object.fromEntries(flags.map((key) => [key, checks[key]]))
          : undefined,
      });
      return receipt;
    });
  };
  return navigator.locks
    ? navigator.locks.request("family-draft:" + userId + ":" + id, run)
    : run();
}

export async function verifyRelease(userId, id, receipt, guard) {
  guard();
  const { action } = receipt;
  const story = await readState(userId, id);
  if (story.status !== target[action])
    fail("Chưa xác nhận được trạng thái mới của truyện.");
  const mine = await familyStoriesQuery(userId).queryFn({});
  const book = mine.find((item) => same(item.id, id));
  if (action === "remove" ? !!book : book?.status !== target[action])
    fail("Thư viện chưa đồng bộ với trạng thái truyện.");
  if (action === "publish") {
    const now = await readCredits(userId, id);
    if (now.charge !== receipt.charge || now.balance !== receipt.balance)
      fail(
        "Truyện đã xuất bản nhưng số dư hoặc giao dịch đã thay đổi. Hãy kiểm tra lịch sử credit.",
      );
  }
  if (action !== "remove") {
    guard();
    const children = await parentProfileService.list({ user: { id: userId } });
    for (const child of children) {
      guard();
      const books = await familyStoriesQuery(userId, child.id).queryFn({});
      if (books.some((item) => same(item.id, id)) !== (action === "publish"))
        fail("Danh sách của bé chưa đồng bộ.");
    }
  }
  guard();
  return story;
}
