# Admin — audit và tích hợp API

## Đồng bộ giao diện Admin — 07/12/2026

`admin-design-system.css` cung cấp lớp giao diện chung, giới hạn trong `.workspace-app-admin`: màu kem/vàng, tiêu đề, điều hướng, nút, bộ lọc, bảng, phân trang, biểu mẫu, dashboard và nội dung cấm. Desktop đặt tìm kiếm/bộ lọc danh mục trên cùng hàng; mobile tăng vùng bấm và xếp lại bộ lọc. Giữ nguyên API, dữ liệu, route, quyền, feature flag và các khóa thao tác nghiệp vụ. Các route đã chuyển hướng vẫn giữ chuyển hướng. Không thay đổi backend/DB.

Kiểm tra bố cục bằng `npx.cmd playwright test --config playwright.admin-design.config.js` với dữ liệu mock ở 1366/768/390px. Ảnh kiểm tra lưu trong `artifacts/admin-ui-refresh/`; đây không phải nghiệm thu dữ liệu production.

## Dashboard role delta — Backend `b9765c7`, 05/12/2026

`AdminDashboardController` bỏ role gate ở cấp class và đặt `[Authorize]` tại từng action. `stories` và `reading` cho cả Admin và Content Manager; `overview`, `revenue`, `subscriptions`, `users`, `ai-credits`, `moderation` vẫn chỉ Admin. Ở commit này, service/DTO thống kê không đổi: CM gọi hai GET được phép sẽ thấy số **toàn hệ thống**, không phải dữ liệu truyện do họ tạo. Các dòng “8 GET Admin-only” ở snapshot 01/12 bên dưới chỉ đúng với commit cũ. Chưa kiểm tra runtime sau deploy.

## Biểu đồ truyện Admin — thay đổi working tree 05/12/2026

Card `/admin` dùng bốn biểu đồ: lượt đọc theo chủ đề và top truyện đọc nhiều nhất sau khi lọc truyện `Active` bằng cách ghép `/admin/dashboard/stories` với `/story-template/all-stories`; vòng đời nội dung lấy các tổng trạng thái từ dashboard; biểu đồ cá nhân hóa xếp hạng chủ đề theo số GeneratedStory ở mọi trạng thái. Dashboard chỉ có số cá nhân hóa theo chủ đề, chưa có số theo từng truyện. FE yêu cầu đủ `topLimit` để không lọc trên top 10 thiếu dữ liệu. Các số liệu là toàn hệ thống và mọi thời điểm, chưa lọc theo Content Manager.

`AdminCreateUserDto.Username` nay optional: BE tự tạo username từ phần đầu email và thêm hậu tố nếu trùng; không có email thì username vẫn bắt buộc. FE Admin hiện cần rà lại biểu mẫu tạo user trước khi coi giá trị username người nhập là giá trị đã lưu.

**Chi tiết báo cáo 03/12/2026:** `adminService.getContentReportEnrichment` nay đọc trang truyện bằng `GET /api/storypage-template/pages/{storyId}` theo Backend `84df1d6`; `/pages/by-story/{storyId}` không tồn tại. Route hiện tại loại trang `Inactive`, nên Admin chưa xem được toàn bộ bằng chứng của truyện đã ẩn trang. Cần BE cung cấp GET dành cho Admin có đủ trang, trạng thái và snapshot liên quan đến thời điểm báo cáo. Chưa kiểm chứng runtime.

## Gộp trang nội dung cấm — 01/12/2026

Admin dùng một trang `/admin/moderation` với ba mục Chủ đề cấm, Từ cấm và Đề xuất cấm. Sidebar chỉ còn mục Nội dung cấm; query `section=themes|keywords|proposals` lưu mục đang xem. Link moderation cũ vẫn mở hàng chờ; `/admin/restrictions` và `/admin/prohibited-themes` chuyển tới mục tương ứng và giữ bộ lọc URL. Các biểu mẫu, thao tác và cờ WF-05 hiện có được giữ nguyên. Trạng thái từng mục được giữ khi chuyển mục trong trang chung, bao gồm khóa gửi lại quyết định chưa rõ kết quả.

## FE dashboard đã nối source — 01/12/2026

`AdminOverviewPage` dùng `useQueries` gọi `adminDashboardService.get(section)` cho 8 GET Admin dashboard và `getReports()` cho hàng chờ. Metric lỗi/missing hiện `—` và thông báo, không gán 0; doanh thu 6 tháng là chuỗi `revenueByTime` theo tháng, card 30 ngày từ `overview.revenue.currentPeriod`. Card credit là **credit**, không định dạng VND. Cơ cấu gói hiển thị lượt mua từ `revenueByPlan`, không gọi đó là số gói đang áp dụng. Chưa runtime nghiệm thu; các mô tả FE chưa nối ở mốc source trước 01/12 bên dưới là lịch sử.

## Dashboard source mới — 01/12/2026 (`587eba1`)

`AdminDashboardController` thêm 8 GET Admin-only: `/api/admin/dashboard/{overview,revenue,subscriptions,users,stories,reading,ai-credits,moderation}`. Overview có 7 metric so kỳ hiện tại/kỳ trước/toàn thời gian; revenue từ payment Success; các trang khác có phân tích gói, user, truyện, đọc/quiz, AI/credit và kiểm duyệt. `GET /api/story-template/all-stories` cũng đã cho Admin. Xem [contract](../api/CONTRACTS.md) để biết query và DTO.

**Snapshot trước lượt nối FE 01/12:** `AdminOverviewPage` từng dùng `adminService` aggregate cũ với revenue/credit null; delta FE ở đầu file đã thay. `moderation` đếm Draft + Pending trong hai field tên Pending; UI hàng chờ chỉ lọc Pending. Cần xác minh commit deploy, timezone/filter, dữ liệu thanh toán và hiệu năng trên bộ dữ liệu thật. Các nhận định “BE chưa có aggregate dashboard” phía dưới cũng là snapshot cũ.

## WF-05 / F-07 — hàng chờ quy tắc kiểm duyệt, FE source 26/11/2026

- `/admin/moderation` tải keyword và prohibited theme, lọc Pending, hiển thị thuộc tính và cho Admin duyệt sang Active hoặc trả về Draft. Cả hai thao tác PATCH full DTO lấy từ GET detail rồi GET xác nhận trạng thái; 5xx/timeout/read-back sai sẽ khóa gửi lại và yêu cầu đối chiếu GET.
- `/admin/restrictions` và `/admin/prohibited-themes` vẫn quản lý danh mục. Pending bị khóa sửa/xóa/toggle tại màn cũ để quyết định đi qua hàng chờ; trạng thái keyword được hiển thị đủ Draft/Pending/Active/Inactive/Archived.
- API không có review note, reviewer/time hay concurrency token cho hai resource này; UI không giả lập lịch sử. Admin có thể xử lý nội dung khi `CreateBy` thiếu, nhưng quyền và audit actor vẫn cần xác minh phía BE.
- Source BE được rà có controller chưa khai báo authorization; dịch vụ keyword/theme chỉ hạn chế một số status cho role ContentManager và chưa có allowlist đầy đủ. Không bật/khẳng định WF-05 an toàn production dựa trên FE route guard.
- Keyword consumer local đọc toàn bộ keyword list với substring Contains, chưa lọc Active; prohibited theme consumer chưa được thấy. WF-05 mặc định disabled, nhưng `.env.development` đã bật `real` ngày 27/11 để thử flow cơ bản; production vẫn khóa. Development trỏ Render. Active status không đồng nghĩa đã áp dụng toàn hệ thống; authorization/owner scope và Active-only filter vẫn là việc BE. Không gọi API mutation trong lượt bật cờ; BE không sửa.

## Delta WF-04 Report Content — source local 26/11/2026

- `ContentReportController` hiện yêu cầu JWT: GET list/detail và PATCH cho Admin; Parent chỉ POST và đọc collection theo user của chính mình. BE validate role/owner dù FE cũng có route guards.
- Admin nhận report Pending, sau đó Resolve hoặc Dismiss. Resolve StoryTemplate đặt `Inactive` cùng transaction với cập nhật report; các endpoint Parent đọc truyện đang gate story Active. Detail có preview title/description/cover, nội dung các trang qua route Admin-only và owner ID.
- Admin nhập ghi chú quyết định bắt buộc khi Resolve/Dismiss và có thể chọn khóa Content Manager tạo truyện 1, 7, 30 hoặc 90 ngày. BE ghi lockout Identity, thu hồi refresh token; JWT validation từ chối access token của tài khoản đang khóa. Report lưu reviewer, thời gian, ghi chú và liên kết lockout; detail chỉ hiện nút khôi phục khi tài khoản vẫn mang đúng lockout do report đó tạo.
- Migration mới lưu reviewer/time/decision note và thông tin suspend/restore. Evidence đính kèm và moderation target ngoài Story chưa có contract.
- Runtime anonymous 200 16/11 thuộc bản deploy cũ. Source mới chưa build, chưa test hoặc runtime verified; giữ production report submit disabled cho tới khi deploy và nghiệm thu.

## Đối chiếu sau pull 18/11/2026

BE mới `de3209f` + staged; Swagger live 120 paths/161 operations. Không có thay đổi mới ở nhóm controller/service Admin, Payment/Subscription/ParentProfile/audit trong diff từ baseline 7849600. **Giữ mở SEC-ADM, AUDIT-DATA, ADM-01 và PAY-01**; kết quả runtime 16/11 bên dưới là lịch sử, chưa tái kiểm tra hôm nay.

Parent/Child profile DTO nay dùng id; cần kiểm tra consumers/join Admin theo field này. Thay đổi seed data không chứng minh dữ liệu deploy hay giá gói đã cập nhật, không chép giá seed thành quyền lợi thực tế. Không mở lại tạo Child/gán gói Parent đã bị khóa theo quyết định người dùng. [Contract mới](../api/CONTRACTS.md).

Cập nhật **16/11/2026**. FE `59d1efb` + working tree; BE đọc tại `7849600` + 24 staged modifications có sẵn. Chỉ sửa FE/tests/docs; không sửa BE/DB, không commit/deploy. [UI spec](../specs/ADMIN_UI_UX.md) là tham chiếu, router/source hiện tại quyết định phạm vi.

## Nguồn và kết quả xác minh

- [Swagger 16/11](../../artifacts/swagger-admin-2026-11-16.json): 111 paths. Không đồng nhất source local với release deploy.
- [Runtime Admin](../../artifacts/admin-runtime-2026-11-16.json): login/profile/users và 6 catalog, reports/audit HTTP 200; logout HTTP 200. Chỉ lưu status/count/field names; không lưu token, mật khẩu, dữ liệu audit hoặc PII. `fields:[null]` ở collection là giới hạn script thu metadata, không phải schema API.
- [Anonymous GET](../../artifacts/admin-anonymous-read-2026-11-16.json): **audit-logs, content-reports, parent-profiles trả 200 không token**. Catalog GET cũng 200 (cần phân biệt public catalog với quản trị). `/users` lần dò anonymous gặp lỗi vận chuyển (`status=0`), chưa kết luận runtime quyền của route này.
- Chưa mutation runtime vì chưa có ID/dataset test được phép thay đổi; chưa có tài khoản non-Admin để kiểm tra ma trận quyền. Login/logout chỉ xác minh HTTP, chưa nghiệm thu browser thật, refresh hết hạn/reuse hay thu hồi token khi khóa.
- Người dùng quyết định **tạm khóa tạo Child và gán gói Parent** chờ BE chốt nghiệp vụ. FE đã áp dụng; đổi role vẫn chỉ đọc. Không mở lại permissions/limits/monitoring/statistics.

## Thay đổi FE trong đợt này

Users đọc đúng `isLockedOut`, nullable profile, clamp page; tạo Content Manager gửi `ContentManager`. Sửa tài khoản chỉ gửi field thay đổi, không gửi lại role; first/last name cho phép chuỗi rỗng; email/DOB/gender không giả vờ xóa bằng null. Phone không có trong GET nên giữ disabled. Draft detail được reset theo account/target. Status invalidate detail và chặn thao tác trên dữ liệu đang tải/lỗi hoặc tự khóa.

Education themes dùng đúng DTO `nameVi`/`nameEn`/description/status; trước đây FE đọc `name` nên 20 bản ghi có tên thật vẫn hiện “Chưa thiết lập”. Char types dùng đúng nameEn/nameVi/category/canFly/canSwim/imageUrl/status thay name/description. Catalog bỏ nhập code do server sinh, whitelist payload không gửi ID/audit metadata; toggle đọc detail trước ghi, khóa thao tác khi pending và invalidate audit/overview. Không coi GET trước PATCH là kiểm soát concurrency nguyên tử.

Reports giữ nguyên reason của người báo cáo, mô tả rõ PATCH không ẩn/xóa target; giữ lỗi 401/403/404 gốc, dùng cùng module mode cho đọc/ghi, bỏ tải audit toàn bộ chỉ để đoán reporter. Tên/email chỉ ghép từ `GET /users` khi `CreateBy` khớp tài khoản; GUID rỗng hoặc ID không có trong directory để trống, không dựng “Người dùng {ID}”. Runtime đã đọc 5 báo cáo, trong đó 4 bản ghi có `CreateBy=Guid.Empty` nên không thể truy ra người gửi từ dữ liệu hiện tại. Read-back fail giữ trạng thái đã nhận mutation + nút GET-only; timeout/5xx chặn gửi lại cho đến khi đối chiếu. Không có note/evidence API đủ quyền để tự mở thêm.

Audit ghép tên/email/vai trò từ `GET /users` bằng `CreateBy`; ID rỗng/không khớp để trống, không gán nhãn “Hệ thống”. Màn hình không gọi list audit khi chưa có bộ lọc; mọi truy vấn list phải dùng endpoint theo user/entity/target trước. Chọn ngày lọc trên kết quả đã tải. Runtime có 291/978 log với `CreateBy=Guid.Empty`; theo source BE, `Infrastructure/Audit/AuditConfiguration.cs` còn gán `CreateBy = Guid.Empty` khi tạo log, nên FE không thể nhận diện những thao tác này. Log có actor ID thật mới có thể ghép directory. BE chưa có lọc ngày hoặc pagination cho audit; mỗi endpoint scoped vẫn trả toàn bộ list theo scope, nên cần query ngày + page/pageSize ở DB để chặn tải nhiều log của một actor. Có tra cứu actor/entity/target bằng endpoint sẵn có, nút detail dùng bàn phím. Không sửa Z thành +07 trong timestamp. Dashboard không tải all audit chỉ để lấy vài dòng gần đây do chưa có API recent/page. `fetchedAt` là thời điểm FE tải, `generatedAt=null` vì BE chưa cấp snapshot. Giá trị thiếu để trống; không render thông báo thay thế trong KPI/biểu đồ/cơ cấu gói, không tự tạo tiêu đề/ngày cho report thiếu field.

## Ma trận action

Prefix API `/api`. `A=adminService`, `C=adminCatalogService`, `M=adminModerationCatalogService`. `W` = source-wired, `I` = có kiểm thử intercept liên quan, `R-read` = chỉ đọc runtime. Mọi mutation vẫn cần runtime/read-back trên test data. Users/audit/restrictions/overview và Parent plan callers forceReal; reports module riêng mặc định real; C/M catalog mode riêng mặc định real. `VITE_ADMIN_API_MODE=mock` không làm các caller này thành mock. Search/page catalog/report/audit là client-side; users cũng tải toàn list rồi lọc/page.

| UI / action → caller | Method/path | Payload → response | Quyền/policy BE local | Mode / trạng thái | Gap, ưu tiên → nghiệm thu |
| --- | --- | --- | --- | --- | --- |
| Login/restore → authService | POST /auth/login; GET /auth/profile | identifier/password → token pair; UserProfile | Public login; JWT profile | Auth real; R-read | AUTH-01: expired/revoked/reuse/multi-tab cần runtime |
| Refresh/logout → transport/authService | POST /auth/refresh-token; POST /auth/logout | refreshToken; logout bearer → kết quả | Refresh token được kiểm tra/xoay vòng; blacklist logout | real; logout 200 | P0: rotation nguyên tử, lock/revoke across instances |
| Guard Admin → RequireRole | Không endpoint mới | profile role → route | FE guard; server từng endpoint | W | Non-Admin bị 403 ở BE, không coi guard là bảo vệ API |
| Users list/search/filter/page → A.listUsers | GET /users + /parent-profiles | data:[UserProfile]; profile list | users Admin/admin; profiles thiếu auth | forceReal; W/I/R-read users | P0 quyền profiles; P1 server pagination; không suy total từ một page |
| User detail → A.getUser | GET /users/{id}; /parent-profiles | data:UserProfile | Admin/admin | forceReal; W/I | Phone chưa có; runtime detail từng target còn chờ |
| Create Parent/CM/Admin → A.createUser | POST /users | username/password/role/email? → data:UserProfile | Admin/admin; resolve role từ DB | forceReal; W/I | P0 role allowlist/profile lifecycle; runtime duplicate/validation |
| Create Child | POST /users (không gọi từ UI) | DTO tạo user | Không tạo/link ChildProfile trong AdminCreateUserAsync | **disabled theo người dùng** | BE cần atomic Child + Parent ownership/quota trước mở |
| Edit user → A.updateUser | PUT /users/{id} | changed firstName/lastName/email/phoneNumber?/dob/gender → data:UserProfile | Admin/admin; null giữ nguyên | forceReal; W/I | P0 role không gửi; P1 reason/revision/read-back runtime |
| Lock/unlock → A.toggleUserStatus | PATCH /users/{id}/status | isLocked,reason → isLocked,message | Chặn tự khóa; reason không được lưu trong method | forceReal; W | P0 last-admin + token revocation; reason phải audit |
| Change role / permissions | PUT users có field role; /admin/permissions redirect | FE không mở quyền đổi role | Không thấy self-demotion/last-admin/profile conversion gate | disabled/redirect | ADM-01; không thêm /admin/users trùng chức năng |
| Plans list/detail → C.list/get | GET /subscription-plans[/{id}] | array/detail: name/code/price/quota/flags/days | Không Authorize trong controller | catalog real; W/I/R-read list | Giá không có currency field; cần chốt đơn vị và snapshot gói |
| Plans create/edit/activate → C.create/update | POST /subscription-plans; PATCH /{id} | name/price/limits/flags/days; code BE sinh → DTO/204 | Không role gate | W/I; runtime write chờ | P0 auth; P1 price/quota hiện hữu, ref và revision |
| Credit costs list/detail → C.list/get | GET /credit-costs[/{id}] | featureKey/featureNameVi/En/cost/isActive | Không role gate | W/R-read list | Cost là credit/lượt; không phải ledger usage |
| Credit costs create/edit/activate → C | POST /credit-costs; PATCH /{id} | DTO fields → DTO/204 | Không role gate/validation đủ | W | Nonnegative/int/server enforcement; đang dùng giá mới ở đâu |
| Education list/detail → C | GET /education-themes[/{id}] | name/description/status | Không role gate | W/R-read list | CommonStatus 0..4 |
| Education create/edit/activate → C | POST /education-themes; PATCH /{id} | name/description/status → DTO/204 | Không role gate | W | P0 auth; P1 giữ reference story khi inactive |
| Catalog delete caller → C.remove | DELETE /subscription-plans,credit-costs,education-themes/{id} | Không body → 204 | Soft inactive | Caller có, UI hiện dùng toggle | Không thêm nút xóa; test tham chiếu trước mở |
| Keywords list/detail → A | GET /restricted-keywords[/{id}] | keyword/description/matchType/severityLevel/action/status | Không auth; service chỉ hạn chế CM riêng | forceReal; W/R-read list | P0 allowlist server; search/filter client |
| Keywords create/update/delete → A | POST /restricted-keywords; PATCH,DELETE /{id} | DTO hoặc no body → DTO/204 | CM chỉ Draft/Pending; role khác chưa bị chặn đầy đủ | forceReal; W | Soft inactive; enum validation + reason/revision runtime |
| Prohibited themes list/detail → M | GET /prohibited-themes[/{id}] | name/description + moderation enums/status | Như keywords | module real; W/R-read list | P0 auth, scope policy |
| Prohibited create/update/delete → M | POST /prohibited-themes; PATCH,DELETE /{id} | DTO → DTO/204 | Như keywords | W | P1 reference/regex/revision; delete soft inactive |
| Char types list/detail → M | GET /char-types[/{id}] | nameEn/nameVi/category/canFly/canSwim/imageUrl/status | Không auth | module real; W/I/R-read list | Đã sửa schema; nullable imageUrl |
| Char types create/update/delete → M | POST /char-types; PATCH,DELETE /{id} | đúng DTO; category 0..4, boolean → DTO/204 | Không auth; delete inactive | W/I | P0 auth; P1 reference/validation/read-back runtime |
| Reports list/filter/page/detail → A | GET /content-reports[/{id}] | targetType/targetId/reason/status/BaseFields; Admin detail thêm preview/reviewer/decision | Source hiện yêu cầu Admin; Parent detail chỉ report của mình | module real; W/I/R-read lịch sử | Migration/deploy/quyền runtime cần xác minh; evidence chưa có contract |
| Report receive/resolve/dismiss → A | PATCH /content-reports/{id} | Pending→Processing→Resolve/Dismissed; giữ target/reason; note bắt buộc khi kết luận; Resolve Story đặt Inactive | Admin only; role gate, transaction, status concurrency token | module real; W/I lịch sử | Source flow đã có; migration, lockout và staging/runtime cần nghiệm thu |
| Report delete caller | DELETE /content-reports/{id} | no body → 204; legacy path chuyển Processing thành Dismissed kèm ghi chú mặc định | Admin only; không xóa report hay target | Caller, không mở nút mới | UI WF-04 dùng PATCH có decision note; legacy route cần runtime xác nhận |
| Audit list/detail → A | GET /audit-logs/{id}; list requires a scope | auditAction/entityName/primaryKey/oldValues/newValues/BaseFields | Không Authorize | forceReal; W/I/R-read scoped | P0 anonymous 200, credential redaction, actor thật |
| Audit scoped/filter/page → A.listAudit | GET /audit-logs/user-id/{id},entity-name/{name},entity-id/{id}; FE không gọi GET /audit-logs list | array; ngày/action/search/page lọc trong scope đã tải | Không Authorize; chưa có date query/paging | W/I | P1 DB filter date + pagination/timezone/outcome; không khẳng định có failed/denied events |
| Parent plan assignment | PUT /parent-profiles/{id} | subscriptionPlanId → result | Chỉ đổi FK; không quota/subscription | **disabled theo người dùng** | P0 quyền + atomic entitlement; read-back quota/kỳ hiệu lực |
| Subscription/trial callers | GET /subscriptions,/{id},/parent-profile/{id},/subscription-plan/{id}; PATCH /parent-profiles/{id}/mark-trial-plan-used | resource DTO; mark trial flag | Thiếu auth/owner | forceReal callers, không mở màn mới | SEC-01; không dùng làm doanh thu |
| Dashboard → A.getOverview | GET users/reports/plans/audit | counts từ full lists; partial errors/null | Quyền các nguồn như trên | forceReal; W/I | Revenue/credit used null; không DAU/MAU; cần aggregate ledger |
| Limits/monitoring/statistics | /admin/system-limits,monitoring,statistics → redirect /admin | Không gọi API mới | Chưa contract đủ | Ngoài route đang mở | ADM-04: chốt scope/unit/enforcement/job idempotency trước triển khai |

## Yêu cầu chuyển Backend (chưa đóng)

1. **P0 SEC-ADM:** thêm authentication/authorization cho audit/reports/ParentProfile và mutation catalogs/subscriptions. Bằng chứng `sketch_tale.API/Controllers/{AuditLog,ContentReport,ParentProfile,Subscription,SubscriptionPlan,CreditCost,EducationTheme,CharType,RestrictedKeyword,ProhibitedTheme}Controller.cs`; Program.cs không có fallback authorization policy tìm thấy. RestrictedKeyword/ProhibitedThemeService chỉ giới hạn riêng ContentManager; role không khớp không mặc nhiên được phép. Nghiệm thu anonymous 401, wrong-role 403, owner scope detail/list/mutation; public GET catalog phải là quyết định rõ ràng.
2. **P0 AUDIT-DATA:** `Infrastructure/Data/AppDbContext.cs` dùng OptOut + IncludeEntityObjects=true; `Infrastructure/Audit/AuditConfiguration.cs:26–73` gán CreateBy=Guid.Empty, serialize entity/change dictionary, chỉ ignore UpdatedAt/UpdatedBy. Chưa thấy redaction password/hash/token/security stamp. UserProfileDto không có các secret này, nhưng audit là đường rò riêng. BE cần exclude Identity secrets trước persistence/response, xử lý log cũ theo quy trình của BE, lấy actor từ current user, không giả System. Chưa kiểm tra giá trị secret live; không sao chép response để chứng minh rò.
3. **P0 ADM-01:** `Application/Services/AuthService.cs:1089–1202`: PUT cho thay role không self/last-active-admin guard, không tạo/chuyển profile, không xử lý kết quả remove/add role đầy đủ; status chỉ chặn self-lock. Create resolve mọi role có trong DB, cần allowlist rõ (đặc biệt System/Child). Nghiệm thu transaction/concurrency hai Admin, không mất admin cuối, không orphan profile. FE tạm khóa Child/role theo phạm vi; không phải sửa bảo mật server.
4. **P0 AUTH-01:** Program OnTokenValidated chỉ blacklist jti/raw token; AdminUpdateUser/UpdateUserStatus không revoke refresh/access; RefreshTokenAsync không thấy check lockout trước phát token mới. Nghiệm thu access/refresh trước khóa/đổi role bị vô hiệu theo SLA; rotation/reuse nguyên tử, blacklist qua restart/instance.
5. **P1 USER-CONTRACT:** GET UserProfileDto thiếu phoneNumber; PUT null/omitted giữ nguyên first/last/phone/DOB/gender; empty string xóa first/last/phone nhưng email blank bị bỏ qua; chưa clear DOB/gender. Reason status chưa dùng; cần reason audit + revision/ETag và field error contract. FE chỉ gửi thay đổi đã đọc được. Pagination hiện full arrays/data envelope, nếu đổi thành server page phải có adapter contract mới.
6. **P0/P1 ADM-02:** ContentReportService.Update map toàn DTO, Parent pending gate không bảo vệ status sau map; Delete chỉ Dismissed; không target effect. BE cần enum/transition/actor/owner matrix, note riêng/reviewer/time, evidence/preview endpoint có quyền, revision; kiểm tra reason gốc bất biến và target side effect tách rõ. FE không tự tạo note field/endpoint.
7. **P1 CATALOG:** chốt currency (UI cũ hiển thị đồng nhưng DTO chỉ Price), quota/giá có snapshot theo subscription hay dùng giá hiện hành; inactive resource tham chiếu có còn đọc được; validation negative/int/enum/regex/URL; DTO update đủ field không giả partial PATCH. Plan code sinh từ Name khi create; update không nhận Code. ParentProfileService.UpdateAsync chỉ đổi FK, chưa entitlement. Nghiệm thu giá/quota hiện hữu và gói inactive không cấp mới.
8. **P1 ADM-03/04:** aggregate revenue từ payment ledger, credit-used từ spend ledger; range/timezone/currency/generatedAt, missing khác 0, active account khác DAU/MAU. Limits có server enforcement; monitoring transition/idempotency; chỉ mở route sau scope được chốt.

## Kiểm thử và giới hạn

**Kiểm thử intercept:** `npm run test:api -- admin-api-ux.spec.js`. Suite `tests/admin-api-ux.spec.js` phủ envelope/nullable/lockout; role create và Child disabled; edit changed-only, false/zero; char type DTO; catalog whitelist; report giữ reason + accepted write/read-back failure GET-only; 400/401/403/404/409; incomplete totals; ánh xạ actor từ directory và để trống actor thiếu; response cũ sau đổi session; audit không tải all trước khi scope, query scoped, lọc ngày trong scope, detail/focus; report pagination; responsive 1366/768/390 và redirects. Intercept không chứng minh server lưu hoặc enforce policy.

Build/lint được chạy lại trong đợt này; build còn cảnh báo bundle >500 KB, lint có warnings hiện hữu (Admin audit Date.now và helper restrictions chưa dùng, cùng Content/Parent). Runtime chỉ login/đọc/logout như trên; không tuyên bố toàn bộ Admin đã nghiệm thu end-to-end.

Còn chờ người dùng/BE: dataset/ID được phép mutation; non-Admin account và ma trận policy; các mục BE 1–8. FE còn nghiệm thu mở rộng timeout/recovery cho mọi mutation catalog/keyword/user, dirty navigation mọi form và test cache logout/multi-tab đầy đủ; không coi một test stale-response đã phủ toàn bộ các trường hợp này.
