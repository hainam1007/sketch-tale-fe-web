# SketchTale — audit hiệu năng FE, 04/12/2026

Đã sửa các nhóm có bằng chứng: tải JS ban đầu, chia sẻ catalogue, cache reader, công việc lặp trong editor, giải nén ZIP, vòng đời audio và hủy request khi đổi trang. Không sửa Backend/migration, không deploy, không commit. Những thay đổi UI/UX và nghiệp vụ có sẵn được giữ lại.

## Điều kiện và giới hạn số đo

- Baseline là source chưa tối ưu trong `artifacts/performance-audit/source-before.zip`, không phải HEAD. `preexisting.patch` và `status-before.txt` ghi nhận phần chưa commit ban đầu.
- Chrome headless, viewport 1366×768, CPU throttle 4×, cùng tài khoản và luồng. Live API được dùng trong `scripts/performance-audit.mjs`; không thay dữ liệu ứng dụng bằng mock để báo hiệu năng.
- So sánh Content Manager production: `audited-before-production.json` / `audited-after-production.json`. Development: `stable-before-development.json` / `stable-after-development.json`. Parent/Admin: `final-before-production.json` / `final-after-production.json`. Các file nằm trong `artifacts/performance-audit/`.
- `actionMs` là thời gian automation hoàn thành thao tác/điều kiện chờ, **không phải INP** và không luôn là thời điểm toàn bộ dữ liệu đã hiển thị. `elapsedMs` có thời gian chờ network yên; không dùng nó làm thời gian phản hồi UI. JS time lấy từ CDP ScriptDuration. Long task lấy từ PerformanceObserver. Commit là commit của React root, không phải tổng số render component. Tên component production bị minify.
- Các cặp trên là mẫu quan sát, chưa phải phân phối p50/p95. Không quy mọi biến động latency live API cho sửa FE. Request ngoài `/api/` xuất hiện trong trace không được tính là endpoint nghiệp vụ SketchTale.
- ZIP/Intl là benchmark tổng hợp, ghi rõ riêng bên dưới; regression dùng API intercept để kiểm tra contract và cache, không dùng latency intercept làm latency backend thật.
- CDP CPU throttle áp dụng cho main thread; không dùng thời gian hoàn thành worker để kết luận tốc độ CPU tăng tương ứng. Timer gap được dùng để đánh giá UI bị chặn.
- Source hiện có 207 file. Đã quét query, invalidation, polling, serialization, media, router/import và đọc sâu các điểm nóng. Chưa có runtime profile cho mọi tổ hợp trang/quyền/dữ liệu. Không tuyên bố hoàn thành 100% độ phủ hiệu năng.
- Web hiện định nghĩa Parent, Child, Content Manager, Admin tại `src/lib/permissions/roles.js:1`; không có role Story Manager riêng. Editor/quản lý truyện được review trong module content.

## A. Mười điểm đáng chú ý

Thứ tự ưu tiên theo tác động và độ chắc của bằng chứng, không phải bảng xếp hạng latency tuyệt đối. `src/` được lược khỏi đường dẫn trong bảng.

| # | Màn hình/thao tác và bằng chứng file:line | Trước | Sửa / quyết định | Sau |
|---|---|---|---|---|
| 1 | Startup real API; `lib/api/mockAdapter.js:1`, `lib/api/httpClient.js:1` | Initial JS graph 572,407 B, gzip 168,672 B; mock server bị kéo vào dependency graph | Dynamic import mock server khi thực sự dùng mock | 483,765 B, gzip 145,528 B; giảm 15.5% raw. `initial-bundle.json` |
| 2 | Dashboard Content Manager; `features/content/hooks/contentCatalogQueries.js:7`, `services/contentService.js:903` | 4 GET all-stories; JS 1,109 ms; 8 commits; 11 long tasks | Một raw snapshot, các observer select theo mục đích; staleTime 30s; giữ prefix invalidation | 1 GET; JS 783 ms; 5 commits; 8 long tasks. action 5,164→5,084 ms: latency tổng không giảm nhiều |
| 3 | Dashboard → danh sách → lọc; cùng hook trên | Mỗi bước 1 GET; list action 255 ms; filter 47 ms | Cache cùng catalogue, filter/sort phía FE trên snapshot | 0 GET mỗi bước; list 198 ms; filter 44 ms. Hết staleTime hoặc mutation vẫn refetch |
| 4 | Parent reader → preview → reader; `lib/api/queryKeys.js:2`, `features/parent/pages/ParentStoryReaderPage.jsx:45`, `ParentLibraryPage.jsx:418` | Preview tải lại graph: 5 GET trong dữ liệu thử | Dùng chung key có user/story/mode, staleTime 60s | Preview 0 GET graph. Vocabulary/quizzes là query riêng, không xóa để giảm số gọi |
| 5 | Editor playback 2.5s; `features/content/pages/StoryPagesPage.jsx:468`, `:534`, `components/StoryPageRenderer.jsx:339` | JS 1,550 ms; 82 root commits; stringify 1,640 lần/48.3 ms; 0 long task | Memo dirty/animation/thumbnail/asset lookup; UI playhead tối đa 30Hz, audio giữ đồng hồ thực | JS 1,279 ms; 74 commits; stringify 1,480 lần/38.6 ms; 1 long task. Không tuyên bố giảm mọi chỉ số |
| 6 | Nhập ZIP; `features/content/services/storyPackageArchive.js:2`, `workers/storyPackage.worker.js:3` | Giải nén đồng bộ chặn main thread; benchmark 32MiB chạy riêng cuối đợt có median timer gap 735.4 ms | Giải nén trong Worker; transfer buffer; giữ guard 150MiB; terminate sau kết quả/lỗi | Median timer gap 45.4 ms; giữ nguyên bytes. `microbench.json` / `resumed-microbench-log.txt`; không phải số đo upload mạng |
| 7 | Định dạng bảng Admin; `features/admin/pages/AdminOverviewPage.jsx:24` | 500 lần tạo Intl formatter: 197.9 ms ở benchmark cuối | Dùng lại formatter cho fmt() | 3.2 ms; không suy rộng thành mức giảm toàn dashboard. Một số formatter khác còn nằm trong render |
| 8 | Rời tạo truyện khi themes đang pending; `features/content/pages/StoryEditorPage.jsx:58`, `StoryMetadataPage.jsx:19`, `features/parent/pages/ChildDetailPage.jsx:14` | Controlled regression: còn 1 fetch chưa abort sau đổi route; `cancellation-before.txt` | Truyền query AbortSignal tới service; chỉ hủy query khi không còn observer | 0 pending không-abort; regression pass. Cùng sửa signal cho story GET và child detail; không hủy mutation đang xác nhận lưu |
| 9 | Parent mở story; `features/parent/services/parentCatalogService.js:115`, `:132` | Roles chờ pages hoàn thành dù không phụ thuộc pages | Sau khi xác minh published story, roles chạy cùng nhánh pages→slots | Test giữ pages pending vẫn thấy roles bắt đầu. Không giảm số GET; chưa có số latency độc lập đáng tin cho riêng thay đổi này |
| 10 | Mở editor và media; `features/content/services/contentService.js:606`, `utils/storyAudio.js:1`, `components/StoryPageRenderer.jsx:117` | Editor 8 GET, action 2,826 ms, JS 687 ms; audio preload auto | Giữ graph/read-back cần thiết; audio metadata và giải phóng src; ảnh thumbnail lazy/async | Editor vẫn 8 GET, action 2,973 ms, JS 556 ms: **chưa cải thiện thời gian mở**. Audio disposal được regression xác nhận; chưa định lượng byte media tiết kiệm |

## B. Request trùng/dư và những request giữ lại

| Endpoint / nơi gọi | Trước → sau | Lý do |
|---|---|---|
| GET `/story-template/all-stories`, dashboard CM production | 4→1 | List recent, draft và statistics dùng cùng raw catalogue |
| Cùng endpoint, dashboard development StrictMode | 8→2 | Có lần mount bị hủy rồi mount lại; không diễn giải 8→2 là số request production. Production vẫn có trùng thật 4→1 |
| Cùng endpoint, mở story list rồi đổi filter trong cache window | 1+1→0+0 | Filter là local select, endpoint trả toàn bộ catalogue |
| GET `/education-themes`, CM dashboard | Prod 1→1; dev 2→2 | Cache riêng; không gộp với catalogue khác contract |
| GET `/education-themes`, rời form tạo mới | 1 fetch còn chạy→0 còn chạy | Cancellation; không có nghĩa số request đã bắt đầu bằng 0 |
| GET story detail + themes + published pages + roles + slots, Parent legacy preview sau reader | 5→0 graph GET trong sample | Cache graph được chia sẻ giữa hai màn; refresh/invalidation vẫn có thể tải lại |
| GET story quizzes + page vocabularies | Giữ nguyên khi cần tải | Nội dung tương tác reader, không có trong graph preview |
| GET editor graph + lightweight assets | Prod 8→8, dev 14→14 trong sample | Story/pages/roles/quizzes/slots/vocabulary/catalogue/gallery có vai trò khác nhau; development có cancellation/remount |
| PUT/POST + GET read-back khi lưu | Giữ | Xác minh dữ liệu thực, khóa save tiếp theo khi chưa xác minh; tránh retry mutation đã được server nhận |
| GET `/admin/dashboard/*` | 8 section request, mỗi section 1/lần tải | Endpoint khác nhau và chạy song song; `/content-reports` riêng. Chưa có bằng chứng đây là duplicate |
| GET `/child-daily-usage-logs/child-profiles/{id}/today` | Giữ polling 30s khi liveUsage | Dữ liệu usage thay đổi; không xóa polling chỉ để làm trace đẹp |

Query key object không tự gây trùng chỉ vì object được tạo lại; đã xem nội dung key và count thực tế. Default QueryClient: staleTime 30s, retry 0, refetchOnWindowFocus false. Auth kiểm tra hạn token mỗi 60s; không phải cứ mỗi tick là gọi refresh API. AdminMonitoring chỉ polling 15s khi processing/cancelling, không chạy nền.

## C. File sửa và tác động

- `src/lib/api/mockAdapter.js`, `httpClient.js`, `featureApi.js`, `src/features/auth/authService.js`, `AuthProvider.jsx`, `src/features/content/services/contentService.js`, `assetService.js`: tách tải mock; contract và auth vẫn giữ.
- `src/features/content/hooks/contentCatalogQueries.js`, `pages/ContentOverviewPage.jsx`, `ContentStoriesPage.jsx`, `ContentStatisticsPage.jsx`, `services/contentService.js`: chia sẻ catalogue và memo select/filter; mutation invalidation theo user vẫn hoạt động. structuralSharing false cho raw catalogue để local overlays được tính lại sau invalidate dù server rows giống nhau.
- `src/features/content/pages/StoryPagesPage.jsx`, `components/StoryPageRenderer.jsx`: giảm công việc khi playback; không bỏ dữ liệu nháp, undo, recovery, xác nhận save.
- `src/features/content/components/StoryPackageImport.jsx`, `services/storyPackageArchive.js`, `workers/storyPackage.worker.js`: ZIP chạy worker; dữ liệu entry được sao chép trước transfer để tránh trùng ArrayBuffer ở stored ZIP.
- `src/features/content/utils/storyAudio.js`: preload metadata; pause, bỏ src và callback khi dispose.
- `src/features/parent/pages/ParentLibraryPage.jsx`, `ParentStoryReaderPage.jsx`, `services/parentCatalogService.js`, `src/lib/api/queryKeys.js`: cache chung preview/reader, roles không đợi pages, ảnh lazy/async.
- `src/features/admin/pages/AdminOverviewPage.jsx`: formatter dùng lại.
- `src/features/content/pages/StoryEditorPage.jsx`, `StoryMetadataPage.jsx`, `src/features/parent/pages/ChildDetailPage.jsx`: truyền signal để hủy query khi rời màn.
- `scripts/performance-audit.mjs`, `scripts/performance-microbench.mjs`, `playwright.performance.config.js`, `tests/performance-regressions.spec.js`: công cụ đo và regression. Các fixture test không thay dữ liệu thật của ứng dụng.

Danh sách trên mô tả phần audit, không nhận toàn bộ git diff là thay đổi của audit. Một số file chứa cả thay đổi người dùng từ trước/sau lúc tạm dừng.

## D. Điểm còn chậm và ranh giới kết luận

1. Một mẫu Admin login có `/api/auth/login` responseEnd khoảng 40,366 ms (`final-before-production.json`). Đây là thời gian request quan sát từ browser, không đủ để phân biệt xử lý Backend, proxy hay đường truyền. Không quy giảm ở lượt sau cho FE và không sửa Backend.
2. Kho asset đầy đủ phải đọc all-stories rồi pages/roles của từng story: `src/features/content/services/assetService.js:43`. Tổng khoảng 2+2N GET gồm gallery với N stories; concurrency tối đa 4 mỗi batch. Đây là cách FE dựng thư viện theo contract hiện tại, chưa có trace live trên kho lớn để quy lỗi cho Backend. Không bỏ asset khỏi kết quả để giảm request. Editor picker dùng lightweight path để tránh nhánh này.
3. Editor còn graph fan-out theo số trang: `contentService.js:606`, `:634`. Một story 1 trang không đại diện story 50 trang. CompositionJson giới hạn 1MiB được kiểm tra ở `storyComposition.js:72`; chưa có profiling dữ liệu gần ngưỡng trên máy người dùng.
4. CSS workspace baseline khoảng 217.80kB raw/33.85kB gzip tải chung. Chưa tách CSS trong đợt này vì liên quan cascade và UI/UX đang thay đổi. Route pages đã lazy load; không thêm chunk tùy tiện để chỉ giảm một file.
5. Ảnh lớn và cache headers phụ thuộc URL/media host. Đã dùng lazy/async ở cover/thumbnail nhưng chưa có kết quả cold/warm cache và kích thước ảnh đủ để kết luận lỗi CDN/cache. Không sửa URL hay nén ảnh làm thay đổi nội dung chưa có kiểm chứng.
6. Upload ảnh/audio vẫn giữ validation, trạng thái lỗi và bước gắn URL vào truyện. Chưa benchmark upload live có ghi dữ liệu; kiểm chứng contract bằng regression và source. Không tuyên bố cải thiện tốc độ upload mạng.

## E. Kiểm chứng, rủi ro và tự test

Kết quả lượt tiếp tục: production build pass (`resumed-build.txt`); lint exit 0 còn warning (`resumed-lint.txt`); performance regression **7/7 pass** (`resumed-regressions.txt`). Bộ 6 regression cũ cũng đã pass trước khi thêm cancellation.

Ba regression UI đã chạy lại trên **production build: 3/3 pass** (`production-regressions.txt`): cancellation, catalogue/error/retry/navigation/filter, cache preview-reader. Các test import trực tiếp module `/src/` chỉ chạy dev; không giả thành test production.

Bộ save/logout đã chạy lại sau các sửa cuối: **6/6 pass** (`resumed-save-logout.txt`), gồm logout với response 200/500/401 đến trễ, text-only PUT giữ composition qua refresh, failed read-back không replay mutation, edit khi save pending vẫn còn dirty và khôi phục sau reload. Build cuối đã trả về cấu hình môi trường thông thường sau khi chạy production test với API intercept.

Live production mới (`resumed-production.json`) xác nhận dashboard CM 1 catalogue GET, list/filter 0; Parent preview và quay reader 0 graph GET. Editor lượt này chọn truyện **4 trang**, 14 GET không trùng, action 4,694 ms, JS 991 ms; không so trực tiếp với truyện 1 trang baseline. Admin còn 21 long tasks trong cửa sổ login-dashboard; đây vẫn là điểm cần profile sâu hơn. Script hiện hỗ trợ `PERF_STORY_ID` để cố định truyện cho lần so sánh tiếp theo.

Kết quả bộ hiện có ở đợt trước:

- API integration/auth/Parent/Admin: 67 pass, 6 fail. Cả 6 fail tái hiện ở baseline (`api-tests.txt`, `baseline-failures.txt`): 4 selector/expectation Admin và 2 flow publish/vocabulary. Không coi những test này đã được sửa.
- Editor: 1 pass, 3 fail; cả 3 fail tái hiện baseline (`editor-tests.txt`, `baseline-editor-failures.txt`), gồm revision recovery, subtitle legacy và selector upload.
- Statistics: 3 pass, 1 skip; animation unit: 3 pass. Các kết quả này thuộc lượt trước, không giả thành lần chạy mới.
- Kiểm tra save/logout cuối đợt trước: 6 pass, 2 fail đã biết (`flow-regressions-final.txt`). Test giữ edit khi save pending, text-only PUT giữ composition/refresh, failed read-back không replay mutation đều pass.

Rủi ro: cache catalogue 30s/reader 60s có cửa sổ dữ liệu cũ khi người khác sửa; mutation trong phiên vẫn invalidate. Preview editor hiện tối đa 30Hz (audio chạy theo đồng hồ thực); cần xem trên máy màn hình tần số cao. Worker cần browser hỗ trợ module Worker và CSP cho asset cùng origin. Các lỗi test baseline chưa được sửa, nên không khẳng định toàn web không lỗi.

Tự test thủ công:

1. Đăng nhập từng role; bật Preserve log, tắt cache để đo cold, sau đó bật cache đo warm. Mở dashboard → danh sách → lọc; trong 30s không thêm catalogue GET. Đợi stale rồi quay lại phải cập nhật.
2. Sửa một truyện, lưu và quay dashboard/list/statistics: số liệu mới phải hiện. Logout rồi đăng nhập tài khoản khác: không thấy dữ liệu cache tài khoản cũ.
3. Trong editor sửa text/ảnh/audio/animation; lưu và tiếp tục gõ khi request đang pending. Refresh, đối chiếu dữ liệu server và recovery; không mất edit gõ trong lúc lưu.
4. Chặn GET read-back sau PUT thành công: UI phải báo chưa xác minh; retry xác minh không được lặp POST/PUT đã nhận. Thử lỗi 403/500, offline và retry.
5. Mở form tạo truyện với network chậm rồi rời trang: themes fetch phải canceled khi observer cuối rời màn. Mở lại vẫn tải được và lỗi thật vẫn có nút retry.
6. Parent preview → reader → trang kế; kiểm tra âm thanh/phụ đề, câu hỏi và từ vựng. Thoát reader không còn audio phát. Refresh phải kiểm tra trạng thái story như trước.
7. Nhập ZIP compressed/stored, nhiều file, ZIP lỗi, quá giới hạn; đối chiếu nội dung file và thứ tự trang. Upload ảnh/audio lỗi không được báo thành công hoặc xóa draft.
8. Kiểm tra mobile, kéo-thả, undo/redo, play/pause/seek và lưu story nhiều trang. Đây là phần còn cần dữ liệu/thiết bị đại diện để đo p95; đừng suy từ story nhỏ thành kết quả toàn hệ thống.

Chạy lại: `npm run build`, `npm run lint`, `npx playwright test --config playwright.performance.config.js`, `node scripts/performance-audit.mjs <label> production`, cùng script với `development`. Live audit chỉ đọc nội dung sau đăng nhập; tài khoản đọc từ file local, không ghi credential vào báo cáo.

Production UI regression trên PowerShell: đặt `$env:PERF_BUILD='1'`, chạy `npx playwright test --config playwright.performance.config.js --grep 'leaving story creation|catalogue observers|preview and reader'`, rồi xóa biến `PERF_BUILD` và build lại với môi trường thông thường. Không chạy toàn bộ bộ này dưới preview vì các test service dùng import `/src/` của Vite dev server.


## Cập nhật 09/12/2026 — kho tài sản và audit

- Asset picker lightweight bỏ GET all-stories (ảnh bìa kết quả này vốn bị picker bỏ qua); vẫn ghép ảnh/trang/role của truyện đang mở từ editor cache.
- Trang kho tài sản mặc định dùng cùng query key picker theo user, staleTime 60 giây. Gallery upload + local metadata tải trước. Nút “Xem thêm hình ảnh đang dùng trong truyện” mới thực hiện quét toàn bộ truyện/trang/role. Không xóa chức năng tìm tài sản cũ; số request quét vẫn tăng theo số truyện khi người dùng yêu cầu.
- Audit search bỏ entity-id request khi từ khóa không phải UUID; giới hạn 4 user-id request đồng thời, tiếp tục lấy đầy đủ user khớp, dừng hàng đợi khi abort. Giữ lỗi khi mọi nguồn truy vấn thật thất bại.
- Public sample stories/FAQ vẫn là nội dung tĩnh. Đã bỏ delay giả 180ms; chỉ giữ delay cho DEV ?mock=slow.
- GET Swagger runtime ngày 09/12/2026: có dashboard reading/stories và user-story-character-mappings; không có /api/upload/content-manager-audio. Không thử POST upload. BE cần deploy upload audio độc lập; audio trang hiện dùng PUT page riêng.
- Editor có local overlay và chặn publish khi hasLocalOnlyChanges; chưa kiểm tra đồng bộ trên thiết bị khác. Không đánh đồng metadata local với toàn bộ dữ liệu truyện là mock.
- Còn phụ thuộc BE: báo cáo từng truyện theo CM/ngày; endpoint tài sản phân trang; lỗi character mapping đã ghi trong CONTENT_MANAGER.md. Chưa triển khai gán nhân vật trên web (luồng hiện tại thuộc Mobile).
