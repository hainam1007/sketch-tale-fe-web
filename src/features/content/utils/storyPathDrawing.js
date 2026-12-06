// Compare in screen pixels so horizontal/vertical snapping respects stage aspect ratio.
export function constrainPathEnd(start, end, mode, bounds) {
  if (mode !== "line") return end;
  const horizontal = Math.abs(end.x - start.x) * bounds.width >= Math.abs(end.y - start.y) * bounds.height;
  return horizontal ? { x: end.x, y: start.y } : { x: start.x, y: end.y };
}


export const PATH_DRAWING_TOOLS = [
  { id: "line", label: "Đường thẳng", icon: "M4 12H28", hint: "Kéo để kẻ đường ngang hoặc dọc từ vị trí nhân vật." },
  { id: "diagonal", label: "Đường chéo", icon: "M4 21L28 3", hint: "Kéo đến vị trí bất kỳ để kẻ một đoạn thẳng nghiêng." },
  { id: "arc", label: "Vòng cung", icon: "M3 20Q16 -8 29 20", hint: "Kéo đến điểm đến để tạo đường cong: bay lên, đáp xuống hoặc vượt chướng ngại vật." },
  { id: "circle", label: "Đi vòng tròn", icon: "M16 3a9 9 0 1 1-.01 0", hint: "Kéo từ nhân vật sang phía đối diện vòng tròn. Nhân vật đi một vòng và trở về chỗ cũ." },
  { id: "wave", label: "Lượn sóng", icon: "M2 12Q6 0 10 12T18 12T26 12T30 12", hint: "Kéo để tạo đường lượn sóng: bướm bay, cá bơi hoặc nhân vật lơ lửng." },
  { id: "s-curve", label: "Đường chữ S", icon: "M3 19C3 -4 29 28 29 5", hint: "Kéo đến điểm đến để uốn lượn theo đường chữ S, phù hợp né vật cản." },
  { id: "hops", label: "Nhảy từng nhịp", icon: "M2 20Q7 -4 12 20Q17 -4 22 20Q27 -4 31 20", hint: "Kéo đến điểm đến để tạo ba nhịp nhảy liên tiếp như thỏ hoặc ếch." },
  { id: "zigzag", label: "Zíc zắc", icon: "M2 12L7 3L13 21L19 3L25 21L30 12", hint: "Kéo để tạo đường zíc zắc đều, phù hợp chạy né hoặc bay đảo hướng." },
  { id: "spiral", label: "Xoắn ốc", icon: "M16 12c-5 -5 -8 5 -1 7C29 22 29 -1 12 3", hint: "Kéo từ tâm ra ngoài để tạo vòng xoắn mở rộng, như bay theo phép thuật." },
  { id: "figure-eight", label: "Vòng số 8", icon: "M16 12C-3 -9 -3 33 16 12C35 -9 35 33 16 12", hint: "Kéo để đặt hướng và kích thước vòng số 8. Nhân vật lượn hai vòng rồi về chỗ cũ." },
  { id: "return", label: "Đi rồi quay lại", icon: "M3 8H28M28 16H3M8 12L3 16L8 20", hint: "Kéo đến điểm xa nhất. Nhân vật đi tới đó rồi quay về vị trí ban đầu." },
  { id: "polyline", label: "Gấp khúc", icon: "M3 19L11 5L20 19L29 5", hint: "Bấm từng điểm để tạo các đoạn nối, rồi chọn Hoàn tất." },
];

// Sample in screen space, then fit the whole shape without distorting it.
// Saved output remains ordinary path points, compatible with the shared player.
export function buildDrawnPath(start, end, mode, bounds) {
  if (mode === "line" || mode === "diagonal") return [start, constrainPathEnd(start, end, mode, bounds)];
  const dx = (end.x - start.x) * bounds.width / 100;
  const dy = (end.y - start.y) * bounds.height / 100;
  const length = Math.hypot(dx, dy);
  if (length < 1) return [start, start];
  const tangent = { x: dx / length, y: dy / length };
  const samples = Array.from({ length: 97 }, (_, i) => {
    const t = i / 96;
    let u = t, v = 0;
    switch (mode) {
      case "arc": v = -Math.sin(Math.PI * t) * .35; break;
      case "wave": v = -Math.sin(6 * Math.PI * t) * .12; break;
      case "s-curve": v = -Math.sin(2 * Math.PI * t) * .24; break;
      case "hops": v = -Math.abs(Math.sin(3 * Math.PI * t)) * .25; break;
      case "zigzag": v = t === 0 || t === 1 ? 0 : (2 / Math.PI * Math.asin(Math.sin(6 * Math.PI * t))) * .18; break;
      case "circle": u = (1 - Math.cos(2 * Math.PI * t)) / 2; v = -Math.sin(2 * Math.PI * t) / 2; break;
      case "spiral": u = t * Math.cos(4 * Math.PI * t); v = t * Math.sin(4 * Math.PI * t); break;
      case "figure-eight": u = Math.sin(2 * Math.PI * t) * .5; v = Math.sin(4 * Math.PI * t) * .25; break;
      case "return": u = t <= .5 ? t * 2 : (1 - t) * 2; break;
      default: return { x: dx * t, y: dy * t };
    }
    return { x: length * (u * tangent.x - v * tangent.y), y: length * (u * tangent.y + v * tangent.x) };
  });
  const offsets = samples.map((point) => ({ x: point.x * 100 / bounds.width, y: point.y * 100 / bounds.height }));
  let fit = 1;
  for (const point of offsets) {
    for (const axis of ["x", "y"]) {
      if (point[axis] > 1e-8) fit = Math.min(fit, (100 - start[axis]) / point[axis]);
      if (point[axis] < -1e-8) fit = Math.min(fit, -start[axis] / point[axis]);
    }
  }
  return offsets.map((point) => ({ x: Math.max(0, Math.min(100, start.x + point.x * fit)), y: Math.max(0, Math.min(100, start.y + point.y * fit)) }));
}
