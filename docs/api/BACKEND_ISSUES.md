# Vấn đề API cần xử lý trước nghiệm thu

**30/12/2026 · BE 8bfa99d** · 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE. Các thay đổi Web về đối soát ID và chặn ghi khi ngoại tuyến chưa giải quyết xung đột trên server (BE-24). Có 19 mục mở, chưa xác nhận staging.

**S131 · 30/12/2026** · GET Swagger công khai trên Render trả HTTP 200. Cả 200 cặp phương thức và đường dẫn Web khớp với 240 thao tác trong đặc tả. Chưa có môi trường staging riêng được xác định. Các ca dưới đây chạy trên dữ liệu giả lập.

28/12/2026 · BE main dee9623 có 241 thao tác, thêm BE-21 và BE-22 cần xác nhận trước khi mở rộng sao chép và phát hành. [Kế hoạch Web](../plans/PARENT_CUSTOM_SYNC.md).

Mốc 26/12/2026 · BE main bd129b84adefbeb0eb1a35ae7f97cecc9af02910, HEAD trùng origin/main. Cập nhật BE-04 theo thay đổi từ d95cf4b. Các mục khác giữ mốc kiểm tra riêng. Controller khi đó có 199 thao tác theo script Web. Swagger ngày 24/12 ghi nhận 196 thao tác ở phiên bản trước. Chưa xác nhận bản triển khai mới. Không ghi dữ liệu trên production.

| Mức | P0 | P1 | P2 | P3 |
|---|---:|---:|---:|---:|
| Số việc | 5 | 11 | 3 | 0 |

| API cần bổ sung hoặc xác nhận | Trạng thái |
|---|---|
| Phản hồi khi tạo bản riêng | BE-27, thống nhất mã thành công giữa Swagger và controller |
| Lối ra theo kỹ năng nhân vật | BE-26, phân biệt kết quả xuất bản với đường đọc thực tế |
| Lưu truyện gia đình | BE-24, kiểm tra Draft và phiên bản khi ghi |
| Tiến độ từ vựng theo nguồn | BE-23, cần phân biệt ID mẫu và gia đình |
| Sao chép bố cục và ID | BE-21, kiểm tra tham chiếu khi clone |
| Phát hành truyện gia đình | BE-22, xác nhận phí và phạm vi |
| Hạn mức Azure và giữ bản thu khi sửa | BE-04, cần xác nhận trước khi bật nghe thử trên môi trường thật |
| Áp dụng từ khóa khi tạo nhân vật | BE-20, phân biệt NeedReview và Reject |
| Chống ghi đè khi sửa danh mục | BE-19, kiểm tra phiên bản trong cùng lần ghi |
| Đối soát giao dịch của Admin | BE-15, cần xác nhận nguồn lịch sử giao dịch |
| Đọc trạng thái đơn theo mã đơn | BE-07, chưa thấy GET tương ứng trong source hay Swagger |
| Giới hạn tệp theo từng thao tác | BE-08, cần công bố giới hạn thực tế trên các API hiện có |
| Đọc gộp vị trí nhân vật và từ vựng của truyện | BE-09, đề xuất tối ưu cho editor nhiều trang |
| Phiên bản khi lưu trang | BE-10, đề xuất điều kiện ghi trên GET và PUT trang hiện có |
| Chủ đề và đề xuất cho bé | BE-11, cần phát hiện ghi đồng thời khi thay cả danh sách |
| Lịch sử làm bài | BE-12, cần giữ phiên bản câu hỏi tại thời điểm trả lời |
| Khôi phục hạn mức trong ngày | BE-13, PUT và GET có thể trả hai số phút còn lại khác nhau |

**Trước nghiệm thu** cần xử lý BE-02 và BE-04, thử phiên hết hạn BE-06 và đối soát BE-07 trước khi demo thanh toán. Dùng môi trường kiểm thử với dữ liệu giả, cô lập DB test và thay dịch vụ tính phí bằng stub. Các đường dẫn file dưới đây tương đối với thư mục Controllers của sketch_tale.API, Services của sketch_tale.Application hoặc Repositories của sketch_tale.Infrastructure.

## BE-02 · P0 · DATA_INTEGRITY · Dữ liệu chưa phát hành trong Reader

- **Vai trò và chức năng** Parent, Child đọc truyện và theo nhánh. GET /api/storypage-template/pages/{storyId}, GET /api/storypage-template/page/{id}, GET /api/story-template/stories/{id}.
- **Hiện trạng** StoryPageTemplateRepository.cs GetPagesByStoryIdAsync loại Inactive. StoryPageTemplateService.cs GetPagesByStoryAsync và GetPageByIdAsync không buộc Active toàn cây. Chi tiết chỉ loại đích Inactive, còn nhận đích null. StoryTemplateService.cs GetByIdAsync cần phân biệt chính sách đọc với soạn. Có nguy cơ lộ bản nháp hoặc đi đến trang không đọc được.
- **Yêu cầu** kiểm tra status truyện, trang, nguồn, đích và cùng storyId.
- **Tái hiện và nghiệm thu** fixture truyện Active có một trang Draft, một đích Inactive và một nhánh Active. Reader chỉ thấy nhánh hợp lệ, truy cập trực tiếp không trả nội dung nháp. Sau unpublish không đọc được từ phiên mới.
- **Tạm thời Web** lọc Active và chặn đích lạ. **Xác minh** đã xác nhận bằng source về predicate, chưa xác minh runtime.
- **Bổ sung từ Mobile ngày 25/12** — GET `/api/story-template/{storyId}/quizzes` và GET `/api/story-pages/{pageId}/quizzes`. Trong `StoryQuizTemplateRepository.cs`, `GetQuizzesByStoryIdAsync` loại quiz và trang Inactive, `GetQuizzesByPageIdAsync` loại quiz Inactive. Hai truy vấn chưa bắt buộc toàn bộ cây Active. `StoryQuizTemplateService.cs` cũng kiểm tra Inactive ở truyện hoặc trang nguồn. Đề nghị áp dụng chính sách phát hành cho cả hai API đọc của trẻ.
- **Nghiệm thu quiz** — chuẩn bị truyện Active có trang Active chứa quiz Draft và trang Draft chứa quiz Active. Cả hai quiz đều phải vắng mặt ở API cho trẻ. Kiểm tra cả truy cập theo trang và theo truyện, kể cả sau khi gỡ xuất bản. Mobile lọc theo status và đường đọc trong phiên, nhưng dữ liệu ngoài phạm vi vẫn có thể có trong response. Chưa kiểm thử trên máy chủ.

## BE-04 · P0 · Hạn mức Azure và bảo toàn audio

1. **Đã sửa ở source d5f7bed ngày 29/12.** AudioController nhận IAzureTtsService đúng đăng ký trong Program.cs, đã bỏ phụ thuộc Vbee ở constructor và tắt route Vbee. Chưa xác minh bản deploy.
2. **Còn mở.** Cần BE xác nhận giới hạn văn bản, quota, chi phí và cấu hình Azure cho POST /api/audio/azure.
3. **Giữ bản thu khi sửa.** TtsAudioHelper.TryGenerateAndUploadAsync trả null khi provider hoặc upload lỗi. StoryPageTemplateService.UpdatePageAsync có thể thay URL cũ khi đổi chữ. Kiểm tra tương tự ở quiz, choice và từ vựng. Đề nghị BE phân biệt file tải lên với audio tự sinh, cung cấp cách giữ bản thu, thông báo khi tạo lỗi và tránh xóa file đang dùng nếu chưa có bản thay thế hợp lệ.

**Nghiệm thu trên môi trường riêng** dùng provider giả đếm lần gọi. Kiểm tra Azure qua HTTP khi thiếu cấu hình Vbee, văn bản trống, quá dài, vượt quota và không đủ credit. Ca bị từ chối phải có 0 lần gọi provider và không mất phí. Kiểm tra hai yêu cầu đồng thời, lỗi upload, timeout, gửi lại sau mất phản hồi và GET đối soát. Tạo trang có thu âm rồi sửa rawText khi provider lỗi, xác nhận vẫn khôi phục được bản cũ. Kiểm tra thêm trường hợp chỉ sửa vị trí.

**Web 29/12** không gọi Vbee. Khi thay file, Web cần URL mới để xác nhận. Nếu BE ghi đè cùng URL, cần cung cấp phiên bản file hoặc mã nhận diện thay đổi. Chưa xác minh hành vi này trên staging. Lỗi nghe thử vẫn cho tải file thủ công. [Kế hoạch S1–S3](../plans/CM_AUDIO_SYNC.md).

## BE-06 · P0 · CONTRACT_MISMATCH · Gia hạn sau khi thiết bị ngủ

- **Vai trò và chức năng** mọi phiên đăng nhập. POST /api/auth/refresh-token. AuthController.cs RefreshToken và sketch_tale.API/Program.cs ValidateLifetime.
- **Hiện trạng** khi access token đã hết hạn vượt dung sai, lớp xác thực có thể chặn trước khi xử lý gia hạn. Người dùng có thể phải đăng nhập lại khi đang soạn.
- **Yêu cầu** hỗ trợ gia hạn bằng refresh token còn hiệu lực gắn đúng phiên, kiểm tra khóa tài khoản, rotation và thu hồi. Giữ kiểm tra thời hạn cho API tài nguyên.
- **Tái hiện và nghiệm thu** đồng hồ giả lập hết hạn access. Refresh hợp lệ lấy cặp mới, refresh đã thu hồi hoặc dùng lại bị từ chối. Test hai tab và logout.
- **Tạm thời Web** chủ động gia hạn sớm, phân biệt từ chối phiên và gián đoạn mạng. **Xác minh** đã xác nhận bằng source, chưa xác minh runtime.

## BE-07 · P1 · API_MISSING · Đối soát đơn theo Parent

- **Vai trò và chức năng** Parent quay về từ PayOS. PaymentController.cs CreatePaymentLink, POST /api/payments/create-checkout và POST /api/payments/webhook hiện có. Chưa tìm thấy GET trạng thái đơn theo chủ trong danh sách 196 thao tác.
- **Ảnh hưởng** đọc profile không chứng minh trạng thái của một giao dịch cụ thể, nhất là khi webhook tới chậm.
- **Đề xuất mới** GET trạng thái theo mã đơn, trả orderCode, status, amount, currency, planId, paidAt và trạng thái cấp quyền. BE chốt đường dẫn và enum. Không dùng log credit thay lịch sử thanh toán.
- **Tái hiện và nghiệm thu** mô phỏng webhook sandbox đến trễ và gửi lặp. Kết quả nhất quán với quyền lợi, không cộng tiền hoặc credit hai lần.
- **Tạm thời Web** tải lại profile, không cấp quyền theo query string. **Xác minh** đã đối chiếu source và Swagger, chưa thử thanh toán, cần BE xác nhận contract.

## BE-08 · P2 · NEED_CONFIRMATION · Giới hạn media

- **Vai trò và chức năng** CM lưu narration và âm thanh câu dẫn. PUT /api/storypage-template/{id}. StoryPageTemplateController.cs Update, StoryPageTemplateService.cs UpdatePageAsync, sketch_tale.Infrastructure/Services/CloudinaryService.cs UploadAudioAsync.
- **Hiện trạng** file âm thanh rỗng bị chặn ở service lưu trữ. Chưa xác định giới hạn riêng theo audioFile và choicePromptAudioFile so với tổng multipart hoặc reverse proxy. Người soạn có thể mất thời gian tải trước khi nhận 413.
- **Yêu cầu** công bố byte tối đa theo trường và tổng request, MIME, codec và thời lượng. Trả lỗi xác định field. Không mặc định 25 MiB cho mọi endpoint.
- **Tái hiện và nghiệm thu** stub upload, thử tệp 0 byte, sát ngưỡng, vượt ngưỡng và sai định dạng. Lỗi không ghi đè URL cũ, tệp hợp lệ đọc lại được.
- **Tạm thời Web** giới hạn 25 MiB ở bộ chọn audio là quy tắc FE. **Xác minh** cần BE xác nhận nghiệp vụ và cấu hình triển khai, chưa xác minh runtime.

## BE-09 · P2 · PERFORMANCE · Đọc dữ liệu liên quan của nhiều trang

- **Vai trò và chức năng** Content Manager mở trang Dựng truyện. GET /api/story-pages/{pageId}/slots và GET /api/story-pages/{pageId}/vocabularies. CharacterSlotTemplateController.cs GetSlotsByPage và VocabularyTemplateController.cs GetVocabsByPage.
- **Hiện trạng** hai API nhận một pageId. Với 20 trang, Web cần 40 lần đọc ngoài 5 GET dùng chung. Các yêu cầu đều khác nhau. Khi mạng chậm, người soạn phải đợi nhiều lượt phản hồi trước khi kiểm tra đủ tham chiếu. API tiến độ từ vựng theo trẻ không trả dữ liệu soạn truyện.
- **Đề xuất mới** thêm thao tác đọc gộp theo storyId hoặc mở rộng DTO editor theo tùy chọn. Mỗi phần tử gồm pageId, slots và vocabularies theo DTO hiện có. Trả mảng rỗng cho trang thực sự không có dữ liệu, phân biệt với lỗi tải. BE chốt đường dẫn và giới hạn.
- **Tái hiện và nghiệm thu** dựng truyện 1/5/10/20 trang với slot, từ vựng và trang trống. So từng ID, trạng thái và trường với hai GET cũ. Không lẫn truyện, không thiếu trang. Số lần đọc hai loại dữ liệu không tăng theo từng trang trong cùng một lô. Đo truy vấn DB để tránh chuyển vòng lặp sang server.
- **Tạm thời Web** giới hạn bốn request đồng thời mỗi nhóm và lập chỉ mục slot theo trang. Giữ GET xác minh sau ghi. **Xác minh** đã đối chiếu source và Swagger, đã đếm request trên fixture. Chưa đo độ trễ và số truy vấn DB trên staging.

- **Admin S37** Khi xem báo cáo truyện 20 trang, Web cũng cần 20 GET vị trí nhân vật. Đã giới hạn tải đồng thời và dừng cấp yêu cầu mới nếu có lỗi.

## BE-10 · P1 · DATA_INTEGRITY · Hai phiên ghi đè cùng một trang

**Bổ sung rẽ nhánh, 30/12.** Đổi điểm đầu cần hai PUT /api/storypage-template/{id}. Nếu bước hai lỗi hoặc bị gián đoạn, truyện có thể tạm mất điểm đầu. Với POST /api/storypage-template/{storyId}/page rồi POST /api/story-pages/{pageId}/choice, lỗi bước hai để lại trang chưa nối. Tái hiện bằng fixture từ chối bước hai sau khi xác nhận bước một. Web khôi phục cờ cũ khi biết chắc thao tác bị từ chối, giữ ID trang đã tạo để thử nối lại, dừng khi kết quả ghi không rõ. Đề nghị BE hỗ trợ đổi điểm đầu nguyên tử và khóa chống tạo trùng khi gửi lại yêu cầu.

- **Vai trò và chức năng** Content Manager chỉnh lời kể, phụ đề hoặc bố cục ở hai tab hay hai thiết bị. GET /api/storypage-template/page/{id} và PUT /api/storypage-template/{id}.
- **Hiện trạng** StoryPageTemplateController.cs Update nhận DTO và tệp. StoryPageTemplateService.cs UpdatePageAsync đọc trang theo ID và kiểm tra Inactive. Chưa thấy điều kiện kiểm tra phiên bản của người sửa khi ghi trong luồng này. Hai phiên đều có thể đọc cùng một phiên bản trước khi gửi PUT. Thay đổi đến sau có nguy cơ ghi đè nội dung đã lưu.
- **Đề xuất** GET trả mã phiên bản ví dụ ETag. PUT nhận điều kiện tương ứng qua If-Match. Kiểm tra và cập nhật nguyên tử tại DB, gồm cả thay đổi media. Xử lý tệp tạm nếu có xung đột. Phản hồi 412 khi điều kiện không còn hợp lệ. BE chốt cơ chế, mã lỗi và kế hoạch tương thích các client hiện có.
- **Tái hiện và nghiệm thu** trên DB test, stub kho media, dùng hai phiên hợp lệ của cùng tài khoản. A và B cùng đọc phiên bản 1. A lưu và nhận phiên bản 2. B ghi theo phiên bản 1 phải bị từ chối và GET vẫn trả đúng dữ liệu A. B tải bản mới, đối chiếu và lưu lại thành công. Kiểm tra thêm hai PUT đồng thời.
- **Tạm thời Web** kiểm tra lại bản nháp sau GET, so văn bản gốc và URL tệp sắp thay với trang mới đọc (S18). Nếu đã gửi PUT, Web không thể thu hồi tệp. Dữ liệu mới tại cùng URL cũng có thể không được phát hiện. Hai kiểm tra này không bảo vệ khoảng giữa GET và PUT. **Xác minh** đối chiếu source tại d95cf4b, fixture FE tái hiện thay đổi trước PUT. Chưa xác minh tranh chấp ghi đồng thời trên server triển khai.

## BE-11 · P1 · DATA_INTEGRITY · Ghi đồng thời cài đặt của bé

- **Phạm vi** Parent, GET và PUT /api/child-profiles/{id}/allowed-themes và /api/child-profiles/{id}/story-recommends. ChildProfileController.cs và ChildProfileService.cs, UpdateAllowedThemesAsync và UpdateStoryTemplateRecommendsAsync.
- **Hiện trạng** service xóa liên kết rồi thêm lại theo danh sách trong request. Chưa thấy điều kiện kiểm tra phiên bản. Nếu A và B cùng đọc [X], A thêm Y rồi B gửi [X,Z], lựa chọn Y có thể biến mất.
- **Đề nghị và nghiệm thu** trả phiên bản theo hồ sơ và loại danh sách. Kiểm tra If-Match trong cùng giao dịch ghi, từ chối phiên bản cũ với 412 hoặc hỗ trợ thao tác thêm/bỏ từng mục. Dùng hai phiên cùng Parent trong DB test, kết quả sau xử lý xung đột phải giữ cả Y và Z. Thử thêm tình huống một bên bỏ X.
- **Web S22, S25** lấy danh sách mới trước khi ghi, chỉ ghép phần đã chỉnh, bỏ qua PUT trùng, đọc lại và loại hồ sơ đã xác nhận khỏi lượt thử lại. Vẫn có khoảng trống giữa GET và PUT. Đã kiểm tra source và phản hồi giả lập, chưa kiểm tra giao dịch thật.

## BE-12 · P1 · DATA_INTEGRITY · Lịch sử quiz có thể dùng đáp án mới

- **Phạm vi** Parent, GET /api/child-quiz-answers/child-profiles/{childProfileId}. ChildQuizAnswerService.cs, BuildReadingLogSummaryAsync.
- **Hiện trạng** số câu đúng dựa trên IsCorrect đã lưu nhưng câu hỏi, lựa chọn và chỉ số đáp án đúng lấy từ template hiện tại. Tổng số câu có thể phụ thuộc danh sách quiz hiện tại. Sau sửa hoặc xóa câu, kết quả chi tiết có thể mâu thuẫn với điểm.
- **Đề nghị và nghiệm thu** lưu phiên bản bộ câu hỏi theo readingLog, gồm nội dung, thứ tự lựa chọn, đáp án, số câu và tài nguyên liên quan. Với dữ liệu cũ thiếu phiên bản, trả dấu hiệu không thể đối chiếu. Trên DB test, trả lời rồi đảo lựa chọn, sửa đáp án, bỏ một câu. Đọc lại phải giữ điểm và nội dung cũ hoặc báo thiếu dữ liệu lịch sử rõ ràng.
- **Web S23** kiểm tra số đếm, điểm, khóa trùng. Khi IsCorrect mâu thuẫn với chỉ số hiện tại, giữ kết quả và ẩn nội dung lựa chọn không đáng tin. Không phát hiện được mọi thay đổi giữ nguyên chỉ số. Đã đối chiếu source và fixture, chưa xác minh trên DB.

## BE-13 · P1 · DATA_INTEGRITY · Hạn mức sau khôi phục không nhất quán

- **Phạm vi** Parent, PUT /api/child-daily-usage-logs/child-profiles/{childProfileId}/reset-daily-limits, GET /api/child-daily-usage-logs/child-profiles/{childProfileId}/today và POST /api/child-daily-usage-logs.
- **Bằng chứng source** ChildDailyUsageLogService.cs tại d95cf4b. ResetDailyLimitsAsync đặt số phút còn lại bằng hạn mức và ghi đè giá trị trả về sau khi gọi BuildLogDto. GET hôm nay gọi BuildLogDto, lấy số nhỏ hơn giữa số phút còn lại trên hồ sơ và hạn mức trừ tổng số phút đã dùng trong ngày. Đoạn ghi nhật ký tính lại thời gian theo tổng tích lũy. Khi có thêm nhân vật, số lượt còn lại cũng được tính lại từ tổng ngày.
- **Tái hiện trên DB test** đặt hạn mức 30 phút và 3 nhân vật. Nhật ký hôm nay đã có 600 giây và 1 nhân vật. Khôi phục rồi đọc ngay, chưa phát sinh hoạt động khác. Theo source, PUT trả 30 phút nhưng GET trả 20. Thêm 60 giây và 1 nhân vật, công thức cũ có thể trả 19 phút và 1 lượt.
- **Đề nghị và nghiệm thu** thống nhất ý nghĩa khôi phục giữa hồ sơ, nhật ký, Web và Mobile. Nếu cấp lại trọn hạn mức, dùng mốc sử dụng tại lần khôi phục gần nhất. Ví dụ trên phải trả 30 phút và 3 lượt ngay sau khôi phục, sau hoạt động mới còn 29 phút và 2 lượt. Giữ lịch sử thực dùng 660 giây và 2 nhân vật cho thống kê. Kiểm tra thêm khôi phục lặp, hạn mức bằng 0 và chuyển ngày UTC+7.
- **Web S30** hiển thị số liệu GET, cảnh báo nếu không khớp với PUT, cho kiểm tra lại bằng GET. Không tự bù phút hoặc gửi lại PUT. Đã tái hiện chênh lệch trên fixture Web, chưa chạy trên DB hay bản triển khai.

## BE-15 · P1 · NEED_CONFIRMATION · Đối soát doanh thu của Admin

- **Phạm vi** Admin cần xác định các giao dịch tạo thành số tiền và số lượt trong kỳ. BE-07 dành cho Parent tra cứu đơn của mình.
- **Đối chiếu source d95cf4b** GET /api/admin/dashboard/revenue qua AdminDashboardController.GetRevenue và sketch_tale.Infrastructure/Services/AdminDashboardService.GetRevenueAsync trả tổng và các nhóm theo kỳ, theo gói. PaymentController có tạo link, webhook và hủy link. Chưa thấy GET danh sách giao dịch thanh toán theo kỳ cho Admin. Nhật ký credit không thể xác minh đơn PayOS.
- **Đề nghị** xác nhận có nguồn đối soát nội bộ được phép dùng hay cần GET phân trang dành riêng cho Admin. Nếu cần API, đề xuất bộ lọc fromDate, toDate, status, page, pageSize và kết quả items, totalCount. Mỗi dòng cần mã đơn, trạng thái, số tiền, đơn vị tiền, mã gói và ngày hiệu lực theo cùng quy ước với dashboard. Không trả thông tin ngân hàng hay payload webhook.
- **Nghiệm thu** trên DB test tạo hai đơn thành công khác gói, một đơn hủy và một đơn chờ. Kiểm tra qua biên ngày và qua hai trang. Tổng tiền và số đơn thành công khớp GET revenue theo ngày, tháng và gói. Nếu dùng công cụ nội bộ, cung cấp quy trình đối soát tương đương.
- **Tạm thời Web** chỉ hiển thị tổng hợp, cảnh báo khi chi tiết không khớp tổng trong cùng phản hồi. Chưa đối soát với dữ liệu thật, chưa xác nhận phạm vi nghiệp vụ lịch sử đơn trên Web.

## BE-19 · P1 · DATA_INTEGRITY · Ghi đồng thời trên danh mục, báo cáo và đề xuất

- **Phạm vi** Admin đọc GET /api/subscription-plans/{id} và lưu PATCH cùng đường dẫn. SubscriptionPlanController.Update, SubscriptionPlanService.Update và UpdateSubscriptionPlanDto tại d95cf4b.
- **Hiện trạng** DTO có cả tên, giá, hạn mức, thời hạn và các quyền lợi. Service đọc bản ghi, ánh xạ DTO rồi lưu. Chưa thấy điều kiện phiên bản trong hợp đồng này. Một lần đổi tên có thể đưa giá về bản cũ nếu có thay đổi giữa lúc đọc và ghi.
- **Đề nghị** trả phiên bản qua GET và yêu cầu phiên bản tương ứng khi cập nhật. So sánh ngay tại lần ghi trong DB. Có thể dùng ETag và If-Match, trả 412 khi phiên bản cũ hoặc 409 theo quy ước chung. Xem xét áp dụng cùng cơ chế cho danh mục credit và loại nhân vật.
- **Nghiệm thu** hai Admin giả cùng đọc một gói. A sửa giá, B lưu tên từ phiên bản cũ. Máy chủ từ chối bản cũ, giữ giá A đã lưu. B đọc lại và cập nhật theo phiên bản mới thành công. Lặp với hai yêu cầu đồng thời.
- **Web S49** đọc lại các trường sẽ gửi trước PATCH. Khoảng thời gian giữa GET và PATCH vẫn có thể phát sinh ghi đồng thời. Đã đối chiếu source, chưa thử hai giao dịch trên DB.

- **Mở rộng S58–S60** RestrictedKeywordService.Update cũng ánh xạ DTO sau khi đọc theo id. Thử A cập nhật mô tả hoặc hành động từ khóa sau GET chi tiết của B nhưng trước PATCH khóa của B. Cần từ chối bản cũ và giữ nội dung A đã lưu. Chưa thử trên DB.

- **Mở rộng S92** PATCH /api/char-types/{id} nhận UpdateCharTypeDto. Tại d95cf4b, CharTypeService.Update đọc theo id rồi ánh xạ DTO và lưu. Chưa thấy kiểm tra phiên bản tại đây. Thử A thay đổi canSwim sau lần GET cuối của B, sau đó B khóa bằng DTO cũ. Cần giữ thay đổi của A và từ chối phiên bản cũ. Web đã chặn bản ghi thay đổi trước GET cuối. Chưa kiểm tra đồng thời trên DB.

- **Mở rộng S62** ProhibitedThemeService.Update cũng ánh xạ DTO sau khi đọc theo id. Thử A đổi tên hoặc hành động của chủ đề giữa GET và PATCH khóa của B. Yêu cầu từ chối phiên bản cũ và giữ thay đổi của A. Kiểm tra cả trường hợp chuyển sang Pending. Chưa thử ghi đồng thời tại DB.

- **Ghi đồng thời trên báo cáo và đề xuất** Kiểm tra phiên bản và trạng thái trong cùng giao dịch. Khi hai Admin cùng quyết định, chỉ nhận lần ghi hợp lệ đầu tiên. Kiểm tra thêm trường hợp Parent đổi lý do báo cáo hoặc CM sửa nháp ở hai phiên. Giữ nguyên đối tượng và lý do khi xử lý báo cáo, giữ nguyên action khi duyệt đề xuất.

## BE-20 · P1 · BUSINESS_LOGIC · Chưa phân biệt NeedReview và Reject khi kiểm tra ý tưởng

- **Phạm vi** Child nhập ý tưởng bổ sung khi tạo nhân vật. Admin và Content Manager quản lý từ khóa. POST /api/drawings/generate-character qua DrawingController.GenerateCharacter và DrawingCharacterService.GenerateAsync.
- **Đã sửa một phần ở source 8bfa99d**. DrawingCharacterService.ValidateRestrictedKeywordsAsync chỉ xét từ khóa Active có nội dung. Hai nơi gọi ở dòng 228 và 293 dùng chung bước kiểm tra này. Chưa xác minh staging.
- **Còn mở**. Khi chuỗi khớp, service ném ArgumentException mà chưa phân biệt ModerationAction. Quy tắc NeedReview có thể chặn ý tưởng ngay như Reject.
- **Đề nghị** chốt hành vi NeedReview và thứ tự ưu tiên khi khớp đồng thời với Reject.
- **Nghiệm thu an toàn** dùng unit test với repository giả, thay dịch vụ ảnh và tính phí bằng stub. Thử cùng từ khóa ở từng trạng thái 0 đến 4 với hai giá trị action. Chỉ trạng thái Active tác động quyết định ở bước kiểm tra từ khóa. Với Active, xử lý đúng hành động đã chốt. Kiểm tra sau khi trả nháp và ngừng áp dụng.
- **Web S56** danh mục đang áp dụng của CM chỉ hiện Active. Việc lọc trên giao diện không thay đổi quyết định trong GenerateAsync. Đã kiểm tra source, chưa chạy API tạo nhân vật hay xác minh dữ liệu triển khai.

## BE-21 · P0 · NEED_CONFIRMATION · ID bố cục sau khi sao chép

**S148** · Web kiểm tra mã lời kể trong assets và audioTracks của bố cục trước khi tạo bản riêng. Biện pháp này chỉ chặn thao tác từ Web. Vẫn cần xác nhận trên staging việc ánh xạ ID sau khi sao chép.

**Đối chiếu lại 8bfa99d** · StoryCustomService.CloneFromTemplateAsync tạo ID mới cho trang, slot và quiz. Service đổi ID vai trong slot và đích nhánh nhưng gán trực tiếp CompositionJson từ trang gốc. Chưa thấy ánh xạ lại khóa và tham chiếu nằm trong JSON. ParentReaderModel trên Web kiểm tra slotExtensions và đích animation theo ID thực tế. Bản sao có thể mất bố cục hoặc bị Reader từ chối. Chưa tái hiện trên môi trường thật.

**Web S133** · Đã kiểm tra nội dung và nhánh sau sao chép. Khi danh sách trang không kèm lựa chọn cho trang chưa kết thúc, Web đọc riêng API choices. Bước này chưa xác minh ID trong dữ liệu slot, quiz và animation sau khi sao chép. BE-21 vẫn mở.

**Web S3** · Chỉ cho sao chép khi không phát hiện tham chiếu phụ thuộc ID gốc và danh sách trang vừa tải khớp với bản đang đọc. FE không thể đảm bảo mẫu vẫn giữ nguyên giữa GET kiểm tra và POST. Cần BE xử lý ánh xạ khi clone trong cùng giao dịch. Chưa nghiệm thu trên staging.

**Nghiệm thu** · Sao chép một mẫu có slot xoay, chuyển động, audio native và quiz có phản hồi. GET lại trang, slot và quiz. So sánh slotExtensions, animationClips, quizExtensions và các ID tài sản gắn với trang. Đề nghị BE đổi tham chiếu theo bảng ID khi clone, giữ trường mở rộng và media. Nếu giao FE xử lý, cần bảng ánh xạ nguồn → đích đầy đủ. Không ghép bằng thứ tự.

## BE-22 · P0 · NEED_CONFIRMATION · Phí và phạm vi phát hành truyện gia đình

**S131** · Swagger công khai chưa có thông tin đã thu phí hoặc giá lần phát hành tiếp theo trong StoryCustomDto. Không đủ căn cứ mở lần phát hành có phí.

**Source dee9623** · CustomStoryAccessHelper.EnsureSufficientCreditAsync kiểm tra số dư trước khi clone và một số thao tác chỉnh sửa. StoryCustomService.PublishAsync kiểm tra Active hoặc HasCustomStoryChargeAsync trước khi trừ phí và ghi log. CreditCostRepository.GetCostByFeatureKeyAsync lấy giá CustomStory đang bật, nếu không có dùng giá dự phòng 100. StoryCustomDto chưa cho biết bản này đã thu phí hay mức phải trả lần tiếp theo. GetPublishedCustomStoriesForChildAsync lấy truyện Active theo ParentProfileId, chưa thấy gán riêng từng bé.

**Đề nghị** · Xác nhận phạm vi phát hành cho mọi bé cùng gia đình, quy tắc gỡ rồi sửa, và nguồn để Web biết giá hiệu lực, số dư, trạng thái đã trả phí theo ID trước khi bấm. Có thể bổ sung vào DTO hoặc cung cấp API báo phí. Kiểm tra tính nguyên tử khi hai tab publish đồng thời, thiếu credit, mất phản hồi và publish lại. Mỗi bản chỉ có một lần trừ phí, số dư và log phải khớp. Chưa có bằng chứng runtime về thu trùng.

**Web S5** · Chưa bật lần phát hành có thể thu phí. GET /credit-costs chỉ cung cấp giá niêm yết. GET /auth/profile dùng parentProfile.remainingMonthlyCredit của tài khoản hiện tại. Chỉ mở xuất bản lại nếu GET /credit-transaction-logs/parent-profile/{id} có đúng một dòng Spend của Parent cho CustomStory, số dư trước và sau khớp số tiền, mô tả kết thúc bằng (StoryCustomId: {id}) giống source. Web xác nhận lại trước và sau POST. Đây là cách đối chiếu tạm, không có bảo đảm giao dịch giữa các yêu cầu. Cần BE trả trạng thái đã thu phí theo storyId, phí phải trả và hỗ trợ điều kiện từ chối POST nếu phí thay đổi.

## BE-23 · P1 · NEED_CONFIRMATION · Lọc tiến độ từ vựng truyện gia đình

- Source dee9623, ChildVocabularyProgressService.cs. GetProgressByChildIdAsync trả cả hai nguồn qua các trường vocabularyTemplateId, storyTemplateId và storyPageTemplateId. GetProgressByChildAndStoryAsync và GetProgressByChildAndPageAsync chỉ tra dữ liệu mẫu.
- Web lọc tại chỗ trong danh sách có tiến độ của bé. Không thể tách hai nguồn nếu trùng ID, cũng không thể suy ra tổng số từ chưa tương tác trong truyện.
- Đề nghị BE trả sourceType và ID theo nguồn, xác nhận cách lọc theo truyện và trang tùy chỉnh. Kiểm tra một bé có cả hai loại truyện, đối chiếu từng từ với API tổng hợp. Giữ id bản ghi tiến độ riêng để đặt lại.

## BE-24 · P1 · DATA_INTEGRITY · Trạng thái và xung đột khi chỉnh sửa truyện gia đình

**S137** · Web chặn xuất bản hoặc xóa khi trình sửa ở tab khác còn thay đổi chưa lưu trong cùng hồ sơ trình duyệt có Web Locks. BE vẫn cần kiểm tra trạng thái và phiên bản ngay lúc ghi để xử lý các thiết bị khác nhau.

**S134** · Hai phiên độc lập có thể cùng vượt qua bước đọc trước khi ghi. Web đã xử lý 409 và 412 trong fixture, giữ phần nhập tạm và không gửi lại tự động. Cần xác nhận điều kiện phiên bản khi ghi trên staging.

Source dee9623 · CustomStoryAccessHelper.GetOwnedStoryAsync kiểm tra chủ truyện. Trong StoryCustomService.UpdateAsync và StoryPageCustomService, chưa thấy điều kiện Draft hoặc kiểm tra phiên bản ở mọi thao tác sửa, xóa, đổi thứ tự. UpdateStoryCustomDto và UpdateStoryPageCustomDto không có trường phiên bản. Chưa thử ghi trên máy chủ.

Web S4 kiểm tra chủ sở hữu, trạng thái, dữ liệu mới nhất và khóa ghi theo tài khoản và truyện trong các tab có Web Locks. Vẫn có khoảng trống giữa GET và ghi, nhất là khi dùng nhiều thiết bị. Cần BE xác nhận quy tắc sửa truyện Active, từ chối thay đổi bản đã phát hành nếu yêu cầu gỡ trước, và hỗ trợ kiểm tra phiên bản trong giao dịch. Khi hai phiên lưu cùng bản cũ, trả 409 hoặc 412 cho lần lưu sau. Kiểm tra cả trường hợp một phiên phát hành trong lúc phiên khác đang sửa trang.

## BE-26 · P1 · BUSINESS_LOGIC · Vòng lặp có lối ra yêu cầu kỹ năng

- **Endpoint** GET /api/storypage-template/{storyId}/graph và POST /api/story-template/{storyId}/publish. Đối chiếu StoryGraphValidator.ValidateCore, chưa thử trên server.
- **Hiện trạng và ảnh hưởng** Kiểm tra có đường đi không điều kiện ở mỗi trang và kiểm tra tới đích trên tất cả lựa chọn có thể cùng đạt dù nhân vật thường không thể tới kết thúc.
- **Tái hiện** Tạo fixture có trang đầu 1 đi tới 2, trang 2 đi lại 1, cả hai hướng đều tự do. Chỉ lựa chọn từ 2 tới kết thúc 3 yêu cầu bay. Thử với nhân vật không biết bay.
- **Đề nghị** Trả thêm cảnh báo theo kỹ năng khi duyệt ngược từ kết thúc qua các lựa chọn khả dụng. Cần chốt chính sách phát hành với sản phẩm.
- **S131** · tests/reader-branches.test.mjs kiểm tra vòng 1 → 2 → 1, chỉ có đường từ 2 đến kết thúc yêu cầu bay. Nhân vật chỉ biết bơi bị chặn ngay tại 1. Khi bật khả năng bay, cả ba trang đều có đường tới kết thúc. Chưa thử publish trên server.
- **Web tạm thời** Dùng readerGraph để cảnh báo và khóa hướng không thể kết thúc khi thử đọc. Không thêm điều kiện chặn xuất bản ở Web.

## BE-27 · P2 · CONTRACT_MISMATCH · Mã phản hồi khi sao chép truyện

- **POST /api/story-custom/clone-from-template**. Ngày 30/12/2026, đặc tả [Swagger Render](https://sketch-tale-be.onrender.com/swagger/v1/swagger.json) chỉ khai báo 200. StoryCustomController.CloneFromTemplate tại 8bfa99d dòng 87 dùng CreatedAtAction, tương ứng 201. Chưa gửi POST lên Render.
- **Ảnh hưởng**. Nếu nhận 200, Web chưa xác nhận tạo thành công và hướng dẫn kiểm tra danh sách truyện gia đình. Người dùng có thể phải tự tìm bản nháp dù server đã tạo xong. Đây là sai khác giữa tài liệu và code, chưa xác nhận lỗi trên bản triển khai.
- **Nghiệm thu**. Trên staging, sao chép một mẫu thử một lần và đối chiếu mã HTTP, ID trong StoryCustomDto, Location và GET trả đúng bản nháp. Thống nhất mã thành công với đặc tả OpenAPI. Nếu dùng 201, khai báo phản hồi 201 kèm kiểu DTO.
- **Web S132**. Fixture 201 trả ID được kiểm tra lại bằng GET. Khi nhận 200 hoặc mất phản hồi, Web đọc lại danh sách và không tự gửi POST lần hai. Xem tests/parent-live-profiles.spec.js.
