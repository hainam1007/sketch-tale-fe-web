# SketchTale — ngữ cảnh cho chat mới

## Snapshot hiện hành — 13/12/2026

Backend main đã fast-forward `535099c → 0b3780c` (PR #71, commit `ee7d064`). Giữ nguyên 14 file tracked sửa cục bộ và một migration untracked có sẵn; không tạo migration, deploy hay gọi API mutation. Hash chỉ đại diện committed source, không đại diện toàn bộ working tree hoặc Render.

Delta mới chỉ gồm `ICharacterRepository.cs` và `UserStoryCharacterMappingService.cs`: thêm khai báo `GetByIdIncludeCharType` và chuyển AddAsync sang method này. Repository include `AICharacterGenerate`; CharType vẫn được lấy bằng repository riêng. Lỗi thiếu Include đã được xử lý ở source main; chưa xác minh runtime, quan hệ AI null vẫn chưa có guard riêng.

**Khác biệt nghiệp vụ:** main vẫn đặt Pending nếu role.RequiresParentApproval, ngược lại NotRequired. Sửa đổi cục bộ có sẵn luôn đặt NotRequired và đã được giữ lại sau pull. Không coi việc bỏ duyệt là thay đổi đã merge/deploy. FE hiện tạo/sửa role gửi sensitive=false; hai form không còn lựa chọn duyệt. Cần thống nhất release với BE, nhất là role cũ có RequiresParentApproval=true.

AddAsync vẫn yêu cầu Character Approved, Category bằng nhau, CanFly/CanSwim bằng chính xác cả true lẫn false. Thông báo bay/bơi vẫn đảo; chưa kiểm tra AllowCustomCharacter; Update vẫn map DTO trực tiếp mà không chạy lại điều kiện của AddAsync.

**Đọc tiếp:** [task FE hiện hành](BACKLOG.md), [contract](api/CONTRACTS.md), [CM](roles/CONTENT_MANAGER.md), [tối ưu](PERFORMANCE_AUDIT.md). Các mục có ngày cũ phía dưới là lịch sử; dùng snapshot mới khi có mâu thuẫn.

FE đã nối CM dashboard reading/stories, tạo bé ageGroup/gender, category/custom/bay/bơi của role; đã chia hộp nhân vật thành hai cột. Kho tài sản tải gallery trước và chỉ quét truyện khi yêu cầu; audit giới hạn 4 request theo user; đã bỏ delay giả của public sample/FAQ. Không đưa các mục này trở lại danh sách “chưa nối”. TTS mới ở mức đề xuất; chưa có endpoint TTS trong lần pull này.

## Rà soát Web/Mobile — 07/12/2026

Snapshot đang rà soát: Web `a18c64a`, Mobile `0eead71`, Backend chỉ đọc tại `2e31418`; cả ba workspace có thay đổi chưa commit nên hash không đại diện cho toàn bộ nội dung đang chạy. FE đã chuyển nhiều lỗi trả về từ dịch vụ sang thông báo tiếng Việt dễ hiểu, giới hạn trang tổng quan Admin tối đa ba yêu cầu mạng đồng thời, và bỏ lần tải trùng dữ liệu hồ sơ khi mở Home Mobile. Biểu mẫu từ vựng đã cho sửa nghĩa/âm thanh của từ cũ khi trang chưa có chữ, nhưng vẫn kiểm tra nội dung đã lưu nếu đổi từ. Test intercept cho giới hạn yêu cầu và ca từ vựng này đã qua; build/lint Web exit 0 (lint còn cảnh báo). Chưa đo được độ trễ thực tế với dịch vụ production.

`.env.production` vẫn đặt `VITE_PARENT_API_MODE=mock` và `VITE_ADMIN_API_MODE=mock`, dù một số module con đặt `real`. Cần kiểm tra từng màn hình trước khi phát hành để tránh hiển thị dữ liệu mẫu. Mobile chưa phân tích được bằng `flutter analyze` trong máy hiện tại do Dart/Flutter cài đặt thấp hơn ràng buộc Dart `^3.13.2` của repo. Không sửa Backend.

## Phiên đăng nhập Web — 05/12/2026

FE `AuthProvider` đã chủ động refresh khi access JWT gần hết hạn (kiểm tra mỗi phút, khi focus/hiện tab); `httpClient` cũng refresh một lần khi request nhận 401. Lỗi FE vừa sửa: nếu refresh thành công nhưng một endpoint chức năng hoặc `/auth/profile` vẫn trả 401, FE trước đây xóa phiên/đẩy về đăng nhập. Nay chỉ 401 từ chính `/auth/refresh-token` (hoặc account lock 423) mới làm mất phiên; resource 401 vẫn báo lỗi của resource. Test intercept auth 6/6, build và lint exit 0 ngày 05/12; chưa kiểm tra bằng tài khoản thật trên Render.

Backend source `b9765c7`: `AuthService` cấp refresh token 7 ngày và gia hạn 7 ngày sau mỗi lần rotation; JWT access dùng `JwtSettings:ExpiryMinutes` (mặc định trong code 60 phút nếu không cấu hình). Backend chỉ lưu một `RefreshToken` trong `UserTokens` cho mỗi user, nên lần đăng nhập mới cùng tài khoản có thể thay token của phiên cũ. FE không thể kéo dài quá hạn server hoặc giữ đồng thời nhiều thiết bị nếu BE không đổi contract lưu phiên. Không sửa Backend.

## Backend mới nhất — 05/12/2026 (`main` b9765c7)

Đã fast-forward Backend từ `84df1d6` lên `b9765c7` (hai commit `efde163`, `b9765c7`), giữ nguyên bảy file Backend sửa cục bộ chưa commit. Source đã đối chiếu; Swagger runtime chỉ xác nhận path/schema, chưa xác nhận quyền và dữ liệu bằng token. Các mục ghi `84df1d6` bên dưới là snapshot của mốc 03/12, trừ khi được mục này cập nhật.

Swagger runtime đọc ngày 05/12 đã có schema `RegisterChildDto.ageGroup/gender`, `UpdateChildProfileDto.gender`, `RegisterParentDto.username` không required và hai path dashboard; chưa thử quyền bằng token CM. Runtime **chưa có** `POST /api/upload/content-manager-audio` dù `UploadController.cs` trong working tree có action chưa commit; `PUT /api/storypage-template/{id}` trên Swagger nhận multipart `audioFile`. FE Story Editor đã đổi upload lời kể của trang sang PUT này; audio từ vựng vẫn cần upload URL riêng và hiện bị chặn ở runtime.

- Dashboard: `GET /api/admin/dashboard/stories` và `/reading` nay cho `Admin,admin,ContentManager,content manager`; sáu GET dashboard còn lại chỉ Admin. Service thống kê chưa đổi: `/reading` là tổng toàn hệ thống theo `fromDate/toDate/groupBy`, `/stories` là tổng/top toàn hệ thống, `topLimit` mặc định 10 và không có lọc ngày hay `CreateBy`. FE Content Manager hiện vẫn chỉ đọc catalog trong `getStatistics`; chưa nối hai GET mới. [Chi tiết và khoảng trống contract](api/CONTENT_STATISTICS.md).
- Đăng ký Parent: `RegisterParentDto.Username` không còn bắt buộc; server sinh username từ phần trước `@` của email, lọc ký tự không hợp lệ và thêm hậu tố số khi trùng. FE register hiện vẫn yêu cầu/gửi username; cần chỉnh UI nếu muốn khớp cách đăng ký mới.
- Tạo Child: `POST /api/auth/register/child` nhận thêm `ageGroup` (`Ag6to7`, `Age8to10`, `Age11to12`; bỏ trống mặc định `Ag6to7`) và `gender` (`bool?`). `ChildProfileDto` đọc thêm `gender`; `PUT /api/child-profiles/{id}` nhận `gender` và ghi vào `User.Gender`. FE tạo bé/chỉnh hồ sơ chưa gửi hai field mới.
- Admin tạo user: khi có email, BE tự sinh username từ email; khi không có email vẫn yêu cầu username. FE cần tránh hứa rằng username nhập tay sẽ được dùng cho tài khoản có email.

## Source hiện tại — 03/12/2026

**Reader route re-audit:** Backend checkout `84df1d6` khai báo `GET /api/storypage-template/pages/{storyId}` trong `StoryPageTemplateController.cs:21`; không có action `/published/{storyId}`. `StoryPageTemplateRepository.GetPagesByStoryIdAsync` trả các trang khác `Inactive`, kể cả Draft/Pending/Archived, và controller không kiểm tra story cha Active. Parent FE nay mặc định gọi `/pages/{storyId}` (các env cũng đặt `pages`), rồi lọc story và page Active trước khi render. Đây là lọc giao diện, không bảo vệ direct API GET; BE cần gate published hierarchy. Mọi ghi chú `/published` phía dưới là lịch sử của checkout trước, không phải contract của source hiện tại. Chưa xác minh deploy/runtime.

Web đã tách các trang Parent, Content Manager, Admin và Home thành chunk theo route trong `src/app/App.jsx`. Cùng lệnh `npm run build`, JS entry giảm từ 1.469,86 KB (gzip 390,05 KB) xuống 462,04 KB (gzip 139,34 KB); CSS gắn trực tiếp trong HTML từ 569,30 KB xuống khoảng 37 KB. Đây là kích thước output build, chưa phải số đo tải trang trên mạng hoặc tổng byte cần tải sau khi mở từng route. Playwright intercept qua các route Home, Parent, Content, Admin và PayOS liên quan; bộ Content rộng có 41/43 ca qua trước khi tách route, hai ca còn lại dùng toast/fixture reader cũ so với UI hiện tại.

Backend `main` `84df1d6` đã được pull chỉ để đọc. `POST /child-vocabulary-progresses/quiz-attempt` đã bị thay bằng `POST /mark-learned`; DTO tiến độ nay dùng `isLearned`, `totalVocabulariesTracked`, `totalUnlearnedVocabularies`, `totalListenCount`, không còn mastered/accuracy. Web Parent đã đổi màn tiến độ và allowlist theo DTO mới; Mobile gửi `mark-learned` trước khi đánh dấu local. Đây là tích hợp theo source, chưa xác nhận phiên bản Render.

`parentProfileService.list` hiện gọi `/parent-profiles/child?parentId=<User.Id>`; Backend vẫn có route này và ParentProfile.Id là User.Id. `GET /child-profiles` hiện lấy tất cả profile trong service, không phải endpoint danh sách theo JWT. Test và ghi chú 02/12 từng nói FE ưu tiên route đó là sai với source hiện tại. Với hồ sơ thật, `ChildWorkspaceLayout` chuyển các tab bé sang `ParentChildExperience → LiveChildSection`; trang export mock của nhánh demo không phải luồng production này. Payment return nay chỉ báo đang chờ xác nhận và cho tải lại quyền lợi, không coi redirect PayOS là thanh toán thành công.

## Tiếp tục 02/12/2026

Story Editor đã giảm GET lặp sau lưu composition và tải slots/vocabulary đồng thời (4 request mỗi nhóm), giữ preflight và read-back. Hai ca intercept mới qua; chưa đo độ trễ Render. Chi tiết [Content Manager](roles/CONTENT_MANAGER.md).

Ghi chú ngày 02/12 từng mô tả danh sách hồ sơ ưu tiên `GET /child-profiles`, nhưng source FE hiện không có lựa chọn này; trạng thái đúng đã ghi ở mục 03/12 phía trên. Subscription ưu tiên `parentProfile.id` trong DTO mới. Các kết quả intercept 02/12 là snapshot lịch sử, không chứng minh runtime hiện tại. Xem [kế hoạch hoàn thiện Web](plans/PRODUCT_COMPLETION.md).

## Hướng hoàn thiện sản phẩm — 01/12/2026

[Kế hoạch Web](plans/PRODUCT_COMPLETION.md) ghi thứ tự triển khai và những API chức năng còn cần BE; không đưa audio nhiều track vào phạm vi. FE source đã nối gallery ảnh CM, cài đặt `allowed-themes`/`story-recommends` cho Parent, lưu đề xuất truyện từ reader và danh sách truyện bé đã tạo/đọc xong. Chế độ Content real không còn trộn seed asset mock vào kho. Danh sách “Đã lưu” trong thư viện Parent vẫn chỉ ở trình duyệt và có nhãn. Build và 9 ca intercept liên quan qua; chưa xác minh trên Render hoặc gọi mutation thật.

## FE nối API mới — 01/12/2026

- Overview hồ sơ bé thật trước đây vẫn hiện bốn dấu `—` vì `ParentChildExperience` đi qua `LiveChildSection` thay vì route dashboard/progress con. Nay overview đọc usage 7/30 ngày và vocabulary lũy kế từ BE, hiện nhật ký theo ngày; tab Tiến độ render màn `LiveChildProgressPage`. Các nhãn không suy phút dùng app thành phút đọc hoặc lượt đọc thành truyện hoàn thành. Chưa nghiệm thu runtime.
- `AdminOverviewPage` nay gọi 8 GET `/api/admin/dashboard/*` qua `adminDashboardService`, cùng GET report để giữ link hàng chờ. Doanh thu/toàn thời gian, doanh thu 30 ngày, credit đã dùng, active paid subscriptions và các chỉ số nội dung/đọc/AI lấy từ BE; lỗi từng endpoint hiện riêng, không fallback mock. Recent subscriptions không có trong aggregate mới nên chưa hiện.
- Route `/parent/children/:childId/progress` nay dùng `LiveChildProgressPage`: GET usage hôm nay, theo khoảng 7/30 ngày, theo ngày; GET vocab tổng quan và chi tiết theo từ/truyện/trang. Màn dùng nhãn **thời gian dùng ứng dụng**, **lượt đọc**, **từ vựng toàn thời gian** đúng contract, giữ quiz history riêng. PUT reset daily limits và reset một từ có nút xác nhận rồi refetch. `childLearningService` có adapter POST usage/listen/mark-learned nhưng web Parent không tự ghi event Child khi chỉ xem trang.
- Đã thêm route allowlist, build/targeted lint qua. Chưa gọi API runtime hoặc mutation; Render/Swagger chưa xác nhận commit `587eba1`. BE vẫn chỉ đọc. Reset daily limits và event counting có giới hạn source đã ghi trong [backlog](BACKLOG.md).

## Backend 01/12/2026 — `main`/`origin/main` `587eba1`

- Ba commit sau `f0e1ffb` thêm 8 GET `api/admin/dashboard/{overview,revenue,subscriptions,users,stories,reading,ai-credits,moderation}` (JWT Admin), 5 route usage của bé gồm POST ghi delta/GET hôm nay/ngày/khoảng và PUT reset, 7 route tiến độ từ vựng gồm listen/quiz-attempt, GET theo bé/từ/truyện/trang và PUT reset. Admin được thêm quyền `GET /api/story-template/all-stories`. Xem [contract](api/CONTRACTS.md) và [endpoint](api/ENDPOINTS.md).
- **Tại thời điểm chỉ đối chiếu BE trước lượt nối FE**, Admin overview còn dùng aggregate cũ và Parent chưa có caller. Delta FE ở đầu file đã thay trạng thái source đó; vẫn chưa coi là dữ liệu runtime. BE còn nhiều thay đổi local chưa commit; WF-04 local không mặc nhiên là bản trên remote.
- **Báo BE:** `ChildDailyUsageLogService.ValidateChildAccessAsync` và `ChildVocabularyProgressService.ValidateChildAccessAsync` trả profile khi JWT ID không parse được hoặc không tìm được Parent/Child profile; `RecordVocabulary...` còn nhận child ID client khi không tìm được current Child. Daily usage cho client tự cộng character/story count, trong khi tạo nhân vật cũng tự cộng log; cần xác nhận nguồn sự kiện và idempotency để tránh tính hai lần. Reset daily limits không xóa log hôm nay nên lần ghi tiếp có thể áp lại mức đã dùng. Dashboard date range chuyển ngày UTC+7 thành `DateTimeKind.Utc` và một số aggregate tải toàn bộ record vào bộ nhớ; cần BE xác nhận timezone/hiệu năng. Không build/API/runtime trong lượt tài liệu.

## Backend vừa pull — 27/11/2026, `main` `f0e1ffb`

- 4 commit sau `3c1e02f` chỉ thay 7 file. `GET /api/story-template/stories` và `/stories/education-theme/{id}` nay chỉ lấy `Status=Active`; `{id}` ở route education-theme đã bind đúng. Với JWT role Child, list và detail dùng `AllowedThemes ∪ StoryTemplateRecommends` để lọc nếu ít nhất một collection không rỗng. Nếu cả hai rỗng, code trả catalog không giới hạn. Theme list chỉ xét AllowedThemes, còn detail vẫn nhận recommendation ngoài theme; cần BE chốt policy và kiểm thử cùng dữ liệu. `GET /stories/{id}` vẫn chỉ loại `Inactive`, nên Parent và các role khác có thể đọc Draft/Pending/Archived qua ID trực tiếp. Xem [contract](api/CONTRACTS.md).
- `SubscriptionRepository.GetActiveSubscription()` đã bỏ `AsNoTracking()`, vì vậy nguyên nhân không lưu `Expired` được ghi ngày 24/11 đã thay đổi. Chưa chạy job/DB để xác nhận; count vẫn chỉ tăng khi có FREEPLAN, thiếu plan không báo lỗi. `Program.cs` đổi từ bind `0.0.0.0:$PORT` sang `app.Run()`; BE cần xác nhận cấu hình lắng nghe của host deploy.
- **Lưu ý local:** sau pull, `StoryTemplateController.cs` dùng bản upstream chỉ có sửa route binding; các guard chi tiết cho story từng ở thay đổi local không còn trong working tree, bản trước pull nằm trong `stash@{0}` (`codex-preserve-local-before-backend-pull-2026-11-27`). Cần BE rà lại và khôi phục phần cần thiết; không coi bản local/stash là release. Không build, gọi API hay xác nhận deploy trong lượt docs này. FE `.env.development`/`.env.production` vẫn chọn reader `pages`; không đổi sang `published` cho đến khi release xác nhận.

## WF-05 / F-07 — Manage Inappropriate Content, FE source 26/11/2026

- CM có trang `/content/moderation` để tạo Draft, sửa Draft do mình tạo và gửi Pending; Admin có `/admin/moderation` để duyệt Pending thành Active hoặc trả về Draft. Admin tiếp tục quản lý trạng thái tại các danh mục keyword/theme hiện có.
- FE chỉ hiển thị và cho CM sửa record khi `CreateBy` khớp user đăng nhập; record thiếu/không khớp chủ sở hữu bị ẩn khỏi CM. POST/PATCH được đọc lại qua GET trước khi báo đã lưu; kết quả không rõ khóa gửi lại cho đến khi đối chiếu.
- Duplicate check FE dùng NFC, trim, không phân biệt hoa thường và xét Draft/Pending/Active trong list API đã tải; không chống được hai request đồng thời. Source consumer keyword hiện thực thi Contains + từ chối nhưng đọc cả danh sách, chưa lọc Active; ProhibitedTheme chưa có consumer được xác minh. UI không khẳng định theme Active đã có hiệu lực kiểm duyệt.
- API WF-05 được feature-gate riêng. **27/11:** `.env.development` đã đặt `VITE_WF05_MODERATION_API_MODE=real` để thử luồng CM → Admin qua API hiện có; `.env.production` vẫn dùng mặc định `disabled`. Development hiện trỏ Render, nên thao tác trong UI sẽ ghi lên Backend đó. Đây là thử flow cơ bản, chưa nghiệm thu quyền/owner, lifecycle server hoặc hiệu lực kiểm duyệt. BE không thay đổi.

## WF-04 / F-05 — Report Content, cập nhật source 26/11/2026

- FE Parent có nút báo cáo ở reader và trang `/parent/content-reports`; development bật `VITE_PARENT_CONTENT_REPORTS_API_MODE=real`, production giữ disabled đến khi BE deploy được xác minh.
- BE `/content-reports`: Parent tạo report `Story` với lý do bắt buộc tối đa 1000 ký tự, reporter lấy từ JWT, chặn report đang mở trùng target; Parent chỉ đọc report của mình. Admin có GET/list/detail và transition Pending → Processing → Resolve/Dismissed.
- Resolve ẩn StoryTemplate bằng `Inactive` trong cùng transaction với report. Admin có thể chọn tạm khóa tài khoản Content Manager sở hữu truyện 1–90 ngày; access token bị từ chối khi account lock, refresh token bị thu hồi. Detail có nút mở khóa lại tài khoản.
- Admin detail có preview cover/title/description, các trang truyện (văn bản/hình nền/narration) và decision note. Migration `20261126180000_WF04ContentReportModeration` lưu reviewer, thời gian, ghi chú và lịch sử khóa/khôi phục chủ truyện. Evidence đính kèm và report target ngoài Story chưa được triển khai.
- Parent reader dùng route source `GET /storypage-template/published/{storyId}`, route kiểm tra story `Active`; report resolve chuyển truyện `Inactive` nên link đọc trực tiếp bị từ chối.
- Đây là **source implementation**, chưa build/test/runtime/staging. Runtime anonymous 200 và các ảnh Admin 16/11 là bằng chứng deploy lịch sử; cần kiểm tra lại quyền/transition/ẩn truyện/khóa tài khoản trước khi bật production.

## Source Backend mới — 24/11/2026

**Đối chiếu Frontend 24/11:** `parentProfileService.list` vẫn gọi `/parent-profiles/child?parentId=<user.id>`; màn chi tiết/sửa dùng `/child-profiles/{id}` và PUT rồi GET lại. FE chưa có caller/allowlist cho `allowed-themes` hoặc `story-recommends`; hai mảng mới chỉ đi qua `...value` trong mapper, chưa có UI điều chỉnh. Subscription service vẫn đọc `parentProfile.parentProfileId` cũ trước khi fallback User ID, chưa ưu tiên `parentProfile.id`. `.env.development` bật subscription real, `.env.production` tắt; checkout real cả hai. Payment return chỉ refresh `/auth/profile`, chưa có order status API. Vì vậy các endpoint BE mới **chưa được xem là đã nối FE**.

BE `main` đã fast-forward từ `de3209f` tới `3c1e02f` (12 commit). Các thay đổi local cũ đã được giữ lại, trừ khác biệt ở `StoryTemplateRepository.cs` đang dùng bản upstream; toàn bộ bản local có trong stash `codex-preserve-local-before-backend-pull-2026-11-24`. Đây là đối chiếu source, chưa có build, request runtime hay xác nhận deploy mới.

- `GET/PUT /api/child-profiles/{id}/allowed-themes` và `/story-recommends` đã có trong source. GET trả mảng DTO; PUT nhận `{themeIds}` hoặc `{storyTemplateIds}`, thay thế toàn bộ tập hợp, bỏ ID trùng; null/mảng rỗng xóa hết. **Cả bốn action chỉ có role gate ở controller, chưa ràng buộc `{id}` với Parent/Child đang đăng nhập.** Chưa bật luồng này cho dữ liệu thật trước khi BE sửa owner scope.
- `POST /api/system-jobs/reset-daily-limits` và `/check-expire-subscriptions` dùng header `X-Cron-Secret` từ cấu hình; đây là job nội bộ. Việc có endpoint không chứng minh scheduler đã được cấu hình/chạy. **Tại mốc 24/11**, job hết hạn đọc Active subscription bằng `AsNoTracking()` rồi đổi status nhưng không gọi `Update`; thay đổi 27/11 đã bỏ `AsNoTracking()`, vẫn cần BE xác nhận persistence bằng DB test.
- Webhook PayOS đã cập nhật `ParentProfile.SubscriptionPlanId`, `RemainingMonthlyCredit` và log credit khi thanh toán thành công. Luồng payment vẫn cần xác minh runtime, idempotency và status/owner read-back; các endpoint subscription/ParentProfile chưa có owner gate.
- DTO ChildProfile có thêm `allowedThemes` và `storyTemplateRecommends`; migration bảng liên kết có trong source. Xem [contract](api/CONTRACTS.md), [Parent](roles/PARENT.md) và [Backlog](BACKLOG.md).

## Delta PUB-01 FE — 18/11/2026

- Đã hoàn thiện guard FE publish theo dữ liệu server: cho phép story Draft/Active/Pending/Archived khi cover + trang hợp lệ và các trang/vai/slot/quiz còn dùng đều Draft/Active; child Pending/Archived/unknown bị chặn và hiển thị status; không PUT Active hàng loạt.
- Một thao tác chỉ gửi một POST; dirty/pending save/upload được kiểm tra lại sau xác nhận. Sau POST, FE đọc lại story/pages/roles/slots/quizzes và chỉ báo thành công khi các thành phần publishable đều Active. Read-back lỗi/không đủ hoặc timeout không tự POST lại.
- Thêm stateful intercept cho Draft → Active cascade, Parent context sạch, catalog/detail, page order/slot/quiz, pending/dirty/upload, từ chối, timeout, read-back retry GET, count 0 và route reader. Suite liên quan 37/37 passed; lint exit 0 còn 21 warnings, build thành công với cảnh báo chunk lớn. Đây không phải xác minh BE runtime.
- BE source hiện promote story Pending/Archived lên Active không điều kiện; FE chỉ gửi publish khi child cần đọc đều Draft/Active, rồi đọc lại trạng thái. Source route Parent `/published/{storyId}` không khớp Swagger 18/11 và FE route `/pages/{storyId}`. Swagger live GET đã timeout; không có runtime mutation hoặc Child test lượt này.
- Chi tiết action, file/method, bằng chứng và điều kiện BE: [Content Manager](roles/CONTENT_MANAGER.md), [contract](api/CONTRACTS.md), [backlog](BACKLOG.md). PUB-01 còn mở tới khi release/route/reader hierarchy và policy được xác minh runtime.

## Thay đổi quan trọng ngày 18/11

Cuối lượt BE có thêm 2 file unstaged bên cạnh 24 file staged: create-page giữ empty string và slot cho phép nhiều lần xuất hiện cùng role/page. Đây là thay đổi local từ ngoài lượt docs, chưa xác nhận deploy; xem [contract](api/CONTRACTS.md).

- Ghi chú của lượt docs trước khi bắt đầu delta PUB-01 FE: chỉ cập nhật docs + Swagger; không sửa BE hoặc gọi mutation. Delta FE hiện tại được ghi riêng bên trên; giữ nguyên các kết quả kiểm thử cũ đúng ngày.
- BE mới có cascade publish/unpublish, gallery/upload ảnh CM, role alias upload và URL reuse; vocabulary đổi wordVi, profile DTO đổi id.
- Swagger thêm allowed-themes/story-recommends (local chưa có); generated-stories có nhưng thiếu owner checks. Không tự bật capability mới.
- Cần BE xử lý/xác nhận: generated-story ownership/Active, vocabulary audio mapping, source deploy lệch local, staged ChildProfileRepository dùng field không tồn tại. Payment/Admin security gaps vẫn mở.
- [Contract và yêu cầu đầy đủ](api/CONTRACTS.md), [backlog cập nhật](BACKLOG.md). Kết quả audit/test 14–17/11 bên dưới là lịch sử, không phải nghiệm thu release mới.

**Cập nhật 18/11/2026.** Web kể chuyện tương tác từ tranh vẽ của trẻ, hướng tới nhóm 6–10 tuổi; Child dùng ứng dụng Mobile riêng. Tên đề án: “SketchTale — An Interactive Storytelling System from Children’s Drawings”. Kế hoạch đề án đã ghi 09/2026–03/2027; chưa có danh sách phân công được xác nhận trong repo.

## Nguồn và mức xác minh

| Nguồn | Baseline đợt này |
| --- | --- |
| FE `SEP490sketchtale` | HEAD `ef76104851bcfd7ea39941ed74d24d58b0a313b8` |
| BE `../SEP490Backend/sketch-tale-backend` | Hiện tại HEAD `f0e1ffb` + thay đổi local đã khôi phục, riêng guard StoryTemplate detail cũ chỉ còn trong stash 27/11; snapshot lịch sử 18/11 dựa trên `de3209f`. Chỉ đọc source khi cập nhật docs |
| API snapshot gần nhất đọc được | [18/11](../artifacts/swagger-docs-2026-11-18.json): 120 paths / 161 operations |
| Live Parent | 14/11 đọc catalog/pages/roles/slots/plans; 16/11 xác nhận `GET /parent-profiles/child?parentId=`; quiz own child 403; deploy khác BE local |

Audit Parent đã sửa FE và chạy build/lint/intercept; 16/11 runtime GET tái hiện Parent mẫu nhận nhầm `kietlac` qua `/child-profiles`, còn `GET /parent-profiles/child?parentId=` trả đúng danh sách theo Parent ID. FE source hiện gọi route đúng và đổi query key để loại cache cũ; UI browser sau sửa chưa runtime recheck. Người dùng pull BE lên `7849600`, giữ nguyên staged modifications; BE chỉ được đọc, không mutation hồ sơ/Character/payment/publish/delete runtime. Source pull không đồng nghĩa đã deploy. Ma trận đầy đủ, bằng chứng và yêu cầu BE còn mở ở [Parent](roles/PARENT.md).

## Role và hiện trạng

| Role | Đã có trong source | Phần đang mở |
| --- | --- | --- |
| [Public / Child](roles/PUBLIC_CHILD.md) | Public website, auth, catalog gói; Child login adapter, luồng vẽ/AI nằm BE/Mobile | Nội dung public, entitlement; Mobile renderer v1 chưa xác minh |
| [Parent](roles/PARENT.md) | Profile/read-back recovery, Character approval, catalog/reader composition + default roles/slots, checkout return profile refresh; quiz caller theo Swagger mới | Quiz own child 403 nên disabled; PayOS return success nhưng gói vẫn Free cần webhook entitlement + order status BE; ownership A/B; dashboard/settings mở rộng/library riêng thiếu contract |
| [Content Manager](roles/CONTENT_MANAGER.md) | Story/page/role/slot/vocab/quiz, publish/read-back; **CompositionJson v1 đọc/ghi** | Reader runtime và route release, media durable, save race giữa client, lifecycle Pending/Archived và sửa published |
| [Admin](roles/ADMIN.md) | Users/catalog/report/audit adapters | Quyền và policy mutation, pagination, revenue/credit metrics, limits/monitoring/statistics |

`.env.production` đặt Auth/Content real; Parent core mock nhưng profile/catalog/payment/approvals **real**, subscription và quiz **disabled** (quiz bị 403 runtime). Theo yêu cầu mới của người dùng, `.env.development` bật đọc subscription cho FE local; route BE hiện thiếu Authorize/owner scope nên đây chỉ là opt-in local, không được bật production. FE lấy ID từ `/auth/profile`; khi DTO thiếu ID, fallback User.Id dựa trên quan hệ PK/FK đã xác nhận ở source local. Intercept đã kiểm tra contract/owner mismatch/lỗi/race; chưa xác minh subscription runtime. BE mới đổi ParentProfileDto sang `id`; FE subscription cần đọc field mới, không còn yêu cầu map field ParentProfileId cũ; xem [contract API](api/CONTRACTS.md). Admin overview/dashboard, catalog và reports gọi API real; Parent progress usage/vocab cũng gọi real, còn các phần core khác có thể mock. Đây là cấu hình repo, không phải xác minh hosting. Xem [kiến trúc](ARCHITECTURE.md).

## Quyết định đã chốt

1. API đủ contract/quyền thì nối theo capability. Phần chưa hỗ trợ dùng mock có nhãn; lỗi API thật không tự fallback mock.
2. Dashboard Parent theo từng bé; không trộn dữ liệu giữa bé/tài khoản. ChildProfile ID, User ID, Character ID và mapping ID phải dùng đúng resource.
3. FE tự thiết kế **CompositionJson v1**, BE lưu chuỗi; không chờ BE thiết kế schema animation. Mobile cần triển khai theo format FE, không phải điều kiện để FE tiếp tục làm reader web.
4. MVP đọc web dùng template/default characters, một narration mỗi trang. Asset registry, analytics và snapshot publish chưa được coi là đã hỗ trợ. Audio nhiều track nằm ngoài phạm vi hiện tại.
5. Duyệt Character không cấp mặc nhiên quyền vai nhạy cảm; mapping approval là nghiệp vụ khác.
6. BE source publish cascade Draft → Active cho pages/slots/roles/quizzes và có unpublish Active → Draft. Story Pending/Archived hiện vẫn bị đặt Active; chưa nghiệm thu runtime hoặc immutable version. Không tự thay hide DELETE bằng unpublish.

## Ưu tiên tiếp theo

Đối chiếu Content Manager 18/11: xem kết quả suite/lint/build mới nhất ở [ma trận CM](roles/CONTENT_MANAGER.md). Intercept mô phỏng cascade Draft → Active nhưng không xác minh DB, deploy hoặc authorization BE. Runtime CM/Parent đã đọc truyện “Tôn giáo” Active nhưng pages đều Draft, chưa có CompositionJson (14–15/11); route/status runtime chưa được tái kiểm tra trong lượt này. Không có Child test; không mutation nội dung.

- **DOC-API-01 / WEB01:** thống nhất route pages FE–BE–deploy và trạng thái con khi publish.
- **WEB02–06:** rà codec, reader dùng chung, queue lưu, migration media và đọc trên trình duyệt sạch; [kế hoạch chi tiết](plans/WEB_READER.md).
- **SEC-01 / PAY-01:** owner scope credit/subscription/ParentProfile/payment cancel; payment status và entitlement.
- Nghiệm thu approvals/profile với hai Parent; chuẩn hóa upload role và kiểm thử Auth refresh.

Toàn bộ việc chưa đóng và tiêu chí nghiệm thu: [BACKLOG](BACKLOG.md). Tra request/response/quyền: [API contracts](api/CONTRACTS.md). Bắt đầu chat mới chỉ cần tài liệu này + backlog + đúng role; không cần đọc toàn bộ specs.

## Giá gói và tài khoản test

Mốc sản phẩm do người dùng cung cấp 17/09/2026: Free 1 bé/5 lượt AI; Pro 35.000đ/tháng, 3 bé/30 lượt AI/5 video; Family 89.000đ/tháng, 5 bé/100 lượt AI/video không giới hạn. Đây là yêu cầu lịch sử, không ghi đè catalog/entitlement server và không chứng minh billing đã hoàn tất.

Tài khoản test đã ghi nhận: `admin@sketch.tale.com`, `manager@sketch.tale.com`, `parent@sketch.tale.com`. Mật khẩu ở `.test-accounts.local` nếu máy có tệp này; không đưa credential/token vào docs. Không dùng tài khoản/dữ liệu thật để tự xuất bản hoặc thử thanh toán.

## Admin audit 16/11/2026

Đã sửa FE Users/CharType/catalog/report/audit và thêm intercept; tạm khóa tạo Child và gán gói Parent theo quyết định người dùng. Ở mốc runtime trước đây, Admin login/đọc/logout 200; **anonymous GET audit/reports/ParentProfile cũng 200**, cần BE xử lý P0. Dashboard đã nối aggregate mới trong source nhưng chưa nghiệm thu runtime trên release tương ứng; metric thiếu API/dữ liệu hiện `—`. Snapshot Swagger cũ có 111 paths; không dùng con số đó để kết luận release mới. [Ma trận action, bằng chứng và yêu cầu BE](roles/ADMIN.md).
