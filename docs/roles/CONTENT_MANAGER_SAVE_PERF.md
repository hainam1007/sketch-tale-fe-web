# Content Manager: luồng lưu trang và phép đo FE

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
