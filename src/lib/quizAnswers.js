// Compare visible answers without changing the text sent to the reader.
export function quizAnswerError(options, correctIndex) {
  if (!Array.isArray(options) || options.length < 2) return "Cần ít nhất hai lựa chọn.";
  const seen = new Set();
  for (const option of options) {
    if (typeof option !== "string" || !option.trim()) return "Mỗi lựa chọn cần có nội dung.";
    const key = option.normalize("NFC").trim().replace(/\s+/gu, " ").toLocaleLowerCase("vi");
    if (seen.has(key)) return "Các đáp án không được trùng nhau. Hãy kiểm tra lại nội dung câu hỏi.";
    seen.add(key);
  }
  if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length)
    return "Chọn đúng một đáp án trước khi lưu.";
  return "";
}
