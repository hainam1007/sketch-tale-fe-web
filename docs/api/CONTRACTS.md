# Contract API — nguồn hiện hành

## Snapshot hiện hành — 13/12/2026

Backend main đã fast-forward `535099c → 0b3780c` (PR #71, commit `ee7d064`). Giữ nguyên 14 file tracked sửa cục bộ và một migration untracked có sẵn; không tạo migration, deploy hay gọi API mutation. Hash chỉ đại diện committed source, không đại diện toàn bộ working tree hoặc Render.

Delta mới chỉ gồm `ICharacterRepository.cs` và `UserStoryCharacterMappingService.cs`: thêm khai báo `GetByIdIncludeCharType` và chuyển AddAsync sang method này. Repository include `AICharacterGenerate`; CharType vẫn được lấy bằng repository riêng. Lỗi thiếu Include đã được xử lý ở source main; chưa xác minh runtime, quan hệ AI null vẫn chưa có guard riêng.

**Khác biệt nghiệp vụ:** main vẫn đặt Pending nếu role.RequiresParentApproval, ngược lại NotRequired. Sửa đổi cục bộ có sẵn luôn đặt NotRequired và đã được giữ lại sau pull. Không coi việc bỏ duyệt là thay đổi đã merge/deploy. FE hiện tạo/sửa role gửi sensitive=false; hai form không còn lựa chọn duyệt. Cần thống nhất release với BE, nhất là role cũ có RequiresParentApproval=true.

AddAsync vẫn yêu cầu Character Approved, Category bằng nhau, CanFly/CanSwim bằng chính xác cả true lẫn false. Thông báo bay/bơi vẫn đảo; chưa kiểm tra AllowCustomCharacter; Update vẫn map DTO trực tiếp mà không chạy lại điều kiện của AddAsync.

Không có endpoint/DTO mới trong lần pull này. Các route mapping vẫn GET/POST `/api/user-story-character-mappings`, GET/PATCH/DELETE `/{id}`, GET `/character/{charId}`, GET `/generate-story/{generateStoryId}`. POST nhận GeneratedStoryId, StoryRoleTemplateId, CharacterId; không thay GeneratedStoryId bằng StoryTemplateId.

## Delta Backend 05/12/2026 — `main` b9765c7

Source mới hơn snapshot `84df1d6` bên dưới. Đã pull hai commit `efde163` và `b9765c7`; giữ các sửa đổi Backend cục bộ. Swagger runtime 05/12 xác nhận path dashboard và schema đăng ký/Child update mới; chưa thử role bằng token hoặc response nghiệp vụ.

| API/DTO | Contract source mới | FE hiện tại và lưu ý |
| --- | --- | --- |
| GET `/api/admin/dashboard/stories?topLimit=10` | `Admin,admin,ContentManager,content manager`; `DashboardStoriesDto` từ commit `b9765c7` không đổi | Service tổng hợp toàn hệ thống, không lọc `CreateBy` hoặc khoảng ngày. `mostReadStories` là top toàn thời gian, không phải mọi truyện của CM. FE CM chưa nối. |
| GET `/api/admin/dashboard/reading?fromDate&toDate&groupBy=day|month` | Cùng quyền Admin/CM; `DashboardReadingDto` không đổi | Service lọc thời gian theo `ReadingLog.CreatedAt`/quiz nhưng không lọc tác giả truyện. Các số tổng, completion và `readingByTime` là toàn hệ thống. FE CM chưa nối. |
| Sáu GET dashboard còn lại | Chỉ `Admin,admin` | Không dùng token CM cho `overview`, `revenue`, `subscriptions`, `users`, `ai-credits`, `moderation`. |
| POST `/api/auth/register/parent` | `RegisterParentDto.Username?: string`; BE sinh username từ email, thêm hậu tố số nếu trùng | FE register vẫn yêu cầu/gửi username; BE ghi username tự sinh. Không dùng giá trị form làm tên đăng nhập sau đăng ký nếu chưa GET xác nhận. |
| POST `/api/auth/register/child` | Thêm `ageGroup?: "Ag6to7"|"Age8to10"|"Age11to12"`, mặc định `Ag6to7`; `gender?: boolean` | FE hiện chỉ gửi `username`, `password`, `nickName`, nên age mặc định và gender null. Giá trị age khác enum hợp lệ bị từ chối. |
| GET/PUT `/api/child-profiles/{id}` | `ChildProfileDto.gender: bool?` đọc từ `User.Gender`; update nhận `gender?: bool` và cập nhật User liên kết | FE mapper/form chưa gửi/hiển thị trường mới. `null`/bỏ trống không xóa gender cũ vì service chỉ ghi khi `HasValue`. |
| POST Admin tạo user | `AdminCreateUserDto.Username?`; có email thì BE tự sinh username, không email thì bắt buộc username | FE form Admin cần diễn giải đúng nguồn username và kiểm tra response. |

Đường dẫn `/api/admin/dashboard/*` giữ nguyên prefix dù hai action được mở cho CM. Cấp quyền gọi chưa tạo thống kê riêng cho CM; muốn báo cáo “truyện của tôi” cần Backend lọc theo CM và trả hiệu quả đầy đủ theo StoryTemplate, có phạm vi ngày nhất quán. Xem [phân tích hiệu quả nội dung](CONTENT_STATISTICS.md).

**Audio source/runtime:** `UploadController.cs` trong Backend working tree có `POST /api/upload/content-manager-audio`, nhưng Swagger runtime 05/12 **không liệt kê** route này. `PUT /api/storypage-template/{id}` có multipart `audioFile` và lưu audio narration của trang; FE Story Editor dùng route này. Audio từ vựng cần một URL audio độc lập, không được dùng page PUT vì sẽ thay narration. Cần BE deploy endpoint upload độc lập rồi xác minh `audioUrl` trước khi coi upload audio từ vựng hoạt động.

> **Source re-audit 03/12/2026, Backend `84df1d6`:** `StoryPageTemplateController.cs:21` chỉ có `GET /api/storypage-template/pages/{storyId}` cho danh sách trang đọc; không có `/published/{storyId}` hay `/pages/by-story/{storyId}`. Repository lọc `Status != Inactive`, không kiểm tra trạng thái story cha. Parent FE mặc định `pages` và lọc `Active` phía client. Các đoạn phía dưới về `/published` là ghi chép lịch sử, không còn là contract source hiện tại. BE cần route đọc chỉ trả Active của story Active và chặn direct GET trang/role/slot chưa phát hành. Chưa xác minh release trên Render.

## Snapshot hiệu quả nội dung Content Manager — 03/12/2026 (trước khi cấp quyền CM)

Đã đối chiếu source BE `84df1d6` (khớp remote HEAD) và Swagger trực tiếp: chưa có API thống kê dành cho CM. FE chỉ đọc danh mục thật từ `GET /api/story-template/all-stories`, lọc `createBy` theo tài khoản; không gọi dashboard Admin, không dùng fixture hiệu quả. Xem [bảng endpoint/quyền/field, ngữ nghĩa ReadingLog, contract GET đề xuất và phạm vi bị chặn](CONTENT_STATISTICS.md).

## Đối chiếu source 03/12/2026

Backend được đọc tại `main` `84df1d6`; FE Web bắt đầu rà ở `877e28d`, workspace hiện ở `b807c6b` cùng các thay đổi chưa commit. `POST /api/child-vocabulary-progresses/mark-learned` nhận `{vocabularyTemplateId,childProfileId?,isLearned}` và trả `ChildVocabularyProgressDto` với `isLearned`, `totalListenCount`; `/quiz-attempt` không còn. Summary có `totalVocabulariesTracked`, `totalLearnedVocabularies`, `totalUnlearnedVocabularies`, `totalListenCount`, `vocabularies`. Web Parent đọc các field này, Mobile gửi mark-learned khi bé đánh dấu đã hiểu. Chưa xác nhận release Backend.

Danh sách bé Web đang gọi `GET /api/parent-profiles/child?parentId=<User.Id>`; Backend lọc theo query này. `GET /api/child-profiles` trong service hiện lấy tất cả hồ sơ, không phải danh sách theo JWT. `.env.production` hiện đặt `real` cho subscription, content reports và WF-05. Các nhận định khác ở các mốc ngày cũ bên dưới là lịch sử, không mô tả trạng thái hiện tại nếu mâu thuẫn với mục này.

## Hiệu năng lưu trang — FE 02/12/2026

Không đổi endpoint/payload: lưu trang vẫn GET detail trước PUT và GET detail sau PUT để kiểm tra text/status/composition, cùng URL mới khi gửi file. Khi editor đã có cache hợp lệ, GET xác nhận cập nhật đúng trang/extension trong cache, không GET toàn truyện; vẫn refetch nếu overlay cũ che dữ liệu server hoặc thiếu cache. PUT slot theo sau bởi GET slots của đúng trang để xác nhận tọa độ/scale/flip. Chưa có batch save/revision/ETag; số đo intercept development và giới hạn nằm tại [báo cáo hiệu năng lưu](../roles/CONTENT_MANAGER_SAVE_PERF.md), chưa đo latency Backend thực tế.

## FE caller sản phẩm bổ sung — 01/12/2026

- Danh sách bé: FE hiện gọi `GET /parent-profiles/child?parentId=<User.Id>`. `GET /child-profiles` không được dùng làm danh sách theo JWT. `GET /auth/profile` cho Subscription ưu tiên `parentProfile.id`, sau đó field cũ/User ID.
- Kho ảnh CM: `GET /upload/content-manager-images` trả `string[]` URL theo CM. FE real đã nối; khi GET lỗi, các ảnh nguồn truyện/local upload vẫn hiển thị kèm cảnh báo. Không có ID/loại/tên/xóa từ gallery response.
- Cài đặt bé: `GET/PUT /child-profiles/{id}/allowed-themes` với `{themeIds: UUID[]}` và `/story-recommends` với `{storyTemplateIds: UUID[]}`. PUT trả message; FE GET lại mảng DTO để xác nhận ID. Reader Parent dùng cùng route để đề xuất cho nhiều bé, mỗi bé là một PUT riêng.
- Tủ truyện bé: `GET /generated-stories/child-profiles/{id}` trả GeneratedStoryDetailsDto, có template ID/status nhưng không có title/cover; FE ghép từ `GET /story-template/stories` hoặc completed log. `GET /reading-logs/child-profiles/{id}/completed` trả CompletedReadingLogDto gồm title, cover, thời gian hoàn thành. FE chỉ đọc; chưa có reader generated story Web.
- Đã thêm các route trên vào FE allowlist. Ba ca intercept qua; chưa xác nhận runtime/phiên bản deploy. [Kế hoạch còn mở](../plans/PRODUCT_COMPLETION.md).

## FE caller mới — 01/12/2026

`src/features/admin/services/adminDashboardService.js` gọi 8 dashboard GET và map `AdminOverviewPage`; reports queue vẫn đọc `/content-reports`. `src/features/parent/services/childLearningService.js` khai báo tất cả route usage/vocab mới; `LiveChildProgressPage` dùng các GET và PUT reset với refetch, không tự gửi POST event Child. FE kiểm tra `childProfileId` trong response để tránh hiển thị nhầm bé; điều đó không thay owner gate BE. Build/lint source FE qua, chưa xác nhận request/runtime trên Render. Các rủi ro BE trong bảng dưới vẫn mở.

## Delta source Backend — 01/12/2026, `587eba1`

| Nhóm | Contract trong source | Giới hạn / việc cần xác nhận |
| --- | --- | --- |
| Admin dashboard | 8 GET `/api/admin/dashboard/{overview,revenue,subscriptions,users,stories,reading,ai-credits,moderation}`; class `[Authorize(Roles="Admin,admin")]`. Overview trả 7 metric `{currentPeriod,previousPeriod,totalAllTime,growthPercentage}`; revenue từ payment `Success`; các GET theo kỳ nhận `fromDate,toDate`, revenue/users/reading/ai-credits thêm `groupBy=day|month`; stories có `topLimit` mặc định 10. | FE hiện có caller `adminDashboardService.get(section)` và `getReports()`. `moderation.pendingRestrictedKeywordsCount`/`pendingProhibitedThemesCount` tính **Draft + Pending**, không phải riêng hàng chờ Admin. Date filter mặc định 30 ngày, giá trị đảo chiều được tự đổi; BE cần xác nhận timezone và nguồn dữ liệu trên release. |
| Child daily usage | `POST /api/child-daily-usage-logs` (Child/Parent) nhận `{childProfileId?,logDate?,addedDurationSeconds,addedCharacterCreatedCount,addedStoryReadCount}` và cộng dồn; GET `/child-profiles/{id}/today`, `/by-date/{logDate}`, `/child-profiles/{id}?fromDate&toDate`; `PUT /child-profiles/{id}/reset-daily-limits` Parent. Ngày là `yyyy-MM-dd` theo UTC+7 trong service. | FE Parent đã nối GET/PUT reset, POST có adapter nhưng chưa tự phát sự kiện. POST chấp nhận ngày client chọn, chỉ từ chối số âm; không có event ID/idempotency. Tạo nhân vật đã tự tăng `CharacterCreatedCount`; client POST cùng lượt có thể tăng đôi. Reset hạn mức không reset nhật ký hôm nay, lần POST sau có thể trừ lại. Owner check không fail closed nếu JWT ID/profile không nhận diện được. |
| Child vocabulary progress | `POST /api/child-vocabulary-progresses/listen` nhận `{vocabularyTemplateId,childProfileId?,listenIncrement}`; POST `/quiz-attempt` nhận `{vocabularyTemplateId,childProfileId?,isCorrect}` (Child). GET `/child-profiles/{id}` tổng quan, `/vocabularies/{vocabularyId}`, `/stories/{storyId}`, `/story-pages/{pageId}` (Parent/Child); `PUT /{id}/reset` (Parent/Child). DTO có số lượt nghe, attempts, đúng/sai, accuracy, mastered và metadata từ vựng/truyện. | FE Parent đã nối GET/PUT reset, POST Child có adapter nhưng chưa có màn gửi event. POST quiz nhận `isCorrect` do client tự khai, không liên kết câu trả lời/scoring server. Mỗi lần POST cộng dồn; chưa thấy idempotency. Owner check có nhánh fail open khi không nhận diện JWT ID/profile. Story/page GET cần xác minh status/quan hệ story khi đọc trực tiếp. |
| StoryTemplate | `GET /api/story-template/all-stories` thêm role Admin bên cạnh ContentManager. | Chỉ role trên action thay đổi; không đóng các vấn đề detail/published và quyền ở delta 27/11. |

Ba nhóm mới đã có FE caller như delta ở đầu file; Swagger/Render và runtime chưa được kiểm chứng. Controller/service mới đọc từ working tree có thêm local changes ở các file khác; không đồng nhất local với commit deploy. Các delta cũ bên dưới là lịch sử khi có khác biệt.

## WF-05 — danh mục áp dụng cho Content Manager — 01/12/2026

- Local source `RestrictedKeywordController.GetAll` và `ProhibitedThemeController.GetAll` trả HTTP 200 với `List<RestrictedKeywordDto>` / `List<ProhibitedThemeDto>`; route là GET `/api/restricted-keywords` và GET `/api/prohibited-themes`. `RestrictedKeywordService.GetAllAsync` / `ProhibitedThemeService.GetAllAsync` map kết quả `GetAllAsync()`; generic repository thực thi `_dbSet.ToListAsync()` không lọc. DTO kế thừa `{id,createdAt,createBy,updatedAt,updateBy}` và trả các field quy tắc `{keyword|name,description,matchType,severityLevel,action,status}`. Enum `CommonStatus`: Draft=0, Pending=1, Active=2, Inactive=3, Archived=4.
- **Authorization/data exposure gap:** hai controller không khai báo `[Authorize]`; `Program.cs` không khai báo fallback policy. Source GET vì vậy không buộc xác thực theo các action này, đồng thời response chứa bản ghi mọi owner và mọi status, kể cả Draft/Pending của CM khác. Đây là kết luận từ source local, chưa thay cho kiểm tra release/runtime. FE chỉ lọc danh mục thành Active và đề xuất cá nhân theo `CreateBy`; lọc FE không phải security boundary. Cần BE enforce auth/role và owner/status policy, thiết kế response phù hợp với cả shared active catalog và personal proposals.
- FE Content Manager dùng lại `moderationRuleService.list({kind})` cho hai mục đích; danh mục áp dụng chỉ lọc `status === 2`, có search trên field hiển thị, count, loading/empty/error/retry và chỉ đọc. `Đề xuất của tôi` tiếp tục lọc `CreateBy` theo user; chỉ Draft của user có action sửa. Duplicate preflight vẫn đọc list hiện tại. Sau POST/PATCH + GET detail read-back, query list được invalidated/refetch; kết quả write chưa rõ tiếp tục dùng GET-only reconcile.
- `.env.production` đặt `VITE_WF05_MODERATION_API_MODE=disabled`; flag mechanism không đổi. Không gọi POST/PATCH/DELETE lên môi trường thật và không sửa Backend/migration trong delta này. UI tests dùng local Vite + API interception, không gửi yêu cầu tới Render.

## Delta Backend vừa pull — 27/11/2026, `main` `f0e1ffb`

| API/luồng | Source hiện tại | Giới hạn cần nghiệm thu hoặc BE xử lý |
| --- | --- | --- |
| `GET /api/story-template/stories` | Repository chỉ trả `Status=Active`. Với JWT Child có ID parse được và profile tồn tại, service lọc theo **AllowedThemes hoặc StoryTemplateRecommends** nếu một trong hai có phần tử. | Hai collection cùng rỗng = không lọc, không phải chặn tất cả. Child ID thiếu/sai hoặc profile không tìm thấy cũng không lọc. Không suy diễn đây là entitlement server hoàn chỉnh. |
| `GET /api/story-template/stories/education-theme/{id}` | `[FromRoute(Name="id")]` sửa binding `EduThemeId`; repository chỉ trả Active. Child có AllowedThemes khác rỗng mà không chứa theme sẽ nhận `[]`. | Route này chỉ xét AllowedThemes, không xét StoryTemplateRecommends; truyện được gợi ý ngoài theme có thể xuất hiện ở list tổng/detail nhưng vắng ở list theo theme. Cần BE chốt policy. |
| `GET /api/story-template/stories/{id}` | Child bị lọc theo hợp AllowedThemes/recommendations khi có cấu hình. | Service vẫn chỉ loại `Inactive`, nên Parent/role khác có thể GET trực tiếp story Draft/Pending/Archived. Child không có cấu hình cũng có thể GET các trạng thái này. Cần BE gate Active cho reader và test deep link. |
| Job hết hạn subscription | `GetActiveSubscription()` đã bỏ `AsNoTracking()`, entity trả về được EF theo dõi; service đổi `Status=Expired` rồi `CompleteAsync()`. | Lý do `AsNoTracking` cũ đã được sửa ở source, chưa có kiểm thử DB. Count chỉ tăng nếu tìm thấy FREEPLAN; plan thiếu vẫn có thể đổi status mà không trả Parent về Free. |
| Host API | `Program.cs` dùng `app.Run()` thay cho `app.Run("http://0.0.0.0:{PORT}")`. | BE xác nhận `ASPNETCORE_URLS`/cấu hình host và healthcheck trên Render trước khi kết luận deploy chạy được. |

`StoryTemplateController` có `[Authorize]` ở class, nhưng route detail không thêm role/status gate. Thay đổi local guard detail trước pull không hiện diện trong working tree sau khi giải quyết conflict; còn trong stash `codex-preserve-local-before-backend-pull-2026-11-27`. Đây là vấn đề BE cần kiểm tra, không phải thay đổi FE. FE source 27/11 vẫn đặt `VITE_PARENT_READER_PAGES_ROUTE=pages` ở cả hai env; route `/published` chỉ thấy ở BE local chưa xác nhận release. Các kết luận trên là source, chưa có build/API/runtime.

Các bảng 24/11 và snapshot 18/11 bên dưới giữ vai trò lịch sử; khi có khác biệt, dùng delta 27/11 ở trên.

## Delta WF-05 / F-07 — FE source 26/11/2026

- CM `/content/moderation` và Admin `/admin/moderation` dùng API sẵn có: `GET/POST/PATCH /restricted-keywords[/{id}]` và `GET/POST/PATCH /prohibited-themes[/{id}]`. GET list phải trả array hoặc `{items}` đầy đủ; create/update nhận DTO hiện hữu gồm value/name, description, matchType, severityLevel, action, status; PATCH trả 204 nên FE GET lại detail.
- FE lifecycle: CM tạo Draft(0), cập nhật Draft của mình hoặc gửi Pending(1); Admin chỉ xử lý Pending thành Active(2) hoặc trả Draft(0). Admin quản lý Active/Inactive/Archived qua màn catalog. Payload lấy các field mới nhất từ GET detail và chỉ thay status khi duyệt.
- DTO kế thừa `CreateBy`; FE so sánh field camelCase/PascalCase với ID user hiện tại. CM chỉ thấy/sửa record có owner khớp. API list chưa owner-scoped; FE filter không phải biện pháp bảo mật. Nếu owner thiếu hoặc sai, UI ẩn record và khóa sửa.
- Duplicate check FE chuẩn hóa NFC, trim, không phân biệt hoa thường, trong cùng loại resource ở Draft/Pending/Active. Đây là preflight trên kết quả list, không thay unique constraint hoặc chống race trong BE.
- Với keyword, FE chỉ cho cấu hình Contains(1) + Reject(0). Consumer local `DrawingCharacterService` kiểm tra ý tưởng nhân vật bằng substring nhưng hiện tải toàn bộ keywords và không lọc `Status == Active`; vì vậy Draft/Pending cũng có thể ảnh hưởng nếu kết nối bản BE này. ProhibitedTheme chưa có consumer local được xác minh, nên Active chỉ xác nhận trạng thái record. Không có endpoint lưu quyết định/reviewer/note/version; UI không tạo các field đó.
- Write được kiểm tra bằng GET detail và so khớp trạng thái/nội dung. Nếu POST/PATCH đã được nhận nhưng read-back timeout hoặc không khớp, FE giữ thao tác ở trạng thái cần đối chiếu và không tự gửi lại. Runtime, auth/owner scope, duplicate race, audit và hiệu lực theme còn yêu cầu BE.
- `VITE_WF05_MODERATION_API_MODE` mặc định `disabled`; `.env.development` được bật `real` ngày 27/11 để thử flow cơ bản theo yêu cầu, `.env.production` vẫn khóa. Development trỏ Render nên mutation từ UI ghi vào host đó. Cờ này chỉ khóa hai màn WF-05, không khóa API BE hoặc các màn catalog Admin cũ. Quyền/owner, lifecycle và keyword consumer vẫn chưa được BE sửa/xác minh.

## Sửa kết nối reader — 26/11/2026

Swagger Render kiểm tra trực tiếp xác nhận route `/api/storypage-template/pages/{storyId}`, chưa có `/published/{storyId}` của source BE local. FE chọn qua `VITE_PARENT_READER_PAGES_ROUTE`: cấu hình Render development/production dùng `pages`; khi chạy/deploy BE source mới chuyển sang `published`. Không fallback khi gặp 404 nội dung. Caller vẫn kiểm tra story/page Active; đây không thay cho quyền và kiểm tra trạng thái phía server. Ghi chú route này thay thế mô tả caller cố định `/published` bên dưới.

## Delta WF-04 Report Content — 26/11/2026, source local

- `POST /api/content-reports` chỉ Parent. Body `{ targetType, targetId, reason }`; `ReportTargetType` là `0=Character` (ID vai nhân vật đã phát hành trong truyện), `1=Story` (ID truyện), `2=Content` (ID trang truyện đã phát hành). BE xác minh target cùng truyện đang Active, trim và kiểm tra reason 1–1000 ký tự, tự gán reporter từ JWT và status `Pending`. Mỗi request tạo một báo cáo cho một target; FE chỉ cho chọn một target trong mỗi lần gửi. Status trong body bị bỏ qua.
- `GET /api/content-reports/users/{userId}` chỉ Parent và `{userId}` phải đúng user JWT. Trả report của Parent hiện tại, kèm title truyện để theo dõi. `GET /api/content-reports` và `GET /{id}` cho Admin; detail cũng cho Parent nếu report thuộc họ.
- `PATCH /api/content-reports/{id}` chỉ Admin; body `{status}` chuyển Pending(0) → Processing(1) → Resolve(2)/Dismissed(3). Resolve/Dismissed yêu cầu `decisionNote` không rỗng, tối đa 1000 ký tự. Resolve Story có thể gửi thêm `{hideStory:true}` để ẩn truyện (`StoryTemplate.Status=Inactive`) cùng transaction; khi bỏ qua hoặc gửi `false`, truyện vẫn được giữ nguyên. Optional `{suspendTargetOwner:true,suspensionDays:1..90}` khóa Content Manager tạo truyện và thu hồi refresh token; `{restoreTargetOwner:true}` trên report đã Resolve, nếu đúng lockout do report này, mở khóa tài khoản.
- Giữ reason/target gốc bất biến. Migration mới thêm `ReviewerId`, `ReviewedAt`, `DecisionNote`, `SuspendedTargetOwnerId`, `SuspensionEndsAt`, `OwnerRestoredAt`; Admin detail trả thêm title/mô tả/bìa/owner và trạng thái lockout. FE còn tải các trang qua `GET /api/storypage-template/pages/by-story/{storyId}` (Admin only) để xem văn bản, hình nền và narration. Parent response chỉ trả title, không lộ owner/reviewer/decision note. Delete cũ chỉ bác bỏ report đang Processing, Admin only.
- Parent reader source caller dùng `GET /storypage-template/published/{storyId}` để áp dụng server gate `StoryTemplate.Active`; release runtime vẫn cần cập nhật/xác nhận route này.
- Controller hiện có `[Authorize]`/role gate; JWT validation kiểm tra trạng thái lockout, refresh flow từ chối tài khoản đang khóa. FE dev mode bật, production disabled.
- Chưa compile hoặc xác minh migration/runtime; cần xác nhận migration được áp dụng, ownership A/B, unauthorized, report transitions, story direct-read bị chặn, access/refresh lockout và mở khóa trước production.

## Delta source Backend — 24/11/2026, `main` 3c1e02f

### Frontend hiện đang gọi gì — kiểm tra source 24/11

- `src/features/parent/services/parentProfileService.js`: list dùng `GET /parent-profiles/child?parentId=<user.id>`, không dùng `GET /child-profiles` mới scope theo JWT; detail/update dùng `GET/PUT /child-profiles/{id}`, PUT chỉ gửi nickname/age/reading level/daily caps và đọc lại detail. Mapper giữ hai collection mới qua spread nhưng không chuẩn hóa/hiển thị chúng.
- Không có caller hoặc route trong `src/lib/api/backendRoutes.js` cho `/child-profiles/{id}/allowed-themes` và `/story-recommends`; FE chưa thực hiện GET/PUT hai collection. Không diễn giải source BE mới là tính năng Parent/Mobile đã nối.
- `parentSubscriptionService.js` vẫn lấy `parentProfile.parentProfileId` rồi fallback `profileUserId`, chưa ưu tiên `parentProfile.id` của DTO mới. Chỉ `.env.development` bật subscription real; `.env.production` disabled. `ParentPlanPage` đọc `subscriptionPlanId`/`currentPlan` từ Auth profile.
- `parentPaymentService.js` gọi `POST /payments/create-checkout`; `ParentPaymentReturnPage.jsx` chỉ refresh auth profile, không kiểm tra order status. Webhook mới có thể làm read-back plan/credit thay đổi, nhưng FE chưa có bước xác minh giao dịch theo order.

FE audit là kiểm tra source, chưa chạy request runtime trong lượt này. Cần giữ riêng việc FE cần nối với blocker owner/auth BE ở bảng dưới.

Phần dưới mốc 18/11 là lịch sử/snapshot. Source local mới có 12 commit từ `de3209f`; Swagger snapshot 18/11 **không chứng minh** release hiện tại. Các thay đổi local trước pull được giữ; `StoryTemplateRepository.cs` dùng upstream và phiên bản local cũ nằm trong stash `codex-preserve-local-before-backend-pull-2026-11-24`.

| Nhóm | Contract xác nhận trong source mới | Giới hạn cần BE trả lời/xử lý |
| --- | --- | --- |
| Child profile GET | `GET /api/child-profiles` trả toàn bộ cho Admin, theo Parent JWT cho Parent, chính bé cho Child. Detail và 4 GET field lẻ dùng owner lookup | Chưa runtime A/B/Child; Parent list repository không include themes/recommends, cần xác minh nested DTO có đủ dữ liệu hay không |
| Allowed themes | `GET/PUT /api/child-profiles/{id}/allowed-themes`; GET `EducationThemeDto[]`, PUT `{ "themeIds": ["uuid"] }` | PUT xóa collection rồi thêm ID khác nhau; `null`/`[]` xóa hết; Guid rỗng 400, ID không tồn tại 404. GET/PUT không owner-check `{id}` dù có role gate Parent/Child/Admin; P0 IDOR |
| Story recommendations | `GET/PUT /api/child-profiles/{id}/story-recommends`; GET `StoryTemplateDto[]`, PUT `{ "storyTemplateIds": ["uuid"] }` | Cùng replace/clear và owner gap; chưa lọc story Active khi ghi/đọc; không suy ra enforcement lên catalog/Mobile |
| Daily limits | `POST /api/system-jobs/reset-daily-limits`, `X-Cron-Secret`, 200 `{message,updatedProfiles,executedAtUtc}`; reset remaining time/character về daily tương ứng | Chỉ job nội bộ, không gọi từ FE/Mobile; source không chứng minh lịch chạy, timezone hay reset atomic với usage |
| Expired subscription | `POST /api/system-jobs/check-expire-subscriptions`, cùng secret, 200 `{message,expiredSubscriptions,executedAtUtc}` | **Tại mốc 24/11**, `GetActiveSubscription()` dùng `AsNoTracking()` nên chưa thể coi trạng thái Expired đã lưu. Delta 27/11 đã bỏ `AsNoTracking()`; vẫn cần DB test và xử lý count/thiếu FREEPLAN. |
| PayOS webhook | Thành công sau verify: transaction Success, subscription Active, ngày hiệu lực, hủy subscription Active cũ, cập nhật ParentProfile plan/credit, thêm credit log; transaction Success lặp trả true | Đây là sửa source so với 18/11, chưa runtime nghiệm thu. Chưa thấy kiểm tra amount/plan/owner của order trong nhánh webhook; parent/plan không tìm thấy vẫn có thể ghi transaction Success. Cần status Parent-owned và test callback lặp/cạnh tranh |

`ChildProfileDto` nay chứa `allowedThemes: EducationThemeDto[]` và `storyTemplateRecommends: StoryTemplateDto[]`; migration quan hệ đã được thêm. `PUT /api/child-profiles/{id}` Parent vẫn chỉ cho sửa nickname/age/reading level/daily caps, không nhận hai collection này. New GET/PUT collections cần owner gate riêng. Backend source chỉ đọc trong lượt tài liệu.

## Snapshot lịch sử — 18/11/2026

**Ghi nhận cuối lượt:** sau lần rà ban đầu, BE có thêm 2 file unstaged ngoài 24 file staged: `StoryManagementDtos.cs` và `CharacterSlotTemplateService.cs`. Đây là thay đổi từ ngoài lượt cập nhật docs, không do agent sửa. CreateStoryPageTemplateDto thêm DisplayFormat(ConvertEmptyStringToNull=false), BackgroundUrl/CompositionJson thành string mặc định rỗng; update DTO không đổi. Slot service bỏ kiểm tra trùng role trên một page, cho phép nhiều slot cùng role; vẫn kiểm tra page/role cùng story. Chưa xác minh model binding, migration/test hoặc deploy; không đồng nhất các thay đổi local này với schema Swagger đã tải. Khi tích hợp phải định danh animation/extension bằng slot ID, không giả định mỗi role có một slot/page.

BE local HEAD `de3209f645aa4191dba394e15be2295cd38d3c6d` + 24 file staged có sẵn; FE HEAD `ef76104851bcfd7ea39941ed74d24d58b0a313b8` là baseline trước các delta VOC-18 bên dưới. Đợt ghi nhận Swagger 18/11 trước đó chỉ sửa docs; các kết quả runtime/intercept 14–17/11 vẫn là bằng chứng lịch sử, không chứng minh source mới đã deploy.

[Swagger tải 18/11](../../artifacts/swagger-docs-2026-11-18.json): **120 paths / 161 operations**. So với snapshot Admin 16/11: thêm 11 operations, bỏ 0, đổi định nghĩa 6 operations authoring; schema cũng thay đổi, không chỉ route. Không chứng minh local và deploy cùng commit. [Danh mục source + chênh lệch live](ENDPOINTS.md).

## PUB-01 — FE re-audit 18/11/2026

FE hiện gate publish bằng read mới từ server sau xác nhận; yêu cầu cover, ít nhất một page không Inactive, CompositionJson/references hợp lệ, không còn local-only changes, quiz hợp lệ và trạng thái entity có thể được cascade. Theo lựa chọn người dùng 18/11, FE cho phép story Draft/Active/Pending/Archived vì BE chuyển mọi status khác Inactive lên Active, nhưng chỉ khi tất cả child cần đọc là Draft/Active. Child Pending/Archived/unknown và story Inactive/unknown bị chặn trước POST, kèm resource/status để Content Manager xử lý; FE không PUT Active hàng loạt. Sau POST, FE đọc lại story/pages/roles/slots/quizzes; không coi message/count là bằng chứng. Không tự retry POST khi timeout, 5xx, accepted/read-back lỗi hoặc trạng thái con chưa Active. Count bằng 0 vẫn hợp lệ nếu read-back đủ.

BE local `StoryTemplateService.PublishStoryAsync` (source hiện có) chỉ chuyển Draft → Active cho pages/slots/roles/quizzes, nhưng với story thì chỉ từ chối Inactive rồi **đặt mọi trạng thái còn lại thành Active**, gồm Pending/Archived. `validPages` loại Inactive nhưng giữ Pending/Archived; các trạng thái đó không được chuyển Active. Theo lựa chọn người dùng, FE cho phép story Pending/Archived vào POST chỉ khi child cần đọc đều Draft/Active; child Pending/Archived/unknown vẫn bị chặn vì BE không cascade chúng. Read-back sau POST vẫn là điều kiện báo thành công.

Route đọc trang còn lệch: Swagger 18/11 có `GET /storypage-template/pages/{storyId}` (route FE Parent giữ theo snapshot); BE local `StoryPageTemplateController` có `GET /storypage-template/published/{storyId}` cho Parent/Child, `GET /pages/by-story/{storyId}` cho CM/Admin và `/all-pages/{storyId}` cho CM. FE không fallback sang authoring. Gọi Swagger live GET từ API host cấu hình `https://sketch-tale-be.onrender.com` đã timeout trong lượt này; snapshot local là contract mới nhất đọc được, không xác nhận deploy. Runtime publish/read-back không chạy.

BE source reader hierarchy cũng chưa đủ đồng nhất: `StoryRoleTemplateController.GetRolesByStory` không có `[Authorize]`, repository trả status khác Inactive; `CharacterSlotTemplateController.GetSlotsByPage` không có endpoint-level `[Authorize]`, repository trả status khác Inactive; quiz GET được xác thực JWT nhưng repository cũng trả status khác Inactive. Role/slot/page filters trong FE chỉ bảo vệ cách hiển thị, không chặn truy cập trực tiếp. Cần BE gate theo story/page Active và role/slot/quiz Active trên từng endpoint.

**Yêu cầu BE và tiêu chí đóng:** công bố source/version deploy và thống nhất method/path/role cho Parent/Child pages; ghi contract cùng policy đã chốt FE: story Pending/Archived có thể được publish khi child cần đọc Draft/Active; child Pending/Archived không cascade nên phải reject hoặc có xử lý server rõ, không trả Active nếu required content chưa Active. GET reader chỉ trả resource Active thuộc story Active, deep-link Draft/Pending/Archived bị 403/404. Test CM publish hai trang Draft cùng role/slot/quiz, read-back counts (kể cả 0), Parent/Child catalog/detail/reader sạch, Draft direct URL bị chặn, unpublish role đúng, cùng invalid/missing media/refs. Chốt riêng cách sửa published story; source chưa có immutable snapshot/version.

Kiểm tra FE 18/11: suite `content-integration.spec.js` 37/37 passed; lint exit 0 với 21 warnings repo; build thành công, còn cảnh báo chunk JS >500 kB. Đây là test/intercept/build, không phải runtime publish/read-back.

| Thay đổi | Contract xác nhận | Ảnh hưởng / phần còn mở |
| --- | --- | --- |
| Publish/unpublish | Local publish chuyển Draft → Active cho pages/slots/roles/quizzes; cần cover và ít nhất một page != Inactive. Story bị từ chối chỉ khi Inactive, sau đó source đặt Active kể cả story Pending/Archived. Unpublish trả story + con Active về Draft | FE cho phép story Pending/Archived nếu child cần đọc Draft/Active; child Pending/Archived/unknown bị chặn vì không cascade. Runtime/deploy chưa xác minh. `totalPages` đếm mọi page != Inactive. Không có immutable version |
| Publish response | storyTemplateId/title/status/message + totalPages/publishedPagesCount/publishedRolesCount/publishedSlotsCount/publishedQuizzesCount | Counts là số entity được chuyển từ Draft, không phải tổng Active. Unpublish dùng cùng DTO, counts không được gán nên mặc định 0 |
| CM upload | background-image đã nhận `content manager, ContentManager`; thêm POST `/upload/content-manager-image?folder=...`, POST `/upload/content-manager-audio`, GET `/upload/content-manager-images` | Image/audio POST multipart file → `{success,imageUrl}` / `{success,audioUrl}`; audio tối đa 25MB; GET array image URL của CM theo JWT. Không phải asset registry có ID/delete/reference/metadata |
| Remove background | POST `/upload/remove-background?folder=...&saveToContentManager=false`, multipart file; JWT, trả `{success,imageUrl}` hoặc 502 nếu dịch vụ không xử lý | jpg/jpeg/png/webp; action không có kiểm tra 10 MiB như upload thường. Cần rõ role/quota/size/folder policy và gallery save khi CM profile chưa tồn tại |
| URL reuse | Create/update story thêm CoverImageUrl; page thêm BackgroundUrl; quiz thêm QuestionPicUrl. Role vẫn có DefaultAssetUrl | File ưu tiên hơn URL. Update giữ URL cũ khi URL rỗng/omitted và không file. Page giữ narration cũ khi không audioFile; không suy CompositionJson được giữ tương tự |
| Vocabulary | POST/PUT body và GET DTO dùng `wordVi`, `meaning`, `audioUrl`; DTO gắn `storyPageTemplateId`. Create yêu cầu từ/nghĩa; create và đổi từ ở update kiểm tra RawText theo FormC + case-insensitive `Contains` | FE map `wordVi`, `audioUrl`; Backend mapping `AudioUrl` ↔ `AudioUrlVi` đã có trong source, chưa runtime-verified |
| Profile IDs | ParentProfileDto/ChildProfileDto kế thừa BaseFieldDto, trả **id**, bỏ field riêng parentProfileId/childProfileId cho định danh chính | Child vẫn có parentProfileId quan hệ. Không còn yêu cầu BE map ParentProfileDto.ParentProfileId cũ. FE child mapper nhận id; subscription vẫn tìm field cũ rồi fallback User.Id, cần ưu tiên profile.id |
| Generated stories | POST `/generated-stories/generate` `{storyTemplateId,childProfileId?}`; GET `/{id}`; GET `/child-profiles/{childProfileId}`; role Parent/Child | Service/repository **chưa owner gate**. Generate chỉ loại template Inactive, vẫn nhận Draft/Pending/Archived. Không nối như library an toàn; không có favorite/hide mutation hoặc snapshot từ ba API này |
| Allowed themes — snapshot 18/11 | GET/PUT `/child-profiles/{id}/allowed-themes`; PUT `{themeIds: UUID[] hoặc null}` | Đã có trong source 24/11; xem delta trên. Chưa owner-check và chưa runtime xác minh |
| Story recommendations — snapshot 18/11 | GET/PUT `/child-profiles/{id}/story-recommends`; PUT `{storyTemplateIds: UUID[] hoặc null}` | Đã có trong source 24/11; xem delta trên. Chưa owner-check và chưa runtime xác minh |

### Vấn đề cần báo Backend/người dùng

1. **SEC-GEN-18:** GeneratedStoryService.Get/Generate không đối chiếu JWT với ChildProfile/Parent; repository chỉ lọc ID. Cần owner gate cả ba operations, template Active và policy mapping trước tích hợp.
2. **VOC-18 / audio:** Mapping tường minh `AudioUrl` ↔ `AudioUrlVi` và endpoint upload đã được thêm vào Backend source; cần build/deploy và xác minh runtime Cloudinary/read-back.
3. **RELEASE-18 (đã cập nhật 24/11):** themes/recommends nay có trong source local; reader snapshot vẫn `/pages/{storyId}` trong khi source `/published/{storyId}`. Cần commit/branch thực tế deploy, response mẫu và owner tests.
4. **LOCAL-18 (đã cập nhật 24/11):** source mới có `ParentProfile.UserId`; báo cáo thiếu field 18/11 đã hết hiệu lực. Vẫn cần BE build và A/B owner test.
5. **PUB-01 / DOC-API-01:** xem re-audit 18/11 phía trên và delta route 26/11. `StoryTemplateService.PublishStoryAsync` đặt story Pending/Archived Active; child Pending/Archived không cascade; Parent FE source đã chuyển sang `GET /storypage-template/published/{storyId}` theo BE local, nhưng Swagger/deploy vẫn chưa xác nhận; role/slot repositories không gate Active hierarchy. BE cần công bố đúng policy/trạng thái, xác nhận release route và bảo vệ direct reads. FE hide hiện DELETE (Inactive), không tự thay bằng unpublish (Draft) vì khác nghiệp vụ.
6. **SEC-01/SEC-ADM/PAY-01:** controllers/services credit/subscription/ParentProfile/payment cancel, audit/reports và webhook không đổi trong diff 7849600→de3209f; các blocker trước vẫn mở. Không tuyên bố đã sửa chỉ vì pull mới.

Reading/quiz source hiện đã có controller mới: Child viết POST `/child-quiz-answers`, POST `/reading-logs`, PUT `/{id}/progress`, PUT `/{id}/complete`; Parent/Child đọc quiz history và GET `/reading-logs/child-profiles/{id}/completed`. Start nhận generatedStoryId; progress nhận currentPage/readDurationSeconds, **seconds là lượng cộng thêm**, retry có thể cộng lặp. Detail quiz còn thiếu Parent owner check, submit còn fallback khi không map được Child JWT và thiếu kiểm tra quiz thuộc story/upper bound option. ReadingLogService chỉ chặn owner mutation khi currentChild tìm thấy; cần fail closed khi thiếu profile. Runtime 403 cũ chưa được tái kiểm tra, không tự bật quiz/scoring.

Character list theo bé và PUT name đã có từ baseline 16/11; controller thiếu Authorize, service chỉ kiểm tra owner nếu parse được user ID. Không có JWT thì nhánh kiểm tra bị bỏ qua. Accept/cancel-preview cũng còn thiếu gate. Đây là SEC-02, không dùng các API này để lấp library trước khi BE bảo vệ.

## Baseline 16/11 và contract kế thừa

Phần này giữ chứng cứ cũ; thay đổi 18/11 ở trên được ưu tiên.

Cập nhật 16/11/2026. BE local HEAD `7849600` + staged modifications; FE HEAD `59d1efb` + working tree. [Snapshot Swagger baseline 14/11](../../artifacts/swagger-parent-2026-11-14.json) có 109 paths/148 operations; ngày 16/11 đã xác minh route Parent child collection trên Swagger live. Không đồng nhất deploy với local. [Ma trận Parent + bằng chứng](../roles/PARENT.md) tách source/intercept/runtime.

Delta deploy: bỏ ba quiz routes cũ dưới `/reading-logs`; thêm POST `/child-quiz-answers`, GET `/child-quiz-answers/reading-logs/{readingLogId}`, GET `/child-quiz-answers/child-profiles/{childProfileId}`; thêm POST `/reading-logs`, PUT `/{id}/progress`, PUT `/{id}/complete`, GET `/reading-logs/child-profiles/{childProfileId}/completed`. FE quiz history đã đổi caller, production disabled vì **GET mới trả 403 với bé thuộc Parent mẫu**. Source local mới đã có các controller này nhưng chưa xác nhận trùng deploy; không nối reading-log mutation bằng Parent hoặc token Child thay thế.

## Cách tra

Prefix runtime `/api`; service FE dùng path không prefix vì base URL đã có. [ENDPOINTS](ENDPOINTS.md) liệt kê method/path/action/quyền khai báo trong controller local. DTO/service/repository quyết định schema, owner/filter và lifecycle. Swagger mô tả 200 không có schema thì đọc DTO/mapping; không tự bịa envelope `{items,total}`.

Quyền ở attribute là một lớp kiểm tra, không phải đầy đủ policy. Kiểm tra cả service/repository và middleware. Các route không có attribute cần rà server policy; không dùng allowlist FE để kết luận an toàn.

## Sai khác cần xử lý trước luồng reader

Audit CM 14–15/11: Swagger live GET vẫn `/storypage-template/pages/{storyId}`. Truyện test “Tôn giáo” Active nhưng response Parent chứa 3 trang Draft, chưa có CompositionJson; reader FE giữ filter Active nên không có trang đọc. Người dùng đang cung cấp lifecycle BE; chưa tự chuyển trang Active hoặc nới filter. Bằng chứng và ma trận action: [Content Manager](../roles/CONTENT_MANAGER.md#runtime-và-yêu-cầu-backend). Đã bỏ tùy chọn upload ảnh phụ qua avatar trong FE; không dùng endpoint đó để né quyền CM.

| Hạng mục | FE / snapshot 12/11 | BE local 13/11 | Kết luận |
| --- | --- | --- | --- |
| Page list reader | FE source 26/11 `/storypage-template/published/{storyId}` | Local `/published/{storyId}` cho Parent/Child, `/pages/by-story/{storyId}` cho CM/Admin; Swagger/runtime release cần xác minh | Source FE/BE đã khớp; giữ production chờ release route + published hierarchy được nghiệm thu |
| Page detail | `/storypage-template/page/{id}` | `/page/{pageId:guid}`, CM/Admin | ID param khác tên không đổi URL; Parent không dùng token CM để đọc |
| Mapping inbox | Không có trong snapshot; allowlist FE còn route local | `/user-story-character-mappings/child/{childProfileId}` có owner/pagination local | Local-only so với snapshot; Character adapter hiện không dùng |
| Plan code lookup | Allowlist `/subscription-plans/code/:plan-code` | Controller `/subscription-plans/plan-code/{code}` | Sửa khi dùng lookup; list catalog hiện đã có ID |
| Composition | Snapshot có nullable string; FE v1 đã wired | DTO + entity + migration + mapping có CompositionJson | Không còn ghi “BE checkout không có field”; runtime round-trip vẫn pending |

## Story/page authoring: request và response

Source BE `sketch_tale.Application/DTOs/StoryManagementDtos.cs`; controller/service cùng tên resource. Multipart không tự đặt Content-Type boundary bằng tay.

| Operation | Request contract local | Response / lưu ý |
| --- | --- | --- |
| POST `/story-template` | multipart EducationThemeId, Title, Description?, CoverImageUrl?, file? | Create DTO **không AgeGroup**, không audit fields; create + update age là hai mutation |
| PUT `/story-template/{id}` | multipart EducationThemeId, Title, Description?, CoverImageUrl?, AgeGroup, Status, file? | Map DTO vào entity; không mặc định partial PATCH |
| POST `/storypage-template/{storyId}/page` | multipart RawText, BackgroundUrl?, CompositionJson?, file?, audioFile? | Page DTO; server gán ID/pageNumber, Draft |
| PUT `/storypage-template/{id}` | multipart RawText, BackgroundUrl?, CompositionJson?, Status, file?, audioFile? | `{message}`; FE GET detail để xác nhận |
| PUT `/storypage-template/{storyId}/reorder-pages` | JSON `{orderedPageIds:[UUID,...]}` | Không trùng, đủ danh sách từ GetPagesByStoryIdAsync; sai → 400 |
| DELETE `/storypage-template/story-pages/{id}` | Không body | 204; **soft delete Inactive**, giảm tổng và đánh lại số trang sau |
| POST `/story-template/{id}/publish` | Không tự thêm version payload | PublishStoryResultDto; source mới cascade Draft → Active; xem mục 18/11 |

Page DTO gồm inherited BaseFieldDto + storyTemplateId/pageNumber/rawText/backgroundUrl/audioNarrationUrl/compositionJson/status. Create/update controller nhận alias imageFile cho file và audio cho audioFile; ưu tiên field chuẩn file/audioFile.

`UpdatePageAsync` gọi `_mapper.Map(dto,page)`; MappingProfile chỉ CreateMap mặc định cho page. **Không có logic preserve-if-omitted rõ ràng cho CompositionJson**. FE phải giữ raw composition khi chỉ đổi text/status, xác minh omitted/null/empty bằng test BE; không giả định bỏ field luôn giữ dữ liệu. BE chưa validate schema v1 hay limit 1 MB: đó là giới hạn FE.

`GetPagesByStoryIdAsync` lọc **Status != Inactive**, gồm Draft/Pending/Active/Archived, dù comment service nói chỉ Active. `GetPublishedPagesByStoryAsync` kiểm tra story Active và lọc pages Active. Reorder dùng tập != Inactive, vì vậy Archived có ảnh hưởng; FE gửi orderedPageIds đầy đủ kể cả Archived theo ma trận CM 14–15/11; cần kiểm thử cùng tập server.

PublishStoryAsync mới cascade Draft → Active cho page/role/slot/quiz; không tạo snapshot/version. Không PUT hàng loạt để thay publish. Xem điều kiện/counts/unpublish tại mục 18/11.

## VOC-18 — Vocabulary API contract và FE delta (18/11/2026)

- Swagger 18/11 và DTO local xác nhận POST `/story-pages/{pageId}/vocabularies` nhận `{wordVi,meaning,audioUrl}`; PUT `/story-vocabulary/{id}` nhận cùng ba field; GET theo page trả array DTO gồm `id`, `storyPageTemplateId`, `wordVi`, `meaning`, `audioUrl`. Prefix runtime là `/api`. Create trả DTO; update trả `{message}` nên FE refetches editor data.
- `VocabularyTemplateService.CreateVocabAsync`: từ và nghĩa bắt buộc; page `RawText` phải không rỗng; `Trim` rồi Unicode FormC; kiểm tra substring `Contains(..., OrdinalIgnoreCase)`; trùng từ cùng page bị từ chối. Không bỏ dấu và không yêu cầu whole-word match.
- `UpdateVocabAsync`: kiểm tra RawText/duplicate chỉ khi `WordVi` khác rỗng và khác từ hiện tại theo `OrdinalIgnoreCase`; cùng quy tắc FormC + `Contains`. Blank `WordVi`/`Meaning` không xóa field mà giữ nguyên; audio `null` giữ nguyên, còn chuỗi rỗng được gán. FE form yêu cầu từ/nghĩa, giữ liên kết page và không đổi hành vi này thành auto-save.
- FE đọc RawText qua GET page trực tiếp từ server trước create/đổi từ; không lấy `page.text` đang có thể chứa draft local. UI yêu cầu lưu trang trước, không tự lưu. API vẫn kiểm tra cuối cùng; lỗi validation hiển thị ở field từ/nghĩa và giữ nguyên form.
- API boundary ưu tiên `wordVi`; chỉ fallback `word` nếu response không có field mới. Theo schema Swagger nullable, `wordVi: null`/`meaning: null` hiển thị thành chuỗi rỗng nhưng không fallback; giá trị sai kiểu như number/object bị từ chối. Domain/UI và fixture demo tiếp tục dùng `word`; không gửi field đó lên API thật. POST/PUT được kiểm tra bằng GET read-back theo ID, từ, nghĩa, audioUrl và page. Nếu GET lỗi hoặc sai giá trị sau mutation thì FE giữ form, đánh dấu mutation đã nhận và không gửi POST lại.
- **Audio cần runtime verification:** Backend source đã map `AudioUrl` ↔ `AudioUrlVi` và cung cấp endpoint upload; cần xác minh trên backend đang chạy cùng Cloudinary credentials.
- Chưa có kiểm chứng runtime thật hoặc mutation dữ liệu BE. Bằng chứng lượt này là source và FE intercept tests; xem test results VOC-18 ở [CONTENT_MANAGER](../roles/CONTENT_MANAGER.md).

## Role, slot, quiz, vocabulary, media

- Role DTO: storyRoleType, roleName, description, allowCustomCharacter, requiresParentApproval, defaultAssetUrl; update thêm status. Create/update multipart + file. GET roles là route khác all-roles (CM). `GET /role/{id}` hiện action tham số `roleId` không khai báo `[FromRoute(Name="id")]`: cần sửa/test binding, không khẳng định detail đọc đúng ID.
- Slot JSON: create storyRoleTemplateId, posX, posY, scale, flipHorizontal; update posX/posY/scale/flip/status. DTO không có rotation/layer/asset riêng; các field đó thuộc [Composition v1](COMPOSITION_V1.md). X/Y quy ước % 0–100 của FE; kiểm tra validation BE trước coi server enforce.
- Quiz: questionText, options[], correctOptionIndex; update thêm status; media theo controller. GET `/story-template/{storyId}/quizzes` dành đọc dưới JWT; `/all-quizzes` chỉ CM. Không yêu cầu Parent gọi all-quizzes. DTO có correctOptionIndex: ẩn đáp án trên UI không phải bảo mật scoring.
- Vocabulary mới: wordVi, meaning, audioUrl, liên kết page; FE real API đã map/gửi `wordVi`, còn model UI/demo giữ `word`. Compatibility fallback và RawText validation được giới hạn tại API boundary; audio read-back đang chờ mapping BE. API authoring không đồng nghĩa learning progress.
- Upload background-image: multipart file, role **`content manager, ContentManager`** ở source 18/11; .jpg/.jpeg/.png/.webp/.gif, tối đa 10 MiB theo controller; trả `{success,imageUrl}`. Upload avatar yêu cầu JWT. Không chuyển sang avatar khi background trả 403 để né quyền.
- Page audioFile là một narration; audio nhiều track nằm ngoài phạm vi hiện tại. JSON manifest không lưu bytes cloud thay cho upload.

## Parent, thanh toán và authorization

Contract Character chi tiết ở [Parent](../roles/PARENT.md), Auth ở [Auth](AUTH.md).

- Daily caps nullable: `ChildProfileService.ApplyUpdateAsync` chỉ ghi khi HasValue; null/omitted giữ nguyên, không xóa giới hạn. FE sửa mô tả và chỉ gửi nickname khi đổi tên nhanh. PUT accepted/GET fail có GET-only recovery. Runtime chỉ GET own child, chưa mutation/A-B.
- Reader giữ CompositionJson, hydrate codec chung và gọi GET roles/slots theo Swagger. Role/slot repositories local lọc `!= Inactive`, controller GET không auth và không kiểm tra trạng thái truyện cha: BE cần published hierarchy gate. FE filter Active không thay bảo mật server. Runtime Parent đọc role/slot của truyện Active; chưa chứng minh draft bị chặn.
- Quiz local `GetQuizAnswersByReadingLogIdAsync` thiếu owner check Parent; collection có check nhưng dựa ParentProfileId == JWT UserId. Submit fallback DTO khi không tìm được Child JWT, chưa check quiz thuộc generated story và upper bound options. Đây là local; deploy quiz controller đã đổi, cần source release đối chiếu 403.

- ChildProfileController/Repository local có staged attempt thêm scope Parent/Child; repo hiện tham chiếu `ParentProfile.UserId` dù entity chỉ có `ParentProfile.Id` liên kết User, nên chưa build-verified và không được coi là owner gate hoàn chỉnh. Parent update trong staged service chỉ nickname/targetAgeGroup/readingLevel/daily caps, không ghi remaining counters.
- CreditTransactionLogController, SubscriptionController, ParentProfileController không khai báo Authorize; các service đã đọc không có owner gate tương ứng. SEC-01: sửa quyền server, không đọc list rồi lọc client. Theo yêu cầu người dùng, FE chỉ bật subscription GET trong `.env.development`, ưu tiên ParentProfileId từ `/auth/profile`; nếu field thiếu/Guid.Empty thì dùng User.Id sau khi xác minh `/auth/profile`, vì entity/repository local xác nhận `ParentProfile.Id == User.Id`. DTO 18/11 đã chuyển định danh sang `id`; yêu cầu mapping field ParentProfileId cũ đã hết hiệu lực. FE cần đọc profile.id; auth/owner scope vẫn mở. FE từ chối response sai owner/session nhưng đây không phải kiểm soát bảo mật. Production vẫn disabled.
- Parent child collection theo Swagger live là `GET /parent-profiles/child?parentId={uuid}`; response source là `ChildProfileDto[]`. FE source đã chuyển caller sang route này, lấy ID từ `/auth/profile`, và đổi query key để bỏ cache của route sai. Runtime GET trước sửa xác nhận Parent mẫu nhận `kietlac` qua `GET /child-profiles`, còn route đúng trả danh sách riêng; UI sau sửa chưa runtime recheck. BE source collection đúng vẫn chỉ lọc query `parentId`, không ràng buộc ID đó với JWT; yêu cầu BE role/owner gate vẫn mở. Swagger global Bearer không chứng minh action đã kiểm tra ownership.
- POST payments/create-checkout: Parent JWT, CreatePaymentDto, response `{checkoutUrl}`. FE return giữ trạng thái chờ và GET `/auth/profile` để làm mới profile; return URL không chứng minh payment thành công. GET status theo order chưa expose trong PaymentController, dù service có GetByOrderCodeAsync. FE không được tự gọi method service như URL đã có.
- PATCH payments/cancel-paymentlink: Authorize nhưng service chỉ tra orderCode, không kiểm tra Parent. Body `{orderCode,code}`; Pending + code==0 → Failed, xóa subscription. Chưa thấy gọi hủy PayOS trong method này. Giữ orderCode int64 dạng chuỗi nội bộ; chỉ serialize số khi an toàn theo contract.
- POST payments/webhook là BE/PayOS; FE không gọi. Source local `PayOsService.ProcessWebhookAsync` xác minh PayOS rồi set PaymentTransaction Success và Subscription Active, nhưng không cập nhật `ParentProfile.SubscriptionPlanId`; `SubscriptionService.UpdateSubscriptionForSuccessPayment` có logic cập nhật plan nhưng không được gọi từ webhook. Vì `ParentPlanPage` hiển thị plan từ auth profile và Subscription API đang disabled, Parent vẫn có thể thấy Free sau payment. Cần cập nhật nguyên tử/idempotent entitlement ở webhook và GET status Parent-owned; return URL không chứng minh đã trả tiền. Bản deploy và callback lần giao dịch trong ảnh chưa được xác minh.
- Character accept/cancel-preview không có Authorize action/controller; service so sánh child ID do client truyền. SEC-02 cần JWT/owner enforcement, đặc biệt hoàn quota.

## Enum và yêu cầu mở

Source `sketch_tale.Domain/Enums/DomainEnums.cs`: CommonStatus 0 Draft/1 Pending/2 Active/3 Inactive/4 Archived; CharacterStatus 0 Preview/1 Pending/2 Approved/3 Rejected/4 Hidden; ParentApprovalStatus 0 NotRequired/1 Pending/2 Approved/3 Rejected. TargetAgeGroup 0 Ag6to7/1 Age8to10/2 Age11to12; ReadingLevel 0 Beginner/1 Intermediate/2 Advanced. DTO ChildProfile dùng một số giá trị **string**, không gửi enum số đồng loạt.

Đề xuất capability không phải endpoint hiện có: entitlement/usage, revision/reject reason/sensitive permission, library/progress đầy đủ/export/report (allowed themes/recommendations và generated-stories đã có endpoint nhưng còn thiếu xác minh/quyền), Admin aggregates, registry/media và published versions. Mỗi gap có ưu tiên/điều kiện ở [BACKLOG](../BACKLOG.md); không thêm route phỏng đoán vào allowlist.

## Delta Admin 16/11/2026

[Swagger](../../artifacts/swagger-admin-2026-11-16.json) 111 paths; BE đọc tại `7849600` + staged changes. User GET envelope data được HTTP boundary unwrap, field khóa là `isLockedOut`, không phoneNumber; PUT null giữ nguyên, FE gửi changed-only không role. CharType DTO là nameEn/nameVi/category/canFly/canSwim/imageUrl/status. Plan Code do BE sinh, không field create/update. Report PATCH giữ reason gốc, không note/target effect. Audit chỉ có endpoint list theo user/entity/target; chưa có query ngày hoặc paging nên FE không gọi list all, ngày chỉ lọc trong scope đã tải. Actor Guid.Empty không chứng minh System; timestamp Z không tự đổi timezone. Runtime anonymous GET audit/reports/ParentProfile 200. [Chi tiết source, action matrix, tiêu chí BE](../roles/ADMIN.md).
