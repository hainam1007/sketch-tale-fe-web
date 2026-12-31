# SketchTale Web · Bàn giao S1 · 23/12/2026

Nguồn đối chiếu là working tree BE ở HEAD `d95cf4b`, guide đính kèm và source FE hiện tại. BE đã có thay đổi local, gồm MappingProfile bổ sung CharacterTypeName. Không chỉnh BE, không chạy migration, không deploy và không ghi dữ liệu thật. [Bảng contract FE](../api/CONTRACTS.md) ghi route và payload.

## Kết quả và điểm khác tài liệu cũ

- `StoryQuizTemplateController.CreateQuizWithImage` nhận pageId. Route tạo theo truyện trong source đã được comment. `UpdateStoryQuizTemplateDto` không có trường chuyển trang. FE khóa chọn trang khi sửa và không xóa rồi tạo lại. Khi chưa xác định được trang, xem danh sách câu hỏi toàn truyện để kiểm tra.
- `CharacterSlotTemplateService.CreateSlotAsync` chặn trùng vai trên cùng một trang. Mô tả nhiều vị trí cho cùng vai trên một trang trong tài liệu cũ không còn đúng. ID mới trên cả slot và quiz là `storyPageTemplateId`. Slot bị trả sai trang làm trang báo chưa tải đủ vị trí.
- Trang giữ cờ, câu dẫn, audio và lựa chọn từ DTO. Undo/redo chỉ tác động phần đang soạn. Reorder dùng ID. Mở truyện không tạo lựa chọn, không dựng phụ đề hay ghi dữ liệu cũ sang server. Khi sửa feedback chỉ cập nhật entry của quiz trong JSON. Khi chỉ sửa ảnh hoặc vị trí, giữ rawText cũ.
- POST Story nhận nhóm tuổi trực tiếp. PUT metadata không đổi trạng thái. Gỡ xuất bản dùng POST unpublish thay vì DELETE. BE kiểm tra graph khi publish, nên fixture publish kiểm tra luồng FE và cascade, không chứng minh truyện tuyến tính cũ xuất bản được. Bước xác thực graph phía FE dành cho S3.
- Gói demo v1 trong `storyPackageManifest.js` từ chối quiz nhúng. Không có caller tạo quiz trong import v1. Tạo nhanh nhân vật sử dụng chung service vai và vị trí. Nhập demo không tự nối trang. Không thêm TTS, audio nhiều track hay thay đổi dashboard.
- GET editor dùng một all-quizzes. Sau sửa quiz đọc lại danh sách này, chỉ ghi trang khi thay feedback hoặc cần dọn liên kết. Vocabulary đọc lại đúng trang. Có cache thì thêm/sửa slot đọc slots của trang và lưu extension nếu cần. Reorder với cache đọc all-pages. Publish và các thao tác có ảnh hưởng nhiều bản ghi vẫn đọc lại editor. Hàng đợi theo tài khoản và truyện chỉ có hiệu lực trong một phiên JS.
- Nếu phản hồi ghi không rõ hoặc ghi thành công nhưng GET lỗi, không tự gửi lại. Tải lại và kiểm tra đúng ID. Nếu quiz đã có nhưng thiếu feedback, sửa câu hỏi đó. Không tự tạo bản sao. Ghi quiz và ghi feedback là hai giao dịch riêng.

## Các vấn đề cần gửi BE

| Mức | File và method BE | Nguyên nhân, tác động và đề xuất |
| --- | --- | --- |
| P0 | `sketch_tale.Infrastructure/Migrations/20261214070746_updateDBForCustomStory.cs` · Up | Thêm StoryPageTemplateId bắt buộc mặc định Guid.Empty rồi thêm FK. StoryTemplateId cũ trở thành nullable. Chưa thấy gán trang hợp lệ cho quiz cũ trước FK. Nguy cơ migration thất bại hoặc quiz không xuất hiện vì truy vấn qua page. Cờ đầu và kết mặc định false. Đề nghị BE kiểm kê, xác nhận cách gán có căn cứ và kiểm chứng FK, graph, bản sao lưu trước phát hành. Không gán mặc định vào trang đầu hoặc cuối. |
| P0 | `sketch_tale.Infrastructure/Repositories/StoryQuizTemplateRepository.cs` · GetQuizzesByPageIdAsync, GetQuizzesByStoryIdAsync và StoryPageTemplateRepository.GetPagesByStoryIdAsync | Guide ghi Active. Truy vấn chỉ loại Inactive, không đảm bảo đủ điều kiện Active của cả truyện, trang, quiz. StoryQuizTemplateService.GetQuizzesByPageAsync cũng chỉ loại trang Inactive. Có nguy cơ lộ nội dung nháp. Cần tách truy vấn đọc đã phát hành, kiểm tra trạng thái toàn chuỗi. |
| P1 | `sketch_tale.Application/Services/StoryPageTemplateService.cs` · UpdatePageAsync, StoryQuizTemplateService.CreateQuizAsync và UpdateQuizAsync | Không có revision hoặc If-Match để ngăn hai tab ghi đè. Feedback ở compositionJson lưu sau quiz. Đề nghị version trên PUT, trả 409 khi cũ và hỗ trợ khóa chống trùng POST hoặc giao dịch chung. FE chỉ có thể tuần tự hóa trong một tab và xác nhận bằng GET. |
| P1 | `sketch_tale.Application/Services/StoryTemplateService.cs` · UpdateAsync và PublishStoryAsync | Update map status trực tiếp, trong khi PublishStoryAsync kiểm tra graph và cascade. Nên chặn chuyển trạng thái qua PUT thường ở BE, chỉ cho đổi qua nghiệp vụ chuyên biệt. |
| Cần xác nhận | `sketch_tale.API/Controllers/StoryTemplateController.cs` | Không thấy action visibility trong source hiện tại dù FE local có đường gọi từ Admin. Giữ nguyên thay đổi local, không dùng route đó cho CM. Xác nhận phiên bản triển khai. |

## File FE đã sửa trong S1

- `src/features/content/` gồm `models.js`, `hooks/useStoryEditor.js`, `layouts/StoryEditorLayout.jsx`, `components/StoryPackageImport.jsx`, `pages/StoryPagesPage.jsx`, `pages/StoryQuizPage.jsx`, `pages/StoryRolesPage.jsx`, `pages/StoryVocabularyPage.jsx`, `services/contentService.js`, `services/contentMockOverlay.js`.
- Adapter đọc trong `src/features/parent/services/parentReaderActivities.js` và `parentReaderModel.js` nhận ID mới, giữ thời điểm hiện quiz hiện có. Không triển khai điều hướng nhánh.
- `src/lib/api/backendRoutes.js` và `src/mocks/mockServer.js`. Mock cục bộ chặn vai trùng và đổi trang quiz. Các sửa đổi local trước đó về visibility vẫn được giữ.
- `tests/content-integration.spec.js`, `tests/story-editor-drafts.spec.js`, `tests/story-package-fast-service.test.mjs`. Fixture dùng chính tên nút, phụ đề, từ có trong nội dung trang, tự lưu khi chuyển mục nội bộ và quiz khi trang phát xong.
- `docs/PROJECT_SUMMARY.md`, `docs/api/CONTRACTS.md`, `docs/api/COMPOSITION_V1.md`, `docs/roles/CONTENT_MANAGER.md`, `docs/plans/CM_BRANCHING.md`, `docs/plans/CM_BRANCHING_S1.md`.

## Kiểm thử cục bộ

Chạy từ thư mục FE. Cấu hình API dùng Vite loopback và Playwright intercept. Các test import dùng file fixture, không kiểm tra upload Cloudinary thật.

```powershell
npm run test:api -- content-integration --timeout=65000
npm run test:editor -- story-editor-drafts story-editor-integrity --timeout=65000
node --experimental-vm-modules --test tests/story-package-fast-service.test.mjs tests/story-package-resume.test.mjs tests/hosted-story-package.test.mjs tests/page-readback.test.mjs
npm run lint
npm run build -- --outDir "$env:TEMP/sketchtale-s1-final-build"
```

Lượt cuối đạt 49/49 ca tích hợp, 3/3 ca editor và 12/12 ca Node. Lint có 30 cảnh báo và 0 lỗi. Build thành công. React Router có cảnh báo về nhiều blocker trong test metadata, chuyển mục và lưu vẫn đạt. Chưa kiểm thử toàn bộ ứng dụng, môi trường thật, ghi đồng thời từ nhiều tab hoặc migration trên DB có dữ liệu.

## Kiểm thử thủ công

Dùng fixture cục bộ hoặc môi trường thử được cấp phép riêng. Trong DevTools bật Preserve log. Tránh dùng dữ liệu sản xuất.

1. Mở truyện cũ có rawText, ảnh nền và lời kể, không có graph. Đợi hơn 60 giây. Không có POST/PUT/DELETE tự phát. So sánh số GET all-quizzes với số lần mở editor.
2. Tạo truyện với nhóm tuổi và bìa. Thêm trang thứ hai, thêm phụ đề và lưu. Tạo quiz trên trang 2 với hai đáp án, chọn đáp án đầu, thêm ảnh, âm thanh và lời giải thích. Kiểm tra POST theo ID trang và các phần multipart. Sửa câu hỏi, kiểm tra trang bị khóa. Đổi thứ tự và tải lại, kiểm tra ID, media, lời giải và status.
3. Thử quiz thiếu ID, trùng liên kết cũ hoặc ID trỏ truyện khác. Không tự gán trang. Thử thêm cùng vai hai lần trên một trang. Kéo, lật và đổi scale, kiểm tra một PUT slot giữ status và tọa độ sau reload.
4. Với trang có dữ liệu nhánh từ fixture, sửa phụ đề, hoàn tác, làm lại và đợi tự lưu. Đổi ảnh, kiểm tra lời kể và hoạt ảnh. So sánh năm trường nhánh trước và sau. Thử lưu từ có dấu xuất hiện trong rawText, chỉ đổi nghĩa và kiểm tra audioUrl không bị xóa.
5. Chặn GET sau POST quiz, kiểm tra chỉ có một POST. Bỏ chặn, tải lại và sửa tiếp bản đã tạo. Xóa quiz, kiểm tra chỉ entry tương ứng biến mất. Thử xóa trang còn nhánh hoặc trang đầu khi có trang khác. Nhập demo và thử tiếp tục sau lỗi mạng trên fixture. Đăng nhập CM khác, kiểm tra không sửa được truyện.
6. Khi hộp xác nhận xuất bản đang mở, nếu nội dung thay đổi thì phải xác nhận lại. Không tự gỡ xuất bản. Luồng duyệt nhân vật của Parent vẫn độc lập.

## Prompt cho S2

> Đọc thêm [CONTENT_MANAGER_SAVE_PERF.md](../roles/CONTENT_MANAGER_SAVE_PERF.md) trước khi sửa. Đo số request và thời gian lưu trước/sau bằng cùng fixture theo checklist S2. Giữ kiểm tra xung đột trước khi ghi và đọc lại sau khi lưu. Báo riêng các lần tải lại toàn truyện và nguyên nhân.

> Chỉ triển khai S2 trong docs/plans/CM_BRANCHING.md cho SketchTale Web. Đọc CM_BRANCHING_S1.md, CONTRACTS.md, COMPOSITION_V1.md, CONTENT_MANAGER.md, guide FE và git diff trước khi sửa. Đối chiếu BE hiện tại với d95cf4b, đặc biệt StoryPageTemplateService, StoryPageChoiceTemplateController, service, repository và DTO. Dùng StoryPagesPage.jsx, editor hook và hàng đợi S1. Thêm panel Rẽ nhánh, cờ đầu/kết, câu dẫn và CRUD lựa chọn theo ID. Giữ false, phân biệt bỏ qua và xóa trường, kiểm tra xóa câu dẫn rỗng trên multipart. Xác nhận và phục hồi khi đổi điểm đầu lỗi giữa chừng. Chỉ nối tuyến tính theo yêu cầu rõ ràng, cho xem trước và tiếp tục an toàn. Chặn sửa lựa chọn khi Active, không tự unpublish. Chỉ chủ truyện được sửa. Giữ Parent duyệt tranh, không thêm Admin duyệt, không đổi dashboard, không làm S3–S5. Chỉ sửa FE, test và tài liệu FE, giữ thay đổi local. Không sửa BE, migration, deploy hay ghi dữ liệu thật. Kiểm thử fixture, mock cục bộ, lint, build, cập nhật checklist và báo lỗi BE theo file/method.
