const TIMESTAMP_PATTERN = "(\\d{2,}):(\\d{2}):(\\d{2})[,.](\\d{3})";
const TIMING_LINE = new RegExp(`^\\s*${TIMESTAMP_PATTERN}\\s*-->\\s*${TIMESTAMP_PATTERN}(?:\\s+([^\\s].*))?\\s*$`);

function toMilliseconds(hours, minutes, seconds, milliseconds) {
  return (((Number(hours) * 60 + Number(minutes)) * 60 + Number(seconds)) * 1000) + Number(milliseconds);
}

export async function readSrtFile(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1258").decode(bytes);
  }
}

export function parseSrtSubtitles(source) {
  if (typeof source !== "string" || !source.trim()) throw new Error("File SRT đang trống.");

  const normalized = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const blocks = normalized.split(/\n[\t ]*\n+/).filter((block) => block.trim());
  const cues = [];

  for (let index = 0; index < blocks.length; index += 1) {
    const lines = blocks[index].split("\n");
    const timingIndex = lines[0]?.trim() && TIMING_LINE.test(lines[0]) ? 0 : 1;
    if (timingIndex === 1 && !/^\s*\d+\s*$/.test(lines[0] || "")) {
      throw new Error(`Không đọc được số thứ tự hoặc mốc thời gian ở phụ đề ${index + 1}.`);
    }

    const timing = (lines[timingIndex] || "").match(TIMING_LINE);
    if (!timing) throw new Error(`Mốc thời gian không hợp lệ ở phụ đề ${index + 1}.`);
    if (timing[9]) throw new Error(`Phụ đề ${index + 1} có thuộc tính vị trí chưa được hỗ trợ. File chưa được nhập để tránh làm sai hiển thị.`);

    const startMs = toMilliseconds(timing[1], timing[2], timing[3], timing[4]);
    const endMs = toMilliseconds(timing[5], timing[6], timing[7], timing[8]);
    if (!Number.isSafeInteger(startMs) || !Number.isSafeInteger(endMs) || Number(timing[2]) > 59 || Number(timing[3]) > 59 || Number(timing[6]) > 59 || Number(timing[7]) > 59 || endMs <= startMs) {
      throw new Error(`Thời gian kết thúc phải sau thời gian bắt đầu ở phụ đề ${index + 1}.`);
    }

    const text = lines.slice(timingIndex + 1).join("\n");
    if (!text.trim()) throw new Error(`Phụ đề ${index + 1} chưa có nội dung.`);
    cues.push({ text, startMs, durationMs: endMs - startMs });
  }

  if (!cues.length) throw new Error("Không tìm thấy phụ đề hợp lệ trong file SRT.");
  return cues;
}
