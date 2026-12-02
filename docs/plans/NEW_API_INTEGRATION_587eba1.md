# Kế hoạch nối API mới — Backend `587eba1` (01/12/2026)

**Trạng thái FE 01/12:** Đợt A và phần GET/PUT Parent của đợt B đã được nối trong source; POST Child có adapter nhưng chưa có màn Child web. Build và targeted lint qua, chưa chạy request thật hoặc xác nhận Render deploy. Các điều kiện BE và nghiệm thu runtime bên dưới vẫn mở.

## Phạm vi và nguồn

BE `main`/`origin/main` cùng `587eba1`; FE đã thêm caller source cho `/admin/dashboard`, `/child-daily-usage-logs`, `/child-vocabulary-progresses` ngày 01/12. Chỉ sửa FE/docs, không sửa BE. Source không chứng minh Render đã deploy bản này. Từng mục chỉ được đánh dấu runtime verified sau khi kiểm tra response thật, role và read-back trên đúng release.

## 1. Admin dashboard — nối GET trước (P0 FE)

1. Thêm 8 GET vào `src/lib/api/backendRoutes.js`; tạo `adminDashboardService` với parser/mapper riêng cho `overview`, `revenue`, `subscriptions`, `users`, `stories`, `reading`, `ai-credits`, `moderation`. Giữ `0` khác `null`/lỗi; không fallback sang số mock. Query key gồm user ID, endpoint, ngày bắt đầu/kết thúc, `groupBy`/`topLimit`. Chỉ gọi khi role Admin và capability real.
2. `AdminOverviewPage`: nối `overview` để lấy `revenue.currentPeriod`, `parentsCount`, `childrenCount`, `paidParentsCount`, `storiesCount`, `readingSessionsCount`, `creditsUsed`; nối `moderation` cho số report Pending/Processing. Với card “Người dùng”, dùng `users.totalUsers`; với “Gói sử dụng đang chạy”, dùng `subscriptions.totalActivePaidSubscriptions` **nếu** nhãn được đổi đúng nghĩa. Không gán `moderation.pendingRestrictedKeywordsCount` cho riêng hàng chờ vì BE đếm Draft + Pending.
3. Nối `revenue` cho tổng doanh thu, chuỗi thời gian, cơ cấu gói; `subscriptions` cho trạng thái gói. Widget “recent subscriptions” hiện chưa có list giao dịch tương ứng: ẩn/ghi chưa có dữ liệu, không tự suy từ aggregate. Giữ queue report detail từ API report hiện có nếu cần link từng bản ghi; dashboard chỉ trả count.
4. Các nhóm `users`, `stories`, `reading`, `ai-credits` nối theo widget/trang thật cần hiển thị, không tải cả 8 GET khi trang chưa dùng. Filter `day|month`, khoảng ngày mặc định 30 ngày; FE không tự đổi chiều khoảng ngày sai mà báo lỗi trước GET.
5. Nghiệm thu: Admin 200, Parent/CM 403, anonymous 401; đối chiếu 0/null và payment Success/credit với dữ liệu test. Kiểm tra khoảng ngày, timezone UTC+7 và tổng trên dataset lớn; FE hiện chưa có bằng chứng runtime.

## 2. Parent đọc usage và từ vựng (P0 contract, P1 FE)

1. Trước khi bật cho dữ liệu thật, BE cần sửa `ChildDailyUsageLogService.ValidateChildAccessAsync` và `ChildVocabularyProgressService.ValidateChildAccessAsync` để JWT ID không hợp lệ hoặc không tìm được Parent/Child profile đều bị từ chối. Test Parent A xem bé B, Child A xem bé B, role khác và JWT thiếu ID. FE chỉ kiểm tra ID phản hồi để chống stale UI, không thay quyền server.
2. Sau owner gate, thêm GET usage: `/child-daily-usage-logs/child-profiles/{id}/today`, `by-date/{yyyy-MM-dd}`, summary `?fromDate&toDate`. Parser kiểm tra `childProfileId`, ngày, các count/limit; hiển thị `0` khi API thực trả 0, hiện lỗi khi GET lỗi. Nối card thời gian dùng app/hạn mức ở hồ sơ bé nếu UI ghi đúng tên chỉ số.
3. Thêm GET vocabulary summary `/child-vocabulary-progresses/child-profiles/{id}` và detail theo vocabulary/story/page ở màn cần drill-down. Dùng `totalLearnedVocabularies`, `totalMasteredVocabularies`, `overallAccuracyPercentage` đúng tên; không coi tổng lũy kế là số của 7/30 ngày. Query cache gắn user ID + child ID, xóa khi đổi bé/logout.
4. `ChildProgressPage` hiện là demo và có lựa chọn 7/30 ngày. `DurationSecond` là **thời gian dùng app**, không phải phút đọc; `StoryReadCount` là **lượt đọc**, không phải truyện hoàn thành. Vocabulary summary là toàn thời gian, không có lịch sử theo ngày. Giữ các ô “phút đọc”, “truyện hoàn thành”, “từ đã ôn trong kỳ” ở trạng thái chưa có dữ liệu thật hoặc đổi nhãn theo chỉ số BE thực cấp. Quiz history tiếp tục theo capability riêng, không lấy `overallAccuracyPercentage` của vocab thay quiz truyện.
5. Nghiệm thu GET với 2 Parent/2 Child, ngày không có log, bé chưa học từ, 7/30 ngày, đổi bé rồi back, logout/login, 403/404 và API timeout. Đọc source mới không đủ để bật production.

## 3. Ghi event và reset — chờ BE chốt trước khi nối tự động (P0 BE)

1. Daily usage POST nhận delta `addedDurationSeconds`, `addedCharacterCreatedCount`, `addedStoryReadCount` và `logDate` client chọn; không có event ID/idempotency. `DrawingCharacterService` đã tự cộng `CharacterCreatedCount` khi tạo thành công. BE/Mobile cần xác định một nguồn ghi cho mỗi event; không cho FE vừa POST vừa để BE tự tăng. Chốt liệu thời gian là app-open hay reader-active, thời điểm bắt đầu/kết thúc, retry và giới hạn logDate.
2. `PUT .../reset-daily-limits` khôi phục remaining limits nhưng không xóa usage log hôm nay; POST sau đó có thể tính lại từ log và trừ tiếp. FE đã mở nút Parent reset theo yêu cầu nối API và yêu cầu xác nhận trước khi gửi. BE cần công bố/reset đồng bộ policy; chưa nghiệm thu chuỗi reset → POST → GET trên staging.
3. Vocabulary POST `listen` có `listenIncrement`, POST `quiz-attempt` nhận `isCorrect` từ client; chưa có event ID. Nếu dùng làm điểm học tập/thành tích, BE cần chốt nguồn scoring, chống gửi lại và giới hạn lần cộng. FE/Mobile chỉ ghi khi có sự kiện thật, không ghi khi chỉ render trang. `PUT /child-vocabulary-progresses/{id}/reset` cũng cần quyền owner fail closed và read-back.
4. Nghiệm thu ghi trên dữ liệu test: gửi một event và đọc lại, retry cùng event, hai request đồng thời, đổi bé, gửi ngày quá khứ/tương lai, reset rồi ghi tiếp; kiểm tra DB/count/remaining limit. Không test mutation trên production chỉ để xác nhận contract.

## Thứ tự bàn giao

| Đợt | Kết quả reviewable | Điều kiện hoàn tất |
| --- | --- | --- |
| A | Admin dashboard adapter + overview/revenue UI | 8 route được khai báo, màn dùng GET thật cho widget có field tương ứng, 401/403/empty/timeout rõ ràng, release xác nhận |
| B | Parent usage/vocab GET adapter + UI chỉ số đúng nghĩa | BE owner gate; Parent/Child A/B qua; không gắn nhầm app usage thành reading, lũy kế thành 7/30 ngày |
| C | Event POST và reset | BE chốt nguồn event, idempotency, scoring và reset; mutation/read-back trên môi trường test qua |

## Cần BE trả lời / sửa

- `ChildDailyUsageLogService.ValidateChildAccessAsync` và `ChildVocabularyProgressService.ValidateChildAccessAsync`: fail closed theo JWT và Parent/Child owner, kể cả user không có profile.
- `ChildVocabularyProgressService.ResolveAndAuthorizeActiveChildAsync`: không nhận `childProfileId` client để ghi cho bé khác khi không tìm được current Child.
- Daily usage: phân định log tự động từ `DrawingCharacterService` và POST delta; idempotency, unique child+date, chính sách reset/logDate.
- Vocabulary: nguồn `isCorrect`, idempotency và chính sách reset; nếu Parent cần số từ học theo 7/30 ngày, BE cần API/event theo kỳ thay vì dùng tổng lũy kế.
- Admin dashboard: xác nhận định nghĩa metric, timezone và commit deploy; nếu cần danh sách giao dịch gần đây, aggregate hiện tại chưa cung cấp.
