// Recognize business failures, but never render arbitrary server text or values.
const rules = [
  ["CHILD_QUOTA_EXCEEDED", /đạt giới hạn tối đa hồ sơ trẻ em|child.{0,30}(?:limit|quota).{0,20}(?:exceeded|reached)/i, "Gia đình đã đạt giới hạn hồ sơ bé của gói hiện tại. Hãy chọn gói có hạn mức phù hợp để thêm bé.", /^\/(?:auth\/register\/child|children)$/],
  ["USERNAME_TAKEN", /(?:username|tên đăng nhập).{0,100}(?:đã tồn tại|already taken|already exists)/i, "Tên đăng nhập này đã được sử dụng. Hãy chọn tên khác."],
  ["EMAIL_TAKEN", /email.{0,100}(?:đã tồn tại|đã được sử dụng|đã thuộc về|already taken|already exists)/i, "Email này đã được sử dụng cho một tài khoản khác. Hãy đăng nhập hoặc dùng email khác."],
  ["EMAIL_NOT_CONFIRMED", /chưa được xác thực email|email.{0,20}not confirmed/i, "Bạn chưa xác nhận email. Hãy mở email đăng ký và bấm liên kết xác nhận trước khi đăng nhập."],
  ["ACCOUNT_LOCKED", /tài khoản.{0,30}(?:bị khóa|đang khóa)|account.{0,20}locked/i, "Tài khoản đang bị khóa. Vui lòng liên hệ hỗ trợ."],
  ["CHILD_LOGIN_REQUIRED", /tài khoản trẻ em không thể đăng nhập tại đây/i, "Đây là tài khoản của bé. Hãy chọn mục đăng nhập dành cho trẻ em."],
  ["CHILD_ACCOUNT_REQUIRED", /cổng đăng nhập này chỉ dành riêng cho tài khoản trẻ em/i, "Mục đăng nhập này dành cho bé. Hãy chuyển sang đăng nhập dành cho phụ huynh."],
  ["PASSWORD_INCORRECT", /incorrect password|mật khẩu hiện tại.{0,20}(?:không đúng|không chính xác)/i, "Mật khẩu hiện tại chưa đúng. Hãy kiểm tra và nhập lại."],
  ["EMAIL_ALREADY_CONFIRMED", /email này đã được xác thực/i, "Email đã được xác nhận. Bạn có thể quay lại đăng nhập."],
  ["AUTH_LINK_INVALID", /invalid token|(?:token|liên kết).{0,30}(?:không hợp lệ|hết hạn)/i, "Liên kết xác nhận đã hết hạn hoặc không còn hợp lệ. Hãy yêu cầu một liên kết mới.", /^\/auth\/(?:reset-password|confirm-email)$/],
  ["EMAIL_DELIVERY_FAILED", /(?:không thể gửi email|lỗi khi gửi email)/i, "Chưa gửi được email. Vui lòng thử lại sau ít phút."],
  ["AGE_GROUP_INVALID", /nhóm tuổi.{0,30}không hợp lệ/i, "Nhóm tuổi chưa hợp lệ. Hãy kiểm tra lại năm sinh của bé."],
  ["VOCABULARY_DUPLICATE", /từ vựng.{0,100}đã tồn tại trên trang/i, "Từ vựng này đã có trên trang. Hãy sửa mục hiện có hoặc chọn từ khác."],
  ["VOCABULARY_TEXT_REQUIRED", /trang truyện chưa có nội dung văn bản/i, "Trang truyện chưa có lời kể. Hãy lưu lời kể trước khi thêm từ vựng."],
  ["VOCABULARY_NOT_IN_TEXT", /từ vựng.{0,100}phải xuất hiện trong nội dung/i, "Từ vựng cần xuất hiện trong lời kể của trang. Hãy kiểm tra từ đã chọn và lưu lời kể trước."],
  ["CHARACTER_DAILY_LIMIT", /bé đã hết lượt tạo nhân vật trong ngày/i, "Bé đã dùng hết lượt tạo nhân vật hôm nay. Hãy quay lại vào ngày mai."],
  ["PAYMENT_ALREADY_PROCESSED", /giao dịch đã được xử lý hoặc đã bị hủy/i, "Giao dịch này đã được xử lý hoặc đã hủy. Hãy kiểm tra lịch sử thanh toán trước khi tạo giao dịch mới."],
  ["OPERATION_FORBIDDEN", /bạn không có quyền (?:cập nhật|xóa|truy cập)/i, "Bạn không có quyền thực hiện thao tác này."],
  ["MODERATION_STATUS_INVALID", /chỉ được (?:khởi tạo|cập nhật) với trạng thái bản nháp hoặc đợi duyệt/i, "Chỉ có thể lưu mục này ở trạng thái bản nháp hoặc chờ duyệt."],
  ["SELF_LOCK_NOT_ALLOWED", /không thể tự khóa tài khoản/i, "Bạn không thể tự khóa tài khoản đang đăng nhập."],
];

function recognizedMessage(text, path, code) {
  return rules.find(([knownCode, pattern, , scope]) => (!scope || scope.test(path)) && (code === knownCode || pattern.test(text)));
}

function passwordMessages(text) {
  const messages = [];
  const length = text.match(/Passwords? must be at least (\d+) characters|mật khẩu phải từ (\d+) ký tự/i);
  if (length) messages.push(`Mật khẩu cần ít nhất ${length[1] || length[2]} ký tự.`);
  if (/non alphanumeric|non-alphanumeric/i.test(text)) messages.push("Mật khẩu cần có ký tự đặc biệt.");
  if (/uppercase/i.test(text)) messages.push("Mật khẩu cần có chữ hoa.");
  if (/lowercase/i.test(text)) messages.push("Mật khẩu cần có chữ thường.");
  if (/Passwords? must have.{0,20}digit/i.test(text)) messages.push("Mật khẩu cần có chữ số.");
  return messages;
}

export function userFacingHttpError({ status, path, problem, fallback }) {
  path = path.split("?")[0];
  const text = typeof problem === "string" ? problem : [problem?.message, problem?.detail, problem?.title].filter((value) => typeof value === "string").join(" ");
  const code = typeof problem?.code === "string" ? problem.code : "HTTP_ERROR";
  const fields = problem?.fieldErrors || problem?.errors;
  const fieldErrors = {};
  if (fields && typeof fields === "object" && !Array.isArray(fields)) {
    for (const [key, value] of Object.entries(fields)) {
      const fieldText = (Array.isArray(value) ? value : [value]).filter((item) => typeof item === "string").join(" ");
      const known = recognizedMessage(fieldText, path);
      const passwords = /password/i.test(key) ? passwordMessages(fieldText) : [];
      fieldErrors[key] = known?.[2] || passwords.join(" ") || (/required|không được để trống/i.test(fieldText)
        ? "Vui lòng điền thông tin này."
        : /email/i.test(key) ? "Nhập địa chỉ email hợp lệ." : "Thông tin này chưa hợp lệ. Hãy kiểm tra và nhập lại.");
    }
  }
  // Internal failures must not be mistaken for validation or subscription limits.
  if (status >= 500) return { code, message: fallback, fieldErrors: {} };
  const known = recognizedMessage(text, path, code);
  if (known) return { code: known[0], message: known[2], fieldErrors };
  const passwords = /\/(auth|users)(\/|$)/.test(path) ? passwordMessages(text) : [];
  return { code, message: passwords.join(" ") || [...new Set(Object.values(fieldErrors))].join(" ") || fallback, fieldErrors };
}

export function safeErrorMessage(message, fallback = "Chưa thể hoàn tất thao tác. Vui lòng thử lại.") {
  if (typeof message !== "string" || !message.trim()) return fallback;
  if (/failed to fetch|networkerror|network request failed|load failed/i.test(message)) return "Không thể kết nối. Hãy kiểm tra mạng rồi thử lại.";
  if (/timeout|timed out/i.test(message)) return "Phản hồi mất quá nhiều thời gian. Hãy kiểm tra kết nối rồi thử lại.";
  if (/\b(?:backend|swagger|stack trace|exception|sql|https?:\/\/|TypeError|ReferenceError)\b|\/api\/|Unexpected token|JSON at position/i.test(message)) return fallback;
  return message;
}
