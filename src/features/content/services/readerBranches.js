const field = (row, key) => row && Object.hasOwn(row, key) ? row[key] : row?.[key[0].toUpperCase() + key.slice(1)];
const label = value => typeof value === "string" ? value.trim() : "";

export function readerPageFields(row) {
  return Object.fromEntries(["isStartPage", "isEndingPage", "choicePromptText", "choicePromptAudioUrl", "outgoingChoices"]
    .map(key => [key, field(row, key)]));
}

function readChoice(row, source, byId, main, preview) {
  const target = field(row, "targetPageId");
  const text = label(field(row, "choiceText"));
  const fly = field(row, "requiredCanFly"), swim = field(row, "requiredCanSwim");
  const order = field(row, "displayOrder");
  if (!byId.has(target) || field(row, "sourcePageId") !== source || !text ||
      !Number.isInteger(order) || typeof fly !== "boolean" || typeof swim !== "boolean") {
    return { order, text: "Lựa chọn không khả dụng", reason: "Thiếu dữ liệu hoặc trang đích." };
  }
  const needs = [fly && "bay", swim && "bơi"].filter(Boolean).join(" và ");
  const missing = (fly && typeof main?.canFly !== "boolean") || (swim && typeof main?.canSwim !== "boolean");
  const blocked = (fly && main?.canFly !== true) || (swim && main?.canSwim !== true);
  return { target, text, order, needs, audio: label(field(row, "choiceAudioUrl")), icon: label(field(row, "choiceIconUrl")),
    reason: preview || !blocked ? "" : missing ? "Chưa rõ khả năng của nhân vật chính." : "Nhân vật chính chưa đủ khả năng." };
}

export function readerGraph(pages, roles = [], preview = false) {
  const byId = new Map(pages.map(page => [page.id, page]));
  if (byId.size !== pages.length || pages.some(p => !p.id)) return { error: "Mã trang bị thiếu hoặc trùng." };
  const legacy = pages.every(p => p.isStartPage === undefined && p.isEndingPage === undefined &&
    p.outgoingChoices === undefined && !p.choicePromptText && !p.choicePromptAudioUrl);
  if (legacy) return { byId, start: pages[0], legacy };
  const starts = pages.filter(p => p.isStartPage === true);
  if (starts.length !== 1) return { error: "Truyện cần đúng một trang bắt đầu." };
  const mains = roles.filter(r => [0, "MainCharacter"].includes(r.storyRoleType));
  const main = mains.length === 1 ? mains[0] : null;
  const edges = new Map(), parents = new Map(), exits = new Set();
  for (const page of pages) {
    if (page.isEndingPage === true) { exits.add(page.id); continue; }
    const rows = Array.isArray(page.outgoingChoices) ? page.outgoingChoices : [];
    const choices = rows.map(row => readChoice(row, page.id, byId, main, preview)).sort((a,b) => a.order - b.order);
    edges.set(page.id, choices);
    for (const choice of choices) {
      if (choice.reason) continue;
      if (!parents.has(choice.target)) parents.set(choice.target, []);
      parents.get(choice.target).push(page.id);
    }
  }
  // Set iteration visits newly added ancestors too, including cycles with an accessible exit.
  for (const id of exits) for (const parent of parents.get(id) || []) exits.add(parent);
  if (!preview) for (const choices of edges.values()) for (const choice of choices) {
    if (!choice.reason && !exits.has(choice.target)) choice.reason = "Nhánh này chưa có đường đến kết thúc phù hợp.";
  }
  return { byId, start: starts[0], edges, exits };
}

// A refreshed branch can keep the same page IDs but change which paths are playable.
export function canResumePath(graph, path) {
  if (!path.length) return true;
  if (graph.legacy) return graph.byId.has(path.at(-1));
  if (path[0] !== graph.start?.id) return false;
  return path.every((id, index) => index === 0 ||
    graph.edges?.get(path[index - 1])?.some(edge => edge.target === id && !edge.reason));
}
