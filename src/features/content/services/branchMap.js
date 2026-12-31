import { inspectGraph } from "./storyGraph.js";
import { readerGraph } from "./readerBranches.js";

export const W = 184,
  H = 168;
export const abilities = [
  "Mọi nhân vật",
  "Biết bay",
  "Biết bơi",
  "Biết bay và bơi",
];
export const skill = (c) =>
  Number(!!c.requiredCanFly) + 2 * Number(!!c.requiredCanSwim);
export function trial(pages, mode) {
  return readerGraph(pages, [
    { storyRoleType: 0, canFly: !!(mode & 1), canSwim: !!(mode & 2) },
  ]);
}
export function describe(p) {
  return (
    (p.text ?? p.rawText)?.trim().replace(/\s+/g, " ").slice(0, 80) ||
    p.choicePromptText ||
    "Chưa có phụ đề"
  );
}

export function mapModel(story) {
  const pages = story.pages.map((p, i) => ({
    ...p,
    pageNumber: i + 1,
    pageId: p.id,
    rawText: p.text ?? p.rawText,
    outgoingChoices: [...p.outgoingChoices].sort(
      (a, b) => a.displayOrder - b.displayOrder,
    ),
  }));
  // Keep incomplete links editable. Only complete links can establish reachability.
  const nodes = pages.map((p) => ({
    ...p,
    outgoingChoices: p.outgoingChoices.filter((c) => c.targetPageId),
  }));
  const graph = inspectGraph(
    {
      storyTemplateId: story.id,
      nodes,
      isGraphValid: true,
      validationWarnings: [],
    },
    story.id,
  );
  const byId = new Map(pages.map((p) => [p.id, p]));
  const incoming = new Map(pages.map((p) => [p.id, []]));
  const warnings = [];
  const ordinary = trial(pages, 0);
  let count = 0;
  for (const p of pages) {
    for (const c of p.outgoingChoices) {
      count++;
      incoming.get(c.targetPageId)?.push(p);
      const warn = (message) =>
        warnings.push({
          pageId: p.id,
          choice: c,
          message: "Trang " + p.pageNumber + " · " + message,
        });
      if (!c.choiceText?.trim()) warn("Bổ sung nội dung lựa chọn.");
      if (!Number.isInteger(c.displayOrder) || c.displayOrder < 1)
        warn("Sửa thứ tự lựa chọn.");
      if (!byId.has(c.targetPageId)) warn("Chọn lại trang đích.");
      if (c.sourcePageId !== p.id) warn("Kiểm tra lại trang nguồn.");
    }
    if (
      ordinary.exits?.size &&
      !ordinary.exits.has(p.id) &&
      !graph.issues.some((i) => i.pageId === p.id)
    )
      warnings.push({
        pageId: p.id,
        message:
          "Trang " +
          p.pageNumber +
          " · Nhân vật thường không thể tới kết thúc.",
      });
  }
  const isolated = pages.filter(
    (p) =>
      !p.isStartPage &&
      (graph.depths.size
        ? !graph.depths.has(p.id)
        : !incoming.get(p.id).length),
  );
  const issues = graph.issues.map((i) => ({
    ...i,
    message: i.message
      .replace(/ \(Is(?:Start|Ending)Page = true\)/g, "")
      .replace(" (trang mồ côi)", ""),
    pageId:
      i.pageId ?? (i.message.includes("kết thúc") ? pages.at(-1) : pages[0]).id,
  }));
  return {
    pages,
    byId,
    incoming,
    count,
    isolated,
    issues,
    warnings,
    ends: pages.filter((p) => p.isEndingPage).length,
    depths: graph.depths,
  };
}

export function arrange({ pages, depths }) {
  const levels = new Map();
  const last = depths.size ? Math.max(...depths.values()) + 1 : 0;
  let orphan = 0;
  for (const p of pages) {
    const level = depths.get(p.id) ?? last + Math.floor(orphan++ / 3);
    if (!levels.has(level)) levels.set(level, []);
    levels.get(level).push(p);
  }
  const rows = Math.max(...Array.from(levels.values(), (l) => l.length));
  const positions = {};
  for (const [level, col] of levels)
    col.forEach((p, i) => {
      positions[p.id] = {
        x: level * 360,
        y: ((rows - col.length) / 2 + i) * 218,
      };
    });
  return positions;
}

export function routes({ pages }, positions) {
  const edges = [];
  const points = Object.values(positions);
  const top = Math.min(...points.map((p) => p.y));
  let detours = 0;
  for (const p of pages) {
    const a = positions[p.id];
    p.outgoingChoices.forEach((choice, i) => {
      const b = positions[choice.targetPageId];
      if (!b || a === b) return;
      const x = a.x + W,
        y = a.y + H / 2,
        tx = b.x - 8,
        ty = b.y + H / 2;
      const offset = (i - (p.outgoingChoices.length - 1) / 2) * 36;
      let path, lx, ly;
      if (
        tx - x >= 128 &&
        !points.some(
          (v) =>
            v !== a &&
            v !== b &&
            v.x < tx &&
            v.x + W > x &&
            v.y < Math.max(y, ty) &&
            v.y + H > Math.min(y, ty),
        )
      ) {
        const mid = (x + tx) / 2;
        lx = mid + 4;
        ly = y + offset;
        path = `M${x} ${y} Q${x + 14} ${ly} ${lx - 48} ${ly} H${lx + 48} C${lx + 82} ${ly} ${tx - 36} ${ty} ${tx} ${ty}`;
      } else {
        ly = top - 35 - detours++ * 36;
        lx = (x + tx) / 2;
        path = `M${x} ${y} h22 V${ly} H${tx - 22} V${ty} H${tx}`;
      }
      edges.push({ from: p.id, to: choice.targetPageId, choice, path, lx, ly });
    });
  }
  return edges;
}

export function sequencePreview(pages) {
  const steps = [],
    skipped = [];
  pages.forEach((p, i) => {
    const next = pages[i + 1],
      pageId = p.id,
      label = "Trang " + (i + 1);
    if (!i && !pages.some((q) => q.isStartPage))
      steps.push({
        pageId,
        patch: { isStartPage: true },
        label: label + " · Bắt đầu",
      });
    if (i && p.isStartPage)
      skipped.push(label + " · Giữ điểm bắt đầu khác trang 1");
    if (p.isEndingPage || p.outgoingChoices.length)
      skipped.push(
        label +
          " · Giữ " +
          (p.isEndingPage
            ? "kết thúc"
            : p.outgoingChoices.length + " lựa chọn") +
          (next && !p.outgoingChoices.some((c) => c.targetPageId === next.id)
            ? " · Bỏ qua nối tiếp"
            : ""),
      );
    else if (next)
      steps.push({
        pageId,
        choice: {
          targetPageId: next.id,
          choiceText: "Tiếp tục",
          displayOrder: 1,
          requiredCanFly: false,
          requiredCanSwim: false,
        },
        label: label + " → Trang " + (i + 2) + " · Tiếp tục",
      });
    else if (p.choicePromptText || p.choicePromptAudioUrl)
      skipped.push(label + " · Giữ câu dẫn, chưa thể đặt kết thúc");
    else
      steps.push({
        pageId,
        patch: { isEndingPage: true },
        label: label + " · Kết thúc",
      });
  });
  return { steps, skipped };
}
