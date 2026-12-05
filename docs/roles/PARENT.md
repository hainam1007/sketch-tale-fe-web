# Parent — trạng thái và contract sử dụng

## Đăng ký và hồ sơ bé — Backend `b9765c7`, 05/12/2026

- Parent tự đăng ký: `username` trong `RegisterParentDto` nay optional; BE tự sinh từ phần trước `@` của email, lọc ký tự ngoài tập cho phép và thêm số khi trùng. Web đăng ký vẫn yêu cầu/gửi username; giá trị đó không còn quyết định username lưu trên server. Cần chỉnh form và xác minh response/đăng nhập sau đăng ký.
- Tạo tài khoản bé: `POST /api/auth/register/child` nhận thêm `ageGroup` string (`Ag6to7`, `Age8to10`, `Age11to12`) và `gender` boolean nullable. Bỏ `ageGroup` mặc định `Ag6to7`; bỏ `gender` lưu null. Web `NewChildPage`/`authService.registerChildAccount` hiện chưa gửi hai field này, nên bé tạo mới theo đường Web vẫn dùng tuổi mặc định và chưa có giới tính.
- `ChildProfileDto` thêm `gender: bool?`, lấy từ `User.Gender`; repository đã include `User`. `PUT /api/child-profiles/{id}` nhận `gender` và ghi vào user liên kết nếu có giá trị. `null`/bỏ field không xóa giá trị cũ. Web `parentProfileService` hiện chỉ map/gửi tuổi, nickname, reading level và giới hạn; cần nối `gender` nếu giao diện chỉnh hồ sơ cần dùng.

Swagger runtime 05/12 đã có các field đăng ký/update mới; chưa thử thao tác tạo/sửa thật hoặc kiểm tra response hồ sơ với token Parent. Mục 03/12 bên dưới là snapshot cũ cho các field liên quan.

## Source hiện tại — 03/12/2026

Reader hiện gọi `GET /api/storypage-template/pages/{storyId}` theo Backend `84df1d6`; env Web và giá trị mặc định cùng là `pages`. Controller không có `/published/{storyId}`. Repository trả mọi trang khác `Inactive`, kể cả Draft; FE chỉ render trang Active và từ chối story không Active. BE vẫn cần bảo vệ direct GET theo trạng thái story/page, vì filter FE không phải quyền truy cập. Các mô tả `/published` ở mốc trước phía dưới là lịch sử.

`parentProfileService.list` gọi `GET /api/parent-profiles/child?parentId=<User.Id>`. Backend `84df1d6` vẫn có route này; `GET /api/child-profiles` lấy toàn bộ profile, không phải danh sách riêng theo JWT. Test intercept kiểm tra route đang dùng và không lấy hồ sơ khác. Với hồ sơ thật, các tab bé đi qua `ParentChildExperience → LiveChildSection`, nên màn export mock của nhánh demo không nằm trên đường đi production.

Tiến độ từ vựng dùng DTO mới: `totalLearnedVocabularies`, `totalUnlearnedVocabularies`, `totalListenCount`; từng từ dùng `isLearned` và `totalListenCount`. Không còn mastered, accuracy hoặc đúng/lượt ôn trong DTO này; quiz history vẫn dùng API quiz riêng. Trang PayOS return báo đang chờ xác nhận, không suy thành công từ URL. Chưa nghiệm thu runtime Backend deploy.

## Danh sách hồ sơ bé — FE source 02/12/2026

Mô tả ưu tiên `GET /api/child-profiles` ở snapshot 02/12 không khớp source FE/BE hiện tại; xem mục 03/12 phía trên. Route Parent đang dùng vẫn là `/parent-profiles/child?parentId=...`.

`parentSubscriptionService` ưu tiên `parentProfile.id` từ `/auth/profile`, sau đó mới xét field cũ và User ID. Production hiện đặt GET subscription ở chế độ `real`; không suy payment thành công chỉ từ return URL.

## Cài đặt và tủ truyện bé — FE source 01/12/2026

Trang Cài đặt hồ sơ thật đọc/ghi `GET/PUT /api/child-profiles/{id}/allowed-themes` và `/story-recommends`; PUT được GET lại để xác nhận. Nút “Đề xuất truyện” ở reader dùng cùng API cho từng bé, thay cho lưu demo khi đang ở Parent live. Nếu lưu nhiều bé lỗi giữa chừng, UI báo có thể đã lưu một phần và tải lại. Tủ truyện hồ sơ thật đọc `GET /api/generated-stories/child-profiles/{id}` và `GET /api/reading-logs/child-profiles/{id}/completed`, ghép tên/cover từ log hoặc catalog; liên kết “Đọc truyện mẫu” không phải reader bản generated. Danh sách “Đã lưu” ở thư viện Parent vẫn chỉ trên trình duyệt và được ghi nhãn. Đây là FE source + intercept, chưa nghiệm thu Render; xem [kế hoạch](../plans/PRODUCT_COMPLETION.md).

## Tổng quan bé — nối API 01/12/2026

Với hồ sơ thật, `/parent/children/:childId` đi qua `ParentChildExperience → LiveChildSection` nên trước đây hiện bốn dấu `—` dù `/progress` đã có caller. Overview nay dùng `GET /child-daily-usage-logs/child-profiles/{id}?fromDate&toDate` cho phút dùng ứng dụng, lượt đọc, nhân vật tạo và nhật ký 7/30 ngày; `GET /child-vocabulary-progresses/child-profiles/{id}` cho số từ đã học lũy kế. Nhãn theo đúng DTO BE, phân biệt `0`, đang tải và lỗi. Route tab Tiến độ trong nhánh hồ sơ thật nay render `LiveChildProgressPage` thay vì chỉ quiz history. Chưa nghiệm thu response/runtime trên Render; `ReadingLog` và quiz chưa đủ nguồn để gọi các số trên là phút đọc, truyện hoàn thành hoặc tỷ lệ quiz theo kỳ.

## FE tiến độ bé đã nối source — 01/12/2026

`/parent/children/:childId/progress` dùng `LiveChildProgressPage` và `childLearningService`: GET usage hôm nay/7 hoặc 30 ngày/ngày chọn, GET vocab tổng quan/từ/truyện/trang. Lượt đọc và phút dùng app không được ghi nhầm thành truyện hoàn thành/phút đọc; vocab là tổng toàn thời gian, còn quiz history dùng capability riêng. Nút reset daily limits và từng từ yêu cầu xác nhận rồi refetch; BE reset daily limits chưa đồng bộ log hôm nay, nên kết quả có thể thay đổi sau lần ghi tiếp. Adapter POST event đã có nhưng không được tự gọi từ web Parent. FE source build/lint qua, chưa nghiệm thu API thật; owner gate BE vẫn là vấn đề cần sửa, dù lượt nối FE này không đợi nó.

## Usage và từ vựng của bé — BE source 01/12/2026 (`587eba1`)

Ở commit lịch sử `587eba1`, BE có `GET /api/child-daily-usage-logs/child-profiles/{id}/today`, `/by-date/{logDate}` và summary theo `fromDate/toDate`; `GET /api/child-vocabulary-progresses/child-profiles/{id}` cùng detail theo từ/truyện/trang. DTO khi đó có mastered/accuracy và POST quiz nhận `isCorrect`; **commit hiện tại `84df1d6` đã bỏ các field và route quiz-attempt này**. FE Parent đã đổi theo contract hiện tại ở mục 03/12. API ghi usage nhận delta do client gửi; tạo nhân vật còn tự cộng count ở BE. Các service owner-check cần kiểm tra Parent A/B, Child A/B trước khi dùng dữ liệu thật. Reset daily limits không xóa log nên lần ghi kế tiếp có thể trừ lại. Xem [contract](../api/CONTRACTS.md) và [backlog](../BACKLOG.md).

## Ảnh hưởng pull Backend 27/11/2026 (`f0e1ffb`)

Parent catalog `GET /api/story-template/stories` nay chỉ nhận story Active. Route theo education theme đã sửa `{id}` binding và cũng chỉ nhận Active. Tuy nhiên detail `GET /api/story-template/stories/{id}` vẫn trả Draft/Pending/Archived khi biết ID; cần BE chặn direct read trước khi coi library an toàn. Child catalog có thêm lọc allowed themes/recommendations, nhưng khi cả hai danh sách rỗng thì vẫn trả toàn bộ Active; list theo theme không áp dụng ngoại lệ recommendation. BE cần chốt policy và kiểm thử với Parent/Child thật. FE hiện vẫn chọn reader route `pages` ở hai file env; route source `published` của BE local chưa được xác nhận trên deploy. Job hết hạn subscription đã bỏ `AsNoTracking` ở repository, còn cần DB test và xử lý trường hợp thiếu FREEPLAN. Xem [contract](../api/CONTRACTS.md).

## Nhân vật của bé — cập nhật FE 26/11/2026

Parent đã nối `GET /api/characters/child-profiles/{childId}` vào tab **Nhân vật** của từng bé. Danh sách hiển thị mọi character trừ `Hidden`, kèm trạng thái; inbox chờ duyệt vẫn ở cùng tab. FE kiểm tra `childProfileId` của mọi item và tải lại sau approve/reject. BE source hiện **không gắn `[Authorize]`** lên GET này; service chỉ owner-check khi parse được user ID, nên BE cần bắt buộc Parent/Child JWT và owner scope trước khi coi dữ liệu an toàn. Chưa kiểm tra runtime endpoint deploy.

API quiz theo bé `GET /api/child-quiz-answers/child-profiles/{childProfileId}` đã có caller/giao diện trong FE nhưng mặc định disabled; runtime cũ trả 403 với Parent sở hữu bé. `GET /api/child-quiz-answers/reading-logs/{readingLogId}` có trong BE nhưng service chưa kiểm tra Parent sở hữu bé. Chưa bật quiz production.

## Delta WF-04 — báo cáo truyện, source local 26/11/2026

- Reader có nút báo cáo truyện; lý do bắt buộc, trim, tối đa 1000 ký tự. Sau phản hồi thành công, Parent có thể mở trang `/parent/content-reports` để xem tên truyện, lý do, thời gian và trạng thái.
- Catalog reader caller dùng source route `/storypage-template/published/{storyId}`, nơi BE kiểm tra truyện còn Active. Cần đồng bộ release route trước khi bật production capability.
- FE caller `parentContentReportService` dùng `POST /content-reports` và `GET /content-reports/users/{authUserId}`. BE lấy reporter từ JWT và so userId route với JWT; Parent khác nhận 404/không được đọc report.
- `.env.development` bật capability mới; `.env.production` để disabled tới khi BE deploy và quyền được xác minh. Source FE/BE chưa runtime-tested.

## Delta Backend 24/11/2026

**FE đã kiểm tra lại 24/11:** `parentProfileService.list` gọi `/parent-profiles/child?parentId=<user.id>`; GET/PUT child detail đã nối và PUT đọc lại. Không có caller hay route allowlist cho themes/recommends, cũng chưa có UI điều chỉnh hai danh sách. `parentSubscriptionService` còn lấy field `parentProfileId` cũ trước khi fallback User ID, chưa ưu tiên DTO `id`; production tắt subscription, development bật. Checkout đã nối, return chỉ refresh auth profile. Cần cập nhật FE sau khi BE xử lý owner gate, rồi nghiệm thu runtime.

BE `main` 3c1e02f đã có API allowed themes và story recommendations trong source. Parent dùng `GET/PUT /api/child-profiles/{id}/allowed-themes` với `{themeIds: UUID[]}`; tương tự `/story-recommends` với `{storyTemplateIds: UUID[]}`. GET trả mảng DTO; PUT thay toàn bộ danh sách, `[]`/`null` xóa hết. ChildProfile detail cũng có hai mảng này. **Chưa nối luồng với dữ liệu thật:** bốn action chỉ kiểm tra role, không kiểm tra `{id}` thuộc Parent đang đăng nhập; recommendation cũng không lọc story Active. Cần BE sửa, sau đó kiểm tra Parent A/B và read-back.

`GET /api/child-profiles` và detail/field lẻ nay có owner lookup trong source mới; trường hợp Parent list chưa include themes/recommendations cần BE xác minh nested response. Webhook PayOS nay ghi Parent plan, remaining credit và credit log khi thành công; đây là thay đổi source, chưa chứng minh payment E2E. Subscription controller vẫn thiếu owner gate và cần status/order read-back. Rủi ro `AsNoTracking()` của job expiry ở mốc 24/11 đã đổi theo delta 27/11 phía trên; vẫn cần DB test. Xem [contract mới](../api/CONTRACTS.md), [backlog](../BACKLOG.md). Các khẳng định “local chưa có route” hoặc “webhook chưa cập nhật Parent plan” bên dưới thuộc audit 18/11, đã bị delta này thay thế.

## Hiện trạng sau pull 18/11/2026

Đọc [delta contract 18/11](../api/CONTRACTS.md) trước ma trận lịch sử bên dưới. BE local `de3209f` + staged; snapshot Swagger 120 paths/161 operations. Lượt PUB-01 chỉ sửa Content FE/tests/docs; không sửa Parent mode/BE và không có runtime nghiệp vụ mới.

- Allowed themes và story recommendations **có GET/PUT trong Swagger snapshot 18/11**. Body lần lượt themeIds và storyTemplateIds (UUID[] nullable); local chưa có route/DTO, GET chưa schema. Live GET không truy cập được trong lượt này. Cần release source, owner tests, replace/null/empty semantics; không tiếp tục yêu cầu tạo endpoint trùng.
- Generated stories có generate/detail/list theo bé trong source và Swagger snapshot. Chưa owner checks và generate nhận template chưa Active; library/favorite/hide chưa được coi hoàn chỉnh. Báo BE SEC-GEN-18 trước tích hợp.
- ParentProfileDto/ChildProfileDto mới có id. Child vẫn có parentProfileId quan hệ. ParentProfileId field định danh cũ không còn là mục cần BE map; FE subscription cần ưu tiên profile.id thay fallback User.Id.
- Source đã có ChildQuizAnswerController/ReadingLogController. Child viết, Parent/Child đọc; chưa đóng lỗi 403 cũ hoặc owner/scoring gaps. ReadDurationSeconds ở progress là delta cộng thêm, không tự retry.
- Publish cascade và unpublish mới có trong source; runtime reader 14–15/11 chưa được tái kiểm tra. Không bật quiz/subscription production hay nới filter Active.
- **PUB-01 recheck 26/11:** Parent FE source nay gọi `/storypage-template/published/{storyId}` theo BE local để server chặn story không Active. Snapshot Swagger/deploy chưa xác nhận route; source role/slot GET vẫn cần gate hierarchy Active. Intercept 18/11 không xác minh runtime/Child.
- ParentProfile/credit/subscription/payment ownership và webhook entitlement chưa được sửa trong diff mới. Staged ChildProfileRepository vẫn tham chiếu parent.UserId không có trên entity; cần BE sửa, không được xem local là build-verified.

Audit cập nhật 16/11/2026; `source-wired` không đồng nghĩa runtime verified. FE HEAD `59d1efb` + working tree; BE local HEAD `7849600` + các sửa đổi staged. UI theo từng bé. Đọc [backlog](../BACKLOG.md), [API](../api/CONTRACTS.md); đặc tả màn hình ở [Parent UI](../specs/PARENT_UI_UX.md).

Ưu tiên Swagger theo xác nhận của người dùng. [Snapshot baseline 14/11](../../artifacts/swagger-parent-2026-11-14.json): **109 paths / 148 operations**; ngày 16/11 đã xác minh trực tiếp route `GET /api/parent-profiles/child?parentId={uuid}` trên Swagger live. Cả hai repo có thay đổi trước audit; không reset/commit/deploy, không sửa BE. Source BE local không đồng nhất deploy. Runtime đã đọc bằng hai tài khoản Parent mẫu; không test Child hoặc mutation.

| Năng lực | Source/mode production | Còn làm |
| --- | --- | --- |
| Tạo bé | `authService` POST register/child | Xác minh childProfileId, giới hạn số bé, list sau tạo |
| Profile list/detail/update | `parentProfileService`, real | FE source đã gọi `GET /parent-profiles/child?parentId=<auth profile id>`; query key đã đổi để buộc tải mới; ownership BE vẫn cần ràng buộc với JWT; UI browser chưa runtime recheck sau sửa |
| Catalog + reader | `parentCatalogService` + `parentReaderModel` + `ParentReaderStage`, real | FE source và BE local cùng `/published/{storyId}`; cần xác nhận release route và gate hierarchy roles/slots; renderer giữ composition v1 |
| Quiz history | `parentQuizResultService`, production **disabled** | Caller đã đổi sang Swagger `/child-quiz-answers/child-profiles/{id}`; runtime trả 403 với bé thuộc Parent mẫu; route `/progress` đã nối lại, không trộn metrics demo |
| Character approvals | `parentApprovalService` + `ParentApprovalsLive`, real | **Đã nối 4 API**; nghiệm thu quyền và refetch; chưa history/reason/revision/sensitive permission |
| Checkout / return | `parentPaymentService`, real; `ParentPaymentReturnPage` GET lại `/auth/profile` | Checkout trả checkoutUrl; return giữ trạng thái chờ, chỉ đọc lại profile; BE local chưa đồng bộ plan vào ParentProfile sau webhook |
| Subscription | `parentSubscriptionService`, development real theo yêu cầu; production disabled | FE lấy ParentProfileId từ `/auth/profile`; nếu DTO thiếu/Guid.Empty thì dùng User.Id đã xác minh (BE local model/repository dùng cùng ID). Đọc `GET /subscriptions/parent-profile/{id}`, kiểm tra owner/session ở UI. BE route chưa Authorize/owner scope nên không coi là an toàn và không bật production; BE mapper cũng cần điền ParentProfileId rõ ràng |
| Progress usage/vocabulary | `childLearningService`, real | Màn `/progress` đã nối GET/PUT; chưa nghiệm thu runtime, POST Child chưa có consumer web, owner/reset BE còn hở |
| Dashboard tổng, library cá nhân, settings mở rộng, exports/report | Core mock/thiếu contract | Có nhãn mô phỏng; catalog template không phải thư viện riêng của bé |

## Duyệt nhân vật: contract đã xác định từ BE

Prefix `/api`. GET `/characters/pending-approval` trả **array**, không pagination/total; server scope Parent từ JWT. GET `/characters/{id}` trả một `CharacterApprovalDto`. PUT `/{id}/approve` hoặc `/{id}/reject` **không body**, response `{message}`. Approve/reject chỉ nhận Pending; sai owner hiện 401, sai trạng thái 400, không tồn tại 404.

DTO: `characterId`, `childProfileId`, `childNickName`, `characterName`, `defaultPronoun`, `finalImageUrl`, `originalDrawingUrl`, `aiPromptUsed`, `status`, `createdAt`. FE map và lọc child từ danh sách đã scope Parent, total là số phần tử lọc ở FE. Gọi list với status khác pending hiện trả empty local; không có bằng chứng lịch sử approved/rejected rỗng trên server.

`CharacterStatus`: 0 Preview, 1 Pending, 2 Approved, 3 Rejected, 4 Hidden. Không dùng CommonStatus hoặc mapping approval enum thay thế. ParentProfile.Id được AuthService gán userId khi tạo mới; phải kiểm tra migration/dữ liệu cũ trước kết luận mọi ID luôn trùng.

BE local còn `GET /user-story-character-mappings/child/{childProfileId}` với status/page/pageSize và PATCH mapping; đó là resource khác, chưa có trong snapshot 12/11. Adapter Parent hiện dùng Character API, không dùng mapping inbox. POST accept/cancel-preview dành luồng Child, không phải quyết định của Parent.

## Việc tiếp theo

1. Nghiệm thu 4 Character API đã nối, không làm lại adapter như audit 12/11 cũ.
2. Sửa lệch route reader sau thống nhất release và giữ composition; xem WEB01–WEB09.
3. Bổ sung owner scope/payment status, entitlement và allowed themes ở BE; FE bật từng capability.
4. Dashboard/progress, library/favorite/recommendations rồi export/report theo [backlog](../BACKLOG.md).

Code chính: `src/features/parent/{pages,components,services}`, `src/lib/api/{featureApi,backendRoutes,queryKeys}.js`. BE: CharacterController/CharacterApprovalService/CharacterApprovalDtos, ChildProfileController/Service/Repository, PaymentController/PaymentTransactionService, ReadingLogController và AuthService.

## Ma trận audit UI → API → persistence

Path dưới đây có prefix `/api`. Mode là `.env.production` trong repo, không phải cấu hình hosting. `I` = verified-intercept; `R` = runtime request thật; `S` = source-wired. Runtime chỉ có một Parent; HTTP 200 không chứng minh ownership A/B hoặc persistence mutation. Các URL mock trong `childrenService` không được coi là capability BE.

| UI/action | Caller/service | Method/path | Payload → response / lưu-đọc | Quyền/ownership | Mode | Trạng thái | Thiếu sót | Ưu tiên | Nghiệm thu |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Login / khôi phục profile | AuthPage → authService/AuthProvider | POST auth/login; GET auth/profile | identifier/password → cặp token; profile envelope data | JWT identity; UI guard theo role | real | S, R 200 | Chưa runtime expired/revoked | P0 | Đúng role/profile, không giữ cache account cũ |
| Refresh | httpClient | POST auth/refresh-token | refreshToken → cặp mới | Refresh credential kiểm tra và xoay vòng ở BE; access JWT có thể hết hạn khi rời app | real | S, I single-flight/logout race | Rotation nguyên tử/reuse | P0 | Quay lại từ PayOS vẫn giữ phiên; concurrent refresh nhất quán; logout không hồi sinh phiên |
| Logout | authService → AuthProvider | POST auth/logout | Không body → message; clear token/cache | JWT; chưa chứng minh mọi thiết bị bị revoke | real | S, R 200; I late response | Multi-tab runtime/restart blacklist | P0 | Logout lỗi vẫn xóa local; response cũ không đọc lại bằng tài khoản mới |
| Hồ sơ Parent / đổi mật khẩu | ProfilePage → authService | GET auth/profile; POST auth/change-password | currentPassword/newPassword → message | Tài khoản JWT; không dùng PUT users dành Admin | real | S; R profile | Không có self-profile update caller/contract; password chưa runtime | P1 | Không báo đã sửa tên/avatar khi chưa có API; password lỗi giữ form |
| Tạo bé | NewChildPage → registerChildAccount | POST auth/register/child; GET `parent-profiles/child?parentId={authProfileId}` sau tạo | username/password/nickName → message, childProfileId ở local; đọc lại danh sách | Parent JWT; endpoint list chỉ lọc theo query parentId, chưa bind với JWT | real Auth | S, I; R GET theo hai Parent: đúng route trả đúng danh sách; chưa mutation runtime | BE cần owner gate | P0 | Gửi một lần; GET retry không POST lại; Parent B không đọc danh sách A |
| Chọn/đổi bé, deep link | FamilyProfilesLive/ParentChildExperience → parentProfileService | `GET parent-profiles/child?parentId={authProfileId}`; detail `GET child-profiles/{id}` | ChildProfileDto[] / DTO; nickName, counters, age/level | Repository lọc parentId query, nhưng controller không xác minh query khớp JWT; detail phải owner-check | real | S, I; R: KietDangTest đúng route 200/1 kietlac; Parent mẫu đúng route 200/0; route cũ `/child-profiles` trả kietlac cho Parent mẫu | UI sau sửa chưa runtime recheck; BE owner gate còn thiếu | P0 | Parent A chỉ nhận A; A truyền ID B bị 403/404; Child chỉ own; list/detail không lộ profile khác |
| Đổi nickname nhanh | EditableChildName → parentProfileService | PUT child-profiles/{id}; GET detail | Chỉ nickName, không gửi daily caps cũ → read-back DTO | Local Parent owner gate | real | S, I | Chưa runtime mutation, revision | P0 | Không ghi đè giới hạn từ form cũ; render server normalization |
| Settings giới hạn | LiveChildProfilePage → parentProfileService | PUT child-profiles/{id}; GET detail | nickName/dailyTimeLimit/dailyCharacterLimit; không remaining counters | Local owner + allowlist editable fields | real | S, I readback recovery | Null = preserve ở BE, không clear; enforcement usage chưa đủ | P0 | PUT accepted/GET fail khóa form, chỉ GET recovery; 0 giữ nguyên; không tự claim unlimited |
| Themes/reminder/sharing | LiveChildSection | Chưa API xác nhận | Không lưu thật | Cần owner + enforcement Mobile/catalog | unavailable; preview mock có nhãn | Chưa capability | Không thay bằng profile fields không có | P1 | Persist/read-back + policy server |
| Inbox Character | ParentApprovalsLive → parentApprovalService | GET characters/pending-approval; GET characters/{id} | array CharacterApprovalDto / DTO; FE chỉ lọc bé từ list đã scope Parent | Local Parent JWT; detail kiểm tra Child.ParentProfileId | real | S, I; R list 200 rỗng | History/pagination/reason/revision thiếu; ParentProfileId vs UserId legacy | P0 | Detail đúng character+child, lỗi detail chặn quyết định |
| Approve/reject Character | ParentApprovalsLive → updateStatus | PUT characters/{id}/approve hoặc reject | Không body → message; invalidate list/detail | Pending-only + owner ở service; status enum Character | real | S, I approve/read failure | Runtime không có pending test; atomic stale decision thiếu | P0 | Khóa gửi lặp; read failure không gửi lại quyết định; không cấp vai nhạy cảm |
| Mapping approval / sensitive role | Chưa nối UI thật | Local GET user-story-character-mappings/child/{id}; PATCH /{mappingId}; Swagger không có child inbox | ParentApprovalStatus trên mapping, không CharacterStatus | Local owner scope; deploy chưa đối chiếu service | unavailable | Có local endpoint, thiếu release/contract phù hợp UI | Không history/revision/permission riêng theo Character | P1 | Mapping ID riêng, Parent A/B; chốt permission độc lập, không mặc định approved Character = allowed role |
| Catalog | ParentLibraryPage → parentCatalogService | GET story-template/stories; education-themes; story detail | Active templates + labels; theme failure chỉ thiếu nhãn, không mock story | Local reader Active gate; server vẫn phải enforce | real | S, R list/detail 200 | Không phải library cá nhân; entitlement themes chưa có | P0 | Không draft/foreign ID; catalog lỗi không fallback |
| Reader + preview | catalogStory → parentCatalogService/parentReaderModel | GET storypage-template/pages/{storyId}; story-template/{id}/roles; story-pages/{id}/slots | Page DTO + compositionJson string; role defaults, slot geometry → shared renderer | Runtime GET route trả 200 ngày 14/11; Swagger live recheck 18/11 timeout, source local khác route; role/slot read policy có gap | real | S, I v1/seek/version; R API 200 | Published hierarchy, composition runtime test data, quiz/vocab playback/logging chưa xong | P0 | Cùng bố cục preview/reader; không local overlay; missing targets/version báo lỗi; dispose âm thanh khi đổi trang/account |
| Quiz history | LiveQuizHistory → parentQuizResultService | GET child-quiz-answers/child-profiles/{id} | ReadingLogQuizSummaryDto[]; answer/log/child IDs kiểm tra | Local route cũ có owner collection; deploy mới trả 403 own child | **disabled** | S, I; R blocked 403 | BE deploy quyền/ownership cần sửa | P0 | Own 200, foreign 403/404, malformed không thành empty; không dùng Child token |
| Quiz submit / reading progress | Chưa caller Parent | Swagger POST child-quiz-answers; POST reading-logs; PUT reading-logs/{id}/progress và /complete; GET reading-logs/child-profiles/{id}/completed | Schema mới trong snapshot; readingLog != template | Source local có: Child write, Parent/Child read; chưa đối chiếu deploy/owner đầy đủ | unavailable | API mới tồn tại nhưng chưa đủ quyền/nghiệp vụ | Không gửi learning result khi chỉ đọc template; không giả phút đọc/từ vựng | P1 | BE xác nhận Parent read, Child write và owner; scoring đúng story/options |
| Tủ truyện riêng/favorite/hide/delete | LiveChildSection; childrenService chỉ demo | GeneratedStory generate/detail/list đã có 18/11, chưa owner gate; favorite/hide chưa có | Catalog template không phải GeneratedStory của bé | Cần owner list/detail/mutation | unavailable / preview mock | Chưa capability UI contract | Không thay bằng list mapping/catalog | P1 | Resource child+story version, persist/read-back, policy delete |
| Catalog gói | ParentPlanPage → publicService | GET subscription-plans | Plan DTO: price/limits/isActive → plan backendId | Catalog công bố; không chứng minh entitlement | real | S, R 200 (3 gói) | Currency/benefit semantics cần BE chốt nếu mở rộng | P1 | Giá từ server; không lấy giá lịch sử làm tổng giao dịch |
| Entitlement/quota/subscription | Auth profile + parentSubscriptionService | GET auth/profile; development gọi GET subscriptions/parent-profile/{ParentProfileId}; production disabled | Auth profile có CurrentPlan; subscription DTO có status/date/plan; FE kiểm tra ParentProfileId phản hồi | Local SubscriptionController thiếu auth/owner; DTO 18/11 đã chuyển sang id; FE subscription còn field cũ/fallback | dev real theo yêu cầu; production disabled | Intercept status/error/mismatch/race qua, gồm fallback ID theo source relation; runtime subscription chưa xác minh | API BE không có auth/owner gate; webhook vẫn chưa đồng bộ ParentProfile.SubscriptionPlanId | P0 | FE đọc profile.id + BE owner gate + status/entitlement server; hai Parent không đọc chéo; webhook atomic/idempotent và read-back |
| Checkout | ParentCheckoutPage → parentPaymentService | POST payments/create-checkout | subscriptionPlanId UUID + buyer/description → checkoutUrl PayOS HTTPS | Parent JWT; server lấy giá plan | real (`.env.production`) | S; không tạo giao dịch trong audit này | Status/idempotency/callback entitlement chưa đủ | P0 | Chặn pending/double-click; URL hợp lệ; không tự retry timeout; chưa được coi payment E2E |
| Return/cancel và hiển thị gói | ParentPaymentReturnPage → `refreshUser` → GET auth/profile | Không gọi payment mutation; query `status/code/orderCode` không được tin; có nút đọc lại profile | Profile read-back cập nhật phiên FE nếu BE đã ghi gói | Profile thuộc JWT; không xác nhận payment bằng return URL | real read | S, I forged return; GET live chưa xác minh sau lần thanh toán trong ảnh | BE webhook local chỉ active subscription, không cập nhật ParentProfile plan; thiếu GET order status/owner scope | P0 | Profile mới hiển thị gói sau khi webhook commit; order status phải Parent-owned; return giả vẫn không kích hoạt |
| Payment/credit history | Chưa caller Parent an toàn | Payment status/history chưa controller; credit-transaction-logs có nhưng thiếu owner | Credit log không thay giao dịch tiền | Cần scope Parent, currency/time/order | unavailable | BE thiếu capability/quyền | SEC-01/PAY-01/02 | P1 | Pagination + đúng ledger; A không thấy B |
| Recommendations | ParentLibraryPage preview → parentDemoState | Không endpoint thật đã xác nhận | Preview local có nhãn; không báo đã gửi tới bé thật | Cần relationship/persistence | unavailable thật | Chưa capability | Scope MVP chờ trả lời | P1 | Bé nhận đúng recommendation sau reload/app khác |
| Export / Family report | ParentAvailabilityGate | Không API jobs/report đã xác nhận | Không tạo/download/email thật | Owner/quota/version/recipient cần BE | unavailable thật | Theo backlog P2, chưa xác nhận đổi MVP | Không biến demo thành server job | P2 | Jobs/status/retry/download expiry và report period/timezone |

## Thay đổi FE trong audit này

- `httpClient` từ chối response thành công của phiên cũ, ngăn service tiếp tục GET read-back dưới tài khoản mới; giữ refresh single-flight có sẵn.
- Profile kiểm tra response đúng ChildProfile ID; đổi nickname chỉ gửi nickname, không ghi đè daily caps cũ. Form settings phân biệt PUT accepted nhưng GET fail, khóa chỉnh sửa và cung cấp GET-only recovery. Null được mô tả đúng là giữ nguyên ở BE.
- Character detail kiểm tra Character ID và ChildProfile ID; khóa decision khi detail lỗi, invalidate cả list/detail, khóa gửi lặp và không gửi lại decision đã accepted khi refresh lỗi. Nội dung UI không còn gọi Character approval là quyền vai truyện.

## Delta Parent profile collection — 16/11/2026

Swagger live xác nhận `GET /api/parent-profiles/child?parentId={uuid}`; response 200 không khai báo schema, source DTO là `ChildProfileDto[]`. FE source hiện đã chuyển list sang route này và truyền ID từ `/auth/profile`; `parent-live-profiles-v2` loại cache danh sách cũ từ route sai. Tải lại trang đang mở để HMR dùng query key mới; runtime UI sau thay đổi chưa được xác minh.

Runtime GET (không mutation): KietDangTest nhận 1 hồ sơ `kietlac` từ đúng route; Parent mẫu nhận 0 hồ sơ từ đúng route nhưng nhận `kietlac` khi gọi route FE cũ `/child-profiles`. Đây là nguyên nhân runtime đã tái hiện được. Không in token/credential; không test Child hoặc mutation.

BE source `ParentProfileController.GetChildProfileByParentId` nhận `parentId` từ query và repository lọc `ParentProfile.Id == parentId`, nhưng action/controller không có `[Authorize]` hoặc kiểm tra parentId với danh tính JWT. Swagger Bearer lock/global security không thay thế ownership. Chưa gửi request đổi parentId để kiểm tra truy cập chéo. FE đã nối route đúng để sửa lỗi hiển thị; BE vẫn cần giới hạn role Parent và bind `parentId` với ParentProfile của token (hoặc tự lấy ID từ token) trước khi coi đây là an toàn.
- Quiz route `/progress` không redirect mất màn nữa; dùng `LiveQuizHistory` riêng, không gọi mock progress cho bé thật. Adapter theo Swagger mới, kiểm tra option bounds và answer thuộc đúng readingLog. Production tắt vì runtime 403, không fallback route cũ.
- Catalog giữ composition, kiểm tra story ID; reader dùng codec/renderer/animation/audio có sẵn, không import contentService/editor overlay. Codec sửa `subtitles:null` đúng đặc tả. Preview và reader cùng `ParentReaderStage`, có play/pause/seek/mute/volume, đổi trang reset/dispose. Chuyển trang khi phát xong là lựa chọn, trang mới chờ người dùng phát.

## BE cần xử lý và câu hỏi chưa đóng

Tất cả đường dẫn source dưới đây nằm ở **BE read-only**, không có thay đổi BE của audit này. Không coi lỗ hổng local đã được xác nhận trên deploy khi chưa test.

| ID | Bằng chứng và ảnh hưởng | Điều đã xác nhận / còn phải xác minh | Yêu cầu BE / tiêu chí mở tích hợp |
| --- | --- | --- | --- |
| SEC-01 | `API/Controllers/{ParentProfile,Subscription,CreditTransactionLog}Controller.cs`, `Application/Services/{ParentProfile,Subscription}Service.cs`; collection Parent nhận `parentId` query nhưng chưa ràng buộc với JWT | Source local; runtime Parent mẫu nhận `kietlac` qua nhầm `/child-profiles`; chưa thử IDOR bằng cách đổi `parentId` trên route đúng | Auth mặc định, admin-only management, owner list/detail; A/B/anonymous/role khác phải bị chặn đúng |
| PAY-01 | `PaymentController.cs`, `PaymentTransactionService.CancelPayment`, `Infrastructure/Services/PayOsService.cs` | Ảnh live cho thấy PayOS báo thành công nhưng KietDangTest vẫn Free. Local source webhook chỉ update transaction/subscription, không cập nhật ParentProfile plan; GET status/history không có trong controller. Chưa runtime xác minh webhook lần giao dịch này | Owner-bound status/cancel, kiểm tra amount/order/currency, atomic idempotency cập nhật transaction + subscription + ParentProfile entitlement; không xóa subscription gây late webhook lỗi; log/recovery rõ |
| QUIZ-14 | Swagger 14/11 đổi sang `child-quiz-answers`; source local hiện có `ChildQuizAnswerController.cs` và `ChildQuizAnswerService.cs` | **Runtime own child GET mới 403**; local detail chỉ check Child, thiếu Parent gate; submit có fallback child từ DTO, chưa kiểm tra quiz thuộc story và upper bound option | Cung cấp source deploy; thống nhất role/owner collection+detail; fail closed khi JWT không map child; validate quiz/story/options; Parent đọc được, không dùng token Child thay |
| READ-14 | `StoryRoleTemplateController.cs`, `CharacterSlotTemplateController.cs`, repositories cùng resource | Local public read; repository `!= Inactive` gồm Draft/Archived, chưa parent-story Active gate; runtime Parent đọc active story được | Enforce published hierarchy ở server; reader không thấy draft qua deep link; xác nhận deploy route `/pages` và publish con |
| PAR-02 | `AuthService.CreateChildAccountAsync`, `ChildProfileService.ApplyUpdateAsync` | Local có limit check nhưng chưa thấy atomic quota/Identity+profile transaction; nullable limits chỉ update HasValue; không endpoint themes | Transaction/concurrency/unique bảo vệ tạo bé, source entitlement thống nhất; định nghĩa 0/reset/enforcement/null clear; settings themes API nếu thuộc MVP |
| PAR-03 | `CharacterController.cs`, `CharacterApprovalService.cs`, mapping controller/service/repository | Character owner dùng ParentProfileId so JWT ID; local mapping inbox có scope nhưng không có trên Swagger; decision check rồi write không revision | Map ParentProfile từ UserId đúng dữ liệu cũ; stale decision atomic; chốt mapping/sensitive permission/history/reason, không đồng nhất approval resources |
| SEC-02 | `CharacterController` accept/cancel-preview và `CharacterApprovalService` | Local thiếu Authorize, client childProfileId, cancel cộng quota; chưa runtime Child theo yêu cầu người dùng | JWT owner, quota hoàn một lần, concurrency; FE Parent không gọi các endpoint này |
| AUTH-01 | `AuthService.RefreshTokenAsync`, `Program.cs` | Source cho access hết hạn vào refresh; thiếu body có nhánh dùng DB token; lookup fallback token không gắn rõ JWT user, rotation chưa chứng minh atomic | Bind refresh credential+JWT user; reject absent/reused/revoked theo policy, blacklist đa instance; test expired/multi-tab/runtime |
| PUB-01 | `StoryTemplateService.PublishStoryAsync`, `StoryPageTemplateService`, `StoryPageTemplateController` | Theo lựa chọn người dùng, FE cho phép story Pending/Archived nếu child cần đọc Draft/Active; child Pending/Archived không cascade nên bị chặn. Parent source path `/published/{storyId}` khác snapshot Swagger/FE `/pages/{storyId}`. Live Swagger GET timeout 18/11; chưa runtime publish/read-back | Công bố policy đã chọn, thống nhất route/release, gate Active hierarchy ở mọi Parent/Child endpoint, công bố sửa published/snapshot và test truyện mới publish đọc đầy đủ |
| PAR-04/05/PAY-02 | Controller inventory + Swagger | Dashboard totals, library operations, recommendations, payment history chưa contract phù hợp; completed-reading API mới không đủ để suy metrics/library | DTO owner-scoped theo resource, pagination/timezone; tách missing/0; supply source deploy và role matrix |

Câu hỏi còn chờ: Parent B + bé/Character test cho mutation và ownership; source/version BE đang deploy; fix quiz 403; export/report/recommendations có giữ scope backlog ngoài MVP không. Người dùng đã chốt ưu tiên Swagger và không test Child runtime. Không tự suy quyền Parent trên reading-log write mới hoặc thay bằng credential Child.

## Bằng chứng nghiệm thu

- Intercept: `playwright.parent-integration.config.js`, `tests/parent-audit.spec.js`, `tests/parent-integration.spec.js`: 18 passed / 14 skipped theo mode (32 cases; skipped là ca dành cho project khác). Các ca source contract, wrong ID, accepted/readback fail, stale session, approval refresh fail, forged return, v1/seek/version, refresh single-flight/logout race; không chứng minh authorization BE.
- Runtime HTTP: [evidence không chứa credential/token](../../artifacts/parent-runtime-2026-11-14.json). Login/profile/own child list/detail/catalog/pages/roles/slots/plans/logout 200; inbox rỗng; quiz own child 403. Không mutation hồ sơ/Character/payment/publish/delete, không test Child và Parent B.
- Build thành công; lint exit 0 còn warnings nền Content/Admin. Regression profile responsive 6/6; reader UI runtime còn chưa xác minh.

### Delta Backend đã pull 14/11

Pull fast-forward `main` từ `933b8d1` lên `f53e0ad` (`31598fc API ReadingLogs`, merge PR #53). Có 12 file mới/đổi, gồm `ChildQuizAnswerController`, `ReadingLogController`, `ReadingLogService`, DTO và repository. 24 file BE đã staged trước pull được phục hồi; `AuthController` tự merge sạch, giữ cả `childProfileId` lẫn validation email. Branch khớp `origin/main`, các staged modifications còn nguyên. Không chạy BE tests/build.

Source mới vẫn để blocker quiz mở: `ChildQuizAnswerService.GetQuizAnswersByChildIdAsync` và `ReadingLogService.GetCompletedStoriesByChildAsync` xác minh Parent bằng so sánh `childProfile.ParentProfileId == loggedInUserId` (JWT user ID). Runtime trước pull trả 403 cho bé lấy từ list Parent mẫu; nguyên nhân ID không tương ứng là suy luận phù hợp source, BE cần kiểm tra mapping và log deploy.

- `ChildQuizAnswerService.GetQuizAnswersByReadingLogIdAsync` chỉ giới hạn Child đăng nhập vào reading log của mình; role Parent không được xác minh sở hữu Child của log đó. `GET /api/child-quiz-answers/reading-logs/{readingLogId}` cần owner gate.
- Collection quiz và completed logs so trực tiếp ParentProfileId với UserId thay vì resolve ParentProfile qua UserId như `ChildProfileRepository.GetByParentUserIdAsync`. Cần thống nhất owner resolver và kiểm tra ParentProfile legacy ID.
- `ReadingLogService.StartReadingSessionAsync` dành Child ở controller nhưng không từ chối nếu JWT identity không map ra Child; nên fail closed.

Yêu cầu BE: resolve JWT user → ParentProfile → ChildProfile thống nhất cho quiz collection/detail và completed logs; Child chỉ đọc log của mình; role không map được bị từ chối. Tiêu chí: Parent A đọc A 200, Parent B đọc A 403/404 ở list/detail, Child A đọc A nhưng không đọc B, Admin theo policy; kiểm tra lại runtime 403. FE quiz vẫn disabled đến khi qua các ca đó. GET completed logs chưa được nối Parent UI.
