# Admin gỡ xuất bản truyện mẫu

**S112** · 409 giả lập yêu cầu xác nhận lại. Không gửi lại POST tự động. Trường hợp 503 hoặc mất phản hồi vẫn giữ cờ đối soát qua tải lại. Xem [kiểm thử](../FRONTEND_AUDIT.md).

30/12/2026 · BE main 8bfa99d · PR #82 · Đã triển khai Web, chờ nghiệm thu staging

## Phạm vi

Admin có thể đưa một truyện mẫu đang phát hành về bản nháp. Ưu tiên màn hình chi tiết báo cáo, sau đó dùng chung thao tác ở danh sách truyện. Không thay đổi StoryCustom, quyền biên tập, xóa, xuất bản lại hoặc thu phí. Gỡ xuất bản và quyết định xử lý báo cáo là hai thao tác độc lập.

## S1 · P0 · Xác định truyện và đối chiếu kết quả

- [x] Dùng src/features/admin/services/adminService.js và HTTP client chung. Route đã có trong src/lib/api/backendRoutes.js. Không gọi hàm CM tải lại editor sau khi ghi vì Admin chưa có quyền đọc toàn bộ trang nháp.
- [x] GET /api/story-template/stories/{id} xác nhận ID, tiêu đề và trạng thái Active (2). Với báo cáo truyện (targetType 1), dùng targetId. Với trang (2), GET /api/storypage-template/page/{targetId}, kiểm tra ID trang rồi dùng storyTemplateId. Tuyệt đối không dùng ID trang để gỡ truyện. Không cung cấp thao tác cho nhân vật (0), loại lạ, dữ liệu thiếu hoặc sai liên kết.
- [x] Sau xác nhận, đọc lại báo cáo và đối tượng, so sánh với nội dung Admin vừa xem. Nếu có thay đổi, dừng và yêu cầu xem lại. Kiểm tra phiên, mạng và trạng thái ngay trước POST. Chặn gửi trùng theo tài khoản và mã truyện, không xếp hàng khi offline, không tự gửi lại khi đổi phiên hoặc lỗi mạng.
- [x] POST /api/story-template/{id}/unpublish không body, dùng token Admin. HTTP 200 trả PublishStoryResultDto gồm storyTemplateId, title, status, totalPages, message. Kiểm tra ID và Draft (0), GET lại chi tiết để xác nhận. Nếu kết quả không rõ, chỉ cho kiểm tra lại bằng GET, kể cả sau khi mở lại trong cùng tab. Nếu GET ra Draft sau mất phản hồi, chỉ thông báo trạng thái hiện tại.
- [x] BE StoryTemplateController.Unpublish và StoryTemplateService.UnpublishStoryAsync chuyển truyện về Draft, các trang, slot, vai và quiz Active liên quan cũng về Draft. Service chưa buộc trạng thái nguồn là Active. Báo BE nếu cần kiểm soát đồng thời, lý do hoặc nhật ký. Endpoint không nhận ghi chú và không đảm bảo thao tác ẩn tạm.

## S2 · P0 · Chi tiết báo cáo

- [x] Tại /admin/reports/:reportId dùng AdminContentReportDetailPage trong src/features/admin/pages/AdminContentReportsPage.jsx. Tạo component dùng chung AdminUnpublishStoryButton. Tận dụng dữ liệu xem trước đang có, tránh GET lặp khi mở trang. Chỉ bật thao tác với Admin dùng API thật và truyện Active đã xác minh.
- [x] Tách nút “Gỡ xuất bản” khỏi nút xử lý báo cáo. Hộp thoại ghi tên truyện và số trang bị báo cáo nếu có. Cảnh báo “Toàn bộ truyện sẽ trở về bản nháp, gồm cả trang, nhân vật và câu hỏi đã phát hành. Báo cáo vẫn giữ nguyên trạng thái.” Mặc định tập trung vào Hủy. Khóa thao tác xung đột khi đang gửi.
- [x] Thành công hiển thị “Đã chuyển về bản nháp”. Giữ nội dung ghi chú và không tự PATCH báo cáo. Làm mới dữ liệu xem trước, danh sách và thống kê liên quan theo query key thực tế. Nếu chưa xác minh được kết quả, hiện “Kiểm tra lại” và tránh thông báo thành công sớm.

## S3 · P1 · Danh sách và kiểm thử

- [x] Tại /content/stories, nhánh Admin của src/features/content/pages/ContentStoriesPage.jsx, đặt nút cạnh “Đọc truyện”. Không gọi GET cho từng dòng. Giữ bộ lọc và phân trang. Sau khi xác nhận Draft, bỏ thao tác gỡ và cập nhật danh sách theo bộ lọc. Giữ riêng StoryVisibilityButton của mock.
- [x] Kiểm thử Playwright với API giả lập trong tests/admin-story-visibility.spec.js và tests/admin-api-ux.spec.js. Các ca trọng tâm gồm gỡ từ truyện và trang, đổi đích, sai ID, Draft, hủy, nhấp đúp, offline, đổi phiên, 400/401/403/404, 503 và lỗi đọc lại. Kiểm tra ở 390 px, điều hướng bàn phím và giữ bộ lọc. Lần đọc lại sau tải lại trang chỉ gửi GET kể cả khi danh sách đã hiện Draft.
- [x] Build và lint đạt. check:routes khớp 200/200 thao tác FE trong 240 thao tác BE.
- [ ] Nghiệm thu trên staging riêng khi được phép. Xác minh PR #82 đã deploy, dùng truyện thử để kiểm tra trạng thái trang, slot, vai, quiz, thư viện Parent và trạng thái báo cáo sau khi gỡ. Kiểm tra thêm mất kết nối thực và hai Admin thao tác đồng thời. Chưa gọi API ghi thật.
