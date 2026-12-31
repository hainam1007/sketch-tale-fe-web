export function branchLabel(page) {
  return [page.isStartPage && "Bắt đầu", page.isEndingPage && "Kết thúc",
    page.outgoingChoices?.length && `${page.outgoingChoices.length} nhánh`].filter(Boolean).join(" · ");
}

export function choiceError(pages, page, choice, id) {
  if (page.isEndingPage) return "Trang kết thúc không có lựa chọn đi tiếp.";
  const others = page.outgoingChoices.filter(item => item.id !== id);
  if (others.length >= 3) return "Mỗi trang tối đa 3 lựa chọn.";
  if (!choice.choiceText?.trim()) return "Nhập nội dung lựa chọn.";
  if (choice.targetPageId === page.id || !pages.some(item => item.id === choice.targetPageId)) return "Chọn một trang khác trong truyện.";
  if (others.some(item => item.targetPageId === choice.targetPageId)) return "Trang đích đã được chọn.";
  if (!Number.isInteger(choice.displayOrder) || choice.displayOrder < 1) return "Thứ tự phải là số nguyên dương.";
  if (others.some(item => item.displayOrder === choice.displayOrder)) return "Thứ tự đã được sử dụng.";
  return "";
}

// Only fill gaps, including when resuming after a partially completed operation.
export function linearPlan(pages) {
  const steps = [];
  for (const [index, page] of pages.entries()) {
    const next = pages[index + 1];
    const choices = page.outgoingChoices;
    if (!Array.isArray(choices) || (index && page.isStartPage) || (next && page.isEndingPage)
      || choices.length > 1 || choices.some(c => !next || c.targetPageId !== next.id || c.requiredCanFly || c.requiredCanSwim)
      || (!next && (page.choicePromptText || page.choicePromptAudioUrl))) return null;
    const pageId = page.id;
    const patch = {};
    if (!index && !page.isStartPage) patch.isStartPage = true;
    if (!next && !page.isEndingPage) patch.isEndingPage = true;
    if (Object.keys(patch).length) steps.push({ pageId, patch, label: `Trang ${index + 1} · ${branchLabel(patch)}` });
    if (next && !choices.length) steps.push({ pageId, choice: {
      targetPageId: next.id, choiceText: "Tiếp tục", displayOrder: 1, requiredCanFly: false, requiredCanSwim: false,
    }, label: `Trang ${index + 1} → Trang ${index + 2} · Tiếp tục` });
  }
  return steps;
}

export async function changeStart(previousId, pageId, write) {
  if (previousId) await write({ pageId: previousId, patch: { isStartPage: false } });
  try {
    await write({ pageId, patch: { isStartPage: true } });
  } catch (error) {
    if (!previousId || error.mutationAccepted || error.mutationOutcomeUnknown) throw error;
    try {
      await write({ pageId: previousId, patch: { isStartPage: true } });
    } catch {
      throw new Error("Không thể khôi phục trang bắt đầu. Tải lại truyện và kiểm tra điểm bắt đầu trước khi tiếp tục.");
    }
    throw new Error("Chưa đổi được trang bắt đầu. Đã khôi phục trang cũ.");
  }
}
