# Hiệu quả nội dung — cập nhật source 05/12/2026

## Dashboard Admin — API mix hiện tại 05/12/2026

Biểu đồ truyện dùng `GET /api/admin/dashboard/stories` kết hợp `GET /api/story-template/all-stories`. FE lấy trạng thái và `educationThemeId` từ danh mục, tăng `topLimit` tới số template để lọc `mostReadStories` còn truyện Active, rồi cộng lượt đọc theo chủ đề. Top lượt đọc vì vậy không bị giới hạn vào 10 truyện trước khi lọc. Số liệu là toàn hệ thống, mọi thời điểm; API không lọc theo `CreateBy` hoặc khoảng ngày.

API hiện có chỉ trả số GeneratedStory cá nhân hóa theo chủ đề (`storiesByTheme[].personalizedStoriesCount`), không có số theo từng template. Biểu đồ thứ tư xếp hạng chủ đề theo số GeneratedStory ở mọi trạng thái truyện; không thể lọc riêng bản cá nhân hóa của truyện Active hoặc xếp hạng theo từng truyện từ contract hiện có. Biểu đồ vòng đời vẫn dùng các tổng trạng thái từ dashboard.

## Delta `b9765c7`: CM đọc được dashboard nhưng số liệu vẫn toàn hệ thống

`AdminDashboardController` chuyển quyền xuống từng action. Hai GET `/api/admin/dashboard/stories` và `/api/admin/dashboard/reading` cho `Admin,admin,ContentManager,content manager`; sáu GET khác vẫn chỉ Admin. Đây là quyền trong source đã pull, chưa xác minh Swagger/runtime của bản deploy hoặc thử token CM.

| GET | Dữ liệu dùng được cho UI | Giới hạn nghiệp vụ |
| --- | --- | --- |
| `/api/admin/dashboard/reading?fromDate&toDate&groupBy=day|month` | `totalReadingSessions`, `completedReadingSessions`, `participatingChildrenCount`, `totalReadDurationMinutes`, `completionRatePercentage`, quiz và `readingByTime` | Tổng toàn hệ thống. Service lọc thời gian theo `ReadingLog.CreatedAt`/quiz; không lọc truyện theo tác giả CM. Nhãn UI phải nói “Toàn hệ thống”, không nói “truyện của bạn”. |
| `/api/admin/dashboard/stories?topLimit=N` | Số template/generated, `StoriesByTheme`, `mostReadStories` | Tổng/top toàn hệ thống, mọi thời gian; không nhận fromDate/toDate. FE yêu cầu N bằng số template để nhận đủ danh sách top, sau đó ghép trạng thái/chủ đề từ `/api/story-template/all-stories`. |

FE `contentService.getStatistics()` ở source hiện tại vẫn chỉ lấy `GET /api/story-template/all-stories`, lọc `createBy` để dựng catalog; chưa gọi hai dashboard GET. Có thể nối số liệu toàn hệ thống với nhãn rõ phạm vi, nhưng không thể ghép aggregate `/reading` thành hiệu quả riêng của CM hay biến `mostReadStories` thành danh sách đầy đủ theo từng truyện. BE cần endpoint lọc theo CM ở server và thống kê theo StoryTemplate + khoảng ngày nếu sản phẩm muốn báo cáo “truyện của tôi”. Phần kiểm tra 03/12 phía dưới là snapshot trước hai commit mới.

## Snapshot 03/12/2026 — kết luận và nguồn lúc chưa cấp quyền CM

Chưa có API thống kê dành cho Content Manager. Không gọi `/api/admin/dashboard/*`, ReadingLog của trẻ hoặc GeneratedStory bằng token CM.

- Source BE local `84df1d6e4ce2e329b9d69977e936c75ecc368431` khớp `git ls-remote origin HEAD` trong lần kiểm tra này. Không chỉnh sửa BE, migration hoặc deploy.
- Swagger trực tiếp: `https://sketch-tale-be.onrender.com/swagger/v1/swagger.json`; snapshot `artifacts/swagger-content-statistics-2026-12-03.json`. Swagger xác nhận các route/schema; quyền lấy từ controller source, không suy luận từ biểu tượng khóa Swagger.
- Controller: `StoryTemplateController`, `AdminDashboardController`, `ReadingLogController`, `GeneratedStoryController`.
- Logic: `Application/Services/StoryTemplateService.cs`, `ReadingLogService.cs`, `Infrastructure/Services/AdminDashboardService.cs`; entity `ReadingLog`, `GeneratedStory`, `StoryTemplate`, `Common/BaseEntity`.

## Endpoint → quyền → field → UI

| GET endpoint | Quyền source | Field liên quan | UI được phép sử dụng |
| --- | --- | --- | --- |
| `/api/story-template/all-stories` | ContentManager, content manager, Admin, admin | Array StoryTemplateDto: id, createBy, title, coverImageUrl, status, createdAt, updatedAt, educationThemeId, totalPageNumbers | Danh mục, trạng thái, ảnh bìa, đếm Active từ danh mục đầy đủ. Không có lượt đọc/hoàn thành. Service loại Inactive và **không lọc owner**. FE hiệu quả chỉ giữ createBy khớp user hiện tại; đây không phải kiểm soát bảo mật BE. |
| `/api/story-template/stories/{id}` | Đã đăng nhập (class Authorize) | StoryTemplateDto | Route chi tiết truyện có sẵn; tên truyện trỏ `/content/stories/{id}`. Không phải API hiệu quả. |
| `/api/admin/dashboard/stories?topLimit=10` | Admin, admin | totalStoryTemplates, publishedStoryTemplates, totalPersonalizedStories, mostReadStories: storyTemplateId, title, coverImageUrl, totalReadingSessions, completedReadingSessions, uniqueChildrenReaders | **Không dùng cho CM**. Tổng toàn hệ thống, top mọi thời gian; không owner-scoped. |
| `/api/admin/dashboard/reading?fromDate&toDate&groupBy=day` | Admin, admin | totalReadingSessions, completedReadingSessions, participatingChildrenCount, completionRatePercentage, readingByTime | **Không dùng cho CM**. Hoạt động toàn hệ thống; không owner-scoped. |
| `/api/admin/dashboard/overview?fromDate&toDate` | Admin, admin | readingSessionsCount (comparison), các tổng hệ thống | **Không dùng cho CM**. |
| `/api/reading-logs/child-profiles/{childProfileId}/completed` | Parent/Child (các biến thể hoa/thường), kiểm tra quan hệ child | CompletedReadingLogDto, lịch sử hoàn thành từng trẻ | **Không dùng cho CM**, không quét danh sách trẻ để tự tổng hợp. |
| `/api/generated-stories/{id}`, `/api/generated-stories/child-profiles/{childProfileId}` | Parent/Child | GeneratedStoryDto: storyTemplateId, childProfileId, status, lastPageRead… | **Không dùng cho CM**; số bản cá nhân hóa không phải số lượt đọc. |

FE hiệu quả dùng duy nhất GET all-stories (ngoài auth và các API vốn có trên tổng quan). Chế độ mock/disabled không cung cấp fixture hiệu quả. Không có request thử endpoint thống kê chưa tồn tại.

## Ngữ nghĩa đã xác minh trong source

- Một lượt đọc = một record `ReadingLog` được tạo bởi `StartReadingSessionAsync`, không phải một StoryTemplate hoặc GeneratedStory được tạo. Đọc lại tạo session khác có thể được tính thêm.
- Hoàn thành = `ReadingLog.IsCompleted == true`. `CompleteReadingSessionAsync` đặt cờ này và đồng thời đặt `GeneratedStory.Status=Completed`; đếm theo log tránh nhầm số bản cá nhân hóa với số phiên đọc. Không suy từ số trang hay kết quả quiz.
- Gộp theo `ReadingLog.GeneratedStoryId → GeneratedStory.Id → GeneratedStory.StoryTemplateId → StoryTemplate.Id`.
- Người đọc duy nhất = DISTINCT `ReadingLog.ChildProfileId` trong tập phiên hợp lệ, không phải Parent/User; không cộng unique từng truyện để ra tổng unique.
- API all-stories hiện trả kho chung (trừ Inactive). `createBy` là trường nguồn để FE xác định truyện do CM tạo; chưa có mô hình phân công nhiều người quản lý được xác minh. Không gọi đó là toàn bộ truyện được phân công.
- Thiếu createBy: ẩn record, hiển thị cảnh báo phạm vi chưa đủ, KPI xuất bản là null. Trạng thái xuất bản = Active(2). Chỉ đếm trạng thái server, không trộn local draft overlay.
- Không có tổng xuất bản server riêng: FE đếm Active trong array đầy đủ từ server; 0 chỉ xuất hiện nếu danh mục trả thành công và không có Active thuộc user. Các chỉ số đọc luôn null/“—”, kể cả danh mục rỗng hoặc API lỗi.

## Contract đề xuất BE bổ sung (chưa triển khai)

`GET /api/content-manager/statistics?fromDate=2026-11-27&toDate=2026-12-03`

- Role `ContentManager,content manager`; 401 nếu chưa xác thực, 403 nếu sai role. Lấy user ID từ claims/ICurrentUserService; không nhận ownerId tùy ý từ FE.
- Lọc StoryTemplate.CreateBy == currentUserId trước mọi phép tổng hợp. Nếu nghiệp vụ có assignment thì BE cần xác định bảng assignment + chính sách quyền riêng và áp dụng nhất quán; không lấy UpdateBy làm owner.
- Query date-only `YYYY-MM-DD`, hai đầu inclusive theo `Asia/Ho_Chi_Minh`; mặc định 7 ngày gồm hôm nay, hỗ trợ 30 ngày và khoảng tùy chỉnh tối đa 366 ngày; 400 cho ngày sai, đảo khoảng hoặc quá giới hạn.
- Tập phiên: ReadingLog.CreatedAt nằm trong `[fromDate 00:00, toDate+1 00:00)` theo múi giờ đã thống nhất, join tới truyện của CM. Không lọc theo ngày tạo truyện hoặc GeneratedStory. Không nhân bản phiên khi join.
- totalReads = COUNT DISTINCT ReadingLog.Id; completedReads = COUNT DISTINCT Id với IsCompleted=true trong **cùng tập phiên bắt đầu trong kỳ**; completionRate = completedReads / totalReads * 100, 2 chữ số thập phân, null khi mẫu số bằng 0. Không dùng số người đọc làm mẫu số.
- trend theo **ngày bắt đầu phiên**; completedReads mỗi ngày là những phiên bắt đầu ngày đó và hiện đã hoàn thành. Không diễn giải là số sự kiện hoàn thành xảy ra trong ngày; ReadingLog hiện không có CompletedAt riêng. Nếu muốn biểu đồ sự kiện hoàn thành, BE phải thiết kế timestamp/event tương ứng và contract khác.
- uniqueReaders = COUNT DISTINCT ChildProfileId toàn tập phiên; mỗi truyện tính distinct riêng. Không trả PII trẻ/parent.
- publishedStories = số template thuộc CM có trạng thái Active **hiện tại**, không phụ thuộc fromDate/toDate. Bảng gồm cả truyện không có session (0 từ server) và các trạng thái còn giữ lịch sử. Truyện ẩn/archived vẫn cần tính lịch sử; BE chốt cách xử lý hard delete, không âm thầm bỏ session.
- Source hiện dùng `DateTime.UtcNow.AddHours(7)` cho ReadingLog.CreatedAt: cần BE xác nhận kiểu lưu DB và tránh cộng +7 lần nữa. Response trả timezone và generatedAt có offset.

DTO `ContentManagerStatisticsDto` (mô tả kiểu, không phải fixture hiển thị):

```ts
type Metrics = {
  totalReads: number;
  completedReads: number;
  completionRate: number | null; // phần trăm 0..100; null nếu mẫu số 0
  uniqueReaders: number;
};
type StoryPerformance = Metrics & {
  storyTemplateId: string; title: string; coverImageUrl: string | null;
  status: number; // CommonStatus: 0 Draft, 1 Pending, 2 Active, 3 Inactive, 4 Archived
};
type ContentManagerStatisticsDto = {
  fromDate: string; toDate: string; timezone: "Asia/Ho_Chi_Minh";
  generatedAt: string; scope: "created-by-current-user";
  summary: Metrics & { publishedStories: number };
  trend: { date: string; totalReads: number; completedReads: number }[];
  stories: StoryPerformance[]; // toàn bộ truyện thuộc scope, không ngầm cắt trang
  topStories: StoryPerformance[]; // tối đa 5, totalReads > 0
};
```

BE trả đầy đủ từng ngày trong khoảng, ngày không có session trả 0; không trả array trend rỗng để biểu thị thiếu API. `stories=[]` chỉ khi không có truyện thuộc phạm vi; top rỗng khi không có lượt đọc. Top sắp totalReads giảm dần, completedReads giảm dần, title rồi storyTemplateId để ổn định. Nếu cần phân trang server: tách GET `/api/content-manager/statistics/stories` với cùng fromDate/toDate, search, sort, page, pageSize và `{items,total,page,pageSize}`; summary/trend/top phải tính trên toàn bộ scope, không chỉ trang hiện tại.

## Phần FE đã triển khai và phần bị chặn

- UI responsive, năm KPI với dấu “—” cho số liệu chưa có, vùng xu hướng/top chờ dữ liệu; không vẽ biểu đồ giả hoặc xếp hạng theo danh mục. Không hiện banner “Chưa có API số liệu hiệu quả” trên trang thống kê hoặc tổng quan.
- Bảng thật có ảnh bìa/fallback, link truyện, trạng thái, search theo tên, sort tên/trạng thái, phân trang 10 dòng. Chưa cho sort theo chỉ số chưa tồn tại.
- Loading/lỗi có retry/tập rỗng/phạm vi thiếu owner/chưa bật API thật được phân biệt. GET lỗi không biến thành tổng 0.
- Selector 7/30 ngày đổi URL và ngày đầu/cuối, ghi rõ khoảng dự kiến chưa áp dụng; không gửi date vào API catalog không hỗ trợ. Không có custom filter hoạt động giả.
- Tóm tắt `/content` dùng chung query danh mục của màn hiệu quả. Các thẻ kho truyện khác trên tổng quan vẫn là toàn bộ kho, được ghi nhãn riêng.
- Bị chặn: KPI đọc/hoàn thành/unique/rate thật, trend/tooltip/trục biểu đồ, top thật, lọc ngày và custom query. Chỉ nối các phần này sau khi BE triển khai contract và quyền owner scope được xác minh.

## Kiểm thử

`npm run build`; `npx playwright test --config playwright.content-statistics.config.js`.

Test đọc live chỉ chạy khi có `CM_TEST_EMAIL` và `CM_TEST_PASSWORD` trong process env. Không lưu mật khẩu/token/storage-state/trace. Các test route-interception chỉ kiểm thử UI danh mục, owner scope, loading, lỗi 503, retry, JSON sai, rỗng, đổi ngày và responsive; không đưa số liệu lượt đọc giả vào sản phẩm. Chạy live không ghi/sửa truyện.

Kết quả thực chạy 03/12/2026:

- Build thành công; còn cảnh báo bundle lớn hơn 500 kB của Vite.
- Oxlint các file JS/JSX sửa: không cảnh báo/lỗi. `git diff --check` các file tracked liên quan: qua.
- Playwright config riêng: **4 passed (30.9s)**. Ba test kiểm soát response cho UI, một test đăng nhập CM thật và GET dữ liệu thật. Không có request `/api/admin/*`.
- Lần đọc live cuối: 3 truyện khớp chủ sở hữu, 2 Active. Đây là snapshot thời điểm kiểm thử, không hardcode trong FE. Lần đọc trước có 2 truyện/1 Active; dữ liệu server đã thay đổi giữa hai lần chạy, agent không ghi truyện.
- Kiểm tra ảnh desktop 1366px và mobile 390px, không tràn ngang trang; bảng cuộn ngang trong vùng riêng. Ảnh thật: `artifacts/content-statistics-live-desktop.png`, `content-statistics-live-mobile.png`, `content-statistics-overview-mobile.png`.
- Chưa thể kiểm thử số liệu đọc thật, trend, top, custom date hoặc quyền của endpoint đề xuất vì BE chưa cung cấp endpoint đó. Đổi 7/30 chỉ kiểm chứng URL/ngày và thông báo chưa áp dụng, không tuyên bố đã lọc số liệu server.

File thay đổi cho tác vụ này: `ContentStatisticsPage.jsx`, `ContentOverviewPage.jsx`, phần getStatistics trong `contentService.js`, `components/ContentPerformance.jsx`, `utils/performanceMetrics.js`, `content-statistics.css`, tài liệu này và liên kết trong `CONTRACTS.md`, `tests/content-statistics.spec.js`, `tests/support/apiModes.js`, `playwright.content-statistics.config.js`; thêm snapshot Swagger và ảnh kiểm thử. Giữ nguyên các thay đổi có sẵn khác trong working tree.
