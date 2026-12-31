// Only recognize ContentSafetyHelper's 400 response. Never render arbitrary
// server text or repeat the restricted keyword in a validation message.
const fields = new Map([
  ["Tiêu đề truyện", ["title", "Tên truyện"]],
  ["Mô tả truyện", ["description", "Mô tả truyện"]],
  ["Tên vai nhân vật", ["roleName", "Tên nhân vật"]],
  ["Mô tả vai nhân vật", ["roleDescription", "Mô tả nhân vật"]],
  ["Nội dung trang (RawText)", ["rawText", "Phụ đề trang"]],
  ["Câu hỏi rẽ nhánh (ChoicePromptText)", ["prompt", "Câu dẫn"]],
  ["Nội dung lựa chọn (ChoiceText)", ["choice", "Nội dung lựa chọn"]],
  ["Nội dung câu hỏi (QuestionText)", ["question", "Câu hỏi"]],
  ["Từ vựng (WordVi)", ["word", "Từ vựng"]],
  ["Nghĩa từ vựng (Meaning)", ["meaning", "Nghĩa từ vựng"]],
]);

export function mapContentSafetyError(error) {
  if (error?.status !== 400 || typeof error.serverMessage !== "string") return error;
  const match = /^Nội dung '([^']{1,100})' có chứa từ khóa hạn chế không phù hợp với trẻ em:/u.exec(error.serverMessage.trim());
  if (!match) return error;
  const option = /^Đáp án ([1-9][0-9]?)$/u.exec(match[1]);
  const [field, label] = option ? ["option" + (Number(option[1]) - 1), match[1]]
    : fields.get(match[1]) || [null, "Nội dung"];
  const message = label + " có từ khóa hạn chế. Hãy sửa nội dung rồi lưu lại.";
  return Object.assign(error, {
    code: "CONTENT_RESTRICTED_KEYWORD", message, restrictedField: field,
    fieldErrors: field ? { [field]: message } : {},
  });
}
