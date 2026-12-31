// Breadth-first traversal assigns each page one column, even with cycles and joins.
function distances(roots, links) {
  const queue = roots.map(node => node.pageId);
  const seen = new Map(queue.map(id => [id, 0]));
  for (const id of queue) {
    for (const next of links.get(id)) {
      if (seen.has(next)) continue;
      seen.set(next, seen.get(id) + 1);
      queue.push(next);
    }
  }
  return seen;
}

function meaningful(value) {
  return typeof value === "string" && value.trim() && value.trim().toLowerCase() !== "string";
}

export function inspectGraph(dto, storyId) {
  if (dto?.storyTemplateId !== storyId || !Array.isArray(dto.nodes) ||
    typeof dto.isGraphValid !== "boolean" || !Array.isArray(dto.validationWarnings) ||
    dto.validationWarnings.some(w => typeof w !== "string") ||
    dto.nodes.some(n => !n?.pageId || !Number.isInteger(n.pageNumber) ||
      typeof n.isStartPage !== "boolean" || typeof n.isEndingPage !== "boolean" ||
      !Array.isArray(n.outgoingChoices) || n.outgoingChoices.some(c => !c?.targetPageId)) ||
    new Set(dto.nodes.map(n => n.pageId)).size !== dto.nodes.length) {
    throw new Error("Dữ liệu sơ đồ không đầy đủ hoặc không khớp với truyện. Hãy thử tải lại.");
  }
  const nodes = [...dto.nodes].sort((a,b) => a.pageNumber - b.pageNumber);
  const starts = nodes.filter(n => n.isStartPage);
  const ends = nodes.filter(n => n.isEndingPage);
  const forward = new Map(nodes.map(n => [n.pageId, []]));
  const reverse = new Map(nodes.map(n => [n.pageId, []]));
  const issues = [];
  function report(message, node) {
    if (!issues.some(issue => issue.message === message)) issues.push({ message, pageId: node?.pageId });
  }
  for (const message of dto.validationWarnings) {
    const number = message.match(/\btrang\s+(\d+)\b/i)?.[1];
    report(message, nodes.find(n => n.pageNumber === Number(number)));
  }
  if (!nodes.length) report("Câu chuyện phải có ít nhất 1 trang truyện.");
  if (!starts.length && nodes.length) report("Câu chuyện phải có đúng 1 trang bắt đầu (IsStartPage = true).");
  if (starts.length > 1) report(`Câu chuyện đang có ${starts.length} trang bắt đầu. Chỉ được phép có đúng 1 trang bắt đầu.`);
  if (!ends.length && nodes.length) report("Câu chuyện phải có ít nhất 1 trang kết thúc (IsEndingPage = true).");
  for (const node of nodes) {
    const { pageId, pageNumber, outgoingChoices: choices } = node;
    const warn = text => report(`Trang ${pageNumber} ${text}`, node);
    if (!meaningful(node.rawText) && !meaningful(node.backgroundUrl)) warn("chưa có nội dung văn bản hoặc hình nền.");
    if (node.isEndingPage) {
      if (choices.length) report(`Trang kết thúc (Trang ${pageNumber}) không được có lựa chọn đi ra.`, node);
    } else if (!choices.length) warn("chưa phải trang kết thúc nhưng chưa có lựa chọn đi tiếp.");
    else if (choices.length > 3) warn("có quá 3 lựa chọn.");
    else if (!choices.some(c => c.requiredCanFly === false && c.requiredCanSwim === false))
      warn("cần có ít nhất 1 lựa chọn không yêu cầu bay/bơi để nhân vật thường không bị kẹt.");
    const orders = new Set();
    for (const choice of choices) {
      const { targetPageId, sourcePageId, displayOrder } = choice;
      if (!reverse.has(targetPageId) || pageId === targetPageId || (sourcePageId && sourcePageId !== pageId)) {
        warn("có liên kết không hợp lệ.");
        continue;
      }
      if (forward.get(pageId).includes(targetPageId) || orders.has(displayOrder)) warn("có lựa chọn trùng đích hoặc thứ tự.");
      orders.add(displayOrder);
      forward.get(pageId).push(targetPageId);
      reverse.get(targetPageId).push(pageId);
    }
  }
  const depths = distances(starts, forward);
  const canFinish = distances(ends, reverse);
  for (const node of nodes) {
    if (starts.length === 1 && !depths.has(node.pageId))
      report(`Trang ${node.pageNumber} không thể đi tới từ trang bắt đầu (trang mồ côi).`, node);
    if (ends.length && !canFinish.has(node.pageId))
      report(`Trang ${node.pageNumber} không có đường đi tới trang kết thúc (nhánh cụt hoặc vòng lặp kín).`, node);
  }
  if (!dto.isGraphValid && !issues.length) report("Máy chủ chưa xác nhận sơ đồ hợp lệ. Hãy kiểm tra rồi thử lại.");
  return { storyId, nodes, issues, depths, valid: dto.isGraphValid && !issues.length };
}

export function graphLayout({ nodes, depths }) {
  const columns = [];
  const other = depths.size ? Math.max(...depths.values()) + 1 : 0;
  for (const node of nodes) (columns[depths.get(node.pageId) ?? other] ??= []).push(node);
  const positions = new Map();
  const rows = Math.max(1, ...columns.map(col => col.length));
  columns.forEach((column, i) => column.forEach((node, j) => {
    positions.set(node.pageId, { x: 32 + i * 228, y: 56 + (j + (rows - column.length) / 2) * 130 });
  }));
  const edges = [];
  for (const node of nodes) {
    const a = positions.get(node.pageId);
    for (const choice of node.outgoingChoices) {
      const b = positions.get(choice.targetPageId);
      if (!b || a === b) continue;
      let path;
      if (b.x > a.x) {
        const mid = (a.x + 152 + b.x) / 2;
        path = `M${a.x+152} ${a.y+43} C${mid} ${a.y+43} ${mid} ${b.y+43} ${b.x-5} ${b.y+43}`;
      } else if (a.x === b.x) {
        path = `M${a.x+152} ${a.y+43} h22 V${b.y+30} H${b.x+157}`;
      } else {
        const top = 12 + (edges.length % 4) * 8;
        path = `M${a.x+152} ${a.y+43} h26 V${top} H${b.x-20} V${b.y+43} H${b.x-5}`;
      }
      edges.push({ path, from: node.pageId, to: choice.targetPageId, choice });
    }
  }
  return { positions, edges, width: Math.max(1,columns.length) * 228, height: rows * 130 + 40 };
}
