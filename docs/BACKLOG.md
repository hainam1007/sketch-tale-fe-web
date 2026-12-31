# Backlog đang mở

**31/12/2026 · [S180](FRONTEND_AUDIT.md)** · Cần staging riêng để nghiệm thu gỡ truyện, Reader, ID và mã HTTP khi sao chép (BE-27), phí, xung đột, vòng lặp phụ thuộc kỹ năng và audio trên staging. Kết quả cục bộ mới nhất ở S179. Lượt tiếp theo kiểm tra câu hỏi đến khi đang mở phần đề xuất truyện, chuyển tab hoặc rời cửa sổ, rồi quay lại trình đọc.

## 30/12/2026 · Kiểm tra Web sau đồng bộ

Đã đạt 89 kiểm thử Node và 43 ca Playwright khác nhau qua các lượt chạy cục bộ. Một ca CM dùng tài khoản thật được bỏ qua. Lint, build và đối chiếu 200 đường dẫn Web đạt. Chưa chạy toàn bộ Playwright hoặc xác minh bản deploy.

- Đã xử lý các ca ngoại tuyến, đối soát sau POST và tối ưu bản xem trước trong [truyện gia đình](plans/PARENT_CUSTOM_SYNC.md). Đã bỏ trang FamilyReportsDemo không còn route sử dụng. Giữ fixture cho kiểm thử.
- Tiếp tục đo tốc độ với dữ liệu thật trên staging, thử trên nhiều thiết bị, rà soát biểu mẫu còn lại và kiểm thử đầy đủ các vai trò. Chưa mở xuất bản có phí.
- Phát âm từ vựng dùng các route with-audio. Không cần mở lại route tải audio CM cũ.

**29/12/2026 · BE d5f7bed** · [Kế hoạch audio CM S1–S3](plans/CM_AUDIO_SYNC.md). Azure giữ nguyên contract, Vbee đã tắt. Kiểm tra source khớp 200/200 thao tác Web trong 240 thao tác BE. Chưa kiểm tra runtime.

**28/12/2026 · BE dee9623** · [Kế hoạch đồng bộ Parent và bảng API](plans/PARENT_CUSTOM_SYNC.md). Web đã triển khai S1 cho Tủ truyện, quiz và tiến độ từ vựng, giữ bước Parent duyệt nhân vật. S2 đã nối hai danh sách truyện gia đình. S3 đã có đọc thử và sao chép giới hạn theo BE-21. S4 đã nối trình sửa bản nháp Parent. S5 đã có rà soát, xuất bản lại khi xác minh giao dịch cũ, gỡ xuất bản và xóa bản nháp. Lần xuất bản có phí còn khóa theo BE-22. Xem BE-21 và BE-22 trước khi mở rộng thao tác ghi.

## 29/12/2026 · Đồng bộ Content Manager

- [x] S1–S3 Web · Nghe thử Azure, chặn ghi tiếp khi kết quả chưa rõ hoặc xung đột tab, phân biệt lỗi tạo giọng và lỗi lưu. 32 ca Playwright đạt qua các lượt chạy với API giả lập.

Theo [kế hoạch audio S1–S3 và lịch sử A1–A5](plans/CM_AUDIO_SYNC.md). Các mục này thay thế ghi chú TTS cũ khi có khác biệt.

- [ ] P0 · BE d5f7bed đã sửa khởi tạo AudioController trong source. Cần xác minh bản deploy trên staging theo BE-04.
- [ ] P0 · A2 đã thêm cảnh báo và kiểm tra URL sau ghi. Còn nghiệm thu đủ năm loại audio trên staging.
- [x] P1 · A3 thêm và thay file phát âm, A4 báo lỗi từ khóa khi lưu trên Web.
- [ ] Kiểm tra phát âm trên staging với giới hạn file thật (BE-08) và xác nhận định dạng lỗi 400.
- [x] A5 Web · Mở rộng kiểm thử Azure, từ vựng và xử lý xung đột khi tải bản thu ở hai tab.
- [ ] Phụ thuộc BE · Xác nhận quota Azure và giữ bản thu theo BE-04. Vbee đã tắt ở d5f7bed.

Xử lý [18 mục gửi Backend](api/BACKEND_ISSUES.md) theo thứ tự ưu tiên. Dùng [checklist nghiệm thu](FRONTEND_AUDIT.md) để kiểm tra lại sau khi BE cập nhật.

## S7 · Gửi nhóm BE · main d95cf4b · 23/12/2026

Đây là mốc lịch sử. Đối chiếu trạng thái hiện tại trong [danh sách vấn đề BE](api/BACKEND_ISSUES.md). [Đối chiếu contract](api/CONTRACTS.md).

| Mức | API hoặc file | Việc cần BE xác nhận và tiêu chí nghiệm thu |
| --- | --- | --- |
| P0 | AuthController.RefreshToken | Cần cơ chế gia hạn khi access token đã hết hạn, kiểm tra refresh token, phiên và tài khoản. Thử cả phiên hết hạn khi thiết bị ngủ. |
| P0 | ContentReportController, ContentReportService.Update | Server giữ target và lý do khi Admin xử lý, chặn chuyển sai trạng thái. |
| P0 | StoryPageTemplateRepository.GetPagesByStoryIdAsync | API đọc chỉ trả trang và đích Active của truyện Active. Kiểm tra cả GET chi tiết, vai nhân vật và slot. |
| P0 | AudioController.GeneratePreview | Xác nhận quota, giới hạn văn bản và Azure. Kiểm tra từ chối trước khi tạo audio tốn phí. |
| P1 | GET /api/content-reports/{id}/target-preview | Trả title, imageUrl cho Admin kiểm tra đúng nhân vật bị báo cáo. Không dùng endpoint riêng của Parent. |
| P1 | PATCH /api/content-reports/{id} | Nếu cần lưu quyết định, thêm decisionNote, reviewerId, reviewedAt và trả lại ở GET. Tách nghiệp vụ khóa tài khoản khỏi đổi trạng thái report. |
| P1 | PUT /api/story-template/{id}/visibility | Đề xuất chức năng ẩn/hiện lại truyện mà giữ dữ liệu phát hành. Không thay bằng DELETE hoặc unpublish. |
| P1 | CharacterApprovalDto, UserStoryCharacterMappingService | Bổ sung characterTypeName nếu cần hiển thị. Chốt xử lý RequiresParentApproval của vai cũ, sửa thông báo bay/bơi đang đảo. Giữ duyệt bản vẽ của trẻ. |


## Sau S6 · 23/12/2026

- **BE** cần xác nhận lọc Draft ở API pages và các đích lựa chọn, chuyển dữ liệu truyện và quiz cũ, điều kiện thoát vòng lặp theo năng lực nhân vật.
- **Nghiệm thu** cần thử media thật trên staging riêng, kể cả trường hợp tải audio thành công nhưng lưu timeline lỗi. Xác minh TTS, quyền CM, hạn mức và cấu hình Azure.

## Nghiệm thu còn mở · 24/12/2026

| Ưu tiên | Nhóm | Điều kiện để đóng |
|---|---|---|
| P0 | RELEASE, SEC, AUDIT-DATA | Xác nhận SHA, cấu hình host và đường dẫn trên staging. Loại thông tin nhạy cảm khỏi log. |
| P0 | PAY, SUB-EXP, AUTH | Xác nhận đơn thuộc Parent, webhook lặp, quay lại chậm, hủy, hết hạn, quyền lợi và hạn mức ngày. Test rotation, logout, đa tab và máy ngủ. Chỉ dùng sandbox. |
| P0 | PUB, READ, MAP-RELEASE | Đối chiếu graph trước/sau publish và Reader trên Web, Mobile. Kiểm tra nhánh Draft, điều kiện bay/bơi, truyện cũ, quiz, từ vựng, pageId, yêu cầu duyệt và luồng accept/cancel preview. |
| P0 | EDITOR-PERSIST, AUDIO-RUNTIME | Mở lại bằng trình duyệt khác. So GET toàn bộ trường, slot và mapping sau thao tác nhanh, upload lỗi, chuyển route, khôi phục draft, undo/redo. Kiểm tra xung đột hai tab khi đang tải tệp, hai ghi đồng thời theo BE-10 và vòng đời ảnh phía server. Kiểm tra xóa trước khi ghi bản nháp cục bộ và xử lý bản sao lịch sử. |
| P1 | ROLE-VERIFY, MEDIA, CROSS | Kiểm tra sửa nhanh và đầy đủ loại vai 1/2/3, false, custom, ảnh mặc định. Chốt quy trình xóa và lưu trữ tài nguyên, kích thước file, version hoặc ETag cho cập nhật đồng thời, bản sửa sau phát hành và quy ước lỗi. |
| P1 | PAR, QUIZ, VOCAB | Kiểm tra đăng ký, cập nhật profile, quyền theo gói, bộ lọc và lịch sử duyệt. Đối chiếu reset usage, từ vựng, kết quả quiz, tiến độ, thư viện, yêu thích và ẩn truyện theo từng trẻ. Thử hai phiên sửa cùng danh sách (BE-11) và đọc lại điểm sau khi đổi bộ câu hỏi (BE-12). Đối chiếu PUT khôi phục hạn mức với GET hôm nay và lần ghi nhật ký kế tiếp (BE-13). |
| P1 | ADM, CM-REPORT | Kiểm tra việc áp dụng từ khóa theo trạng thái và action trong GenerateAsync (BE-20). Đối chiếu nhật ký khi chuyển trang và đổi tài khoản trong lúc chờ GET sau PATCH. Thử mất mạng thật trước và sau khi gửi lệnh lưu danh mục, theo dõi số lần ghi khi kết nối lại. Thử đổi canSwim giữa GET cuối và PATCH khóa loại nhân vật (BE-19). Đo độ trễ giữa GET chi tiết và GET danh sách sau quyết định. Thử hai Admin duyệt và trả nháp cùng đề xuất, CM sửa nháp ở hai phiên (BE-19). Thử hai Admin ghi đồng thời vào cùng một gói, từ khóa hoặc chủ đề cấm (BE-19). Kiểm tra đổi tài khoản thật ở tab khác khi GET sau PATCH còn chạy và đối chiếu nhật ký máy chủ. Đo độ trễ từ POST và PATCH đến khi GET danh sách phản ánh dữ liệu đã lưu, kiểm tra mã trả về từ POST và thay đổi của Admin khác sau khi khóa. Đối chiếu khóa/mở tài khoản, catalog, bằng chứng và quyết định báo cáo. Kiểm tra phiên bản báo cáo khi hai Admin cùng quyết định và Parent đổi lý do (BE-19). Xác nhận phạm vi thống kê CM theo tác giả và ngày. Xác nhận nguồn đối soát giao dịch Admin (BE-15). So sánh tổng đơn thành công theo kỳ và gói với dashboard, kiểm tra riêng nhật ký credit. Đo lượng dữ liệu lấy từ DB khi GetRevenueAsync tải giao dịch thành công trước khi lọc ngày. |
| P1 | PERF, UI | Đối chiếu BE-09, đo p95 toàn màn hình trên staging khi cache nóng và lạnh, bộ nhớ trong phiên kéo dài với nhiều ảnh riêng biệt và âm thanh, render, hủy tìm kiếm từ xa, ảnh CDN thật trên mạng chậm và giới hạn đồng thời audit. Đối chiếu trên thiết bị thật khi nhập nhanh tên và giới hạn hồ sơ ở 390 và 768 px, cả khi hai phiên sửa cùng trường. Kiểm tra thay tệp tại cùng URL và hai PUT song song trên DB test. Chạy Firefox, WebKit, bàn phím, trình đọc màn hình và mạng chậm trên các luồng còn thiếu. |
| P2 | MOCK-CLEANUP, PUBLIC | Kiểm kê cờ theo route và env example, thay dữ liệu mẫu khi có nguồn đã xác minh, duyệt chính sách, nội dung và ảnh công khai. Xem xét tách module editor. |
| P3 | Cần chốt phạm vi | Xác nhận có cần job export theo phiên bản, liên kết tài khoản trẻ có sẵn, quản trị job, giám sát hạn mức, gán nhân vật Web và chọn giọng TTS hay không. |
