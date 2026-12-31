# Content Manager: luồng lưu trang và phép đo FE

## S128 · Đo cục bộ ngày 30/12/2026

Trên Chromium với 100 trang đã tải, chuyển luân phiên trang 99 và 100 bằng tìm kiếm. Bỏ ba lượt đầu, đo 20 lượt từ trước Enter đến khi thẻ nằm trong vùng nhìn và qua hai khung hình. Trung vị 126 ms, p95 375,6 ms, thêm 0 yêu cầu API. Số đo gồm chi phí Playwright. Heap JS sau thu gom ở đầu, giữa và cuối lần đo lần lượt 41.762, 42.113 và 42.196 KiB. Mẫu ngắn chưa đủ kết luận về rò rỉ bộ nhớ.

Hàm routes dùng lại mảng tọa độ trong một lần tính đường nối. So sánh Node trước và sau trên chuỗi 100 trang, 200 mẫu mỗi bản, mỗi mẫu lấy trung bình 5 lần chạy. Khi nhân đôi khoảng cách ngang, trung vị giảm từ 0,091 xuống 0,049 ms. Ở khoảng cách mặc định, trung vị gần như giữ nguyên ở 0,106 và 0,107 ms. Đã so sánh đầu ra ở 1, 5, 10, 20, 30, 50 và 100 trang. Phép đo riêng hàm này chưa cho thấy mức thay đổi thời gian dựng toàn màn hình.

## 30/12/2026 · Sơ đồ trong Dựng truyện

Fixture S6 ba trang ghi nhận 11 yêu cầu khác nhau khi tải editor, không tính xác thực. Mở rẽ nhánh từ dữ liệu có sẵn và đổi trang không gọi thêm API. Chỉ kiểm tra bản đã lưu mới cần một GET graph. Pan, zoom và kéo thẻ chỉ đổi trạng thái hiển thị. Tạo trang rồi nối dùng POST trang, POST lựa chọn, GET choices xác nhận khi phản hồi đủ dữ liệu. Lỗi từ chối bước nối giữ trang mới. Khi chưa rõ kết quả ghi phải tải lại để đối chiếu. Chi phí tải ban đầu theo số trang vẫn phụ thuộc BE-09.

## 26/12/2026 · Đo lại sau bd129b8

A5 · Fixture S13 trên Chromium ghi nhận 7, 15, 25, 45 GET ngoài xác thực khi mở lần lượt 1, 5, 10, 20 trang. Mỗi đường dẫn chỉ được gọi một lần. getBackendEditor đọc vị trí nhân vật và từ vựng theo từng trang nên tổng là 5 + 2 × số trang. S18 chuyển 40 lần trên dữ liệu đã tải có p95 khoảng 88 ms. Đây là phép đo cục bộ với API mô phỏng.

Ưu tiên giảm số GET lúc mở bằng API gom dữ liệu theo truyện hoặc tải theo nhu cầu. Nếu chuyển sang tải từng trang, cần phân biệt trang chưa tải với danh sách rỗng, kiểm tra lại luồng lưu và xuất bản để tránh mất dữ liệu. Giữ ca S18 chống gọi lại khi chuyển trang.

BE có thể chờ Azure và Cloudinary ngay trong POST/PUT. Một lần lưu trang có thể tạo cả lời kể và câu dẫn. Số request Web không phản ánh số lần gọi provider. Đo riêng thời gian trước PUT, PUT, GET xác nhận và cập nhật giao diện trên cùng dữ liệu cho bốn ca gồm chỉ đổi vị trí khi đã có audio, chỉ đổi vị trí khi thiếu audio, đổi chữ, tải file. Dùng provider giả và đếm lời gọi ở BE khi có môi trường phù hợp. Không tự lặp ghi khi timeout. [Tiêu chí A2](../plans/CM_AUDIO_SYNC.md).

## S21–S28 · 24/12/2026

Trong s24-full-api.log, Chromium dùng Vite và API chặn tại máy, hai worker. Fixture S13 mở truyện 1, 5, 10 và 20 trang dùng lần lượt 7, 15, 25 và 45 GET. Với 20 trang, mở 1.962 ms, lưu 351 ms và mở lại 2.094 ms. S19 chuyển trang 400 lần với ảnh WebP đã giải mã có trung vị 36,5 ms và p95 72,3 ms. Đây là số đo hồi quy tại máy, chưa có phép so sánh trước và sau trên cùng tải để kết luận tăng tốc. Xem đề xuất đọc gộp BE-09.

## S20 · 24/12/2026

Luồng bìa ở biểu mẫu thông tin truyện. Các ca chờ ảnh chặn phản hồi CDN tại máy, theo dõi signal abort khi hủy, chọn ảnh mới trong kho hoặc chọn tệp từ máy. Trước sửa thao tác chọn lại bị khóa. Sau sửa cả ba nhánh hủy yêu cầu cũ. Ca 503 có đúng ba lần tải tệp gồm lần chọn đầu, lần thay thất bại và lần thử lại thành công. Một ca riêng chặn POST tại máy xác nhận multipart dùng tệp cũ sau 404. Dùng đồng hồ Playwright tiến 21 giây để kiểm tra mốc 20 giây. Chưa đo độ trễ CDN thực hoặc mức tiết kiệm băng thông.

## S19 · 24/12/2026

Trong tests/content-integration.spec.js, measurePageSwitches chạy 20 vòng qua 20 trang. Playwright phục vụ cùng ảnh bobby-dung-trai.webp (346.114 byte) từ dự án dưới 20 URL khác nhau. Sau khi kiểm tra có đúng một GET kho ảnh thành công lúc mở, mỗi lần bấm trang được đo đến callback requestAnimationFrame thứ hai và chờ image.decode() của ảnh đúng trang. Mẫu thứ 200 và 380 sau sắp xếp cho p50 và p95. Thời gian bao gồm giải mã và có các bộ kiểm thử chạy song song. Không so trực tiếp với S18 vì khác dữ liệu và cách đo.

| Engine | p50 ms | p95 ms | API trong 400 lần chuyển |
|---|---:|---:|---:|
| Chromium | 37,5 | 71,7 | 0 |
| Firefox | 63 | 97 | 0 |
| WebKit | 125 | 187 | 0 |

Chromium sau yêu cầu thu gom rác tại 0, 100, 200, 300, 400 lần chuyển ghi JS heap 39.220.272, 38.806.720, 39.036.320, 39.300.080, 39.365.128 byte. Chênh đầu cuối +144.856 byte (0,14 MiB). DOM từ 765 node và 455 listener về 763 và 375 ở lượt 100 rồi giữ đến cuối. Chưa đo bộ nhớ GPU, bộ đệm ảnh hoặc phiên kéo dài nhiều giờ. Các request ảnh tĩnh không tính vào API.

Kho 2.000 URL. Trước sửa có 2.001 nút ảnh nền (kèm bìa truyện), bộ chọn bìa vượt thời gian chờ nên không có số đếm trước sửa đáng tin cậy cho bìa. Sau sửa cả hai có tối đa 24 nút mỗi trang, một GET danh sách cho mỗi ca. Payload danh sách vẫn gồm tất cả URL. Xem s19-before.log, s19-verified.log, s19-verified-cross.log tại D:/SEP490/outputs.

## S18 · 24/12/2026

Vite dev, API được Playwright chặn, 20 trang nhẹ đã tải. Hai vòng chuyển lần lượt từ trang 1 đến 20 và về 1. Mỗi lần đo từ click đến callback requestAnimationFrame thứ hai rồi kiểm tra aria-current. Đây là thời gian gần đúng, chưa đo thời điểm pixel thực sự hiển thị. p50 và p95 lấy mẫu thứ 20 và 38 trong 40 mẫu đã sắp xếp. Có các suite chạy đồng thời, không dùng để xếp hạng engine.

| Engine | p50 ms | p95 ms | API phát sinh khi chuyển |
|---|---:|---:|---:|
| Chromium | 34,6 | 50,9 | 0 |
| Firefox | 40 | 61 | 0 |
| WebKit | 61 | 82 | 0 |

Trong s18-final.log, Chromium sau yêu cầu thu gom rác ở mốc 0, 20, 40 lần chuyển có JS heap lần lượt 37.355.632, 37.945.368 và 38.387.920 byte. Tăng khoảng 0,98 MiB. DOM giữ 592 node và 272 listener trong lượt này. Cần đo phiên dài với media thật để kết luận về rò rỉ. Ca mở lại riêng S13 vẫn có 45 GET lúc mở 20 trang. Xem BE-09. Các số trên là mốc đo mới, chưa có số so sánh trước sửa cho render.

Kho 65 ảnh giảm từ 65 xuống tối đa 30 thẻ DOM, giảm 53,8% ở trang đầu. Một GET cho cả phân trang, tìm và xóa bộ lọc. Kích thước danh sách URL từ BE giữ nguyên. Bằng chứng ở s18-before.log, s18-final.log và s18-cross.log.

## S17 · 24/12/2026

Chromium, Vite dev, fixture 20 trang. Mỗi request API được trì hoãn thêm 25 ms. Mỗi vòng xóa cache React Query rồi gọi getEditor, đọc lại ngay từ cache và lưu RawText bằng updatePage. Kết quả 20 vòng trong s17-api-fixed.log. p50 và p95 lấy mẫu thứ 10 và 19 sau sắp xếp. Đơn vị ms.

| Bước | p50 | p95 | Số request một vòng |
|---|---:|---:|---:|
| Dữ liệu editor khi cache trống | 264,4 | 272,7 | 44 GET |
| Đọc lại cùng query khi cache còn hạn | < 0,1 | 0,1 | 0 |
| Lưu có kiểm tra trước và đọc lại | 105,0 | 117,2 | 3 |

Đo tầng dữ liệu trong browser, không gồm tải CSS, render, tương tác hay bộ chọn ảnh. Giao diện đầy đủ S13 có thêm GET thư viện nên tổng 45. Cache nóng là cùng QueryClient, không phải reload. Dùng tests/support/editor-query-sample.js và ca S17 editor query trong tests/content-integration.spec.js. Chưa đo p95 trên staging.

## S16 · 24/12/2026

Mở editor vẫn cần 7/15/25/45 GET cho 1/5/10/20 trang. Mỗi nhóm slot và từ vựng gọi tối đa bốn request đồng thời. [BE-09](../api/BACKEND_ISSUES.md) đề xuất dữ liệu gộp theo truyện. Không bỏ kiểm tra dữ liệu trước publish.

Phần nối dữ liệu giờ tạo Map theo trang, vai và Set mã quiz dùng lại, tránh trải phẳng rồi quét toàn bộ slot cho từng trang. Node so hai thuật toán tạo tập ID với 8 slot/trang, xác nhận cùng kết quả, làm nóng 30 lần rồi lấy trung vị 11 mẫu. Mỗi mẫu gồm 100 lần tạo chỉ mục. Đơn vị ms.

| Trang | Trước | Sau |
|---:|---:|---:|
| 1 | 0,247 | 0,316 |
| 5 | 1,658 | 1,099 |
| 10 | 5,248 | 1,355 |
| 20 | 17,210 | 2,296 |

Một trang có thêm chi phí tạo Map. Đây chỉ là thời gian CPU của đoạn lập chỉ mục. Script và log ở D:/SEP490/outputs/s16-slots.mjs và s16-slots.log.

## S8–S15 · 24/12/2026

Chromium, Vite dev, API bị chặn bằng Playwright. Mỗi cỡ một lần, tính bằng ms. Mở tính đến thao tác chọn Phụ đề, lưu đến nhãn Đã lưu, reload đến khi đọc đúng nội dung vừa nhập. Test S13 trong tests/content-integration.spec.js kiểm tra một PUT, thứ tự GET → PUT → GET, trang khác, URL, nhánh và extensions.

| Trang | GET mở | Mở | Lưu | Reload | So chuỗi trước | So chuỗi sau |
|---:|---:|---:|---:|---:|---:|---:|
| 1 | 7 | 1978 | 246 | 2339 | 2.975 | 0.008 |
| 5 | 15 | 1935 | 240 | 1928 | 12.158 | 0.040 |
| 10 | 25 | 2052 | 274 | 1943 | 23.983 | 0.069 |
| 20 | 45 | 1981 | 422 | 2202 | 47.791 | 0.145 |

Hai cột cuối là phép đo Node riêng của sameCompositionValue trên bản sao chuỗi JSON giống hệt, mỗi trang 150 clip, 60 ảnh, 100 phụ đề, trung vị 7 mẫu, mỗi mẫu 5 lượt toàn bộ trang. So sánh trực tiếp trước khi parse. Khi chuỗi khác vẫn so cấu trúc. Không ngoại suy sang độ trễ mạng hoặc thời gian lưu toàn trang.

Ca S6 ba trang trước và sau đều 11 GET riêng, đổi trang 0, lưu phụ đề 3 request. totalMs nội bộ lần lượt 197,6 và 106,1 ms. Hai lần có tải máy khác nhau, chưa đủ để kết luận tốc độ người dùng. Cần đo thêm cache nóng/lạnh, p95, bộ nhớ và media thật. Log nằm ngoài Git tại D:/SEP490/outputs, gồm web-audit-before-2412/bench.mjs, s15-api.log và stress.log.

## S6 · 23/12/2026

Playwright, Vite dev với StrictMode, fixture ba trang. Không tính auth. Trước tối ưu có 16 GET khi mở editor, gồm 5 yêu cầu khởi tạo lặp cho truyện, trang, vai, quiz và ảnh. `loadEditorQuery` chờ một microtask rồi kiểm tra AbortSignal trước khi tạo nhóm request. Giữ khóa cache theo tài khoản và truyện, không tắt StrictMode.

| Thao tác | Request đo sau sửa |
| --- | --- |
| Mở editor | 11 GET riêng biệt gồm 4 GET dữ liệu truyện, 3 slots, 3 vocabularies và 1 kho ảnh |
| Đổi qua ba trang đã tải | 0 |
| Mở sơ đồ | 1 GET graph |
| Sửa phụ đề và Lưu ngay | 1 GET trang, 1 PUT, 1 GET xác nhận. Không gọi graph |

Mẫu lưu 416 byte sau sửa mất 131,9 ms tại service và 231,1 ms tới khi vẽ xong. Đây là một lượt chạy cục bộ. Chưa đo độ trễ production hoặc upload media thật.

## S2 · 23/12/2026

Playwright chặn API trên máy, truyện ba trang, chỉnh một phụ đề, JSON 416 byte, không tải tệp. Cache editor có sẵn. Test `S2 subtitle save request budget` trong `tests/content-integration.spec.js`.

| Mẫu | Số request | Service | Đến khi vẽ xong |
| --- | ---: | ---: | ---: |
| Trước S2 | 3 | 229,7 ms | 363,2 ms |
| Sau S2, lượt cuối của nhóm 11 ca | 3 | 238,3 ms | 384,4 ms |

Các lượt sau thay đổi dao động 197,4–238,3 ms ở service. Giữ GET trang → PUT trang → GET xác nhận. Không có GET graph hoặc tải lại toàn editor. Các lần đo chạy với tải máy khác nhau, chưa đủ để kết luận về tốc độ thực tế.

Khi cache hợp lệ, tạo/sửa/xóa một lựa chọn cần một yêu cầu ghi và một GET choices của trang nguồn. Đổi trang đầu giữa hai trang dùng hai chuỗi GET → PUT → GET. Nối tuyến tính chỉ ghi các bước còn thiếu. File câu dẫn, audio lựa chọn và icon đã kiểm tra tên trường trên fixture. Chưa đo thời gian upload thật.

Thiếu cache khi gọi trực tiếp updatePage với cùng số trang, test `S2 cold editor logs full refresh separately` ghi nhận 14 request liên quan truyện. Gồm 1 GET kiểm tra chủ, 3 request lưu và 10 GET nạp editor. Loại hai GET subscription-plans của trang khởi tạo fixture. Đây là đường dự phòng, cần giữ currentStory khi gọi từ editor.

## Phép đo cũ

Đo ngày 02/12/2026 trong Vite development, Playwright intercept API, truyện 3 trang. Intercept thêm 50 ms cho mỗi request. Số đo này kiểm chứng chi phí theo số request, không đại diện độ trễ của Backend đang deploy.

```mermaid
sequenceDiagram
  participant UI as StoryPagesPage
  participant Service as contentService
  participant BE as Backend
  participant Cache as Query cache / overlay
  UI->>UI: So sánh draft, serialize CompositionJson khi đổi bố cục
  opt Upload ảnh nền hoặc narration
    UI->>Service: File trong PUT page multipart
  end
  UI->>Service: updatePage(currentStory, payload)
  Service->>BE: GET /storypage-template/page/{pageId} (preflight)
  BE-->>Service: RawText, Status, CompositionJson
  Service->>Service: Kiểm tra xung đột CompositionJson
  Service->>BE: PUT /storypage-template/{pageId} (multipart)
  BE-->>Service: Kết quả ghi
  Service->>BE: GET /storypage-template/page/{pageId} (read-back)
  BE-->>Service: Trang đã lưu, URL ảnh/audio
  Service->>Service: So sánh text, status, JSON, URL file
  alt Cache có editor hiện tại
    Service->>Cache: Thay trang đã xác nhận và extension của slot/quiz
  else Thiếu editor trong cache
    Service->>BE: GET story, all-pages, all-roles, all-quizzes, slots/vocabulary
  end
  UI->>Cache: React Query cập nhật story
  UI->>Cache: Gỡ overlay cũ của trang khi cần, refetch nếu overlay đang che dữ liệu BE
  UI->>UI: Xóa draft nếu không có sửa mới trong lúc request, render trạng thái
```

| Bước | Trước (ms) | Sau (ms) |
| --- | ---: | ---: |
| GET preflight | 58,4 | 114,2 |
| PUT trang | 61,0 | 60,7 |
| GET read-back | 61,3 | 58,0 |
| Refresh editor / cập nhật cache | 153,3 | 1,7 |
| **Tổng service** | **334,0** | **234,6** |

Sai khác ở GET preflight do nhiễu chạy test/browser. Đường cũ có 1 GET story, 1 GET all-pages, 1 GET all-roles, 1 GET all-quizzes và 3 GET slots + 3 GET vocabulary sau hai GET trang và PUT; đường mới bỏ 10 GET đó khi cache editor hợp lệ. Slots/vocabulary trong full refresh chạy song song giới hạn 4; preflight → PUT → read-back vẫn tuần tự. Payload CompositionJson của ca lưu FE: 388 bytes, file: 0 bytes. Đường baseline đo text-only nên không gửi CompositionJson mới, nhưng service giữ JSON đang có từ GET preflight trong PUT. Lần FE lưu gồm 269,2 ms đến khi kết thúc mutation và 59,8 ms đến hai animation frames kế tiếp, tổng 329,0 ms. Không có số đo upload file thật hoặc API thật vì phép đo không dùng tài khoản BE.

Cập nhật tọa độ/scale/flip của slot đã tồn tại dùng `PUT /story-slots/{slotId}` → `GET /story-pages/{pageId}/slots` để xác nhận đúng slot rồi cập nhật cache. Khi thiếu editor trong cache, service vẫn tải toàn bộ editor. Thay đổi rotation/layer/anchor/assetId vẫn ghi vào `CompositionJson` của trang sau slot, theo thứ tự tuần tự để tránh mất extension. Chưa có phép đo latency slot riêng với BE thật.

Trong development, `window.__sketchTaleSaveMetrics` chứa từng lần `updatePage` (`preflightMs`, `putMs`, `readbackMs`, `refreshAndCacheMs`, `totalMs`, kích thước JSON/ảnh/audio) và mẫu `editor-paint` (`serializationMs`, `saveCycleMs`, `renderAfterSaveMs`). Network panel cần dùng để phân tách thời gian upload bytes khỏi thời gian BE xử lý PUT; `putMs` bao gồm cả hai. Đo lại với tài khoản Content Manager và file thật trước khi kết luận bottleneck của BE.

BE cần endpoint có revision/ETag hoặc `If-Match` cho PUT page/slot để chống ghi đè giữa tab hoặc người dùng; GET preflight hiện không atomic với PUT. `PUT /storypage-template/{id}` đang yêu cầu RawText/Status/CompositionJson, nên FE không thể gửi patch chỉ một field. Batch save nhiều page/slot và response page DTO sau PUT sẽ giảm round trip nếu BE cung cấp contract và kiểm tra ghi atomic. Không sửa Backend trong lượt này.

## 30/12/2026 · Đối chiếu workspace Chromium

Playwright Chromium với Vite dev, fixture S13 dùng adapter thật và chặn API cục bộ, chặn media ngoài. Cách chạy trong PowerShell, đặt `$env:STUDIO_CAPTURE='sample'` rồi chạy `npm.cmd run test -- -c playwright.studio.config.js -g 'S13 .* (5|20|50) pages' --output test-results-studio-sample`. Mỗi ô thời gian là một mẫu trước → sau, đơn vị ms. Log gốc trong artifacts/studio/before.log và measured.log.

| Trang | GET mở | Mở đến tab Phụ đề | Chuyển đầu → cuối | Lưu | Reload | Byte tài nguyên khi mở |
|---|---:|---:|---:|---:|---:|---:|
| 5 | 15 → 15 | 5183 → 6888 | 165 → 430 | 439 → 885 | 4807 → 7459 | 30627993 → 30748803 |
| 20 | 45 → 45 | 4968 → 9344 | 216 → 484 | 616 → 1236 | 4670 → 11207 | 30653590 → 30774400 |
| 50 | 105 → 105 | 5463 → 8729 | 269 → 506 | 807 → 1571 | 5751 → 12866 | 30704830 → 30825640 |

Lượt sau chậm hơn trên cả ba cỡ. Lần đo trung gian cùng ngày (after.log) dao động đáng kể, ví dụ mở 20 trang 4609 ms. Chưa cô lập tải máy, thời gian tự cuộn của Playwright hay chi phí Vite nên chưa thể quy toàn bộ chênh lệch cho code hoặc kết luận đã tăng tốc. Tổng transferSize lấy từ PerformanceResourceTiming của trang, gồm module dev, không gồm HTML chính, không đo dung lượng production. GET mở không tính auth. Lưu kiểm chứng một lần GET → PUT → GET và giữ URL, nhánh, extension, trang khác. Chi phí 5 + 2 × số trang theo BE-09 vẫn còn.

S18 trong final.log đổi 40 lần trên 20 trang đã tải, 0 request bổ sung, p50 252 ms và p95 320 ms kể cả hai khung hình. Ba mẫu sau thu gom rác cùng ghi nhận 1651 node DOM và 302 listener. Không suy ra bộ nhớ ổn định lâu dài. Đã kiểm tra kéo, đổi kích thước, lớp, clip, phát và dừng bằng fixture. Chưa có số FPS hay số lần React commit so sánh trước và sau. Không đo độ trễ của Azure hoặc upload thật.

Đồng hồ phát chỉ thông báo cho các view đăng ký. Giữ đồng bộ audio theo requestAnimationFrame và giới hạn cập nhật hình ở 30 Hz. Dải trang dùng lại dữ liệu vai khi chỉ đổi chữ. Khi so bản nháp, bỏ qua các trang và slot có cùng tham chiếu. Tạo trang ở giữa dùng một POST và một lần đổi thứ tự có đọc lại khi cần. Nếu bước hai thất bại phải kiểm tra trang vừa tạo trước khi làm tiếp. Xung đột giữa các phiên vẫn chịu giới hạn BE-10.
