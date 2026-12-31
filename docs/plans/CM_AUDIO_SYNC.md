# Web CM · Kiểm tra và lưu audio sau PR #81

**29/12/2026 · dee9623 → d5f7bed**. Chỉ AudioController.cs thay đổi. Constructor nhận IAzureTtsService đúng với Program.cs. Route Vbee đã tắt. Web đã dùng POST /api/audio/azure với chuỗi JSON và nhận MP3. Kiểm tra tĩnh bằng npm run check:routes cho thấy 200 thao tác Web khớp trong 240 thao tác BE. Chưa kiểm tra bản deploy hoặc gọi Azure thật.

**Thay đổi trên Web**. NarrationPreview.jsx phân biệt lỗi giọng đọc chưa khả dụng (404), phụ đề quá dài (413) và chờ quá lâu (504). StoryPagesPage.jsx chặn tải file thủ công khi đang lưu, đang xuất bản hoặc chưa biết lần ghi trước có thành công hay không. Lỗi nghe thử riêng lẻ vẫn cho tải file. content.css làm mờ nút tải khi bị khóa.

## S1 · P0 · Nghe thử trong Story Editor

- [x] Rà fixture trong tests/content-integration.spec.js trước khi thêm test. Chặn mọi request ra ngoài. Kiểm tra narrationPreview.js, NarrationPreview.jsx và httpClient.js. Phụ đề trống không gửi, bấm liên tục chỉ tạo một yêu cầu khi đang chờ, 401 chỉ refresh và gửi lại một lần. Không gọi Vbee hoặc gen-from-text.
- [x] Thử MP3 hợp lệ, blob rỗng, JSON lỗi trả 200, 404, 429, timeout và đổi trang khi đang chờ. Chỉ phát bản hợp lệ của đúng trang. Lỗi không thay audio hiện có, không tự thử lại với lỗi dịch vụ.
- [x] Chỉ sửa FE khi tái hiện được sai lệch. Không đổi endpoint, body hay thêm provider.

## S2 · P0 · Bảo toàn lời kể khi lưu

- [x] Trong StoryPagesPage.jsx kiểm tra nghe thử rồi hủy, áp dụng giọng mới, tải file thủ công và chỉ di chuyển nhân vật. Nghe thử không tự ghi trang. Khi áp dụng, kiểm tra PUT có audioFile và phụ đề, GET xác nhận audio trước khi ghi timeline. Mở lại trang phải phát đúng file và giữ vị trí, thời lượng.
- [x] Giả lập PUT lỗi, GET thiếu URL hoặc trả URL cũ và manifest cũ. Không báo lưu thành công khi chưa xác nhận được bản mới. Giữ dữ liệu để thử lại. Nếu BE làm mất URL khi sửa chữ, ghi bằng chứng vào [BE-04](../api/BACKEND_ISSUES.md).

## S3 · P1 · Trải nghiệm và nghiệm thu

- [x] Khi có lỗi, cho phép thử lại thủ công hoặc tải file lên. Phân biệt lỗi tạo giọng với lỗi lưu trang. Kiểm tra trạng thái chờ và nút thao tác trên màn hình hẹp.
- [x] Chạy kiểm thử cục bộ với API giả lập, lint và build. Ghi kết quả từng ca, tách lỗi FE khỏi lỗi cần BE xác minh.

### Kết quả cục bộ ngày 29/12

32 ca Playwright đạt qua các lượt chạy với API giả lập. Lượt 26 ca đạt 20, đã sửa cách chọn nút và thumbnail ở 6 ca. Lượt bổ sung đạt 10/12 gồm cả 6 ca đã sửa. Hai ca S18 trước đây dùng trạng thái mở khóa input làm tín hiệu tải xong. Nay chờ nhãn tải trở lại rồi kiểm tra input vẫn khóa khi có xung đột, số PUT, bản nháp tab B và timeline tab A. Chạy lại đạt 2/2. Đã kiểm tra tràn ngang panel ở 1100 × 720. Node 7/7, lint, build và kiểm tra route đạt. Chưa chạy toàn bộ bộ test dự án hoặc nghiệm thu trên staging.

```sh
npm run check:routes
npm run test:api -- content-integration -g "A1 |A2 |A3 preview|A5 |S5 |S18 another tab|publish button stays blocked while page narration|multi-page save|slot geometry uses" --workers=2 --timeout=75000 --reporter=list
node --experimental-vm-modules --test tests/page-readback.test.mjs tests/reader-branches.test.mjs
npm run lint
npm run build
```

**Điều kiện nghiệm thu staging** dùng môi trường riêng có provider giả và xác nhận bản deploy. Kiểm tra quyền CM, giới hạn chữ, quota và bảo toàn file khi Azure lỗi. Không gọi provider thật. Parent, Admin và luồng thanh toán nằm ngoài thay đổi của PR này.

## Lịch sử triển khai · bd129b8

Ngày 26/12/2026. Đã triển khai phần Web A1–A4. Còn kiểm thử mở rộng và xác minh BE-04. Web 42a2e88 cùng thay đổi cục bộ. [Contract](../api/CONTRACTS.md) · [BE-04](../api/BACKEND_ISSUES.md) · [Luồng lưu](../roles/CONTENT_MANAGER_SAVE_PERF.md). Các mã A1–A5 độc lập với S110 của đợt audit.

## A1 · P0 · Khôi phục nghe thử Azure

- [x] Đổi path tại `src/features/content/services/narrationPreview.js`, allowlist `src/lib/api/backendRoutes.js` và fixture S5 trong `tests/content-integration.spec.js`. Xóa route cũ. Chỉ thêm route khi có tính năng sử dụng. Không gọi Vbee dự phòng.
- [x] Giữ JSON string, token, AbortSignal, kiểm tra MIME, chữ ký MP3, kích thước. Nút tạo chỉ chạy theo thao tác người dùng, vô hiệu trong lúc chờ. Đổi trang hoặc sửa phụ đề thì bỏ kết quả cũ. Hủy nghe thử không ghi trang.
- [x] Mock 200, 400, 401 sau refresh, 403, 429, 5xx, timeout, blob rỗng, HTML và nhấn đúp. Lỗi giữ file cũ và cho tải thủ công. Không retry POST tốn phí khi chưa rõ kết quả. Đạt khi check:routes hết unmatched và chỉ còn một lần tạo hợp lệ. Xác minh DI còn chờ ở BE-04.

## A2 · P0 · Chống mất audio và báo lỗi lưu sai

- [x] Đọc `contentService.js` tại mediaMatches, sameBranch, kiểm tra quiz, verifyVocabularyReadback và luồng lưu choice. Đối chiếu `useStoryEditor.js`, `StoryPagesPage.jsx`, editorRecovery.js và compositionJson. Trước A2 Web đòi URL bằng baseline khi thiếu file hoặc bằng chuỗi đã gửi cho từ vựng. BE có thể tạo URL khác hợp lệ.
- [x] So sánh riêng từng trường theo bảng contract. Giữ kiểm tra ID, trang, chữ, trạng thái, nền, nhánh, composition và xung đột. Với file mới yêu cầu GET có bằng chứng tải thành công. URL gửi tường minh phải khớp. Chỉ nhận URL tự sinh nếu đúng điều kiện BE. Nếu không có lý do đổi mà URL thay đổi, giữ cảnh báo xung đột.
- [ ] Khi đổi chữ có bản thu cũ, cảnh báo trước khi autosave trường đó. Cho hủy hoặc đính lại file. Không hứa giữ bản thu bằng cách bỏ audioFile. Nếu GET mất URL, tách trạng thái lưu chữ khỏi trạng thái mất audio, giữ bản nháp và phương án phục hồi. Nếu GET lỗi sau PUT, chỉ thử đọc lại.
- [ ] Dùng URL đã xác minh cho editor và Reader, đo thời lượng thật, tránh phát hai track khi composition còn URL cũ. Không lặp PUT để sửa timeline. Thử tạo, sửa, lưu vị trí, đổi trang, tải lại, nhánh kết thúc và audio trống cho cả năm trường. Đo số request và thời gian PUT/GET riêng.

### Kết quả Web ngày 26/12

- Đã đổi route Azure. Kiểm tra 165 route Web với 199 thao tác BE, không lệch đường dẫn. Lint và build đạt. 7 test Node đạt, gồm đọc lại URL, tránh trùng track và giữ trạng thái tắt lời kể trên Parent.
- Playwright dùng API mô phỏng. Lượt đầu đạt 47/49. Đã sửa kiểm tra file câu dẫn không kèm chữ và cập nhật test xác nhận lưu nhiều trang. Chạy lại nhóm liên quan đạt 8/8, gồm hai ca trên và ca mới gửi phụ đề cùng bản thu ở PUT đầu. Chưa chạy lại toàn bộ bộ test.
- Ca lưu ba trang với độ trễ giả lập 50 ms mỗi request ghi nhận PUT 195 ms, GET xác nhận 97 ms và tổng đến khi vẽ lại 631 ms. Đây là một mẫu cục bộ.
- Đã kiểm tra hủy lưu khi phụ đề có bản thu, đổi URL hợp lệ, mất URL, lỗi mạng và lỗi Azure 400/403/429/503. A5 bổ sung 401 và timeout. Cần nghiệm thu đủ tổ hợp file và chữ ở năm luồng cùng BE-04. Khi BE đã xóa URL, Web chỉ có thể báo lỗi và giữ nháp. Cần file gốc để tải lại.

## A3 · P1 · Upload phát âm từ vựng

- [x] Thêm hai route with-audio và FormData trong contentService.js. Giữ JSON cho luồng không file. Khi đổi từ, không tự gửi lại URL cũ nếu muốn tạo giọng mới. Lưu rawText trước khi tạo từ phụ thuộc.
- [x] Form thêm/sửa cho chọn tệp, nghe thử, bỏ tệp trước khi gửi và hiển thị lỗi cạnh trường. Giữ giới hạn FE hiện hành, chờ BE-08 xác nhận. GET theo pageId, kiểm tra id và audioUrl, kiểm tra phát lại ở CM và Parent sau tải lại.
- [ ] Test file hợp lệ, sai định dạng, từ không nằm trong trang, đổi nghĩa, đổi từ, 201/200, lỗi GET sau ghi và TTS trả rỗng. Không tạo trùng.

## A4 · P1 · Lỗi kiểm duyệt và lưu tự động

- [x] Dùng chung cách đọc message an toàn cho từng form tại sáu nhóm chức năng trong contract. Đánh dấu trường nếu nhận diện được, nếu không thì báo ở cấp form. Giữ dữ liệu và focus, dừng tự gửi lại cùng payload bị từ chối. Không tự tải danh sách từ cấm để thay thế kiểm tra server.
- [x] Fixture 400 cho tiêu đề, vai, phụ đề, lựa chọn, đáp án thứ hai và nghĩa từ. Sửa xong lưu được, lỗi mạng không bị gắn nhãn kiểm duyệt.

### Kết quả A3 và A4 trên Web

- Hai route multipart sử dụng audioFile khi chọn tệp, JSON khi không chọn. Đã thử xem trước, bỏ tệp, sai định dạng, POST 201, PUT 200 trả message, GET theo trang và kiểm tra URL mới sau reload. Parent Reader hiển thị URL trong fixture riêng. Chưa phát âm thanh từ storage thật hay thử trường hợp provider lỗi trên staging.
- 12 test Node trong tests/content-safety.test.mjs kiểm tra nhãn của ContentSafetyHelper và phân biệt lỗi mạng. 18 ca tích hợp chọn lọc đạt với API mô phỏng. Nhóm A3/A4 mở rộng đạt 4/5 khi chạy song song. Ca phụ đề timeout ở page.goto, chạy riêng đạt sau khi chờ DOM và thao tác qua locator. Kiểm tra tiêu đề, vai và đáp án ở lớp service, kiểm tra sửa và lưu lại tại giao diện phụ đề, lựa chọn và nghĩa từ. Lint và build đạt. Kiểm tra route FE 167, BE 199, lệch 0.
- Khi test nhiều lỗi 400 của cùng truyện, chờ từng lần lưu kết thúc. Nếu gửi cùng lúc, hàng đợi hủy các lệnh phụ thuộc sau lỗi đầu. Kiểm tra lại trên staging khi BE chốt giới hạn tệp và định dạng thông báo lỗi.

## A5 · Có điều kiện · Vbee và nghiệm thu

- [ ] Chờ BE-04 xác nhận role, DI, chi phí, hạn mức và tính phí khi thất bại. Không mặc định cấp Vbee cho CM hoặc Parent. Nếu được phép, hiển thị chi phí từ cấu hình và yêu cầu thao tác rõ ràng. Không hardcode giá seed.
- [x] Chạy `npm run check:routes`, `npm run lint`, `npm run build`, `node --experimental-vm-modules --test tests/page-readback.test.mjs tests/reader-branches.test.mjs` và `npm run test:api -- content-integration --reporter=list` với fixture chặn mạng ngoài. Ghi kết quả, giới hạn chưa kiểm thử và cập nhật backlog.
- [ ] Chỉ nghiệm thu ghi trên staging riêng khi được phép, dùng provider giả và kiểm tra DB test. So sánh truyện cũ/mới, autosave liên tiếp, refresh, preview và Parent đọc lại. Không sửa Backend hay Mobile.

### Kết quả nghiệm thu cục bộ A5

- Backend bd129b8 chưa đủ thông tin để bật Vbee. Xem câu hỏi về role, chi phí, hạn mức, xử lý lỗi và khởi tạo dịch vụ tại [BE-04](../api/BACKEND_ISSUES.md). Không gửi dữ liệu tới provider thật, chưa nghiệm thu staging.
- 167 route Web khớp source, BE có 199 thao tác. Lint và build đạt. 19 test Node đạt gồm page-readback, reader-branches và content-safety.
- Playwright content-integration chạy 129 ca trên localhost với API mô phỏng. Lượt đầu đạt 126. Hai test Azure chọn trùng nút và văn bản, đã sửa selector. Một lỗi khi tab khác sửa phụ đề trong lúc tải audio khiến kết quả PUT hiện lên timeline đã xung đột. Web kiểm tra xung đột trước khi cập nhật cache và yêu cầu đọc lại khi mở lại truyện. PUT đã gửi vẫn có thể hoàn tất trên BE.
- Sau sửa, cả ba ca trên đạt. Một ca S5 timeout lúc mở lại editor. Đã yêu cầu fixture chờ trạng thái Đã lưu trước khi reload. Lần cuối 10/10 ca đạt với hai worker, gồm A5, S18 hai tab, S5 tải mới và thay bản thu, A2 áp dụng và hủy. Chưa chạy lại toàn bộ 129 ca sau sửa. Timeout Blob được rút ngắn trong fixture, không đổi thời hạn Web.
- [Chi phí mở truyện và chuyển trang](../roles/CONTENT_MANAGER_SAVE_PERF.md).

## Bước tiếp theo trên staging riêng

Đọc BE-04 và xác nhận môi trường dùng dịch vụ tạo giọng giả trước khi ghi. Kiểm tra quyền CM, giới hạn phụ đề và số lần gọi. Thử sửa chữ khi đã có bản thu, khi tạo giọng thất bại và khi chỉ di chuyển nhân vật. Đối chiếu URL trước và sau cho lời kể, câu dẫn, lựa chọn, quiz và từ vựng. Ghi rõ phiên bản BE và kết quả, không dùng tài khoản hoặc bản thảo thật.
