# SketchTale — Bàn giao triển khai truyện rẽ nhánh cho web

**S121, S128, S129** · Giữ trang đang chọn trong vùng nhìn khi đổi sơ đồ và danh sách. Bảng cấu hình ở vùng chứa 660–980 px nằm cạnh sơ đồ. Đã thêm kiểm thử 30, 50 và 100 trang vào cấu hình branch-map.

## Cập nhật 30/12/2026 · Sơ đồ tương tác

Panel hẹp và hộp thoại xem riêng trước đây buộc tác giả nhớ số trang, trong khi timeline chiếm chỗ. Tại /content/stories/:storyId/pages, hai nút mở chung StoryBranches. BranchCanvas hiển thị thẻ, đường nối và danh sách. BranchForms xử lý tìm đích, kỹ năng và tệp. branchMap.js dùng inspectGraph và readerGraph. Các mục ngoài Dựng truyện và lỗi xuất bản vẫn dùng StoryGraph để đọc bản trên máy chủ.

Kiểm tra bằng `npm run test -- --config playwright.branch-map.config.js` và `node --test tests/branch-map.test.mjs tests/story-graph.test.mjs tests/story-branches.test.mjs tests/reader-branches.test.mjs`. Fixture chặn API và mạng ngoài. Ảnh trong artifacts/branch-map-*.png. Kiểm tra phân quyền chủ truyện nêu ở S2 và S3 vẫn cần BE xác nhận. Xem BE-10 và BE-26.

Ngày 23/12/2026 · FE `SEP490sketchtale` nhánh `Web` · BE `SEP490Backend/sketch-tale-backend` nhánh `main` tại `d95cf4b`. Đã đối chiếu source local. Chưa xác minh bản deploy hay dữ liệu DB. Các ô dưới đây là công việc dự kiến.

## Bắt đầu một chat mới

Mở workspace `D:\SEP490`. Tag tài liệu này và đính kèm `C:\Users\pc\Downloads\FE_Guide_ContentManager_Flow.md`. Nếu chỉ mở thư mục web, cần cấp quyền đọc thư mục BE hoặc đính kèm các file BE của phiên tương ứng. Dán prompt sau và thay mã phiên khi chuyển việc.

**S1–S6 đã hoàn thành trên fixture FE.** Đọc bàn giao S6 và [backlog nghiệm thu](../BACKLOG.md).

### Tài liệu đọc theo nhu cầu

- Nghiệp vụ và cấu trúc FE — [Tổng quan](../PROJECT_SUMMARY.md), [Content Manager](../roles/CONTENT_MANAGER.md), [Hợp đồng API](../api/CONTRACTS.md). Một số mục còn mô tả API cũ. Khi lệch, ghi rõ khác biệt giữa source, guide và runtime.
- S1–S3 — [Composition V1](../api/COMPOSITION_V1.md), [Lưu truyện](../roles/CONTENT_MANAGER_SAVE_PERF.md), [UI trình soạn](../specs/STORY_EDITOR_UI_UX.md).
- S4 — [Web Reader](WEB_READER.md), [Parent](../roles/PARENT.md). Chỉ cần Report 7 khi đối chiếu nghiệp vụ còn tranh luận, ví dụ thời điểm hiện quiz.
- Quy ước đường dẫn dưới đây tính từ `src/features/` đối với FE. BE đọc trong `sketch_tale.API/Controllers`, `sketch_tale.Application/DTOs/StoryManagementDtos.cs`, `Services` và `Helpers` của Application. Các route bên dưới đã gồm `/api`, kiểm tra base URL trước khi nối.

## Phạm vi và rủi ro

- CM chỉ sửa truyện mình tạo, tự xuất bản theo quy tắc BE. Giữ bước Parent duyệt tranh của bé. Không thêm bước Admin duyệt truyện, không thay dashboard, mobile hoặc thiết kế audio nhiều track.
- Kiểm tra diff trước khi làm, đặc biệt `content/services/contentService.js`, `src/lib/api/backendRoutes.js`, mock và test đang có chỉnh sửa local. Không reset hay ghi đè nguyên file.
- **Cần BE xác nhận trước kiểm thử dữ liệu cũ.** Migration `20261214070746_updateDBForCustomStory.cs` thêm `StoryQuizTemplates.StoryPageTemplateId` bắt buộc, mặc định Guid.Empty rồi tạo khóa ngoại. Nếu có quiz cũ chưa được gán trang hợp lệ, bước thêm khóa ngoại có thể lỗi. Cờ đầu và kết mặc định false. Chưa thấy bước nối các trang cũ trong migration này. Hỏi BE đã chuyển dữ liệu trên môi trường đích thế nào và phiên bản nào đã deploy. FE không tự gán quiz vào trang đầu/cuối, không tự ghi lại truyện khi mở.
- Có thể triển khai S1–S5 bằng dữ liệu kiểm thử cục bộ. Chỉ kiểm thử ghi thật khi được phép trên staging riêng. Không gửi bản thảo thật sang TTS khi kiểm thử.

## S1 · P0 · Sửa contract và bảo toàn dữ liệu

**Đã kiểm tra FE cục bộ ngày 23/12/2026.** 49 test tích hợp, 3 test editor, 12 test Node đều đạt. Lint 0 lỗi, 30 cảnh báo. Build đạt. Chưa kiểm thử ghi thật hay xác nhận migration. Xem [file đã sửa, lỗi BE, test thủ công và prompt S2](CM_BRANCHING_S1.md).

Đọc `content/services/{contentService,storyComposition,pageReadback,vocabularyContract}.js`, `content/hooks/useStoryEditor.js`, `StoryQuizTemplateController.cs` và DTO. Tìm cả caller nhập gói demo, tạo nhanh và sửa quiz.

- [x] Viết test tái hiện lỗi trước. Thay POST cũ ở `contentService.addQuiz` bằng `POST /api/story-pages/{pageId}/quizz` multipart. Bắt buộc trang đã lưu thuộc truyện hiện tại. Gửi questionText, options, correctOptionIndex, ảnh và audio theo DTO. Ít nhất 2 đáp án, chỉ số đúng trong mảng. Giữ `GET /api/story-template/{storyId}/all-quizzes` cho CM để đọc cả Draft. PUT `/api/story-quiz/{id}/with-image` và DELETE `/api/story-quiz/{id}`.
- [x] Quiz và slot lấy `storyPageTemplateId` làm nguồn chính. Đọc liên kết cũ trong composition khi thiếu ID và có bằng chứng hợp lệ. Giữ feedback và dữ liệu timeline. Nếu PUT không cho đổi trang, khóa thao tác chuyển quiz đã lưu và giải thích. Không tự xóa rồi tạo lại.
- [x] PUT Story, Role, Slot, Quiz giữ status hiện tại, kể cả 0. Đối chiếu đổi trạng thái với API publish/unpublish. Rà soát wordVi thuộc rawText và audioUrl khi sửa từ vựng. Kiểm tra vai trùng trên một trang.
- [x] Đọc và giữ `isStartPage`, `isEndingPage`, `choicePromptText`, `choicePromptAudioUrl`, `outgoingChoices` qua load, autosave, undo, refresh và reorder. Không gửi giá trị mặc định ghi đè trường chưa tải. Kiểm tra lưu một phần thành công rồi GET lỗi không tạo bản sao.

**Đạt khi** tạo quiz ở trang 2, tải lại và đổi thứ tự trang vẫn đúng trang, giữ ảnh, feedback và status. Test bao gồm ID thiếu, ID mâu thuẫn, lỗi mạng và lưu vị trí nhân vật. Không phát sinh một GET quiz cho mỗi trang.

## S2 · P0 · Soạn trang và lựa chọn

- [x] Đo trước và sau theo [CONTENT_MANAGER_SAVE_PERF.md](../roles/CONTENT_MANAGER_SAVE_PERF.md). Dùng cùng fixture ba trang, cache editor hợp lệ, chỉ sửa phụ đề. Kiểm tra GET trang → PUT trang → GET xác nhận, không tải lại toàn truyện hay gọi graph khi gõ. Ghi riêng số request CRUD lựa chọn và trường hợp thiếu cache.
- [x] Giữ hàng đợi lưu S1. Xác nhận slot trước khi ghi rotation/layer vào CompositionJson. Thử sửa tiếp lúc đang lưu và chuyển trang khi phản hồi chậm. Không để phản hồi cũ xóa bản nháp mới. So sánh Network và `window.__sketchTaleSaveMetrics` trong dev, tách ca văn bản với ảnh/audio. Mốc 234,6 ms chỉ là phép đo mô phỏng ngày 02/12.

Đọc `content/pages/StoryPagesPage.jsx`, `content/components/StoryEditorParts.jsx`, hook editor, `StoryPageTemplateService.cs`, `StoryPageChoiceTemplateController.cs` và service tương ứng.

- [x] Thêm panel “Rẽ nhánh” bên cạnh công cụ soạn hiện có. Thumbnail gắn nhãn Bắt đầu/Kết thúc và số lựa chọn. Tách phần câu dẫn và các thẻ lựa chọn. Mỗi thẻ hiển thị tên, trang đích có thumbnail, thứ tự, điều kiện bay/bơi và tùy chọn ảnh/âm thanh. Dùng được bằng bàn phím và ở màn hình hẹp.
- [x] Tạo trang trước để lấy ID. Trang đầu tiên BE tự đặt bắt đầu. Khi đổi điểm đầu, kiểm tra ràng buộc trùng, bỏ cờ cũ rồi đặt cờ mới nếu cần, đọc lại và hướng dẫn khôi phục khi bước hai lỗi. Trang kết không có câu dẫn, audio câu dẫn hay nhánh ra. Xác nhận trước khi mất dữ liệu.
- [x] Dùng outgoingChoices đã tải. Khi cần đọc riêng dùng GET `/api/story-pages/{pageId}/choices`. POST `/api/story-pages/{pageId}/choice`, PUT/DELETE `/api/story-choices/{id}`. POST/PUT dùng FormData theo guide, giữ cả false. Không nhầm choicePromptAudioFile của trang với audioFile của lựa chọn.
- [x] Tối đa 3 lựa chọn, không trùng đích/thứ tự, không trỏ chính mình hoặc sang truyện khác. Draft được phép đang soạn dở. Active khóa sửa lựa chọn, yêu cầu CM chủ động gỡ xuất bản. Xóa lựa chọn là xóa cứng. Trước xóa trang hiển thị cả liên kết vào/ra và yêu cầu đổi trang đầu nếu cần. Gỡ slot trước khi xóa vai.
- [x] Với truyện tuyến tính chưa có nhánh, đề xuất “Nối theo thứ tự trang”. Xem trước thay đổi, chỉ áp dụng sau xác nhận cho bản nháp. Không ghi đè nhánh đã có. Nếu dừng giữa chừng, tải lại và chỉ tạo phần còn thiếu. Reorder sau đó chỉ thay thứ tự biên tập.

**Đạt khi** soạn được truyện tuyến tính và truyện có hai kết thúc, tải lại giữ đúng liên kết. Thử lỗi giữa hai lần ghi, bấm đúp và chuyển trang khi đang lưu.

### Bàn giao S2 · 23/12/2026

Kiểm thử cục bộ đạt 13 ca Playwright đã chọn qua hai lượt và 3 ca Node. Build và lint thành công, còn cảnh báo lint. Chạy lại bằng `npm run test:api -- content-integration -g "S2 |S1 autosave|slot geometry|story queue|accepted PUT|demo import keeps" --timeout=65000` và `node --test tests/story-branches.test.mjs`. Xem [phép đo lưu trang](../roles/CONTENT_MANAGER_SAVE_PERF.md).

- Panel trong `StoryPagesPage.jsx` dùng `components/StoryBranches.jsx`, `services/storyBranches.js`, hàng đợi `contentService.js` và React Query hiện có. Đọc lại lựa chọn sau mỗi lần ghi. Chỉ cho sửa trong chế độ API real có DTO rẽ nhánh. Khi chưa xác định kết quả ghi, tải lại trước khi tiếp tục. Khi đổi điểm đầu bị từ chối ở bước hai, FE thử khôi phục cờ cũ. Hai PUT này không có giao dịch chung.
- Kiểm tra thủ công trên fixture hoặc staging được phép. Tạo ba trang, từ trang 1 thêm hai lựa chọn tới trang 2 và 3. Đặt hai trang đích làm kết thúc, tải lại và đổi thứ tự trang. Kiểm tra đích theo ID. Với bản nháp khác, thử nối tuyến tính, hủy xác nhận, tạo lỗi giữa chừng rồi mở lại. Kiểm tra truyện đã xuất bản bị khóa sửa nhánh.
- **BE cần xác nhận** quyền chủ truyện ở `StoryPageChoiceTemplateService.CreateChoiceAsync/UpdateChoiceAsync/DeleteChoiceAsync`. Service có kiểm tra Active nhưng chưa thấy kiểm tra CreateBy. `GetChoicesByPage` và `GetChoiceById` chưa có Authorize tại controller, cần kiểm tra policy chung và phạm vi đọc Draft. Kiểm tra trùng trong service chưa đảm bảo chống hai phiên ghi đồng thời, chưa thấy unique theo cặp nguồn–đích hoặc nguồn–thứ tự trong AppDbContext.
- **Cần thử trên staging** việc xóa câu dẫn bằng chuỗi rỗng. Nếu multipart bind thành null, `StoryPageTemplateService.UpdatePageAsync` sẽ giữ câu cũ. FE kiểm tra GET sau PUT và dừng khi sai lệch. Đề xuất cờ xóa tường minh nếu BE xác nhận vấn đề. Chưa có cờ xóa riêng audio câu dẫn khi vẫn giữ trang thường.

### Prompt S3

> Triển khai riêng S3 trong docs/plans/CM_BRANCHING.md. Đọc bàn giao S1, S2, docs/api/CONTRACTS.md, docs/roles/CONTENT_MANAGER_SAVE_PERF.md và guide. Kiểm tra git diff, giữ thay đổi hiện có. Đối chiếu source BE chỉ đọc, làm sơ đồ theo ID, điều hướng sửa lỗi và kiểm tra graph mới trước khi xuất bản ở tất cả điểm gọi. Giữ panel S2 và hàng đợi lưu, không gọi graph khi gõ. Chỉ sửa web, test và docs FE. Không sửa BE, chạy migration, deploy hoặc ghi lên API thật. Kiểm thử fixture, lint, build, cập nhật checklist, báo vấn đề BE và bàn giao S4.

## S3 · P0 · Sơ đồ và xuất bản

- [x] Đọc `StoryGraphValidator.cs`, `StoryPageChoiceTemplateService.GetStoryGraphAsync` và `StoryTemplateService.PublishStoryAsync`. Dùng GET `/api/storypage-template/{storyId}/graph` cho CM. Vẽ các trang và mũi tên theo ID, hỗ trợ nhánh hội tụ và vòng lặp. Có danh sách thay thế trên màn hình hẹp. Chọn nút để mở trang.
- [x] Hiển thị validationWarnings và dẫn tới trang lỗi khi xác định được. Kiểm tra đúng một điểm đầu, ít nhất một kết, từng trang có rawText hoặc backgroundUrl. Mỗi trang chưa kết có 1–3 nhánh với ít nhất một nhánh không điều kiện. Mọi trang đến được từ điểm đầu và có đường tới kết. Không chặn mọi chu trình nếu có lối thoát hợp lệ.
- [x] Đợi lưu xong, kiểm tra bìa và trang, lấy graph mới trước publish. Chặn khi graph lỗi, chưa tải được hoặc isGraphValid khác true. Cho thử lại. Giữ kiểm tra phía server và hiển thị lỗi publish nếu dữ liệu vừa đổi. Không tự unpublish. Làm mới cache sau thao tác thành công.

**Đạt khi** truyện hợp lệ gửi đúng một yêu cầu publish trong test. Thiếu bìa, trang mồ côi, vòng kín, chỉ có nhánh điều kiện, lỗi GET hoặc lưu chưa xong đều không gửi publish.

### Bàn giao S3 · 23/12/2026

- `components/StoryGraph.jsx`, `components/storyGraph.css`, `services/storyGraph.js` trong content. Mở Sơ đồ từ Dựng truyện hoặc các mục khác của editor. Bấm vào trang để sửa nhánh. Dưới hoặc bằng 720 px ưu tiên danh sách. Sơ đồ thủ công đọc bản đã lưu. Khi xuất bản, đợi lưu và xác nhận rồi kiểm tra lại bằng GET mới trong `contentService.publishStory`. Không dùng kết quả đã xem làm điều kiện gửi POST. Nút Thử lại chỉ gọi GET.
- Đã chạy 19 ca Playwright chọn lọc và 7 ca Node trên máy. Chạy lại bằng `npm run test:api -- content-integration -g "S3 |publish|cascade|Active|confirmation|S2 subtitle" --timeout=65000` và `node --test tests/story-graph.test.mjs tests/story-branches.test.mjs`. Test mobile 390 px điều hướng chính xác từ thông tin truyện, còn cảnh báo React Router khi có nhiều blocker. Chưa thử ghi thật. Sơ đồ không được gọi khi gõ hoặc lưu phụ đề.
- **Cần BE xác nhận** `StoryPageChoiceTemplateController.GetStoryGraph` giới hạn role CM, nhưng `StoryPageChoiceTemplateService.GetStoryGraphAsync` chưa thấy kiểm tra chủ truyện. `StoryGraphValidator.Validate` kiểm tra lối ra trên toàn bộ liên kết. Một chu trình có lối ra duy nhất yêu cầu bay/bơi vẫn có thể hợp lệ nếu từng trang có đường thường đi vòng. Cần thống nhất cách xử lý nhân vật không đủ khả năng trong S4. Không tự thay đổi điều kiện publish của BE.
- Kiểm thử thủ công trên fixture hoặc staging riêng được phép. Tạo hai kết thúc, thử để một trang mồ côi, bấm Sơ đồ rồi vào trang lỗi để bổ sung nhánh. Tải lại sơ đồ. Thử mất mạng lúc kiểm tra trước xuất bản và xác nhận không có POST. Kiểm tra lại khi đang dùng trang đã sửa. Không thử ghi trên production.

### Prompt S4

> Triển khai riêng S4 trong docs/plans/CM_BRANCHING.md. Đọc bàn giao S1–S3, WEB_READER.md, PARENT.md, COMPOSITION_V1.md và source hiện tại. Kiểm tra git diff, giữ thay đổi local. Làm điều hướng rẽ nhánh theo ID và lịch sử cho Preview CM và Reader Parent, giữ bố cục tranh và phụ đề, từ vựng, quiz, audio và animation. Kiểm tra API đọc dành cho Parent, không gọi graph của CM hay lộ Draft. Xác minh nguồn dữ liệu bay/bơi, báo thiếu contract và xử lý vòng lặp có điều kiện. Chỉ sửa web, test và docs FE. Không sửa BE, không chạy migration, deploy hoặc gọi API ghi thật. Kiểm thử bằng fixture, lint, build, cập nhật checklist và bàn giao S5.

## S4 · P1 · Xem trước CM và đọc truyện Parent

- [x] Đọc `content/pages/StoryPreviewPage.jsx`, `parent/pages/ParentStoryReaderPage.jsx`, `parent/services/parentReaderModel.js`. Dùng chung hàm điều hướng theo ID và lịch sử thực tế. Parent dùng trang Active và outgoingChoices được phép đọc, không gọi graph dành cho CM.
- [x] Bắt đầu đúng trang, hiển thị lựa chọn theo displayOrder, xử lý điều kiện theo dữ liệu nhân vật đã xác minh. CM có thể thử từng nhánh trong preview. Chưa rõ dữ liệu năng lực Parent thì báo thiếu, không mặc định mở tất cả nhánh có điều kiện. Quay lại đúng đường đã đi, dừng ở kết thúc. Không để autoplay chọn thay người đọc.
- [x] Giữ giao diện tranh trái, phụ đề phải, bấm từ vựng và đồng bộ audio khi đổi nhánh. Quiz thuộc trang nào đọc theo ID trang đó. Thời điểm bật quiz cần đối chiếu nghiệp vụ riêng. Chỉ đọc tuần tự cho dữ liệu cũ đã xác định không có graph, không che lỗi tải hoặc nhánh hỏng bằng cách nhảy trang.

**Đạt khi** đi được hai nhánh, quay lại, đổi lựa chọn, tới hai kết thúc, không phát chồng audio, không lộ Draft. Kiểm tra cả truyện cũ, nhánh hội tụ và đích bị thiếu.

### Bàn giao S4 · 23/12/2026

- Preview và Parent dùng `readerBranches.js`, `useReaderNavigation.js` và `ReaderNavigation.jsx`. Lịch sử theo lượt ghé trang, đặt lại playback và quiz khi chuyển. Chỉ dùng tuần tự khi toàn bộ trang thiếu trường graph và lời dẫn. Cờ đầu/kết đều false sau migration chưa đủ căn cứ coi là truyện cũ. BE cần xác nhận backfill.
- CM thử được mọi nhánh có dữ liệu hợp lệ. Parent đọc mẫu theo đúng một vai MainCharacter Active, đối chiếu `GeneratedStoryService.GetMainCharacterCapabilitiesAsync`. Chưa có thông tin nhân vật đã thay của bé trong luồng này. Duyệt ngược từ các kết thúc qua lựa chọn đủ điều kiện để loại đường cụt và vòng lặp bị kẹt. Giữ quiz sau khi phát xong trang, quiz thiếu liên kết chỉ có fallback cuối truyện tuyến tính cũ.
- **Cần BE xử lý** `StoryPageTemplateService.GetPagesByStoryAsync` có thể trả Draft. FE chỉ hiển thị Active và ẩn nội dung lựa chọn tới đích ngoài tập đó. Cần lọc truyện, trang và đích ở server để bảo vệ dữ liệu trong response.
- Fixture cục bộ đạt 3 test Node trong `tests/reader-branches.test.mjs` và 4 test Playwright trong `content-integration.spec.js` với bộ lọc `S4 |reader places|cascade`. Đã mô phỏng dừng audio lời dẫn khi chuyển nhánh. Chưa xác minh runtime hay nghe file thật.

### Prompt S5

**Lịch sử S5.** Từ bd129b8, dùng [kế hoạch A1–A5](CM_AUDIO_SYNC.md) thay cho prompt và route bên dưới. Nút nghe thử trên Web đã dùng `/api/audio/azure`.

> Triển khai riêng S5 theo docs/plans/CM_BRANCHING.md. Đọc bàn giao S1–S4, CONTENT_MANAGER_SAVE_PERF.md, CONTRACTS.md và đối chiếu AudioController, AzureTtsService chỉ đọc. Kiểm tra git diff và giữ thay đổi local. Làm tạo giọng kể từ phụ đề, nghe thử, hủy, áp dụng vào luồng lưu hiện có. Kiểm thử bằng fixture, lint và build. Chỉ sửa FE, test và docs. Không gọi TTS hay API ghi thật, không sửa BE, migration hoặc deploy. Báo phần cần BE xác nhận và bàn giao S6.

## S5 · P1 · Tạo giọng kể từ phụ đề

Có thể làm độc lập sau S1. Đọc `AudioController.GeneratePreview`, `AzureTtsService.GenerateAudioAsync` và luồng lưu audio FE.

- [x] Nút “Tạo giọng đọc” lấy rawText của trang, cho kiểm tra nội dung rồi gửi POST `/api/audio/gen-from-text` với JSON string, nhận audio/mpeg dạng Blob. Source hiện dùng vi-VN-HoaiMyNeural. Chưa có tham số chọn giọng. Không đưa khóa Azure vào FE.
- [x] Cho nghe thử, hủy, tạo lại hoặc áp dụng. Chỉ khi áp dụng mới dùng luồng lưu file audio hiện có. Đo thời lượng thực, bảo toàn audio cũ khi lỗi, bỏ kết quả đã lỗi thời khi đổi trang hoặc sửa phụ đề, giải phóng URL tạm. Không gọi TTS theo từng phím hoặc autosave.
- [x] Báo BE xác nhận quyền, hạn mức, độ dài đầu vào và cấu hình dịch vụ trước khi dùng thật. Controller chưa thể hiện [Authorize] trên action hay lớp, cần kiểm tra policy toàn cục. Không tự đặt giới hạn rồi mô tả là quy định BE.

**Đạt khi** test được văn bản trống, tiếng Việt, lỗi mạng, phản hồi không phải MP3, hủy, thay audio và mở lại trang sau lưu.

### Bàn giao S5 · 23/12/2026

- `NarrationPreview.jsx` trong công cụ Âm thanh lấy text bản nháp hiện tại, dùng `narrationPreview.js` và HTTP client trả Blob. Bản thử chỉ nằm trong trình duyệt. Đổi trang, nội dung hoặc đóng công cụ sẽ hủy yêu cầu và thu hồi URL. Không có chọn giọng, không tự căn lại cue phụ đề.
- Áp dụng dùng uploadAudioMutation, xác minh URL qua GET rồi cập nhật track voiceover. Chọn **Lưu ngay** hoặc chờ tự lưu sau 60 giây không thao tác để ghi composition. Đây là hai lần ghi riêng. Nếu upload đã thành công nhưng lưu timeline lỗi, kiểm tra lại trạng thái trang trước khi tải lại audio.
- Test cục bộ trong `tests/content-integration.spec.js` dùng MP3 im lặng và request bị chặn. Chưa gọi Azure hoặc BE thật. Cần BE xác nhận quyền CM, hạn mức, giới hạn ký tự và cấu hình Azure. Chưa thấy [Authorize] trên AudioController hay fallback policy trong Program.cs.

### Prompt S6

> Triển khai riêng S6 theo docs/plans/CM_BRANCHING.md. Đọc bàn giao S1–S5 và CONTENT_MANAGER_SAVE_PERF.md. Giữ thay đổi local, chỉ sửa FE, test và docs. Chặn kết nối đến BE thật, kiểm tra hồi quy editor, preview, reader, TTS, lưu và xuất bản trên fixture. Rà UI, số request và lỗi theo checklist S6. Chạy lint, build, cập nhật tài liệu và ghi rõ phần chưa xác minh. Không sửa BE, migration, deploy hoặc gọi API thật.

## S6 · Hồi quy và bàn giao

- [x] Dùng test cục bộ chặn request ra BE thật. Rà soát `tests/page-readback.test.mjs`, `tests/content-integration.spec.js`, `tests/parent-reader-layout.spec.js`, các test import/resume. Chạy test liên quan, `npm run lint`, `npm run build` từ thư mục FE. Ghi rõ lỗi có sẵn, test chưa chạy và nguyên nhân.
- [x] Kiểm tra UI ở 390, 768 và 1366 px. Đếm request khi mở editor, đổi trang, lưu và mở sơ đồ. Tái sử dụng cache theo tài khoản/truyện, tránh gọi trùng và tránh tải graph theo từng lần gõ. Kiểm tra lỗi 400/401/403/404/5xx và mất mạng.
- [x] Cập nhật CONTRACTS, CONTENT_MANAGER, WEB_READER và BACKLOG theo phần đã xác minh.

### Bàn giao S6 · 23/12/2026

- 22/22 test Node với --experimental-vm-modules cho page-readback, hosted-story-package, story-package-fast-service, story-package-resume, story-graph, story-branches và reader-branches.
- 23/23 test tích hợp với `npm run test:api -- content-integration -g "S6 |S2 subtitle|S4 |S5 |S3 |S1 |cascade|S2 narrow|upload 403|reader places" --timeout=75000 --workers=3`. Thêm 3/3 test parent-reader-layout trên mock. Kiểm tra 390, 768, 1366 px. Build đạt, lint 0 lỗi và 26 cảnh báo. Có cảnh báo nhiều blocker của React Router khi chạy nhóm test, chưa thấy lỗi điều hướng trong fixture.
- [Editor](../roles/CONTENT_MANAGER_SAVE_PERF.md) mở với 11 GET thay vì 16 trên Vite dev. Đổi trang không gọi thêm API. Reader demo dùng hoạt động nhúng. Đã chặn API thật. Phạm vi chỉ gồm nhóm hồi quy trên, chưa chạy toàn bộ suite các role, staging, Azure hoặc upload thật. Các việc cần xác nhận nằm trong [BACKLOG](../BACKLOG.md).
