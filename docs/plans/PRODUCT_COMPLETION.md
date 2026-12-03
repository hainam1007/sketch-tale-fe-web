# Kế hoạch hoàn thiện SketchTale Web

Cập nhật source 03/12/2026: Web dùng `/parent-profiles/child?parentId=<User.Id>` cho danh sách bé; Backend `/child-profiles` hiện lấy tất cả. Mobile đã nối `POST /child-vocabulary-progresses/mark-learned`; Web Parent dùng DTO từ vựng mới. `.env.production` hiện bật `real` cho subscription, content reports và WF-05. Các kết quả ngày 01/12 bên dưới là snapshot lịch sử. Phạm vi: Frontend Web/Mobile và tài liệu; Backend chỉ đọc để xác nhận contract. Ưu tiên làm chức năng chạy ổn; quyền owner không được dùng làm lý do dừng nối FE. API chưa có được giữ dưới dạng trải nghiệm minh họa có nhãn rõ hoặc trạng thái chưa khả dụng, không gửi request tới route tưởng tượng. Không triển khai contract audio nhiều track.

## Đã làm ở source FE

| Nhóm | Trạng thái | Bằng chứng cần nghiệm thu tiếp |
| --- | --- | --- |
| Kho tài sản CM | Nối `GET /upload/content-manager-images` cùng ảnh từ truyện và ảnh upload đã ghi nhớ trên máy; bỏ seed mock khỏi danh sách khi Content chạy real. Gallery lỗi hiện cảnh báo, vẫn tải được ảnh có nguồn khác. URL không có metadata vào nhóm “Ảnh chưa phân loại” và vẫn chọn được trong Story Editor. | Đăng nhập cùng CM trên thiết bị sạch, upload ảnh thử, reload và kiểm tra URL trong gallery. GET chỉ trả URL nên ảnh mới từ thiết bị khác chưa có tên, loại, kích thước chuẩn. |
| Danh sách hồ sơ bé | FE gọi `GET /parent-profiles/child?parentId=<User.Id>`; source Backend lọc theo query. | Xác nhận runtime và kiểm tra ràng buộc Parent với `parentId` phía Backend. |
| Gói Parent | `parentSubscriptionService` ưu tiên `parentProfile.id` từ `/auth/profile`, rồi mới dùng field cũ hoặc User ID nếu thiếu. | Production hiện bật subscription GET; đối chiếu response thực và trạng thái gói sau webhook. |
| Cài đặt bé | GET/PUT `allowed-themes` và `story-recommends`, chọn nhiều mục, PUT rồi GET xác nhận. Reader Parent cũng lưu đề xuất cho từng bé bằng API này thay cho trạng thái demo khi dùng hồ sơ thật. | Test với hai bé, lưu, reload, bỏ chọn và xác nhận danh sách đúng. Nếu một trong nhiều bé lưu lỗi, UI báo kết quả có thể đã lưu một phần và tải lại. |
| Tủ truyện bé | Đọc `generated-stories/child-profiles/{id}` và `reading-logs/child-profiles/{id}/completed`; ghép tên/ảnh bìa từ catalog hoặc log khi có. Chỉ liên kết tới **truyện mẫu** đã phát hành, không gọi đó là bản truyện được tạo. | Xác nhận DTO và response trên release Render. Chưa có màn đọc generated story trên Web. |
| Thư viện Parent | Catalog/reader dùng API thật; mục “Đã lưu” vẫn lưu trên trình duyệt và đã có nhãn để không bị hiểu là đồng bộ tài khoản. | Nghiệm thu reload và đổi thiết bị; chốt API favorite nếu muốn đồng bộ. |

Kiểm tra tại source: `npm run build` thành công, targeted `oxlint` exit 0; `parent-product-flows.spec.js` và `parent-live-profiles.spec.js` có 10/10 ca intercept qua. Test hồ sơ cũ được cập nhật theo nhãn tab “Cài đặt” hiện tại. Swagger Render đã timeout sau 25 giây ngày 02/12, nên chưa có kết quả Backend runtime.

## Thứ tự làm tiếp

1. **Nghiệm thu môi trường thực:** xác nhận commit Backend đang chạy trên Render, route reader `/pages` hay `/published`, GET gallery, GET/PUT preferences, generated stories và completed logs. Dùng tài khoản/dữ liệu test; không suy từ build FE rằng Backend đã deploy.
2. **Parent:** xử lý 403 quiz history bằng response thực, hoàn thiện tủ truyện với detail generated story và cách đọc bản generated trên Web nếu Backend cung cấp đủ dữ liệu; giữ số liệu Child usage/vocabulary từ API và không phát event khi Parent chỉ xem trang. Cấu hình production cho từng capability sau khi luồng chạy ổn.
3. **Content Manager:** xác minh upload ảnh CM và gallery giữa các thiết bị; hoàn thiện phân loại asset, tên và tham chiếu khi Backend có registry. Rà publish/preview/reader bằng story nhiều trang và dữ liệu sạch sau reload. Trang thống kê nội dung tiếp tục hiện số liệu có nguồn; không tự dựng lượt đọc từ mock.
4. **Admin/WF-05:** nghiệm thu 8 GET dashboard, danh mục và CM Draft → Pending → Admin Active/Draft trên dữ liệu thử; bật mode production theo kết quả thực. Nếu Backend trả lỗi hoặc status không đúng, ghi request/response và điều kiện tái hiện cho BE.
5. **Mobile và thanh toán:** đối chiếu Mobile để phát usage/vocabulary/reading event đúng một lần ở hành động của trẻ; web Parent chỉ đọc. Kiểm tra checkout → webhook → `/auth/profile`; thiếu order status thì chỉ hiển thị trạng thái gói đã đọc lại, không suy thành công từ URL trở về.
6. **Hoàn thiện trải nghiệm:** màn thiếu API phải có nhãn minh họa hoặc trạng thái rõ, không lẫn mock vào danh sách API thật; hoàn thiện loading/empty/error/retry, kiểm tra responsive và quay lại trang sau reload.

## Yêu cầu chức năng gửi Backend khi cần

| API/contract còn thiếu | Mục đích |
| --- | --- |
| Asset registry có ID, loại, tên, URL, kích thước và thao tác xóa có kiểm tra tham chiếu | Kho ảnh CM đồng bộ đầy đủ, phân loại nhân vật/nền và quản lý asset đã dùng |
| Thống kê đọc theo CM và từng truyện, theo khoảng ngày | Trang hiệu quả nội dung hiển thị lượt đọc/hoàn thành/xu hướng thật |
| Favorite/hide/delete generated story và API đọc generated story phù hợp Web | Tủ truyện bé có thao tác bền vững và mở đúng bản cá nhân hóa |
| Order status/history đọc theo Parent | Trang thanh toán xác nhận đơn sau webhook thay vì chỉ dựa vào redirect |
| Xác nhận quiz GET cho Parent và response deploy thực | Gỡ lỗi 403 trước khi bật lịch sử quiz production |

Mỗi yêu cầu BE phải kèm method/path, DTO mẫu, mã lỗi, dữ liệu thử và commit deploy. Không chỉnh Backend trong repo FE.
