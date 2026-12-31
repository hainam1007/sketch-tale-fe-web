# Endpoint BE local và Swagger live

**S134 · 8bfa99d** · Khi tải toàn bộ bản nháp nhiều trang, Web gọi GET /story-custom/{storyCustomId}/quizzes sau các bước đọc theo trang có kiểm tra credit. Chỉ chấp nhận câu hỏi Active có ID duy nhất và storyPageCustomId trong bản nháp. Đối soát một trang vẫn dùng GET /story-pages-custom/{pageId}/quizzes. Xem [phép đo](../FRONTEND_AUDIT.md).

**S133 · 8bfa99d** · GET /story-pages-custom/{pageId}/choices bổ sung lựa chọn khi danh sách trang trả rỗng hoặc thiếu nhánh trên trang có isEndingPage=false. Web kiểm tra sourcePageId và targetPageId trong truyện. Tối đa 4 GET lựa chọn cùng lúc. Xem [kết quả](../FRONTEND_AUDIT.md). Web có 201 thao tác, đều khớp phương thức và đường dẫn với source và bản Swagger ở S132.

**29/12/2026 · BE d5f7bed** · [Kế hoạch audio CM S1–S3](../plans/CM_AUDIO_SYNC.md). Azure giữ nguyên contract, Vbee đã tắt. Kiểm tra source khớp 200/200 thao tác Web trong 240 thao tác BE. Chưa kiểm tra runtime.

**28/12/2026 · BE dee9623** · [Kế hoạch đồng bộ Parent và bảng API](../plans/PARENT_CUSTOM_SYNC.md). Web đã triển khai S1 cho Tủ truyện, quiz và tiến độ từ vựng, giữ bước Parent duyệt nhân vật. S2 đã nối hai danh sách truyện gia đình. S3 đã có đọc thử và sao chép giới hạn theo BE-21. S4 đã nối trình sửa bản nháp Parent. S5 đã có rà soát, xuất bản lại khi xác minh giao dịch cũ, gỡ xuất bản và xóa bản nháp. Lần xuất bản có phí còn khóa theo BE-22.

## 26/12/2026 · Delta source bd129b8

Bỏ POST `/api/audio/gen-from-text`. Thêm POST `/api/audio/azure`, POST `/api/story-pages/{pageId}/vocabularies/with-audio` và PUT `/api/story-vocabulary/{id}/with-audio`. Route JSON từ vựng vẫn còn. [Request, response và hành vi lưu mới](CONTRACTS.md). Chưa đối chiếu Swagger sau lần pull này.

## Delta 13/12/2026 — main 0b3780c

GET Swagger Render trong lượt này timeout sau 30 giây; chưa xác nhận schema/runtime ngày 13/12. Kết quả ngày 09/12 về endpoint audio chỉ là snapshot cũ.

Không thêm/xóa route so với 535099c. Chỉ đổi cách tải character trong mapping AddAsync và bổ sung chữ ký repository. Xem [contract hiện hành](CONTRACTS.md) để phân biệt approval trên main và sửa đổi local. Chưa xác minh bản deploy từ hash local.

## Source mới nhất — 05/12/2026 (`main` b9765c7)

Hai GET `/api/admin/dashboard/stories` và `/reading` đã thêm role `ContentManager,content manager` bên cạnh Admin. Sáu GET dashboard còn lại chỉ Admin. Service hai GET mới mở quyền vẫn thống kê **toàn hệ thống**; `/stories` chỉ có `topLimit`, không lọc ngày/CM; `/reading` nhận `fromDate,toDate,groupBy` nhưng không lọc tác giả truyện. Bảng quyền 01/12 bên dưới là snapshot lịch sử.

`POST /api/auth/register/parent`: username optional và BE sinh từ email. `POST /api/auth/register/child`: thêm `ageGroup`/`gender` optional; tuổi mặc định `Ag6to7`. GET/PUT `/api/child-profiles/{id}` thêm `gender` (bool nullable ở GET; PUT chỉ cập nhật khi có boolean). Admin tạo user: có email thì BE tự sinh username, không có email thì username bắt buộc. Swagger runtime 05/12 có request schema mới; chưa thử token CM hoặc mutation. Xem [contract](CONTRACTS.md).

## Source đang dùng — 03/12/2026 (`main` 84df1d6)

`StoryPageTemplateController` chỉ khai báo `GET /api/storypage-template/pages/{storyId}` cho danh sách trang đọc và `GET /api/storypage-template/all-pages/{storyId}` cho Content Manager. Không có `/published/{storyId}` hoặc `/pages/by-story/{storyId}` trong checkout này. `/pages` hiện trả mọi trạng thái trừ `Inactive`, chưa gate trạng thái story cha; FE Parent lọc Active nhưng BE vẫn cần chặn direct GET. Các dòng `/published` và `/pages/by-story` trong bảng endpoint cũ bên dưới là snapshot lịch sử.

`POST /api/child-vocabulary-progresses/mark-learned` thay `/quiz-attempt`; body `{vocabularyTemplateId,childProfileId?,isLearned}`, response có `isLearned` và `totalListenCount`. Summary từ vựng có số từ đã học/chưa học và tổng lượt nghe, không còn accuracy/mastered/quiz-attempt. Web Parent và Mobile đã đổi caller theo source này; chưa kiểm tra runtime deploy. Bảng delta 01/12 dưới đây là lịch sử của commit `587eba1`.

## Delta source 01/12/2026 (`main` 587eba1)

| Method/path (prefix `/api`) | Quyền trong controller | Ý nghĩa |
| --- | --- | --- |
| GET `/admin/dashboard/overview` | Admin | 7 metric hiện tại/kỳ trước/toàn thời gian |
| GET `/admin/dashboard/revenue` | Admin | Doanh thu payment Success theo thời gian/gói |
| GET `/admin/dashboard/subscriptions` | Admin | Gói đang dùng, mua mới/gia hạn |
| GET `/admin/dashboard/users` | Admin | Số user theo role, user mới/hoạt động |
| GET `/admin/dashboard/stories` | Admin | Template/generated story theo theme, top truyện đọc |
| GET `/admin/dashboard/reading` | Admin | Lượt/phút đọc và quiz accuracy |
| GET `/admin/dashboard/ai-credits` | Admin | AI generation/cost và credit |
| GET `/admin/dashboard/moderation` | Admin | Báo cáo, keyword/theme, character chờ duyệt |
| POST `/child-daily-usage-logs` | Child/Parent | Cộng delta usage theo bé/ngày |
| GET `/child-daily-usage-logs/child-profiles/{id}/today` | Parent/Child | Usage hôm nay và hạn mức |
| GET `/child-daily-usage-logs/child-profiles/{id}/by-date/{logDate}` | Parent/Child | Usage ngày `yyyy-MM-dd` |
| GET `/child-daily-usage-logs/child-profiles/{id}` | Parent/Child | Summary, `fromDate`/`toDate` tùy chọn |
| PUT `/child-daily-usage-logs/child-profiles/{id}/reset-daily-limits` | Parent | Khôi phục remaining limits |
| POST `/child-vocabulary-progresses/listen` | Child | Cộng lượt nghe từ |
| POST `/child-vocabulary-progresses/quiz-attempt` | Child | Cộng lượt trả lời đúng/sai do client khai |
| GET `/child-vocabulary-progresses/child-profiles/{id}` | Parent/Child | Summary từ vựng của bé |
| GET `/child-vocabulary-progresses/child-profiles/{id}/vocabularies/{vocabularyId}` | Parent/Child | Một từ |
| GET `/child-vocabulary-progresses/child-profiles/{id}/stories/{storyId}` | Parent/Child | Từ theo truyện |
| GET `/child-vocabulary-progresses/child-profiles/{id}/story-pages/{pageId}` | Parent/Child | Từ theo trang |
| PUT `/child-vocabulary-progresses/{id}/reset` | Parent/Child | Reset một tiến độ từ |
| GET `/story-template/all-stories` | ContentManager/Admin | Admin mới được thêm quyền |

Đây là inventory source, chưa chứng minh endpoint đã deploy. FE đã thêm caller dashboard, usage và vocabulary ngày 01/12; POST Child có adapter nhưng chưa có màn gửi event. Xem [contract](CONTRACTS.md) về owner/idempotency và số liệu.

## Delta source 27/11/2026 (`main` f0e1ffb)

| Method/path | Thay đổi source | Cần lưu ý |
| --- | --- | --- |
| GET `/api/story-template/stories` | Chỉ trả story Active; với token Child, lọc theo allowed themes hoặc story recommendations khi có cấu hình | Cả hai collection rỗng hoặc child profile không tìm thấy thì không lọc |
| GET `/api/story-template/stories/education-theme/{id}` | Bind `{id}` vào `EduThemeId` đã sửa; chỉ trả Active | Child chỉ bị chặn theo AllowedThemes, không xét recommendation ngoài theme |
| GET `/api/story-template/stories/{id}` | Child có cấu hình được lọc theo allowed themes hoặc recommendations | Chỉ loại Inactive; direct ID vẫn lộ Draft/Pending/Archived cho Parent và Child không có cấu hình |

Đây là kiểm tra code, không phải xác nhận route trên Swagger/Render. `StoryTemplateController` có `[Authorize]` ở class. `Program.cs` chuyển sang `app.Run()`; cần BE kiểm tra host/port deploy. Xem [contract](CONTRACTS.md) và [Backlog](../BACKLOG.md).

## Delta source 24/11/2026 (`main` 3c1e02f)

Danh mục bên dưới được lập từ `de3209f` và Swagger 18/11, nên phần chênh lệch “live có, local không có” về allowed-themes/story-recommends đã **hết đúng với source local mới**. Source hiện có 4 route sau; chúng kế thừa `[Authorize(Roles = "Parent,parent,Child,child,Admin,admin")]`, hai PUT thêm Parent/Admin. Cả bốn chưa kiểm tra owner của `{id}`.

| Method/path | Action | Quyền source |
| --- | --- | --- |
| GET `/api/child-profiles/{id}/allowed-themes` | GetAllowedThemes | Parent/Child/Admin; thiếu owner |
| PUT `/api/child-profiles/{id}/allowed-themes` | UpdateAllowedThemes | Parent/Admin; thiếu owner |
| GET `/api/child-profiles/{id}/story-recommends` | GetStoryTemplateRecommends | Parent/Child/Admin; thiếu owner |
| PUT `/api/child-profiles/{id}/story-recommends` | UpdateStoryTemplateRecommends | Parent/Admin; thiếu owner |
| POST `/api/system-jobs/reset-daily-limits` | ResetDailyLimits | `AllowAnonymous` + `X-Cron-Secret` |
| POST `/api/system-jobs/check-expire-subscriptions` | CheckExpiredSubscription | `AllowAnonymous` + `X-Cron-Secret` |

Các route khác trong bảng 18/11 vẫn cần kiểm tra release; nhất là `/storypage-template/pages/{storyId}` trên Swagger so với `/published/{storyId}` trong source. Đọc [delta contract](CONTRACTS.md) trước khi dùng bảng cũ.

Đối chiếu 18/11/2026: BE HEAD de3209f + staged; route/attribute không thay owner checks trong service. `—` = không tìm thấy Authorize trên class/action, không mặc định an toàn. Source links trỏ working tree cạnh FE. [Contract và blocker](CONTRACTS.md).

Swagger live GET đã timeout khi recheck trong lượt PUB-01; danh sách dưới đây đối chiếu source local với snapshot đã lưu 18/11, không khẳng định route đang chạy trên deploy hiện tại.

**Local: 158 actions / 159 operations. Live: 120 paths / 161 operations.** Không so số tổng để suy hai nguồn tương đương.

## Chênh lệch route (chuẩn hóa tên tham số/constraint)

Live có, local không có tại mốc 18/11 (bốn route child profile nay đã có trong source 24/11):

- `GET /api/child-profiles/{id}/allowed-themes`
- `PUT /api/child-profiles/{id}/allowed-themes`
- `GET /api/child-profiles/{id}/story-recommends`
- `PUT /api/child-profiles/{id}/story-recommends`
- `GET /api/storypage-template/pages/{storyId}`

Local có, live không công bố:

- `GET /api/storypage-template/pages/by-story/{storyId:guid}`
- `GET /api/storypage-template/published/{storyId:guid}`
- `GET /api/user-story-character-mappings/child/{childProfileId:guid}`

## [AuditLogController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/AuditLogController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/audit-logs` | GetAll | — |
| GET `/api/audit-logs/{id}` | GetById | — |
| GET `/api/audit-logs/user-id/{id}` | GetByUserId | — |
| GET `/api/audit-logs/entity-name/{name}` | GetByEntityName | — |
| GET `/api/audit-logs/entity-id/{id}` | GetByPrimaryKeyOfEntity | — |

## [AuthController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/AuthController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| POST `/api/auth/register/parent` | RegisterParent | — |
| POST `/api/auth/register/child` | RegisterChild | Parent,parent |
| POST `/api/auth/login` | Login | — |
| POST `/api/auth/login/child` | LoginChild | — |
| POST `/api/auth/forgot-password` | ForgotPassword | — |
| POST `/api/auth/reset-password` | ResetPassword | — |
| POST `/api/auth/change-password` | ChangePassword | JWT |
| GET `/api/auth/profile` | GetProfile | JWT |
| GET `/api/auth/confirm-email` | ConfirmEmailGet | — |
| POST `/api/auth/confirm-email` | ConfirmEmailPost | — |
| POST `/api/auth/resend-confirmation-email` | ResendConfirmationEmail | — |
| POST `/api/auth/logout` | Logout | JWT |
| POST `/api/auth/refresh-token` | RefreshToken | Refresh token trong body |
| GET `/api/auth/current-role` | GetCurrentUserRole | JWT |

## [CharacterController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/CharacterController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/characters/child-profiles/{childId}` | GetAllCharacters | — |
| GET `/api/characters/pending-approval` | GetPendingCharactersForParent | parent, Parent |
| GET `/api/characters/{id}` | GetCharacterDetail | parent, Parent |
| PUT `/api/characters/{id}/approve` | ApproveCharacter | parent, Parent |
| PUT `/api/characters/{id}/reject` | RejectCharacter | parent, Parent |
| POST `/api/characters/{id}/accept` | AcceptPreview | — |
| POST `/api/characters/{id}/cancel-preview` | CancelPreview | — |
| PUT `/api/characters/{characterId}/name` | UpdateNameCharacter | — |

## [CharacterSlotTemplateController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/CharacterSlotTemplateController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/story-pages/{pageId}/slots` | GetSlotsByPage | — |
| POST `/api/story-pages/{pageId}/slot` | CreateSlot | ContentManager,content manager |
| PUT `/api/story-slots/{id}` | UpdateSlot | ContentManager,content manager |
| DELETE `/api/story-slots/{id}` | DeleteSlot | ContentManager,content manager |

## [CharTypeController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/CharTypeController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/char-types` | GetAll | — |
| GET `/api/char-types/{id}` | GetById | — |
| POST `/api/char-types` | Create | — |
| PATCH `/api/char-types/{id}` | Update | — |
| DELETE `/api/char-types/{id}` | Delete | — |

## [ChildProfileController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/ChildProfileController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/child-profiles` | GetAll | Parent,parent,Child,child,Admin,admin |
| GET `/api/child-profiles/{id}` | GetById | Parent,parent,Child,child,Admin,admin |
| GET `/api/child-profiles/{id}/nickname` | GetNickName | Parent,parent,Child,child,Admin,admin |
| GET `/api/child-profiles/{id}/target-age-group` | GetTargetAgeGroup | Parent,parent,Child,child,Admin,admin |
| GET `/api/child-profiles/{id}/daily-time-limit` | GetDailyTimeLimit | Parent,parent,Child,child,Admin,admin |
| GET `/api/child-profiles/{id}/daily-character-limit` | GetDailyCharacterLimit | Parent,parent,Child,child,Admin,admin |
| PUT `/api/child-profiles/{id}` | UpdateChildProfile | Parent,parent,Child,child,Admin,admin + Parent,parent,Admin,admin |

## [ChildQuizAnswerController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/ChildQuizAnswerController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| POST `/api/child-quiz-answers` | SubmitAnswer | JWT + child,Child |
| GET `/api/child-quiz-answers/reading-logs/{readingLogId}` | GetQuizAnswersByReadingLog | JWT + parent,Parent,child,Child |
| GET `/api/child-quiz-answers/child-profiles/{childProfileId}` | GetQuizAnswersByChild | JWT + parent,Parent,child,Child |

## [ContentReportController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/ContentReportController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/content-reports` | GetAll | — |
| GET `/api/content-reports/{id}` | GetById | — |
| GET `/api/content-reports/users/{userId}` | GetByUserIdAsync | — |
| POST `/api/content-reports` | Create | — |
| PATCH `/api/content-reports/{id}` | Update | — |
| DELETE `/api/content-reports/{id}` | Delete | — |

## [CreditCostController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/CreditCostController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/credit-costs` | GetAll | — |
| GET `/api/credit-costs/{id}` | GetById | — |
| POST `/api/credit-costs` | Create | — |
| PATCH `/api/credit-costs/{id}` | Update | — |
| DELETE `/api/credit-costs/{id}` | Delete | — |

## [CreditTransactionLogController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/CreditTransactionLogController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/credit-transaction-logs` | GetAll | — |
| GET `/api/credit-transaction-logs/{id}` | GetById | — |
| GET `/api/credit-transaction-logs/users/{id}` | GetByUserIdAsync | — |
| GET `/api/credit-transaction-logs/parent-profile/{id}` | GetByParentIdAsync | — |

## [DrawingController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/DrawingController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| POST `/api/drawings/analyze` | Analyze | — |
| POST `/api/drawings/generate-character` | GenerateCharacter | — |

## [EducationThemeController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/EducationThemeController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/education-themes` | GetAll | — |
| GET `/api/education-themes/{id}` | GetById | — |
| POST `/api/education-themes` | Create | — |
| PATCH `/api/education-themes/{id}` | Update | — |
| DELETE `/api/education-themes/{id}` | Delete | — |

## [GeneratedStoryController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/GeneratedStoryController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| POST `/api/generated-stories/generate` | GenerateStory | child,Child,parent,Parent |
| GET `/api/generated-stories/{id}` | GetGeneratedStoryById | child,Child,parent,Parent |
| GET `/api/generated-stories/child-profiles/{childProfileId}` | GetGeneratedStoriesByChildProfileId | child,Child,parent,Parent |

## [ParentProfileController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/ParentProfileController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/parent-profiles` | GetAll | — |
| GET `/api/parent-profiles/{id}` | GetById | — |
| GET `/api/parent-profiles/child` | GetChildProfileByParentId | — |
| PUT `/api/parent-profiles/{id}` | UpdateParentProfile | — |
| PATCH `/api/parent-profiles/{id}/mark-trial-plan-used` | MarkTrialPlanUsed | — |

## [PaymentController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/PaymentController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| POST `/api/payments/create-checkout` | CreatePaymentLink | parent,Parent |
| POST `/api/payments/webhook` | PayOsWebhook | AllowAnonymous |
| PATCH `/api/payments/cancel-paymentlink` | CancelPayment | JWT |

## [ProhibitedThemeController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/ProhibitedThemeController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/prohibited-themes` | GetAll | — |
| GET `/api/prohibited-themes/{id}` | GetById | — |
| POST `/api/prohibited-themes` | Create | — |
| PATCH `/api/prohibited-themes/{id}` | Update | — |
| DELETE `/api/prohibited-themes/{id}` | Delete | — |

## [ReadingLogController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/ReadingLogController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| POST `/api/reading-logs` | StartReadingSession | JWT + child,Child |
| PUT `/api/reading-logs/{id}/progress` | UpdateReadingProgress | JWT + child,Child |
| PUT `/api/reading-logs/{id}/complete` | CompleteReadingSession | JWT + child,Child |
| GET `/api/reading-logs/child-profiles/{childProfileId}/completed` | GetCompletedStoriesByChild | JWT + parent,Parent,child,Child |

## [RestrictedKeywordController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/RestrictedKeywordController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/restricted-keywords` | GetAll | — |
| GET `/api/restricted-keywords/{id}` | GetById | — |
| POST `/api/restricted-keywords` | Create | — |
| PATCH `/api/restricted-keywords/{id}` | Update | — |
| DELETE `/api/restricted-keywords/{id}` | Delete | — |

## [StoryPageTemplateController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/StoryPageTemplateController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/storypage-template/pages/by-story/{storyId:guid}` | GetPagesByStory | JWT + ContentManager,content manager,Admin,admin |
| GET `/api/storypage-template/page/{pageId:guid}` | GetPageById | JWT + ContentManager,content manager,Admin,admin |
| GET `/api/storypage-template/published/{storyId:guid}` | GetPublishedPagesByStory | JWT + Parent,parent,Child,child |
| GET `/api/storypage-template/all-pages/{storyId}` | GetAllPagesByStory | JWT + ContentManager,content manager |
| POST `/api/storypage-template/{storyId}/page` | CreatePage | JWT + ContentManager,content manager |
| PUT `/api/storypage-template/{id}` | Update | JWT + ContentManager,content manager |
| DELETE `/api/storypage-template/story-pages/{id}` | Delete | JWT + ContentManager,content manager |
| PUT `/api/storypage-template/{storyId}/reorder-pages` | ReorderPages | JWT + ContentManager,content manager |

## [StoryQuizTemplateController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/StoryQuizTemplateController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/story-template/{storyId}/all-quizzes` | GetAllQuizzesByStory | JWT + ContentManager,content manager |
| GET `/api/story-template/{storyId}/quizzes` | GetQuizzesByStory | JWT |
| GET `/api/story-quizz/{id}` | GetQuizById | JWT |
| POST `/api/story-template/{storyId}/quizz` | CreateQuizWithImage | JWT + ContentManager,content manager |
| PUT `/api/story-quiz/{id}/with-image` | UpdateQuizWithImage | JWT + ContentManager,content manager |
| DELETE `/api/story-quiz/{id}` | DeleteQuiz | JWT + ContentManager,content manager |

## [StoryRoleTemplateController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/StoryRoleTemplateController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/story-template/{storyId}/roles` | GetRolesByStory | — |
| GET `/api/story-template/{storyId}/all-roles` | GetAllRolesByStory | ContentManager,content manager |
| GET `/api/role/{id}` | GetRoleById | — |
| POST `/api/story-template/{storyId}/role` | CreateRole | ContentManager,content manager |
| PUT `/api/story-role/{id}` | UpdateRole | ContentManager,content manager |
| DELETE `/api/story-role/{id}` | DeleteRole | ContentManager,content manager |

## [StoryTemplateController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/StoryTemplateController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/story-template/all-stories` | GetAllStories | JWT + ContentManager,content manager |
| GET `/api/story-template/stories` | GetStories | JWT + Parent,parent,Child,child,ContentManager,content manager,Admin,admin |
| GET `/api/story-template/stories/education-theme/{id}` | GetStoriesByEducationThemeId | JWT + Parent,parent,Child,child,ContentManager,content manager,Admin,admin |
| GET `/api/story-template/stories/{id}` | GetById | JWT + Parent,parent,Child,child,ContentManager,content manager,Admin,admin |
| POST `/api/story-template` | Create | JWT + ContentManager,content manager |
| PUT `/api/story-template/{id}` | Update | JWT + ContentManager,content manager |
| DELETE `/api/story-template/{id}` | Delete | JWT + ContentManager,content manager |
| POST `/api/story-template/{id}/publish` | Publish | JWT + ContentManager,content manager |
| POST `/api/story-template/{id}/unpublish` | Unpublish | JWT + ContentManager,content manager,Admin,admin |

## [SubscriptionController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/SubscriptionController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/subscriptions` | GetAll | — |
| GET `/api/subscriptions/{id}` | GetById | — |
| GET `/api/subscriptions/parent-profile/{id}` | GetByParentProfileId | — |
| GET `/api/subscriptions/subscription-plan/{id}` | GetBySubscriptionPlanId | — |
| POST `/api/subscriptions` | Create | — |
| PATCH `/api/subscriptions` | Update | — |
| DELETE `/api/subscriptions/{id}` | Delete | — |

## [SubscriptionPlanController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/SubscriptionPlanController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/subscription-plans` | GetAll | — |
| GET `/api/subscription-plans/{id}` | GetById | — |
| GET `/api/subscription-plans/plan-code/{code}` | GetByPlanCode | — |
| POST `/api/subscription-plans` | Create | — |
| PATCH `/api/subscription-plans/{id}` | Update | — |
| DELETE `/api/subscription-plans/{id}` | Delete | — |

## [UploadController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/UploadController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| POST `/api/upload/background-image` | UploadItemImage | JWT + content manager, ContentManager |
| POST `/api/upload/content-manager-image` | UploadContentManagerImage | JWT + content manager, ContentManager |
| POST `/api/upload/content-manager-audio` | UploadContentManagerAudio | JWT + content manager, ContentManager |
| GET `/api/upload/content-manager-images` | GetContentManagerUploadedImages | JWT + content manager, ContentManager |
| POST `/api/upload/avatar` | UploadAvatar | JWT |
| POST `/api/upload/remove-background` | RemoveBackground | JWT |

## [UserController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/UserController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/users` | GetAllUsers | Admin,admin |
| GET `/api/users/{id}` | GetUserById | Admin,admin |
| POST `/api/users` | CreateUser | Admin,admin |
| PUT `/api/users/{id}` | UpdateUser | Admin,admin |
| PATCH `/api/users/{id}/status` | UpdateUserStatus | Admin,admin |
| PUT `/api/users/{id}/status` | UpdateUserStatus | Admin,admin |

## [UserStoryCharacterMappingController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/UserStoryCharacterMappingController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/user-story-character-mappings` | GetAll | JWT + Parent,parent,Child,child,Admin,admin |
| GET `/api/user-story-character-mappings/{id:guid}` | GetById | JWT + Parent,parent,Child,child,Admin,admin |
| GET `/api/user-story-character-mappings/character/{charId:guid}` | GetByCharacterId | JWT + Parent,parent,Child,child,Admin,admin |
| GET `/api/user-story-character-mappings/generate-story/{generateStoryId:guid}` | GetByGenerateStoryId | JWT + Parent,parent,Child,child,Admin,admin |
| GET `/api/user-story-character-mappings/child/{childProfileId:guid}` | GetChildApprovalInbox | JWT + Parent,parent |
| POST `/api/user-story-character-mappings` | Create | JWT + Parent,parent,Child,child,Admin,admin |
| PATCH `/api/user-story-character-mappings/{id:guid}` | UpdateApprovalStatus | JWT + Parent,parent,Admin,admin |
| DELETE `/api/user-story-character-mappings/{id:guid}` | Reject | JWT + Parent,parent,Admin,admin |

## [VocabularyTemplateController](../../../SEP490Backend/sketch-tale-backend/sketch_tale.API/Controllers/VocabularyTemplateController.cs)

| Method/path | Action | Attribute quyền |
| --- | --- | --- |
| GET `/api/story-pages/{pageId}/vocabularies` | GetVocabsByPage | — |
| GET `/api/story-vocabulary/{id}` | GetVocabById | — |
| POST `/api/story-pages/{pageId}/vocabularies` | CreateVocab | ContentManager,content manager |
| PUT `/api/story-vocabulary/{id}` | UpdateVocab | ContentManager,content manager |
| DELETE `/api/story-vocabulary/{id}` | DeleteVocab | ContentManager,content manager |

