# Kiểm tra Web SketchTale · 31/12/2026

## S179 · 31/12/2026 · Câu hỏi đến muộn khi đang nghe hoặc thao tác

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Trước sửa, 6/10 ca mới chưa đạt. Sửa 2 P2, không ghi nhận P0, P1 hoặc P3.

- **P2 · Bài tập ngắt lượt nghe**. Khi câu hỏi tải xong sau khi kết thúc trang, hộp thoại từng tự mở, dừng lượt nghe lại hoặc âm thanh phát âm từ vựng. Web nay giữ âm thanh đang chạy và hiện nút Bắt đầu ôn tập. Khi người đọc chọn nút này, âm thanh dừng để tránh phát chồng với bài tập.
- **P2 · Hộp thoại giành focus**. Khi người đọc đang xem nghĩa của từ, đặt focus ở Trang tiếp theo hoặc thanh âm lượng, Web từng tự chuyển focus vào câu hỏi. Nay các thao tác này giữ focus. Quy tắc cũng áp dụng khi câu hỏi đã có sẵn và người đọc mở nghĩa của từ trước lúc lời kể kết thúc.

**Luồng giữ nguyên**. Khi lượt phát đã kết thúc và focus vẫn ở nút phát, câu hỏi tải xong sẽ mở như trước. Khi mở bài bằng nút Bắt đầu ôn tập, người đọc có thể nhấn Esc, tiếp tục và hoàn thành. Khi đã chuyển trang hoặc danh sách trống, không hiện bài của trang cũ.

**Đối chứng**. Lượt before.log dùng đồng hồ mô phỏng tiến 30 giây, chạm ngưỡng hết hạn của API. Không dùng lượt này để tính lỗi. Lượt baseline.log trên bản cũ tiến 5 giây cho trang mẫu dài 3 giây, ghi nhận cả 6 trường hợp bị gián đoạn đều có hộp thoại tự mở. Lượt sau sửa dùng cùng kịch bản 5 giây.

**Giới hạn**. Chromium cục bộ với HTTP giả lập, đồng hồ mô phỏng và WAV im lặng. Đã kiểm tra trạng thái phát, tạm dừng và focus. Chưa nghiệm thu chất lượng nghe, thiết bị thật, trình đọc màn hình hoặc staging. Không đo cải thiện hiệu năng. Không phát sinh yêu cầu API mới, còn 19 mục BE mở.

**Kiểm thử**. Đạt 40/40 ca Chromium riêng biệt gồm 10 ca mới và 30 ca hồi quy. Đạt 130/130 kiểm thử Node, lint, git diff --check và build trong 759 ms. Đối chiếu 202 thao tác Web với 240 thao tác BE, không lệch phương thức hoặc đường dẫn. Xem D:/SEP490/outputs/S179 gồm baseline.log, after.log, regression.log và build.log.

**S180**. Kiểm tra bài tập đến khi đang mở phần đề xuất truyện, chuyển tab hoặc rời cửa sổ, rồi quay lại trình đọc. Kiểm tra focus và âm thanh khi người đọc mở bài sau đó.

## S178 · 31/12/2026 · Thử lại bằng bàn phím và phản hồi đến muộn

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Trước sửa, 4/12 ca mới chưa đạt. Sửa 2 P2, không ghi nhận P0, P1 hoặc P3. Sau đó bổ sung hai ca dùng chuột và kiểm tra bấm phím liên tiếp khi đang tải.

- **P2 · Mất focus khi thử lại thất bại**. Nút thử lại biến mất trong lúc chờ phản hồi. Khi thao tác bằng bàn phím, Web nay đưa focus tới thông báo đang tải. Nếu API lỗi lần nữa, focus trở lại nút thử lại. Đã mô phỏng hai lần thử lại thất bại trước khi thành công. Nhấn thêm Enter và phím cách trong lúc chờ không gửi thêm yêu cầu.
- **P2 · Mất focus sau khi tải thành công**. Khi chưa đến lúc mở bài tập, thử lại câu hỏi thành công đưa focus về vùng đọc. Thử lại từ vựng thành công đưa focus về lời kể. Nếu đã chuyển focus sang nút Trang tiếp theo, Web giữ nguyên vị trí đó. Thao tác chuột không tự chuyển focus sang thông báo hay vùng đọc.

**Phản hồi muộn**. Các ca chuyển trang và rời trình đọc đã đạt trước sửa. Giữ phản hồi của trang 1 đến khi trang 2 hoặc thư viện xuất hiện rồi mới cho ứng dụng xử lý. Khi chuyển trang, cả phản hồi thành công lẫn lỗi 503 đến muộn đều không làm hiện lại lỗi hoặc nội dung của trang 1. Đã kiểm tra đúng từ vựng và phát đến câu hỏi của trang 2. Khi rời trình đọc, phản hồi thành công đến muộn không mở lại trình đọc.

**Giới hạn**. Chromium cục bộ với HTTP giả lập, trì hoãn trả kết quả fetch trong trình duyệt. Chưa xác minh mạng thật, thiết bị thật, trình đọc màn hình hay staging. Không đo cải thiện hiệu năng. Không phát sinh yêu cầu API mới, còn 19 mục BE mở.

**Kiểm thử**. Đạt 41/41 ca Chromium riêng biệt gồm 14 ca mới và 27 ca hồi quy. Đạt 130/130 kiểm thử Node, lint, git diff --check và build trong 588 ms. Đối chiếu 202 thao tác Web với 240 thao tác BE, không lệch phương thức hoặc đường dẫn. Xem D:/SEP490/outputs/S178 gồm before.log, after.log, final.log, regression.log và build.log.

**S179**. Kiểm tra bài tập tải xong sau khi lời kể kết thúc, khi người đọc đang xem nghĩa của từ, nghe lại hoặc đã chuyển focus sang điều khiển khác.

## S177 · 31/12/2026 · Khôi phục bài tập và từ vựng sau lỗi tải lại

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Trước sửa, 10/11 ca mới chưa đạt. Ghi nhận 2 P1, không ghi nhận P0, P2 hoặc P3 riêng biệt.

- **P1 · Bài tập cũ che thao tác thử lại**. Khi tải lại câu hỏi thất bại, hộp thoại vẫn cho chọn đáp án theo dữ liệu cũ, trong khi nút thử lại nằm phía sau. Bài đã tạm dừng vẫn có thể mở lại. Web nay đóng hộp thoại và ẩn nút tiếp tục cho đến khi có dữ liệu hợp lệ. Giữ tiến độ trong cùng lượt đọc. Khi tải thành công, câu không đổi giữ đáp án, câu thay đổi yêu cầu trả lời lại, bài đang tạm dừng vẫn chờ người đọc tiếp tục.
- **P1 · Nghĩa cũ vẫn xuất hiện khi tải lại lỗi**. Web từng giữ phần giải nghĩa và các từ gạch chân dù yêu cầu mới thất bại. Web nay giữ nguyên lời kể và ẩn phần từ vựng lỗi. Sau khi tải lại thành công, chọn từ để xem nghĩa mới.

**Trải nghiệm**. Tách thông báo tải câu hỏi và từ vựng. Khi thử lại lúc mất mạng, Web báo sẽ tải khi có mạng. Trong lúc chờ phản hồi, nút thử lại được thay bằng trạng thái đang tải. Người đọc vẫn có thể chuyển trang khi một hoạt động gặp lỗi. Ca cả hai API cùng lỗi ở lần tải đầu và khôi phục độc lập đã đạt từ trước khi sửa.

**Đối chứng**. Dùng Chromium, HTTP giả lập, phản hồi 503, dữ liệu sai trang, đồng hồ mô phỏng và chuyển trạng thái mạng. Lượt after.log có 5 ca bài tập không đạt do giả định chỉ có một yêu cầu khi mở trang. Trong final.log, ghi nhận hai lượt gọi ban đầu ở môi trường phát triển. Kiểm thử nay đếm riêng từng giai đoạn, yêu cầu đúng một lượt khi kết nối lại và một lượt khi thử lại. Chạy lại ba ca bằng Vite Preview trên bản build cô lập, mỗi ca chỉ có một lượt gọi ban đầu cho API đang kiểm tra. Không suy rộng kết quả này sang bản triển khai.

**Giới hạn**. Chưa nghiệm thu staging, thiết bị thật hoặc đo cải thiện hiệu năng. Không phát sinh yêu cầu API mới, còn 19 mục BE mở.

**Kiểm thử**. Đạt 39/39 ca Chromium riêng biệt gồm 11 ca mới và 28 ca hồi quy. Ba ca chạy lại trên bản build đều đạt, không cộng trùng. Đạt 130/130 kiểm thử Node, lint, git diff --check và build Web trong 1,66 giây. Bản build riêng của môi trường kiểm thử có cảnh báo thời gian xử lý worker 7,7 giây. Đối chiếu 202 thao tác Web với 240 thao tác BE, không lệch phương thức hoặc đường dẫn. Xem D:/SEP490/outputs/S177 gồm before.log, after.log, final.log, regression.log, bundle-check.log và build.log.

**S178**. Kiểm tra phản hồi đến muộn khi đổi trang hoặc rời trình đọc trong lúc thử lại, lỗi liên tiếp và vị trí focus sau khi phục hồi.

## S176 · 31/12/2026 · Tiến độ khi danh sách câu hỏi thay đổi

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Trước sửa, 7/11 ca mới chưa đạt. Ghi nhận 2 P1 và 2 P2, không ghi nhận P0 hoặc P3.

- **P1 · Lặp hoặc bỏ sót câu hỏi**. Sau khi hoàn thành câu Một và chọn đáp án cho câu Hai, chèn câu ở đầu từng đưa người đọc về câu Một. Đảo danh sách thành Ba, Hai, Một khiến bước tiếp theo lặp lại câu Một thay vì đến câu Ba. Xóa câu Một có thể đẩy người đọc sang câu Ba. Web giữ câu đang làm theo ID và giữ đáp án nếu nội dung không đổi, kể cả khi tạm dừng. Nếu câu đang làm bị gỡ, Web chọn câu chưa hoàn thành đầu tiên theo thứ tự mới.
- **P1 · Tính cả câu đã sửa vào tiến độ**. Khi câu Một đã hoàn thành được sửa, bộ đếm cũ vẫn hiện Câu 2 / 3 dù có ba câu cần làm. Web ghi nhớ phiên bản câu hỏi khi người đọc xác nhận chuyển tiếp hoặc hoàn thành. Chỉ tính câu còn trong danh sách và khớp phiên bản đã làm. Giữ câu đang trả lời rồi quay lại câu đã sửa.
- **P2 · Thiếu cách mở câu mới sau khi hoàn thành**. Nếu có câu mới trong cùng lượt xem trang, Web hiện Tiếp tục ôn tập để người đọc chủ động mở phần còn lại. Không tự bật hộp thoại.
- **P2 · Mất focus khi tạm dừng**. Nếu toàn bộ câu hỏi bị gỡ khi nút Tiếp tục ôn tập đang có focus, nút biến mất và Web trả focus về điều khiển đã mở trước đó.

**Phạm vi**. Dùng Chromium, HTTP giả lập và đồng hồ mô phỏng. Kiểm tra tải lại riêng danh sách câu hỏi sau khi kết nối lại. Các ca xác nhận trang truyện chỉ được tải một lần và không có yêu cầu ghi ngoài đăng nhập giả lập. Tiến độ chỉ tồn tại trong lượt xem trang hiện tại, không ghi điểm hay đồng bộ qua F5. Chưa xác minh trên staging hoặc thiết bị thật. Không đo cải thiện hiệu năng. Không phát sinh yêu cầu API mới, còn 19 mục BE mở.

**Kiểm thử**. Đạt 30/30 ca Chromium riêng biệt gồm 11 ca mới và 19 ca hồi quy. Đạt 130/130 kiểm thử Node, lint, git diff --check và build trong 1,45 giây. Đối chiếu 202 thao tác Web với 240 thao tác BE, không lệch phương thức hoặc đường dẫn. Xem D:/SEP490/outputs/S176 gồm before.log, after.log, regression.log và build.log.

**S177**. Kiểm tra lỗi tải lại bài tập và từ vựng khi đang đọc, thông báo lỗi, thao tác thử lại và dữ liệu cũ sau khi kết nối lại.

## S175 · 31/12/2026 · Bàn phím, từ vựng và ôn tập trong trình đọc

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 2 P1 và 3 P2. Không ghi nhận P0 hoặc P3.

- **P1 · Chấm lại lựa chọn cũ theo câu hỏi mới**. Khi bài tập được cập nhật mà vẫn dùng cùng ID, Web từng giữ lựa chọn và hiển thị kết quả theo đáp án mới. Trình đọc nay bỏ lựa chọn cũ nếu nội dung câu hỏi, phương án, đáp án hoặc tư liệu thay đổi. Người đọc trả lời lại từ đầu. Đây là bài luyện tập cục bộ, không ghi điểm.
- **P1 · Giải nghĩa không còn đúng**. Khi chỉ tải lại từ vựng, phần giải nghĩa từng giữ dữ liệu cũ dù nghĩa đã đổi hoặc từ đã bị gỡ. Web đối chiếu lần xuất hiện đã chọn với nội dung hiện tại, cập nhật nghĩa hoặc đóng phần giải nghĩa. Nếu nút đã mất, focus về lời kể.
- **P2 · Từ lặp trong lời kể**. Mở lần xuất hiện thứ hai từng đánh dấu cả hai lần là đang mở. Web nay đánh dấu đúng một nút, đưa focus đến nút đóng và trả focus về đúng từ khi đóng bằng Esc hoặc phím cách.
- **P2 · Esc tác động nhiều lớp**. Khi hộp thoại ôn tập mở, Esc từng đóng cả phần từ vựng hoặc thu nhỏ màn hình bên dưới. Nay Esc chỉ tạm dừng bài tập và đưa focus tới Tiếp tục ôn tập.
- **P2 · Mất focus sau khi ôn tập hoặc tải lại**. Khi mở lại bài đang trả lời, focus về lựa chọn đã đánh dấu. Khi hoàn thành hoặc câu hỏi bị gỡ, Web khôi phục focus về điều khiển trước đó nếu còn khả dụng. Khi tải lại toàn bộ truyện, Web đưa focus về vùng đọc nếu phần đang có focus bị gỡ và người dùng chưa chuyển sang nơi khác.

**Đối chứng**. Lượt before.log có 9/11 ca chưa đạt. Lượt này tải lại cả truyện, có thể che lỗi lưu lựa chọn cũ. Đã tách 4 ca chỉ tải lại dữ liệu từ vựng hoặc câu hỏi trong partial.log và bổ sung 2 ca tải lại toàn bộ truyện trong baseline.log. Trên bản cũ, 12/13 ca riêng biệt chưa đạt với cách kiểm tra cuối cùng. Ca chọn sai, thử lại và Để sau đã đạt từ đầu.

**Giới hạn**. Chromium cục bộ với HTTP và đồng hồ mô phỏng. Chưa nghiệm thu thiết bị thật, trình đọc màn hình, trình duyệt khác hoặc staging. Chưa đo cải thiện hiệu năng. Không phát sinh yêu cầu API mới, còn 19 mục BE mở.

**Kiểm thử**. Đạt 31/31 ca Chromium riêng biệt gồm 13 ca mới và 18 ca hồi quy. Chạy lại 7 ca từ vựng sau khi xử lý cảnh báo lint, không cộng trùng. Đạt 130/130 kiểm thử Node, lint, git diff --check và build trong 1,92 giây. Đối chiếu 202 thao tác Web với 240 thao tác BE, không lệch phương thức hoặc đường dẫn. Xem D:/SEP490/outputs/S175 gồm before.log, partial.log, baseline.log, final.log, regression.log, verify.log và build.log.

**S176**. Kiểm tra thứ tự và tiến độ khi thêm, gỡ hoặc đảo thứ tự nhiều câu hỏi trong lúc đang làm bài và khi tạm dừng.

## S174 · 31/12/2026 · Điều hướng trình đọc bằng bàn phím

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Trước sửa, 9/11 ca mới chưa đạt. Ghi nhận 3 P2, không ghi nhận P0, P1 hoặc P3.

- **P2 · Mất điểm thao tác sau khi đổi trang**. Khi dùng Enter hoặc phím cách để đi tiếp, quay lại, chọn nhánh hay đọc lại, vùng đọc mới chưa nhận focus. Bản sửa đặt focus vào vùng có nhãn số trang, hiện viền và cho Tab đến nút Phát truyện. Áp dụng cho trình đọc của phụ huynh và phần xem trước trong thư viện, kể cả sau khi trang đang đọc bị gỡ. Mở trang lần đầu và bấm chuột không tự chuyển focus vào vùng đọc.
- **P2 · Nút thu nhỏ ra khỏi màn hình**. Ở 1366 × 768, sau khi mở rộng, mép trên nút nằm tại khoảng 901 px tính từ đầu vùng nhìn thấy. Khi đổi chế độ, nếu nút có focus, Web cuộn vừa đủ để giữ nút trong tầm nhìn. Esc đóng phần mở rộng và giữ focus trên nút.
- **P2 · Thanh điều khiển tràn trên màn hình hẹp**. Ở 320 × 720, nội dung thanh điều khiển rộng 265 px trong vùng 250 px. Chỉ khoảng 55% nút thu nhỏ còn nhìn thấy. Sau lần chỉnh cuộn đầu tiên, nút đã vào tầm nhìn nhưng phép đo vẫn phát hiện tràn 15 px. Web nay chia điều khiển thành hai hàng khi chiều rộng nội dung thanh điều khiển dưới 280 px. Giữ thứ tự Tab từ tiến độ đến phát, tắt tiếng, âm lượng và mở rộng.

**Phạm vi**. Chromium cục bộ với HTTP giả lập, màn hình 320 × 720, 390 × 720 và 1366 × 768. Dùng Playwright đặt focus vào nút bắt đầu trước khi gửi phím. Đo focus, viền, thứ tự Tab, phần nút nhìn thấy và tràn ngang. Chưa xác minh trình đọc màn hình, thiết bị thật, trình duyệt khác hoặc staging. Không đo cải thiện hiệu năng. Không phát sinh yêu cầu API mới, còn 19 mục BE mở.

**Kiểm thử**. Đạt 41/41 ca Chromium riêng biệt gồm 11 ca mới và 30 ca hồi quy. Đạt 130/130 kiểm thử Node, lint, git diff --check và build trong 2,13 giây. Khớp phương thức và đường dẫn của 202 thao tác Web trong 240 thao tác BE. Xem D:/SEP490/outputs/S174 gồm before.log, metrics.log, after.log, layout.log, layout2.log, final.log, regression.log và build.log.

**S175**. Kiểm tra bàn phím trong bài tập và từ vựng khi đọc truyện, đóng bằng Esc, trả focus về nút mở và xử lý khi nội dung đổi trong lúc hộp thoại mở.

## S173 · 31/12/2026 · Đọc tiếp khi trình duyệt không ghi được lịch sử

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 2 P1, 1 P2 và 1 P3. Không ghi nhận P0.

- **P1 · Mở trực tiếp trình đọc**. Khi mô phỏng SecurityError trong lúc đánh dấu phiên đăng nhập, React Router chuyển sang màn hình lỗi. Web nay cho phép tiếp tục đọc và ghi thông tin phiên cùng vị trí trong một lần cập nhật. Nếu vẫn bị từ chối, Web không lưu vị trí thiếu thông tin phiên.
- **P1 · Mở từ thư viện**. Khi mô phỏng QuotaExceededError lúc lưu vị trí nút mở truyện, thao tác điều hướng bị ngắt. Web vẫn mở truyện khi không ghi được vị trí nút. Lúc quay lại, trình duyệt có thể không khôi phục đúng vị trí cuộn.
- **P2 · Vị trí đọc không lưu được**. Trước đây khi cập nhật thất bại, người đọc không biết F5 có thể đưa họ về trang cũ. Cả trình đọc và phần xem trước nay hiện cảnh báo, tự bỏ cảnh báo khi lưu thành công ở trang tiếp theo. Đã kiểm tra F5 trở lại trang 3 sau khi trang 2 bị từ chối ghi.
- **P3 · Lịch sử thừa sau khi đổi cấu trúc truyện**. Khi truyện phân nhánh chuyển thành tuyến tính, trang đang đọc vẫn đúng nhưng Web còn lưu đường đi cũ. Web nay chỉ giữ ID trang hiện tại. Trang trước theo thứ tự mới. Nếu trang hiện tại đã bị xóa, người đọc có thể chọn Đọc lại từ đầu.

**Hai ca đã đạt trước sửa**. Nạp sẵn 20.001 ID tương ứng 10.000 vòng lặp, tải lại, chọn nhánh đến kết thúc, tải lại rồi lùi ba bước và đọc lại từ đầu. Với WAV im lặng, F5 giữ trang nhưng không tự phát, tiến độ về 0. Phát, tạm dừng, phát tiếp và đổi trang đều hoạt động. Không đo chất lượng âm thanh hay tốc độ thao tác liên tục qua 10.000 vòng.

**Đối chứng**. Hai ca đổi cấu trúc trong before.log và after.log thiếu trường dữ liệu mẫu. Đã sửa mẫu và chạy lại hai ca trên bản Web cũ trong baseline.log. Tổng cộng 5/8 ca chưa đạt trước sửa khi dùng mẫu hợp lệ.

**Giới hạn**. Chromium cục bộ, HTTP giả lập. Mô phỏng từ chối ghi bằng ngoại lệ ở replaceState, chưa đo giới hạn thực tế từng trình duyệt hoặc kiểm tra trường hợp trình duyệt bỏ qua lệnh mà không báo lỗi. Chưa nghiệm thu staging hay thiết bị thật. Không phát sinh yêu cầu API mới, còn 19 mục BE mở.

**Kiểm thử**. Đạt 51/51 ca Chromium riêng biệt gồm 8 ca mới và 43 ca hồi quy, kể cả đóng Chromium và khôi phục phiên demo. Đạt 130/130 kiểm thử Node, lint, git diff --check và build trong 585 ms. Đối chiếu 202 thao tác Web với 240 thao tác BE, không lệch phương thức hoặc đường dẫn. Xem D:/SEP490/outputs/S173 gồm before.log, baseline.log, final.log, regression.log, native.log và build.log.

**S174**. Kiểm tra thao tác bàn phím, vị trí focus sau khi chuyển trang, chọn nhánh, đọc lại và thoát chế độ mở rộng trên màn hình hẹp.

## S172 · 31/12/2026 · Khôi phục vị trí đọc trong lịch sử trình duyệt

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 1 P1, 1 P2 và 1 P3. Không ghi nhận P0. Trước sửa, 8/10 ca tích hợp mới không đạt. Mở URL trong tab mới và đổi tài khoản đã đạt từ đầu.

- **P1 · Mất lịch sử lựa chọn**. F5 đưa người đọc về đầu truyện và làm mất đường đi qua các nhánh. Web lưu chuỗi ID trang theo từng mục lịch sử, kể cả khi một trang xuất hiện nhiều lần. Sau khi tải lại, nút Trang trước đi ngược đúng từng bước. Nếu trang bị gỡ hoặc lựa chọn yêu cầu kỹ năng chưa có, Web giải thích và cho Đọc lại từ đầu. Đã kiểm tra F5 lần nữa sau khi bắt đầu lại.
- **P2 · Mất vị trí xem**. Trình đọc tuyến tính và phần xem trước ở trang chi tiết giữ ID trang qua F5. Đã kiểm tra Back và Forward trong trình đọc, mở URL mới bắt đầu từ trang đầu và tài khoản khác không tiếp tục lượt đọc cũ.
- **P3 · Nhãn trang demo**. Ca khôi phục phiên ban đầu dừng trước khi đóng trình duyệt vì nhãn hỗ trợ hiện Trang undefined. Khi dữ liệu thiếu số trang, vùng phát dùng thứ tự trang trong truyện hoặc nhãn Trang truyện nếu không xác định được vị trí.

**Khôi phục phiên**. Dùng hồ sơ Chromium thử nghiệm riêng với --restore-last-session, đóng trình duyệt tại trang 2 rồi mở lại cùng hồ sơ. Truyện demo hiện trang 2 và có thể quay về trang 1. Kịch bản độc lập lưu cùng bằng chứng. Web không thêm vị trí đọc vào URL hay gửi lên máy chủ. Khi trình duyệt từ chối ghi lịch sử, người dùng vẫn đọc tiếp được nhưng lần khôi phục sau có thể thiếu bước mới nhất.

**Giới hạn**. Dùng HTTP giả lập và dữ liệu demo cục bộ. Chưa nghiệm thu staging, trình duyệt khác, thiết bị thật hoặc đồng bộ giữa thiết bị. Không khôi phục mốc phát âm thanh. Không đo cải thiện hiệu năng. Không phát sinh yêu cầu API mới, còn 19 mục BE mở.

**Kiểm thử**. Đạt 43/43 ca Chromium riêng biệt gồm 10 ca S172, 29 ca hồi quy, 3 ca thư viện demo và 1 ca khôi phục phiên. Đạt 130/130 kiểm thử Node, lint, git diff --check và build trong 791 ms. Đối chiếu 202 thao tác Web với 240 thao tác BE, không lệch phương thức hoặc đường dẫn. Xem D:/SEP490/outputs/S172 gồm before.log, verify.log, regression.log, native.log, final.log và build.log.

**S173**. Kiểm tra vòng lặp dài, giới hạn ghi lịch sử, chuyển truyện phân nhánh sang tuyến tính và điều khiển âm thanh sau khi khôi phục.

## S171 · 31/12/2026 · Giữ vị trí khi nội dung thay đổi

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 2 P1 và 1 P2, không ghi nhận P0 hoặc P3. Trước sửa, 7/9 ca mới không đạt. Bổ sung hai ca đổi vị trí trang đầu sau khi chỉnh cách khởi tạo.

- **P1 · Sai trang sau khi đổi thứ tự**. Trang chi tiết từng giữ số thứ tự nên có thể chuyển sang nội dung khác. Trình đọc tuyến tính giữ đúng trang nhưng quay về trang trước theo thứ tự cũ, kể cả khi trang đó đã bị xóa. Web giữ ID trang đang xem và tính lại nút trước, sau theo danh sách mới.
- **P1 · Nhánh cũ không còn hợp lệ**. Khi một lựa chọn trỏ sang trang khác hoặc yêu cầu một kỹ năng không có, Web từng tiếp tục hiển thị trang đích cũ. Trình đọc kiểm tra lại từng bước của đường đi, có xét điều kiện kỹ năng và các vòng lặp. Khi đường đi vẫn hợp lệ, Web giữ trang hiện tại và cập nhật lựa chọn.
- **P2 · Trang đang xem biến mất**. Trang chi tiết từng hiện ảnh bìa thay vì giải thích. Trình đọc có thông báo nhưng dùng nhãn Thử lại cho thao tác khởi động lại. Nếu còn trang để đọc, cả hai màn hình nay giải thích và cho chọn Đọc lại từ đầu.

**Âm thanh**. Ca này đạt từ trước sửa. Sau khi kết nối lại và nguồn lời kể thay đổi, trình phát cũ dừng và bỏ nguồn. Người dùng bấm Phát để nghe nguồn mới. Không tự phát lại hoặc khôi phục mốc thời gian trong đoạn âm thanh.

**Kiểm thử**. Đạt 39/39 ca Chromium riêng biệt gồm 11 ca mới và 28 ca hồi quy. Hai lượt final.log và branch-final.log có 3 ca trùng. Đạt 130/130 kiểm thử Node, lint và git diff --check. Khớp phương thức và đường dẫn 202 thao tác Web trong 240 thao tác BE. Build đầu mất 27,49 giây, Vite cảnh báo bước xử lý worker mất 16,7 giây. Build lại mất 1,62 giây và không lặp lại cảnh báo. Chưa xác định nguyên nhân chênh lệch. Xem D:/SEP490/outputs/S171 gồm before.log, after.log, final.log, branch-final.log, build.log và repeat-build.log.

**Giới hạn**. Dùng Chromium, HTTP giả lập, đồng hồ mô phỏng và WAV im lặng. Chưa xác minh chất lượng nghe, thiết bị thật hoặc staging. Kiểm tra khi dữ liệu được tải lại trong cùng lượt xem, chưa kiểm tra giữ vị trí qua F5. Không phát sinh yêu cầu API, còn 19 mục BE mở.

**S172**. Kiểm tra F5 và Back/Forward khi đang ở giữa truyện, lịch sử nhánh và phạm vi lưu vị trí theo tài khoản.

## S170 · 31/12/2026 · Mất kết nối và kiểm tra lại quyền đọc

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 1 P1 và 2 P2, không ghi nhận P0 hoặc P3. Trước sửa, 4/8 ca đầu không đạt. Thêm 4 ca liên kết trực tiếp để phân biệt thiếu dữ liệu và thiếu mã giao diện.

- **P1 · Nội dung cũ khi kiểm tra lại quyền**. Tua đồng hồ 65 giây khi ngoại tuyến rồi giữ phản hồi 403 sau lúc có mạng. Web từng tiếp tục hiển thị nội dung cũ trong khi chờ. Nay Web ẩn nội dung và các thao tác của truyện khi đang xác minh lại. Khi nhận 403, Web báo thiếu quyền, không hiện nút đọc hoặc đề xuất. Khi được cấp quyền lại và bấm Thử lại, Web tải nội dung mới. Chưa có bằng chứng nội dung còn hiển thị sau khi đã nhận 403 ở bản cũ.
- **P2 · Chờ tải khi mất mạng**. Back lúc ngoại tuyến từng chỉ hiện trạng thái tải. Web hiện thông báo mất kết nối và truy vấn tự tiếp tục khi có mạng. Mở lại có dữ liệu cũ không gửi thêm yêu cầu chi tiết lúc ngoại tuyến.

- **P2 · Mất mạng khi mã giao diện chưa tải xong**. Hai ca mở liên kết mới từng vào trang lỗi và yêu cầu bấm tải lại. Khi trình duyệt chưa tải được mô-đun của thư viện hoặc trình đọc vì ngoại tuyến, Web chờ sự kiện có mạng và tải lại trang một lần. Nếu đã có mã giao diện, truy vấn tiếp tục mà không cần tải lại trang. Cả hai trường hợp không gửi yêu cầu chi tiết khi ngoại tuyến và gửi đúng một lần sau khi kết nối lại.

**Kiểm thử**. Đạt 36/36 ca Chromium riêng biệt gồm 12 ca mới và 24 ca hồi quy. Hai lượt regression.log và final.log có một ca trùng. Lỗi tải WorkspaceLayout trong nhật ký là tình huống ngắt mạng có chủ đích, các ca kiểm tra phục hồi đều đạt. Đạt 128/128 kiểm thử Node, lint, build độc lập 2,35 giây và git diff --check. Khớp phương thức và đường dẫn 202 thao tác Web trong 240 thao tác BE. Bằng chứng ở D:/SEP490/outputs/S170 gồm before.log, after.log, direct.log, regression.log, final.log và build.log.

**Giới hạn**. Kiểm tra trên Chromium bằng HTTP mô phỏng và đồng hồ giả lập. Web chỉ nhận biết thay đổi quyền khi kiểm tra lại với máy chủ. Ca mở liên kết giả định trình duyệt đã tải mã khởi động ứng dụng trước lúc mất mạng. Chưa thử trên staging hoặc thiết bị thật. Không có yêu cầu API mới, còn 19 mục BE mở. Chưa đo độ trễ mạng thực.

**S171**. Kiểm tra giữ vị trí đọc, âm thanh và lựa chọn nhánh khi dữ liệu được tải lại, kể cả trường hợp trang đang đọc thay đổi hoặc biến mất.

## S169 · 31/12/2026 · Truyện không còn trong thư viện

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 1 P1 và 2 P2. Không ghi nhận P0 hoặc P3. Trước sửa, 7/10 ca mới chưa đạt.

- **P1 · Trạng thái truyện không còn khả dụng**. Khi liên kết chi tiết chỉ đến ID không có trong danh sách, Web từng mở thẳng kệ truyện mà không giải thích. Khi API chi tiết trả 404, 410 hoặc trạng thái ngừng phát hành, Web từng đưa ra thao tác Thử lại và trình đọc vẫn hiện Đề xuất truyện. Nay Web giải thích truyện không còn trong thư viện và cho quay về. Không tải trang khi truyện không khả dụng.
- **P2 · Thẻ truyện cũ**. Khi dữ liệu chi tiết xác nhận truyện không còn, Web loại đúng ID khỏi danh sách tạm của tài khoản. Sau khi về thư viện, chỉ còn truyện khác và vẫn giữ từ khóa cùng dạng danh sách. Việc này không xóa dữ liệu trên máy chủ.
- **P2 · Trùng đường quay về**. Khi chưa có trang phát hành, trình đọc từng hiện hai liên kết cùng tên. Giữ một liên kết ở thanh điều hướng.

**Thử lại**. Lỗi 503 ở chi tiết hoặc trình đọc và 404 từ API trang vẫn có thể thử lại. Cả ba ca đều mở được truyện sau khi API mô phỏng phục hồi. Việc phân loại 404 và 410 chỉ áp dụng cho yêu cầu lấy chính truyện.

**Kiểm thử**. Đạt 36/36 ca Chromium gồm 10 ca mới, 22 ca hồi quy thư viện và trình đọc, 4 ca đề xuất truyện. Đạt 128/128 kiểm thử Node, lint, build độc lập 1,90 giây và git diff --check. Khớp phương thức và đường dẫn 202 thao tác Web trong 240 thao tác BE. Xem D:/SEP490/outputs/S169 gồm before.log, after.log, reader.log, recommend.log và build.log.

**Giới hạn**. Dùng Chromium và API mô phỏng. Chưa có bằng chứng staging về mã HTTP thực khi gỡ truyện. Không phát sinh yêu cầu API mới, còn 19 mục BE mở. Chưa đo thời gian phản hồi thực.

**S170**. Kiểm tra lỗi mất mạng khi mở thẳng trình đọc và trang chi tiết, phục hồi sau khi có mạng và xử lý khi quyền truy cập thay đổi.

## S168 · 31/12/2026 · Liên kết trực tiếp và phản hồi đến muộn

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 2 P1. Không ghi nhận P0, P2 hoặc P3 mới.

- **P1 · Mất liên kết sau đăng nhập**. Từ liên kết đọc truyện, khách đăng nhập thành công từng được chuyển về tổng quan. Khi phụ huynh tự đăng nhập qua biểu mẫu từ liên kết mới có GUID hợp lệ, Web mở đúng trình đọc hoặc trang chi tiết. Chỉ dựng lại hai đường dẫn này từ ID. Mã sai định dạng hoặc vai trò khác vẫn về trang mặc định. Mục lịch sử đã gắn phiên cũ không được dùng để tiếp tục sau đăng nhập.
- **P1 · GUID viết hoa**. Trang chi tiết không tìm thấy truyện. Trình đọc nhận đúng truyện nhưng báo “Nội dung truyện chưa đầy đủ” do so sánh ID trang với chữ hoa trong URL. Web so khớp ID truyện mẫu không phân biệt hoa thường và dùng ID do API chi tiết trả về sau khi đối chiếu để tải trang và vai.
- **Đổi tài khoản**. Giữ phản hồi đã nhận của A tại bốn vị trí gồm danh sách mẫu, chi tiết, trình đọc và kệ gia đình. Sau khi B mở nội dung mới cùng ID, cho phép xử lý tiếp phản hồi A. Không thấy tiêu đề A thay thế dữ liệu B. Hai ca ban đầu chọn nhầm tiêu đề trang thư viện khi trình đọc chưa mở. Sau khi sửa điều kiện chờ, cả bốn ca đạt trước khi chỉnh Web.

**Kiểm thử**. Đạt 42/42 ca Chromium gồm 7 ca liên kết, 18 ca xác thực và đổi phiên, 14 ca hồi quy trình đọc cùng 3 ca mock. Đạt 128/128 kiểm thử Node, lint, build độc lập 2,51 giây và git diff --check. Khớp phương thức và đường dẫn 202 thao tác Web trong 240 thao tác BE. Xem D:/SEP490/outputs/S168 gồm before.log, late.log, direct.log, switch.log, reader.log, mock.log và build.log.

**Giới hạn**. Dùng Chromium, HTTP giả lập và tài khoản thử. Chưa nghiệm thu staging hay thiết bị thật. Không có yêu cầu API mới, còn 19 mục BE mở. Chưa đo tốc độ tải thực.

**S169**. Kiểm tra liên kết đến truyện đã gỡ, ID không còn trong danh sách, lỗi tải trang chi tiết và đường quay lại thư viện khi mở từ liên kết ngoài.

## S167 · 31/12/2026 · Lịch sử thư viện khi đổi phiên

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 1 P1, không ghi nhận P0, P2 hoặc P3 mới. Bốn ca tái hiện cùng một lỗi. Trong lượt thử đầu, chuyển phiên có thể đưa người dùng về trang tổng quan. Đã chuẩn hóa điểm bắt đầu cho thao tác Back và chạy lại trước khi sửa.

**P1 · Mang bộ lọc của phiên cũ sang phiên mới**. Khi đổi tài khoản trong tab khác hoặc đăng xuất rồi đăng nhập lại cùng tài khoản, Back từng khôi phục từ khóa “vuon” của lượt trước. Tái hiện từ mục lịch sử thư viện và trình đọc. Đây là trạng thái điều hướng trên Web. Chưa có bằng chứng API trả dữ liệu riêng của tài khoản khác.

Web đánh dấu mục lịch sử của thư viện và trình đọc phụ huynh bằng ID người dùng và mã cục bộ của lần đăng nhập. Không đưa access token hay refresh token vào lịch sử. Khi phiên thay đổi, Web mở thư viện mặc định thay cho việc khôi phục trang cũ. Trong cùng phiên, Back vẫn giữ từ khóa và kiểu hiển thị. Đăng xuất ở tab khác rồi Back khi chưa đăng nhập không mở lại thư viện hoặc gọi thêm danh sách.

**Kiểm thử**. Đạt 32/32 ca Chromium riêng biệt gồm 8 ca S167, 6 ca xác thực, 15 ca hồi quy thư viện và trình đọc, 3 ca mock. Trong ca giữ phản hồi danh sách khi đăng nhập lại, Web hiện trạng thái tải và không hiện thẻ truyện cũ. Đạt 128/128 kiểm thử Node, lint, build độc lập 818 ms và git diff --check. Khớp phương thức và đường dẫn của 202 thao tác Web trong 240 thao tác BE. Xem D:/SEP490/outputs/S167 gồm before.log, baseline.log, after.log, final.log, reader.log, mock.log, test-node.log và build.log.

**Giới hạn**. Kiểm thử trên Chromium với HTTP giả lập. Chưa nghiệm thu staging hoặc thiết bị thật. Đường dẫn có tham số được mở trực tiếp vẫn áp dụng bộ lọc trong URL. Web không xóa lịch sử trình duyệt. Khi thiếu mã phiên cục bộ, chỉ đối chiếu được ID người dùng. Không có yêu cầu API mới, còn 19 mục BE mở.

**S168**. Kiểm tra khi đổi phiên đúng lúc danh sách hoặc chi tiết trả chậm, mở từ liên kết trực tiếp và quay lại kệ truyện gia đình.

## S166 · 31/12/2026 · Phiên đọc dài và phục hồi kết nối

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 1 P1 và 1 P2. Không ghi nhận P0 hoặc P3. Trước sửa, 3/6 ca không đạt. Bổ sung ca thứ 7 kết hợp phiên dài và mất mạng.

- **P1 · Vẫn cho chọn truyện cũ khi mất mạng**. Khi quay về trong trạng thái ngoại tuyến, thư viện hiện 2 truyện dù dữ liệu mô phỏng chỉ còn 1 truyện. Web ẩn kết quả chưa xác minh, báo mất kết nối và tự tải lại khi Chromium có mạng. Sau khi gỡ truyện đang đọc, ô tìm kiếm nhận tiêu điểm. Với lỗi HTTP 503, người dùng bấm Thử lại. Trong lúc chờ, Web hiển thị trạng thái tải và không đưa lại truyện cũ.
- **P2 · Back làm mất tiêu điểm sau khi hết cache hoặc tải lại trình đọc**. Web lưu ID tài khoản, ID truyện, nút mở và tọa độ dọc trong mục lịch sử của thư viện, giữ nguyên thông tin điều hướng của React Router. Không thêm mục mới. Đã kiểm tra Back sau khi tua đồng hồ 6 phút, Back và liên kết về thư viện sau khi tải lại trình đọc, cùng chuỗi mở hai truyện, Back, Forward và trở về.

**Số yêu cầu**. Ca mất mạng ghi nhận 1 yêu cầu danh sách trước khi quay lại, không tăng khi ngoại tuyến và đạt 2 sau khi có mạng. Ca 503 có tổng cộng 3 yêu cầu gồm lần đầu, lần lỗi và lần thử lại. Chưa đo tốc độ mạng thực tế.

**Kiểm thử**. 25/25 ca Chromium riêng biệt đạt, gồm 17 ca S165–S166 và 8 ca hồi quy liên quan. Thêm 8/8 lượt lặp đạt. Lượt trung gian gặp lỗi bộ chọn khi có hai tiêu đề cùng tên, đã sửa kiểm thử để đợi trình đọc mở trước khi đối chiếu. Đạt 128/128 kiểm thử Node, lint, build độc lập 1,66 giây và git diff --check. Khớp phương thức và đường dẫn 202 thao tác Web trong 240 thao tác BE. Xem D:/SEP490/outputs/S166 gồm before.log, after.log, final.log, related.log, repeat.log, test-node.log và build.log.

**Giới hạn**. Dùng Chromium, API giả lập, trạng thái offline của trình duyệt và đồng hồ mô phỏng. Chưa nghiệm thu staging, thiết bị thật hoặc khôi phục sau khi đóng trình duyệt. Không phát sinh yêu cầu API mới. Còn 19 mục BE mở.

**S167**. Kiểm tra thay đổi tài khoản, đăng xuất rồi Back và mở thư viện ở tab mới để bảo đảm vị trí cũ không ảnh hưởng phiên khác.

## S165 · 31/12/2026 · Trở về từ trình đọc

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Đã sửa 1 P1 và 2 P2. Không ghi nhận P0 hoặc P3. Kiểm tra danh sách 19 truyện ở 1366 × 768 dạng lưới và 390 × 844 dạng danh sách. Cả 8 ca ban đầu đều thất bại trước sửa.

- **P1 · Danh sách cũ**. Khi mô phỏng gỡ truyện, Web vẫn hiện 19 thay vì 18 truyện. Khi chuyển truyện cuối lên vị trí thứ 5, Web vẫn hiện truyện cũ ở đó. Nay thư viện gọi lại danh sách khi quay về từ truyện mẫu có lưu vị trí. Web ẩn kết quả cũ trong lúc chờ. Truyện không còn trong kết quả thì tiêu điểm về ô tìm kiếm.
- **P2 · Mất vị trí và tiêu điểm**. Web lưu ID truyện, nút đã dùng và vị trí của nút theo tài khoản và lượt điều hướng. Nút về thư viện và Back đều đưa tiêu điểm về đúng truyện. Bốn ca giữ nguyên danh sách kiểm tra độ lệch dưới 5 px. Hai ca bổ sung giữ tiêu điểm và từ khóa khi người dùng đã nhập trong lúc chờ.
- **P2 · Yêu cầu trùng khi phát triển**. Lần chạy trung gian với React StrictMode ghi nhận 4 yêu cầu danh sách cho hai lần mở thư viện. Kiểm tra tín hiệu hủy trước khi gửi giúp giảm còn 2 yêu cầu trong cùng kịch bản. Không suy rộng tỷ lệ này cho production.

**Kiểm thử**. 44/44 ca Chromium riêng biệt đạt, gồm 28 ca S162–S165, 13 ca hồi quy trình đọc và thư viện cùng 3 ca mock. Đạt 128/128 kiểm thử Node, lint, build độc lập 2,48 giây và git diff --check. Khớp phương thức và đường dẫn của 202 thao tác Web trong 240 thao tác BE. Bằng chứng tại D:/SEP490/outputs/S165 gồm before.log, after.log, debug.log, verified.log, reader.log, mock.log, test-node.log và build.log.

**Giới hạn**. Dùng Chromium và HTTP giả lập, chưa nghiệm thu staging hoặc thiết bị thật. Back phụ thuộc dữ liệu lưu tạm trong bộ nhớ của phiên Web. Chưa kiểm tra phiên đọc kéo dài quá thời gian giữ cache hoặc tải lại trình đọc. Không thay đổi hợp đồng API. Còn 19 mục BE mở.

**S166**. Kiểm tra phiên đọc dài, tải lại trình đọc, điều hướng qua nhiều truyện và lỗi mạng khi trở về thư viện.

## S164 · 31/12/2026 · Bàn phím và chủ đề đang chọn

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 2 P2 và bổ sung một phím tắt. Không ghi nhận P0, P1 hoặc P3. Sáu trong bảy ca mới chưa đạt trước sửa, gồm ba ca tiêu điểm, hai ca cuộn ngang và một ca kỳ vọng phím tắt mới.

- **P2 · Mất tiêu điểm**. Khi kích hoạt Xóa bộ lọc, Xem tất cả truyện hoặc Bỏ lọc chủ đề bằng Enter, nút vừa dùng biến mất. Web trả tiêu điểm về ô tìm kiếm. Bỏ lọc chủ đề giữ nguyên từ khóa.
- **P2 · Khuất chủ đề**. Với 10 chủ đề trên màn hình 360 px, khi tải lại hoặc trở về từ trình đọc, mép phải nút đang chọn vượt mép thanh cuộn 803 px. Web cuộn riêng thanh chủ đề để hiện nút. Kiểm tra cả nút Tất cả truyện sau khi đặt lại, với sai số tối đa 1 px.
- **Bàn phím**. Escape trong ô tìm kiếm xóa riêng từ khóa và giữ chủ đề, bỏ qua sự kiện đang ghép chữ. Đã dùng Tab từ đầu trang, Shift+Tab quay về ô nhập, Enter xóa tìm kiếm, Space chọn chủ đề và Enter mở trình đọc.

**Kiểm thử**. Đạt 18/18 ca S162–S164 với HTTP giả lập và 3/3 ca mock trên Chromium. Đạt 128/128 kiểm thử Node, lint, build và git diff --check. Xem D:/SEP490/outputs/S164 gồm before.log, after.log, mock.log và test-node.log.

**Build**. Build đồng thời với kiểm thử mất 35,39 giây và có cảnh báo PLUGIN_TIMINGS. Build chạy riêng mất 1,95 giây, không lặp lại cảnh báo. Xem build.log và standalone.log. Chưa đủ dữ liệu để kết luận nguyên nhân.

**Giới hạn**. Chưa thử bộ gõ và thiết bị thật, trình đọc màn hình hoặc staging. Chưa đo tốc độ cuộn. Khớp phương thức và đường dẫn của 202 thao tác Web trong 240 thao tác BE. Không phát sinh yêu cầu API mới, còn 19 mục BE mở.

**S165**. Kiểm tra vị trí cuộn và tiêu điểm khi quay về từ truyện ở cuối danh sách, kể cả khi truyện đã bị gỡ hoặc đổi thứ tự.

## S163 · 31/12/2026 · Tìm kiếm và hiển thị trên màn hình hẹp

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 3 P2. Không ghi nhận P0, P1 hoặc P3. Trước sửa, 4/6 ca mới thất bại do lỗi tên chủ đề tái hiện ở hai kích thước.

- **P2 · Tên chủ đề dài**. Với chuỗi liền 126 ký tự, trang tràn ngang 1.355 px ở chiều rộng 320 px và 1.285 px ở 390 px. Sau sửa, cả hai còn 0 px. Nút lọc, tiêu đề, nhãn trên thẻ và mục nổi bật đều vừa chiều ngang. Cho phép ngắt dòng và rút gọn nhãn trang trí trên bìa bằng dấu ba chấm.
- **P2 · Từ khóa dài**. Chuỗi liền 128 ký tự trong dòng kết quả từng làm trang 320 px tràn 448 px. Sau khi cho phép xuống dòng, trang tràn 0 px.
- **P2 · Mất tiêu điểm**. Bấm Xóa tìm kiếm từng khiến người dùng phải chọn lại ô nhập. Web trả tiêu điểm về ô tìm kiếm, giữ chủ đề và bỏ q khỏi URL. Kiểm tra ba lượt gõ và xóa liên tiếp không tăng số mục lịch sử.

**Điều hướng**. Back, Forward, liên kết về thư viện và tải lại trang giữ từ khóa, chủ đề, thứ tự và kiểu hiển thị trong ca kiểm thử. Hai ca điều hướng đạt từ trước khi sửa.

**Kiểm thử**. Đạt 11/11 ca S162–S163 với HTTP giả lập, 3/3 ca thư viện mock trên Chromium, 128/128 kiểm thử Node, lint, build và git diff --check. Bằng chứng tại D:/SEP490/outputs/S163 gồm before.log, after.log, mock.log và test-node.log.

**Giới hạn**. Mô phỏng kích thước trên Chromium, chưa đo tốc độ nhập hoặc kiểm tra bàn phím thiết bị thật và staging. Khớp phương thức và đường dẫn của 202 thao tác Web trong 240 thao tác BE. Không thêm yêu cầu API, còn 19 mục BE mở.

**S164**. Kiểm tra điều hướng bằng bàn phím, tiêu điểm sau khi đặt lại bộ lọc và khả năng nhìn thấy chủ đề đang chọn trong dải cuộn ngang.

## S162 · 31/12/2026 · Tìm và lọc truyện của phụ huynh

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Đã tái hiện cả 5 lỗi trước khi sửa. Phân loại 0 P0, 3 P1, 2 P2, 0 P3.

- **P1 · Tìm kiếm tiếng Việt**. Tìm “doi dao” từng bỏ sót “Đồi Đào”. Web chuyển chữ thường trước khi xử lý đ, bỏ dấu và thu gọn khoảng trắng. Kiểm tra cả Unicode dạng tách dấu và tên chủ đề.
- **P1 · Trùng tên**. Hai ID từng bị gộp thành một nút. Web tách nút và đánh số theo thứ tự ID trong nhóm trùng tên. Liên kết cũ dùng category vẫn lọc chung theo tên.
- **P1 · Đổi tên**. Khi tên cũ chuyển sang chủ đề khác, kết quả từng đổi sang truyện khác. Nút mới lưu categoryId với API thật để giữ đúng chủ đề qua lần tải lại.
- **P2 · Chủ đề biến mất**. Khi đã tải dữ liệu và không còn lựa chọn tương ứng, Web giải thích và cho bỏ riêng chủ đề, giữ từ khóa.
- **P2 · Trở về từ trình đọc**. Web lưu kiểu hiển thị và sắp xếp trong URL. Xóa bộ lọc vẫn giữ hai tùy chọn này.

**Kiểm thử**. Cả 5 ca mới thất bại trước khi sửa. Lần hồi quy đầu sau sửa còn một lần mất từ khóa khi đổi nhanh tùy chọn rồi quay lại. Chạy riêng đạt 4/4. Sau khi cập nhật đồng bộ tham số và thêm kiểm tra gõ liên tục, đạt 18/18 ca Chromium với HTTP giả lập và 3/3 ca mock. Lặp lại hai ca tìm kiếm và quay về đạt 6/6. Đạt 128/128 kiểm thử Node, lint, build và git diff --check. Bằng chứng trong D:/SEP490/outputs/S162 gồm before.log, final.log, trace.log, verified.log, mock-final.log và repeat.log.

**Giới hạn**. Liên kết cũ chỉ có tên không thể xác định ID ban đầu nếu tên đã được gán lại. Dữ liệu cục bộ, chưa nghiệm thu staging hoặc đo tốc độ tìm kiếm. Đối chiếu phương thức và đường dẫn khớp 202 thao tác Web trong 240 thao tác BE. Không phát sinh yêu cầu API mới, còn 19 mục BE mở.

**S163**. Kiểm tra nhập nhanh, xóa từ khóa, lịch sử trình duyệt và nhãn chủ đề dài trên màn hình hẹp.

## S161 · 31/12/2026 · Phục hồi thư viện khi mất kết nối và lỗi chủ đề

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 1 P0, 2 P1 và 2 P2. Không ghi nhận P3 mới.

- **P0 · Lỗi hiển thị làm mất toàn bộ thư viện**. Khi mô phỏng nameVi là một đối tượng, React từng chuyển sang “Trang gặp sự cố”. Web kiểm tra tên chủ đề trước khi hiển thị. Dữ liệu chủ đề sai kiểu chỉ làm lỗi phần chủ đề và người đọc vẫn có thể chọn truyện khi không lọc theo chủ đề.
- **P1 · Chủ đề chậm chặn nội dung**. Danh sách, chi tiết và trình đọc hiện có thể mở khi API chủ đề vẫn đang chờ. Nhãn được bổ sung sau khi có phản hồi.
- **P1 · Bộ lọc trả kết quả rỗng giả khi chủ đề lỗi**. Web giữ bộ lọc, báo lỗi và cho chọn Thử tải lại chủ đề. Trong các ca thử lại, Web chỉ gọi lại chủ đề một lần và không tải lại danh sách truyện.
- **P2 · Hiện “0 truyện” khi chưa tải được danh sách**. Khi mô phỏng mất kết nối, Web hiện lỗi và nút Thử lại, không kết luận thư viện trống.
- **P2 · Tải lại dữ liệu vừa xem khi bấm Đọc truyện**. Khi chuyển trực tiếp từ chi tiết còn mới, trình đọc dùng lại dữ liệu đã tải. Khi quay lại chi tiết, Web tải lại để cập nhật kỹ năng. Kiểm thử bổ sung phát hiện một bản sửa trung gian giữ kỹ năng cũ khi mở lại từ chi tiết. Đã khắc phục và kiểm tra cả thao tác quay lại bằng lịch sử trình duyệt.

**Bằng chứng**. Trước sửa 8/9 ca trượt. Ca lỗi 503 khi mở chi tiết đã cho phép thử lại từ trước. Sau sửa, final.log đạt 19/19 và catalog.log đạt 1/1 với API hồ sơ tắt. Tổng 20 ca Chromium riêng biệt gồm 9 ca mới. Đạt 128/128 kiểm thử Node, lint, build và git diff --check. Xem D:/SEP490/outputs/S161 gồm before.log, return-before.log, final.log, catalog.log và test-node.log.

**Giới hạn**. Dùng API giả lập trên Chromium. Mô phỏng lỗi kết nối cho yêu cầu danh sách, chưa ngắt mạng thiết bị thật. Chưa đo thời gian tải thực hoặc nghiệm thu staging. Chưa có bằng chứng máy chủ trả tên chủ đề sai kiểu. 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE. Còn 19 mục BE mở.

**S162**. Kiểm tra tìm kiếm, lọc chủ đề và điều hướng khi chủ đề đổi tên, trùng tên hoặc không còn trong danh sách.

## S160 · 31/12/2026 · Danh sách vai đến chậm và thử lại khi còn phản hồi cũ

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 1 P1 về hiệu năng. Không ghi nhận P0, P2 hoặc P3 mới.

**P1 · Gửi thêm yêu cầu trước khi kiểm tra xong các trang đang chờ danh sách vai**. Với truyện giả lập 24 trang, Web nhận dữ liệu vị trí của 4 trang trước danh sách vai. Khi trang 1 hoặc trang 4 tham chiếu vai không tồn tại, 3 trang khác vẫn kích hoạt tải trang 5–7 trước khi Web báo lỗi. Nay Web kiểm tra toàn bộ các trang đã nhận trong lúc chờ vai rồi mới cho tải tiếp. Số yêu cầu vị trí trong hai ca này giảm từ 7 xuống 4. Khi dữ liệu hợp lệ, Web vẫn tải tối đa 4 yêu cầu vị trí đồng thời.

**Các ca đã đạt trước khi sửa**. Khi thoát trong lúc đợi vai, Web không tải thêm trang sau khi phản hồi cũ đến. Nếu một vị trí có tọa độ sai, Web có thể báo lỗi ngay cả khi vai chưa về. Khi trang 12 lỗi và trang 13–15 đang chờ, Web đã gửi 15 yêu cầu vị trí, hủy 3 yêu cầu còn chờ và không gửi cho trang 16–24. Khi bấm Thử lại, dữ liệu mới tải đủ 24 trang theo thứ tự, mỗi trang một yêu cầu. Phản hồi cũ kể cả lỗi 503 đến sau khi truyện mới đã mở không làm gián đoạn việc sang trang 2.

**Kiểm thử**. Trước sửa trượt 2/7 ca mới. Sau sửa đạt 21/21 ở final.log và 14/14 ở regression.log. Hai lượt đều chạy 7 ca S160, tổng 28 ca Chromium riêng biệt. Đạt 128/128 kiểm thử Node, lint, build và git diff --check. Bằng chứng tại D:/SEP490/outputs/S160 gồm before.log, final.log, regression.log và test-node.log.

**Giới hạn**. Giữ phản hồi đã nhận trong trình duyệt để mô phỏng dữ liệu đến muộn. Số liệu phản ánh thứ tự phản hồi được dựng cho từng ca. Chưa đo thời gian mạng thật hoặc xác minh máy chủ ngừng xử lý khi trình duyệt hủy. 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE. Không ghi nhận API thiếu hoặc sai mới. Còn 19 mục BE mở.

**S161**. Kiểm tra mất kết nối và phục hồi khi tải danh sách truyện, chủ đề và thông tin chi tiết từ thư viện phụ huynh.

## S159 · 31/12/2026 · Dừng tải sớm khi HTTP 200 chứa dữ liệu vị trí sai

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 1 P1 về hiệu năng. Không ghi nhận P0, P2 hoặc P3 mới.

**P1 · Tải hết truyện rồi mới phát hiện dữ liệu lỗi**. Web trước đây đợi đủ vị trí của tất cả trang mới kiểm tra. Nay trình đọc kiểm tra từng trang ngay khi có phản hồi và đối chiếu với danh sách vai khi danh sách này sẵn sàng. Nếu một trang có lỗi, Web hủy các yêu cầu còn chờ, không hiển thị truyện thiếu trang và cho bấm Thử lại. Truyện hợp lệ giữ đúng thứ tự trang và vị trí nhân vật kể cả khi phản hồi về không theo thứ tự.

**Phép đo**. Trên Chromium, mô phỏng truyện 24 trang với phản hồi HTTP 200 của trang đầu đến trước ba trang còn lại trong nhóm. Kiểm tra 8 dạng lỗi gồm sai cấu trúc danh sách, trạng thái không hợp lệ, sai trang, vai không tồn tại, tọa độ ngoài phạm vi, trùng ID vị trí, cờ lật ảnh sai kiểu và bố cục tham chiếu vị trí đã mất.

| Yêu cầu lấy vị trí trong mỗi ca | Trước | Sau |
| --- | ---: | ---: |
| Đã gửi trước khi báo lỗi | 24 | 4 |
| Được trình duyệt hủy sau khi phát hiện lỗi | 0 | 3 |
| Không cần gửi | 0 | 20 |

Khi sửa dữ liệu và bấm Thử lại, cả 8 ca tải đủ 24 trang, không lặp ID và có tối đa 4 yêu cầu vị trí đồng thời. Mức giảm 83,3% chỉ áp dụng cho số yêu cầu vị trí trong lượt lỗi có thứ tự phản hồi nêu trên. Lỗi xuất hiện muộn hơn có thể cần nhiều yêu cầu hơn. Chưa đo thời gian tải trên mạng thật hoặc xác minh máy chủ dừng xử lý sau khi trình duyệt hủy.

**Kiểm thử**. Trước sửa trượt cả 8 ca mới về số yêu cầu. Sau sửa đạt 39/39 ca Chromium gồm 8 ca mới và 31 ca hồi quy. Đạt 128/128 kiểm thử Node gồm 2 ca mới. Kiểm thử ghép lại cùng bộ dữ liệu phát hiện lỗi nhân đôi vị trí trong lúc triển khai và đã qua sau khi sửa. Lint, build và git diff --check đạt. Bằng chứng tại D:/SEP490/outputs/S159 gồm before.log, final.log, assembly-before.log và test-node.log.

**Giới hạn**. Dữ liệu sai được mô phỏng cục bộ, chưa xác nhận trên staging. Cả 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE. Không phát hiện API thiếu hoặc sai mới. Còn 19 mục BE mở.

**S160**. Kiểm tra khi danh sách vai phản hồi chậm, lỗi vị trí ở giữa truyện và người đọc thoát hoặc thử lại trước khi phản hồi cũ kết thúc.

## S158 · 31/12/2026 · Vị trí nhân vật và chuyển nhanh giữa hai truyện

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 3 P1, không ghi nhận P0, P2 hoặc P3 mới.

- **P1 · Mất nhân vật khi phản hồi thiếu trạng thái**. Web từng bỏ qua phần tử null và vị trí thiếu trạng thái hoặc có trạng thái ngoài CommonStatus. Nay Web báo lỗi và cho thử lại. Danh sách rỗng vẫn hợp lệ khi bố cục không tham chiếu nhân vật. Các vị trí chưa phát hành hoặc đã ngừng hoạt động không được hiển thị.
- **P1 · Hai trường mã trang mâu thuẫn**. Web từng dùng storyPageTemplateId và bỏ qua storyPageId trỏ đến trang khác. Nếu cùng xuất hiện, cả hai phải khớp trang hiện tại, không phân biệt chữ hoa thường. Web vẫn hỗ trợ dữ liệu cũ chỉ có storyPageId.
- **P1 · Lật nhân vật sai hướng**. Web từng đổi chuỗi "false" thành true. Bây giờ cờ flipHorizontal có giá trị sai kiểu sẽ báo lỗi. Nếu không có cờ, giữ mặc định không lật.

**Chuyển truyện**. Giữ lại phản hồi vị trí đã nhận của truyện A, quay về thư viện và mở truyện B rồi mới trả kết quả A cho Web. Cả phản hồi thành công và lỗi 503 của A đều không thay đổi tiêu đề, nội dung hoặc trạng thái lỗi của B. Hai ca này đạt từ trước khi sửa.

**Kiểm thử**. Trước sửa trượt 5/11 ca Chromium ban đầu và 2 ca Node mới. Sau sửa đạt 27/27 ở after.log và 19/19 ở final.log, tổng 35 ca Chromium riêng biệt gồm 14 ca mới. Lượt cuối kiểm tra thêm thiếu danh sách vị trí, thiếu mã trang và bố cục tham chiếu vị trí đã mất. Các ca phản hồi sai đều kiểm tra mở lại thành công sau khi bấm Thử lại với dữ liệu hợp lệ. Đạt 126/126 kiểm thử Node, lint, build và git diff --check. Bằng chứng tại D:/SEP490/outputs/S158 gồm before.log, node-before.log, after.log, final.log và test-node.log.

**Giới hạn**. Dùng Chromium và API giả lập. Đối chiếu 202 thao tác Web với 240 thao tác BE không có sai khác về phương thức hoặc đường dẫn. Các dữ liệu sai kiểu và mâu thuẫn được tạo trong kiểm thử, chưa xác nhận trên staging. Còn 19 mục BE mở. Không đo hiệu năng mới.

**S159**. Kiểm tra tải truyện dài khi API vị trí trả HTTP 200 nhưng dữ liệu lỗi, số yêu cầu còn tiếp tục và khả năng dừng tải sớm.

## S157 · 31/12/2026 · Số yêu cầu và phục hồi khi mở truyện 24 trang

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 2 P1 và 1 P2. Không ghi nhận P0 hoặc P3 mới.

- **P1 · Tải đồng loạt và tiếp tục chờ sau lỗi**. Web từng khởi tạo 24 yêu cầu vị trí nhân vật cùng lúc. Khi trang đầu trả 503, 23 yêu cầu khác vẫn chờ. Web hiện giới hạn 4 yêu cầu vị trí đồng thời cho mỗi lượt tải truyện. Khi có lỗi, Web hủy các yêu cầu còn lại của lượt này. Người đọc có thể bấm Thử lại để lấy dữ liệu mới.
- **P1 · Mã trang trống hoặc trùng**. Trước sửa, Web vẫn gọi API vị trí cho tất cả trang khi danh sách có mã rỗng hoặc hai mã chỉ khác hoa thường. Nay Web kiểm tra ID trang đang hoạt động trước khi tải vị trí và báo lỗi nếu danh sách không hợp lệ.
- **P2 · Yêu cầu khởi tạo bị hủy trong React StrictMode**. Khi mở hoặc quay lại truyện, môi trường phát triển từng khởi tạo hai lượt lấy thông tin truyện rồi hủy một. Web kiểm tra tín hiệu hủy trước khi gửi để tránh lượt thừa này. Chưa ghi nhận yêu cầu trùng tương tự ở production.

| Phép đo trong Chromium với API giả lập | Trước | Sau |
| --- | ---: | ---: |
| Đỉnh số yêu cầu vị trí đang chờ | 24 | 4 |
| Số yêu cầu vị trí khi mở thành công, mỗi lượt | 24 | 24 |
| Yêu cầu vị trí còn treo sau khi trang đầu trả 503 | 23 | 0 |
| Yêu cầu vị trí đã gửi khi danh sách trang có ID trống hoặc trùng | 24 | 0 |
| Lượt lấy thông tin truyện, vai và danh sách trang trong môi trường phát triển | 4, gồm 1 lượt hủy | 3 |

**Phạm vi đo**. Đếm fetch của Web. Bảng không tính chủ đề, từ vựng, câu hỏi hay hồ sơ. Khi thoát trong lúc tải, 4/4 yêu cầu vị trí đang chờ được hủy. Khi API vai trả 503, cả 4 yêu cầu vị trí bị hủy. Khi một yêu cầu vị trí trả 503, 3 yêu cầu khác bị hủy. Sau khi bấm Thử lại, Web mở được truyện với 24 mã trang riêng biệt dù phản hồi không theo thứ tự trang. Việc hủy ở trình duyệt chưa chứng minh máy chủ dừng xử lý.

**Kiểm thử**. Trước sửa trượt 5/5 ca đầu. Sau sửa đạt 16/16 ca trong after.log và 10/10 trong final.log. Tổng cộng 21 ca Chromium riêng biệt, gồm 6 ca mới. Đạt 124/124 kiểm thử Node, lint, build và git diff --check. 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE. Bằng chứng tại D:/SEP490/outputs/S157 gồm before.log, baseline.log, after.log, final.log và test-node.log.

**Giới hạn**. Chưa đo thời gian tải trên mạng thật hoặc staging. Mức 4 được chọn theo các luồng tải song song hiện có trên Web. Chưa thấy API thiếu hoặc sai mới. Còn 19 mục BE mở.

**S158**. Kiểm tra phản hồi vị trí thiếu dữ liệu, sai trang hoặc trả về muộn khi chuyển nhanh giữa hai truyện.

## S156 · 31/12/2026 · Vai chính và kỹ năng khi mở lại truyện

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 2 P1, không ghi nhận P0, P2 hoặc P3 mới.

- **P1 · Mã vai trống hoặc trùng**. Web từng nhận vai đang hoạt động có ID rỗng, chỉ chứa khoảng trắng hoặc trùng khi so sánh không phân biệt hoa thường. Một vị trí có thể bị gắn vào vai đầu tiên cùng mã. Mô hình đọc hiện kiểm tra ID trước khi tra cứu vị trí và báo lỗi nếu danh sách mơ hồ. Kiểm tra trùng chỉ áp dụng cho các vai đang hoạt động.
- **P1 · Quyết định mở nhánh theo dữ liệu cũ**. Khi rời trình đọc rồi quay lại trong 60 giây, Web từng dùng dữ liệu lưu tạm và không gọi lại API vai. Điều này khiến nhánh bay giữ nguyên trạng thái sau khi thêm hoặc bỏ kỹ năng. Trình đọc của phụ huynh nay lấy lại dữ liệu truyện khi mở và chờ kết quả trước khi hiện lựa chọn. Khi tải vai gặp 503, Web cho thử lại và không hiện nhánh cũ.

**Điều kiện vai**. Khi thiếu vai chính, có hai vai chính khác mã hoặc vai chính đã ngừng hoạt động, nhánh bay bị khóa và nhánh đi bộ vẫn mở. Vai phụ có kỹ năng không thay thế vai chính. Nếu chỉ có một vai chính đang hoạt động, Web dùng kỹ năng của vai này. Vị trí đang hoạt động tham chiếu riêng tới vai đã ngừng hoạt động bị từ chối.

**Kiểm thử**. Trước sửa trượt 4/8 ca Chromium mới và 2/3 ca Node mới. Sau sửa, 21/21 ca ở after.log và 14/14 ca ở final.log, tổng 27 ca Chromium riêng biệt gồm 8 ca mới. Lượt cuối bổ sung bước thử lại sau 503. Đạt 124/124 kiểm thử Node, lint, build và git diff --check. 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE. Bằng chứng tại D:/SEP490/outputs/S156.

**Giới hạn**. Dùng API giả lập trên Chromium. Không có bằng chứng Backend thực tế trả mã vai trống hoặc trùng. Còn 19 mục BE mở. Mỗi lần mở lại trình đọc sẽ tải lại truyện, gồm trang, vai và vị trí nhân vật. Ca thêm hoặc bỏ kỹ năng ghi nhận một yêu cầu lấy vai mỗi lần mở lại. Chưa đo chi phí tải truyện dài hoặc nghiệm thu staging.

**S157**. Đo số yêu cầu khi mở truyện dài từ thư viện, quay lại và thử lại sau lỗi tải vị trí nhân vật.

## S155 · 31/12/2026 · Điều kiện kỹ năng, lịch sử vòng lặp và âm thanh dùng chung

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Đã sửa 1 P1, không ghi nhận P0, P2 hoặc P3 mới.

**P1 · Dữ liệu kỹ năng sai kiểu vẫn mở nhánh**. Ở chế độ đọc của phụ huynh, canFly là chuỗi "false" từng mở Bay cao và canSwim là số 1 từng mở Bơi xa. Lỗi cùng nguyên nhân cũng khiến Web coi một vòng lặp có đường thoát khi thiếu xác nhận kỹ năng. readerBranches.js nay yêu cầu đúng giá trị boolean true cho từng kỹ năng bắt buộc. Web báo “Chưa rõ khả năng của nhân vật chính.” nếu thiếu hoặc sai kiểu. Đường đi không đòi hỏi kỹ năng vẫn mở. Chế độ đọc thử vẫn cho xem các nhánh.

**Kiểm thử**. Trước sửa, 2/8 ca Chromium và 2/6 ca Node về nhánh trượt. Sau sửa, 26/26 ca Chromium qua hai lượt, gồm 9 ca mới và 17 ca hồi quy. Kiểm tra bốn tổ hợp bay và bơi, vòng lặp có lối thoát đòi hỏi cả hai kỹ năng, đi ba vòng rồi quay lại từng trang và đọc lại từ đầu. Hai lựa chọn dùng cùng URL vẫn có vị trí phát riêng. Khi một lượt tải trả 404, có thể phát lựa chọn còn lại rồi thử lại tệp lỗi. Đã tách hàm tạo WAV im lặng dùng chung cho các bài kiểm thử.

**Kiểm tra chung**. Đạt 121/121 kiểm thử Node gồm 2 ca mới, lint, build và git diff --check. 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE. Xem D:/SEP490/outputs/S155 gồm before.log, node-before.log, node-after.log, final.log, audio.log và test-node.log.

**Giới hạn**. Dữ liệu sai kiểu được tạo trong kiểm thử cục bộ. Chưa có bằng chứng máy chủ trả các giá trị này. BE-26 vẫn cần nghiệm thu trên staging. Còn 19 mục BE mở. Chưa kiểm tra CDN, giọng đọc thật hay hiệu năng.

**S156**. Kiểm tra trường hợp thiếu hoặc trùng vai chính, vai ngừng hoạt động và thay đổi kỹ năng khi mở lại truyện.

## S154 · 31/12/2026 · Lời dẫn, âm thanh lựa chọn và đọc lại từ đầu

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Đã sửa 2 P1 và 1 P2. Không ghi nhận P0 hoặc P3 mới.

- **P1 · Không thể thử lại riêng tệp lỗi từ giao diện điều hướng**. Khi lời dẫn và lựa chọn cùng trả 404, Web hiển thị lỗi cạnh từng bộ phát. Mỗi nút Thử phát lại có tên truy cập riêng. Khi thử lại một tệp, số yêu cầu của tệp còn lại không tăng và người đọc vẫn có thể đi tiếp khi tệp đó lỗi.
- **P1 · Đọc lại từ đầu ngay trên trang đầu không đặt lại trình phát**. Khi ID trang và độ dài lịch sử cùng giữ nguyên, Web từng để lời dẫn, âm thanh lựa chọn hoặc tiến độ truyện chạy tiếp. Mỗi lần điều hướng nay có số thứ tự riêng. Kiểm tra hai lần đọc lại liên tiếp đều đưa tiến độ về 0 và dừng bộ phát.
- **P2 · Bộ phát đã rời trang còn giữ nguồn**. Dùng chung ReaderActivityAudio để dừng và gỡ nguồn khi chuyển nhánh. Trong ca mô phỏng 404 đến muộn sau khi quay lại, bộ phát mới vẫn phát được và không hiện lỗi của lượt trước.

**Kiểm thử**. Trước sửa, 6/8 ca âm thanh nhánh trượt ở before.log. Ca bổ sung trong restart-before.log ghi nhận tiến độ tiếp tục tăng sau khi đọc lại. Sau sửa, final.log đạt 20/20 ca Chromium gồm 9 ca mới và 11 ca hồi quy. Kiểm tra cả lịch sử nhánh ở Parent và ContentManager, chuyển qua lại giữa hai bộ phát và điều hướng ở chiều rộng 390 px. Không ghi nhận POST trong các ca mới. Đạt 119/119 kiểm thử Node, lint, build và git diff --check. 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE. Bằng chứng tại D:/SEP490/outputs/S154.

**Giới hạn**. Dùng API giả lập và WAV im lặng trên Chromium. Chưa kiểm tra staging, CDN, âm thanh thật hoặc thiết bị di động thật. Không đo hiệu năng. Không phát hiện API thiếu hoặc sai mới. Còn 19 mục BE mở.

**S155**. Kiểm tra khi nhiều lựa chọn dùng cùng tệp, khi nhánh bị khóa theo kỹ năng và khi người đọc đi qua vòng lặp rồi quay lại.

## S153 · 31/12/2026 · Thử lại âm thanh từ vựng và câu hỏi

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 1 P1 và 2 P2. Không ghi nhận P0 hoặc P3 mới.

- **P1 · Khôi phục khi tải tệp thất bại**. Khi gặp 404 hoặc mất kết nối, phần từ vựng chỉ báo lỗi và câu hỏi thiếu thông báo riêng. Web nay nêu rõ tệp nào lỗi và cho bấm Thử phát lại ngay tại chỗ. Nếu mạng chưa phục hồi, nút vẫn dùng được ở lần tiếp theo. Đáp án đã chọn được giữ nguyên.
- **P2 · Thiếu trạng thái chờ**. Reader báo Đang tải âm thanh khi người đọc đã yêu cầu phát và dữ liệu chưa sẵn sàng. Trạng thái này kết thúc khi tạm dừng, phát được hoặc có lỗi.
- **P2 · Bộ phát cũ còn giữ nguồn**. Khi đóng từ vựng hoặc chuyển sang câu khác lúc đang tải, Web dừng bộ phát cũ, gỡ src và đặt lại phần tử audio. Ca kiểm tra trả lỗi muộn cho tệp cũ rồi phát thành công tệp của mục đang mở.

**Kiểm thử**. Trước sửa, 8/8 ca mới trượt theo các tiêu chí trên. Sau sửa, 17/17 ca Chromium đạt, gồm 8 ca mới và 9 ca hồi quy. Tệp chỉ được yêu cầu sau thao tác phát. Trong 8 ca mới không ghi nhận POST. Đạt 119/119 kiểm thử Node, lint, build và git diff --check. 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE. Bằng chứng tại D:/SEP490/outputs/S153 gồm before.log, final.log, test-node.log, lint.log, build.log và check-routes.log.

**Giới hạn**. Dùng WAV im lặng và API giả lập. Mô phỏng lỗi kết nối riêng cho yêu cầu tải tệp. Chưa xác minh CDN, mạng thiết bị, chất lượng giọng đọc hoặc staging. Không đo hiệu năng. Chưa thấy lỗi API mới, còn 19 mục BE mở.

**S154**. Kiểm tra âm thanh lời dẫn và lựa chọn rẽ nhánh khi tệp lỗi, đổi nhánh hoặc quay lại trong lúc tải.

## S152 · 31/12/2026 · Âm thanh khi ôn tập và rời trang

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 3 P1, không ghi nhận P0, P2 hoặc P3 mới.

- **P1 · Lời kể tiếp tục sau khi mở lại câu hỏi**. Chọn Để sau, phát lại truyện rồi chọn Tiếp tục ôn tập. Trước sửa, lời kể vẫn chạy phía sau hộp thoại. Reader hiện tạm dừng phát truyện khi mở hộp thoại và giữ nguyên vị trí.
- **P1 · Phát âm từ vựng chồng lên phần ôn tập**. Khi mở lại câu hỏi trong lúc nghe cách đọc, phần tử audio của từ vẫn phát. Trình đọc hiện tạm dừng cả âm thanh trong trang trước khi hiển thị câu hỏi.
- **P1 · Chuyển câu vẫn phát tiếp tệp cũ**. Khi hai câu hỏi dùng chung URL, phần tử audio bị tái sử dụng. Web gắn bộ phát với ID từng câu. Câu mới bắt đầu ở 0 và chờ người đọc bấm phát.

**Bằng chứng**. Trong D:/SEP490/outputs/S152, lượt before.log thiếu từ cần bấm trong phụ đề mẫu. Sau khi sửa dữ liệu kiểm thử, baseline.log tái hiện 2/6 ca lỗi trên Web chưa sửa. next-before.log xác nhận lỗi thứ ba khi hai câu hỏi cùng URL. final.log đạt 17/17 ca Chromium gồm 7 ca mới và 10 ca hồi quy. Các ca mới bao gồm chuyển qua lại giữa lời kể và từ vựng, đóng câu hỏi, quay lại trang trước và thoát trình đọc. Các bộ phát lời kể cũ dừng, gỡ nguồn và bỏ callback khi rời trang. Không ghi nhận POST ở các ca mới.

**Kiểm tra chung**. Đạt 119/119 kiểm thử Node, lint, build và git diff --check. 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE. Không phát hiện lỗi API mới. Còn 19 mục BE mở.

**Giới hạn**. Kiểm tra trạng thái phát trên Chromium với WAV im lặng và API giả lập. Chưa nghe giọng đọc thật, kiểm tra thiết bị thật hoặc staging. Không đo hiệu năng.

**S153**. Kiểm tra từ vựng và câu hỏi khi tệp âm thanh không tải được, tải chậm hoặc người đọc đổi câu khi đang tải.

## S151 · 31/12/2026 · Hai tệp cùng lỗi và khôi phục từng phần

Không phát hiện lỗi P0–P3 mới. Khi lời kể và hiệu ứng cùng trả 404, Reader cho thử lại. Ba ca mới xác nhận khôi phục lời kể trước, hiệu ứng trước hoặc đọc im lặng rồi bật tiếng. Khi cả hai tệp truy cập lại được, cả hai bộ phát chạy và cảnh báo biến mất. Các ca này không gửi POST.

**Kết quả S150 và S151**. S150 đạt 15/15 ca Chromium. S151 đạt 5/5, gồm 3 ca mới và 2 ca chạy lại. Tổng cộng 18 ca riêng biệt. Đạt 119/119 kiểm thử Node gồm 4 ca mới. Lint, build và git diff --check đạt. Cả 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE. Bằng chứng trong D:/SEP490/outputs/S151 gồm final.log, test-node.log, lint.log, build.log và check-routes.log.

**Giới hạn**. Dùng API giả lập và WAV im lặng. Không đo hiệu năng. Chưa kiểm tra CDN, staging, giọng đọc thật hoặc trình duyệt khác. Chưa có bằng chứng lỗi API mới. Còn 19 mục BE mở.

**S152**. Kiểm tra quyền điều khiển âm thanh khi phát từ vựng, chuyển sang câu hỏi và quay lại trang trước.

## S150 · 31/12/2026 · Tua khi tải chậm, chuyển trang và lỗi từng tệp

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 3 P1, không ghi nhận P0, P2 hoặc P3 mới.

- **P1 · Tua khi chưa có thông tin thời lượng**. Khi tạm dừng và tua tới 3,6 giây, âm thanh vẫn ở 0 sau khi tải. Web ghi nhớ vị trí mới nhất, trừ thời điểm bắt đầu của từng track và áp dụng khi có metadata. Với tệp tua được, kiểm tra cả thời điểm phát đầu tiên và vị trí lúc tạm dừng.
- **P1 · Một hiệu ứng lỗi làm dừng lời kể**. Khi hiệu ứng Mưa trả 404, Reader từng dừng cả trang. Giờ Web nêu tên tệp lỗi, giữ các bộ phát còn hoạt động và chỉ tạo lại bộ phát lỗi khi thử lại. Khi đổi trang, bộ phát cũ được dừng và gỡ nguồn. Phản hồi lỗi muộn không được phép hủy bộ phát mới cùng ID.
- **P1 · Phát lại ngoài thời lượng thật**. Kiểm thử Node mô phỏng tệp 1 giây trong track 3 giây bắt đầu ở 0,5 giây. Lúc 1,6 giây, Web từng gọi phát dù tệp đã hết. Giờ chỉ phát lại khi tua về trong khoảng hợp lệ.

**Bằng chứng**. D:/SEP490/outputs/S150/range-before.log ghi nhận 2/4 ca trượt trước sửa khi máy chủ hỗ trợ HTTP Range. range.log đạt 4/4 sau sửa. Với WAV trả nguyên tệp và Chromium không tua được, Reader cảnh báo và cho đọc im lặng. Lần chạy final.log phát hiện cảnh báo nhầm khi thử lại và ca hiệu ứng thiếu hỗ trợ Range. Đã giới hạn cảnh báo theo thao tác tua và mô phỏng HTTP 206 cho hiệu ứng cần tua. Xem verified.log và node-before.log.

## S149 · 31/12/2026 · Trình đọc của phụ huynh khi tệp âm thanh lỗi hoặc thay đổi

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Đã sửa 3 P1. Không ghi nhận P0, P2 hoặc P3 mới.

- **P1 · Lời kể đã tắt vẫn được tải**. Khi bố cục lưu cả muteNarration và bản ghi lời kể của trang, thanh tiến độ từng kéo dài tới 9 giây dù phụ đề cuối kết thúc ở 4,5 giây. parentReaderModel.js loại lời kể gốc khỏi danh sách phát khi cờ này bật. Hiệu ứng riêng và JSON đã lưu được giữ nguyên. Chromium ghi nhận 0 yêu cầu tải lời kể ở ca này.
- **P1 · Không phát lại được sau lỗi 404**. Dù tệp đã truy cập lại được, bấm Phát vẫn để tiến độ ở 0. Reader giải phóng bộ phát lỗi, bỏ qua thông báo muộn của lần phát cũ và tải lại khi người dùng bấm Phát có tiếng.
- **P1 · Tắt tiếng vẫn bị chặn bởi lỗi âm thanh**. Reader cho phép chạy tiếp khi tắt tiếng hoặc kéo âm lượng về 0. Trong khoảng kiểm tra, số yêu cầu tải tệp lỗi không tăng. Khi bật lại tiếng, Reader thử tải lại và nhận thời lượng 6 giây. Thông báo lỗi hướng dẫn cả hai cách tiếp tục.

**Kiểm thử**. Trước sửa, 3/6 ca Chromium thất bại. Sau sửa đạt 7 ca mới và 35 ca hồi quy khác nhau, 115/115 kiểm thử Node gồm 2 ca mới. Tệp WAV 1 giây vẫn cho xem phụ đề ở cuối trang 4,5 giây khi tua rồi mở rộng màn hình. Tệp WAV 6 giây kéo dài thanh tiến độ đến 6 giây. Ảnh nền trả 404 hiển thị cảnh báo. Lint, build và git diff --check đạt. 202 thao tác Web đều khớp phương thức và đường dẫn trong 240 thao tác BE. Bằng chứng tại D:/SEP490/outputs/S149 gồm before.log, after.log, verified.log và test-node.log.

**Giới hạn**. Dùng API giả lập và WAV im lặng trên Chromium. Chưa xác minh giọng đọc, CDN thật hoặc staging. Không đo hiệu năng. Không phát hiện API thiếu hoặc sai mới. Còn 19 mục BE mở.

**S150**. Kiểm tra khi tua, đổi trang và khi một trong nhiều tệp âm thanh trả lỗi muộn.

## S148 · 30/12/2026 · Ảnh, lời kể và phụ đề khi mở lại hoặc sao chép

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 3 lỗi Web, gồm 0 P0, 2 P1, 1 P2, 0 P3.

- **P1 · Xác định sai liên kết khi tạo bản riêng**. CloneFamilyBook.jsx từng tìm chuỗi page-audio: trực tiếp trong JSON. Phụ đề chứa chuỗi này bị chặn nhầm, còn ID được ghi bằng ký tự thoát JSON lại có thể vượt qua kiểm tra. Web hiện đọc các trường ID của assets và audioTracks đã giải mã. Lời kể tự sinh trong mô hình hiển thị không làm khóa thao tác sao chép.
- **P1 · Lời kể cũ khi ID khác cách viết hoa**. parentReaderModel.js và familyPreview.js đối chiếu ID lời kể với trang hiện tại. Khi có URL mới, Web dùng tệp hiện tại, giữ thời điểm bắt đầu và âm lượng, bỏ thời lượng đã đo cho tệp trước. Trường hợp ID lời kể trùng nhau bị chặn. Kiểm thử xác nhận bản ghi riêng vẫn sử dụng đúng tư liệu và JSON gốc không đổi khi chỉ sửa chữ.
- **P2 · Nền kế thừa dùng ảnh bìa cũ**. Tư liệu story-cover:inherit lưu trong bố cục có thể che mất URL ảnh bìa mới. Web nay ưu tiên ảnh bìa hiện tại của truyện và giữ thời điểm hiển thị phụ đề.

**Kết quả**. Đạt 36/36 ca Chromium chọn lọc, gồm 10 ca mới và 26 ca hồi quy. Đạt 113/113 kiểm thử Node, gồm 4 ca mới. Lint, build và git diff --check đạt. 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE. Trường hợp bản sao thay ảnh, âm lượng hoặc phụ đề đều không được xác nhận và chỉ gửi một POST. Bằng chứng tại D:/SEP490/outputs/S148 gồm before.log, node-before.log, final.log và test-node.log.

**Giới hạn**. Dùng API giả lập, kiểm tra mô hình hiển thị, dữ liệu liên kết và kết quả đối chiếu bản sao. Chưa kiểm tra tệp thực trên CDN, chất lượng phát âm, độ đồng bộ với âm thanh thật hay staging. BE-21 vẫn mở vì Web không thay đổi quy trình sao chép trên máy chủ. Còn 19 mục BE mở. Không đo hiệu năng.

**S149**. Kiểm tra tệp không còn truy cập được, trạng thái tắt lời kể và phụ đề khi thay âm thanh.

## S147 · 30/12/2026 · Liên kết bố cục, chuyển động và phản hồi câu hỏi

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Sửa 3 lỗi trong parentReaderModel.js và familyEditor.js, gồm 0 P0, 2 P1, 1 P2, 0 P3.

- **P1 · Đích chuyển động không rõ ràng**. Nếu một vị trí và một ảnh có ID chỉ khác hoa thường, trình đọc từng chọn đích theo cách viết trong clip. Web nay yêu cầu đích duy nhất, chặn mã vị trí trùng và các khóa cấu hình vị trí hoặc câu hỏi trùng sau khi bỏ qua hoa thường.
- **P1 · Xóa vị trí còn dùng trong chuyển động cũ**. Trình đọc sử dụng sequence khi trang chưa có animationClips, nhưng bước xét điều kiện xóa từng bỏ qua sequence. Web hiện kiểm tra cả slotId của các bước cũ trong trường hợp này. Ca thử kiểm tra nút xóa bị khóa và chuyển động cũ vẫn còn khi lưu lời kể.
- **P2 · Từ chối bố cục hợp lệ**. Khi mã chỉ khác cách viết hoa, trình sửa có thể báo nhầm tham chiếu cũ. Web đối chiếu khóa phản hồi với câu hỏi của đúng trang, dùng ID gốc của vị trí hoặc ảnh khi hiển thị chuyển động và giữ nguyên JSON khi chỉ sửa lời kể.

**Bằng chứng**. D:/SEP490/outputs/S147 có node-before.log, before.log, playback.log và verify.log. Ca đọc thử ban đầu chờ câu hỏi khi trang chưa phát. Sau khi sửa bài thử, Web phát hết trang, mở câu hỏi và hiện đúng phản hồi cho đáp án đã chọn. Ca này không gửi yêu cầu ghi.

**Kết quả**. Đạt 45/45 ca Chromium chọn lọc, gồm 7 ca mới và 38 ca hồi quy. Đạt 109/109 kiểm thử Node, gồm 5 ca mới. Lint, build và git diff --check đạt. Cả 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE.

**Giới hạn**. Dùng API giả lập và mô hình hiển thị trong kiểm thử cục bộ. Chưa nghiệm thu staging hoặc đo hiệu năng. Không thêm vấn đề BE, còn 19 mục mở.

**S148**. Kiểm tra liên kết tư liệu hình ảnh, âm thanh và phụ đề khi mở lại hoặc sao chép truyện.

## S146 · 30/12/2026 · ID khác chữ hoa, chữ thường trong trình sửa

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Đã sửa hai lỗi P1 trong familyEditor.js, familyPreview.js và FamilyEditorPage.jsx, gồm 0 P0, 2 P1, 0 P2, 0 P3.

- **P1 · Mục bị ẩn hoặc bản nháp bị từ chối dù liên kết đúng**. Trước sửa, từ vựng và vị trí có thể biến mất khỏi danh sách chọn. Câu hỏi và nhánh dùng cách viết hoa khác cho cùng mã trang có thể khiến Web báo tham chiếu sai. Web nay đối chiếu liên kết theo ID gốc của trang và vai. Việc đọc lại và chọn mục sau khi lưu chấp nhận thay đổi chữ hoa, chữ thường của ID. Các đường dẫn ghi vẫn dùng ID của mục người dùng chọn.
- **P1 · Không phát hiện mã trùng trên nhiều trang**. Hai từ vựng có ID chỉ khác cách viết hoa trên hai trang từng vượt qua kiểm tra riêng từng trang. Web nay kiểm tra trùng ID theo từng loại trong toàn truyện và dừng mở trình sửa khi không phân biệt được hai mục.

**Phạm vi**. Kiểm tra từ vựng, câu hỏi, vị trí, nhánh có sẵn trong dữ liệu trang và nhánh đọc qua API riêng. Trong các ca sửa, API giả lập đổi cách viết ID của mục sau khi nhận PUT. Kiểm tra lại lựa chọn, nội dung và số lệnh ghi. Có thêm ca đọc thử nhánh và ca chặn ID trùng giữa các trang.

**Kết quả**. Đạt 96/96 ca Chromium chọn lọc, gồm 7 ca mới và 89 ca hồi quy. Mỗi ca chỉnh sửa mới chỉ gửi một PUT tới mục đã chọn. Lượt thử trung gian không tìm được ô nội dung câu hỏi bằng nhãn. Sau khi đổi cách định vị sang vai trò textbox và tên trường, cả ca này và các ca còn lại đều đạt. Đạt 104/104 kiểm thử Node, lint, build và git diff --check. 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE. Bằng chứng tại D:/SEP490/outputs/S146 gồm before.log, after.log, final.log và regression.log.

**Giới hạn**. Chromium dùng API giả lập trên máy. Chưa nghiệm thu staging, chưa đo hiệu năng. Chưa có bằng chứng backend thật trả mã mâu thuẫn. Còn 19 vấn đề BE mở.

**S147**. Kiểm tra riêng ID trong bố cục, đích chuyển động và phần phản hồi câu hỏi khi khác cách viết hoa.

## S145 · 30/12/2026 · Kiểm tra liên kết trước khi xóa

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Đã sửa 3 lỗi trong familyEditor.js, gồm 0 P0, 2 P1, 1 P2, 0 P3.

- **P1 · Bỏ sót liên kết khi ID khác chữ hoa, chữ thường**. Trong hai ca giả lập, Web bật nút xóa vai đang có vị trí hoặc trang đang chứa từ vựng. Web nay đối chiếu ID liên kết không phân biệt hoa thường khi xét điều kiện xóa.
- **P1 · Bỏ sót câu hỏi đang có cấu hình trong bố cục**. Khi JSON dùng mã Unicode cho một ký tự trong khóa câu hỏi, tìm ID trực tiếp trong chuỗi JSON không phát hiện liên kết. Web nay đọc cấu trúc JSON, kiểm tra khóa quizExtensions và slotExtensions cùng targetId của animationClips. Nếu không xác minh được bố cục, Web chặn xóa.
- **P2 · Chặn nhầm mục chưa được liên kết**. Mã câu hỏi trong phụ đề và ID vị trí ngắn trùng một phần tên trường JSON từng khiến nút xóa bị khóa. Cả hai ca đã thử xóa thành công với đúng một DELETE mỗi ca.

**Thay đổi trong lúc xác nhận**. Đã mô phỏng thêm nhánh đến trang, thêm vị trí dùng vai, gắn chuyển động vào vị trí và gắn phản hồi vào câu hỏi trong lúc hộp thoại mở. Bước đọc lại trước khi ghi đã phát hiện cả bốn thay đổi ngay trên phiên bản trước sửa. Không có DELETE nào được gửi trong bốn ca. Sau khi tải lại, nút xóa bị khóa.

**Kết quả**. Đạt 42/42 ca Chromium chọn lọc, gồm 10 ca mới và 32 ca hồi quy. Sau khi bỏ useMemo gây cảnh báo React Compiler, chạy lại 10/10 ca S145 đều đạt. Đạt 104/104 kiểm thử Node, lint, build và git diff --check. 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE. Bằng chứng tại D:/SEP490/outputs/S145 gồm before.log, final.log và verify.log.

**Giới hạn**. Dùng Chromium với API giả lập. Việc thay đổi dữ liệu được mô phỏng trong lúc hộp thoại mở. Nếu dữ liệu đổi sau lần đọc cuối, việc kiểm soát ghi đồng thời vẫn phụ thuộc BE-24. Chưa có kết quả staging hay số đo hiệu năng. Còn 19 vấn đề BE mở.

**S146**. Kiểm tra việc hiển thị, chọn và sửa nội dung khi các API trả về ID khác chữ hoa, chữ thường.

## S144 · 30/12/2026 · Xóa nội dung và đổi thứ tự trang

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Đã sửa hai lỗi P1 trong familyEditor.js, gồm 0 P0, 2 P1, 0 P2, 0 P3.

- **P1 · Xác nhận xóa nhầm khi mục vẫn còn trong truyện**. Web từng kiểm tra đúng trang cũ và phân biệt hoa thường khi tìm ID. Khi từ vựng chuyển sang trang thứ hai hoặc ID đổi cách viết, Web báo đã xóa dù mục vẫn tồn tại. Sau DELETE, Web dùng toàn bộ danh sách cùng loại đã đọc lại để kiểm tra ID, bỏ khoảng trắng ở hai đầu và không phân biệt hoa thường.
- **P1 · Xác nhận sai thứ tự trang**. Danh sách ID đã sắp xếp có thể khớp yêu cầu dù số trang bị trùng hoặc nhảy từ 1 sang 3. Sau PUT, Web hiện đối chiếu cả số trang liên tiếp từ 1 theo StoryPageCustomService.ReorderPagesAsync. Thứ tự phần tử trong phản hồi GET có thể khác thứ tự hiển thị nếu số trang vẫn đúng.

**Phạm vi**. Thử xóa từ vựng, xóa trang không còn liên kết và đổi thứ tự hai trang. Trường hợp dữ liệu đọc lại còn cũ, Web giữ trạng thái chờ sau khi tải lại. Kiểm tra lại chỉ đọc dữ liệu. Khi kết quả đã khớp, Web xác nhận mà không gửi lại lệnh ghi. Hủy xác nhận xóa không gửi DELETE.

**Bằng chứng**. D:/SEP490/outputs/S144 có before.log ghi nhận 4 ca lỗi trong 10 ca ban đầu. Đã chạy lại hai ca sai số trang trên mã cũ với HTTP 200 đúng như controller thay cho HTTP 204 trong lần thử đầu. Cả hai vẫn tái hiện trong http200-before.log.

**Kết quả**. final.log và pages.log ghi nhận 42/42 ca Chromium chọn lọc đạt, gồm 12 ca mới và 30 ca hồi quy. Đạt 104/104 kiểm thử Node, lint, build và git diff --check. 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE.

**Giới hạn**. Chromium dùng API giả lập trên máy. Chưa có bằng chứng BE thật trả dữ liệu sai. Còn 19 mục BE mở, chưa nghiệm thu staging. Không đo hiệu năng.

**S145**. Kiểm tra liên kết trang, bố cục và vai nhân vật thay đổi trong khi người dùng xác nhận xóa.

## S143 · 30/12/2026 · Vai nhân vật, vị trí và từ vựng

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Đã sửa 2 lỗi Web trong familyEditor.js, gồm 0 P0, 1 P1, 1 P2, 0 P3.

- **P1 · Xác nhận nhầm khi phản hồi tạo mới mâu thuẫn với yêu cầu**. Trước sửa, sáu ca thử cho thấy Web chấp nhận phản hồi sai truyện, sai trang hoặc sai nội dung khi dữ liệu đọc lại trùng với phần nhập. Web nay kiểm tra các trường mà POST trả về cho cả vai, vị trí và từ vựng. Phản hồi chỉ có ID vẫn phải qua bước kiểm tra dữ liệu đọc lại. Khi phát hiện sai lệch, Web giữ cảnh báo sau khi tải lại trang và không tự gửi thêm POST.
- **P2 · Từ chối tọa độ đúng sau khi làm tròn**. Web so sánh trực tiếp 33.3333333 với 33.333332 và báo chưa xác nhận lưu. DTO vị trí của BE dùng số thực 32 bit, hai giá trị trên có cùng biểu diễn ở độ chính xác này. Web dùng Math.fround khi đối chiếu posX, posY và scale. Giá trị 33.333336 ở mức kế tiếp vẫn bị chặn. Chuỗi số không được chấp nhận thay cho số. Dữ liệu gửi giữ nguyên.

**Kết quả**. Đạt 91/91 ca Chromium chọn lọc, gồm 22 ca tạo mới, 2 ca cập nhật vị trí và 67 ca hồi quy. Mỗi ca mới chỉ gửi một yêu cầu ghi. Đạt 104/104 kiểm thử Node, lint, build và git diff --check. 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE. Bằng chứng tại D:/SEP490/outputs/S143 gồm before.log, final.log, update.log và regression.log.

**Phạm vi**. Đã đọc các DTO, controller và service tương ứng trong mã backend. Playwright dùng API giả lập trên máy. Chưa có bằng chứng backend thật trả dữ liệu mâu thuẫn. Chưa nghiệm thu staging, chưa đo hiệu năng. Còn 19 vấn đề BE mở.

**S144**. Kiểm tra phản hồi khi xóa nội dung và sắp xếp lại trang, gồm trường hợp đọc lại còn dữ liệu cũ.

## S142 · 30/12/2026 · Xác minh trang truyện, nhánh và câu hỏi mới

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Đã sửa một lỗi Web mức P1 có 6 trường hợp tái hiện, gồm 0 P0, 1 P1, 0 P2, 0 P3.

**P1 · Báo thành công khi phản hồi tạo mới mâu thuẫn với yêu cầu**. Trước sửa, Web chỉ lấy ID từ phản hồi POST. Nếu GET trả về đúng nội dung, Web vẫn báo đã lưu dù POST ghi sai truyện, trang nguồn, trang chứa câu hỏi, lời kể, nội dung lựa chọn hoặc chỉ số đáp án đúng. familyEditor.js nay đối chiếu thông tin liên kết và các trường nội dung có trong phản hồi trước khi sử dụng ID. FamilyEditorPage.jsx giữ cảnh báo trong bản tạm, kể cả khi người dùng tải lại trang rồi kiểm tra. Cảnh báo không khẳng định máy chủ đã từ chối ghi.

**Kiểm thử**. Mỗi loại nội dung có sáu ca trong parent-live-profiles.spec.js. Phản hồi đầy đủ hợp lệ hoặc chỉ có ID đều cần đọc lại đúng mục. Khi ID không tìm thấy hoặc GET có nội dung khác, Web tiếp tục chờ xác nhận. Khi POST trả sai truyện hoặc trang liên quan hay sai nội dung, Web cảnh báo và không tự gửi lại. Đã đối chiếu các trường với StoryCustomDtos.cs cùng các dịch vụ tạo trang, nhánh và câu hỏi trong mã BE.

**Kết quả**. Đạt 67/67 ca Chromium chọn lọc, gồm 18 ca mới và 49 ca hồi quy. Mỗi ca mới chỉ gửi một POST. Đạt 104/104 kiểm thử Node, lint, build và git diff --check. Cả 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE. Bằng chứng tại D:/SEP490/outputs/S142 gồm before.log, final.log và regression.log.

**Giới hạn**. Playwright dùng API giả lập trên máy. Chưa có bằng chứng BE thật trả phản hồi mâu thuẫn, chưa nghiệm thu staging. Không thêm vấn đề BE, còn 19 mục mở. Không đo hiệu năng.

**S143**. Kiểm tra tương tự khi tạo vai, vị trí nhân vật và từ vựng.

## S141 · 30/12/2026 · ID đã tồn tại và bỏ bản tạm khi đang chờ

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Đã sửa 2 lỗi Web, gồm 0 P0, 1 P1, 1 P2, 0 P3.

- **P1 · Xác nhận nhầm mục cũ**. Khi tạo từ vựng trùng nội dung với một mục có sẵn, API giả lập trả lại ID cũ. Web từng báo đã lưu thành công dù không có mục mới. familyEditor.js nay so sánh ID với danh sách cùng loại trước khi gửi, không phân biệt chữ hoa và chữ thường. FamilyEditorPage.jsx giữ trạng thái chờ và thông báo mã đã tồn tại, kể cả sau khi tải lại rồi kiểm tra. ID mới vẫn được xác minh bằng nội dung đọc lại.
- **P2 · Xác nhận hai lần khi bỏ bản tạm**. Sau khi người dùng đồng ý bỏ bản tạm trong lúc chờ POST, trình duyệt từng hỏi thêm một lần trước khi tải lại. Web nay chỉ bỏ qua cảnh báo rời trang cho lần tải lại đã được xác nhận. Hộp thoại nêu rõ việc bỏ bản tạm không hủy yêu cầu đã gửi. Khi chọn hủy trong hộp thoại, trạng thái chờ vẫn còn.

**Kiểm tra bổ sung**. Từ vựng cùng nội dung trên trang thứ hai không xác nhận được yêu cầu tạo trên trang đầu. Luồng này đã đúng trước khi sửa. Ca bỏ bản tạm mô phỏng máy chủ hoàn tất sau khi người dùng đã rời trình sửa, sau đó tải lại để kiểm tra bản tạm không xuất hiện trở lại.

**Bằng chứng**. D:/SEP490/outputs/S141 gồm before.log, after.log và final.log. Trước sửa, trường hợp ID giống hệt báo thành công sai, trường hợp chỉ khác hoa thường đã bị chặn nhưng thiếu giải thích. Hai trường hợp này thuộc cùng một lỗi xác minh ID.

**Kết quả**. Đạt 49/49 ca Chromium chọn lọc, gồm 5 ca mới trong parent-live-profiles.spec.js. Mỗi ca mới chỉ gửi một POST. Đạt 104/104 kiểm thử Node, lint, build và git diff --check. 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE.

**Giới hạn**. Thử trên Chromium với API giả lập, tập trung vào từ vựng. Chưa có bằng chứng BE thật trả ID trùng. Không thêm vấn đề BE, còn 19 mục mở. Chưa nghiệm thu staging hoặc đo hiệu năng.

**S142**. Kiểm tra riêng việc tạo trang, nhánh và câu hỏi khi ID hoặc nội dung trả về không khớp dữ liệu đọc lại.

## S140 · 30/12/2026 · Xác minh mục mới khi không lưu được ID

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Đã sửa 2 lỗi Web, gồm 0 P0, 1 P1, 1 P2, 0 P3.

- **P1 · Mất ID về muộn khi hết chỗ lưu tạm**. Nếu người dùng rời trình sửa trước khi nhận phản hồi tạo từ vựng và sessionStorage không ghi được ID, trình sửa cũ không còn hiển thị cảnh báo. Khi quay lại, Web không xác minh được dù đã nhận ID. FamilyEditorPage.jsx hiện giữ riêng ID trong bộ nhớ ứng dụng theo tài khoản, truyện và lần tạo. Web kiểm tra mã lần tạo trong bản tạm trước khi dùng ID, sau đó đối chiếu dữ liệu đọc lại. Đã thử hai thứ tự, quay lại trước lúc nhận ID rồi kiểm tra ngay và quay lại sau lúc nhận ID rồi giải phóng dung lượng, lưu tạm lại, tải lại trang và kiểm tra.
- **P2 · Thiếu hướng dẫn khi phản hồi không có ID**. Trước sửa, Web đã tránh xác nhận chỉ dựa vào nội dung nhưng chỉ nhắc kiểm tra lại chung chung. Web hiện giải thích chưa có mã và nhắc tránh tạo lại. familyEditor.js loại ID trống và giá trị mẫu string. Đã thử phản hồi HTTP 201 thiếu ID, ID toàn khoảng trắng và ID mẫu. Khi dữ liệu đọc lại có từ vựng trùng nội dung, Web vẫn giữ trạng thái chờ, khóa nút lưu và không gửi thêm POST.

**Đối chiếu BE**. VocabularyCustomController.Create trong mã BE trả CreatedAtAction với VocabularyCustomDto và vocab.Id. Các phản hồi thiếu ID là tình huống mô phỏng. Chưa có bằng chứng về lỗi mới trên BE, còn 19 mục mở.

**Kết quả**. Đạt 44/44 ca Chromium chọn lọc, gồm 5 ca mới trong parent-live-profiles.spec.js. Mỗi ca mới chỉ gửi một POST. Đạt 104/104 kiểm thử Node, lint, build và git diff --check. 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE. Bằng chứng tại D:/SEP490/outputs/S140 gồm before.log, after.log và final.log.

**Giới hạn**. Chạy trên Chromium với API giả lập và lỗi QuotaExceededError mô phỏng. ID chỉ có trong bộ nhớ có thể mất nếu tải lại, đóng tab hoặc bộ nhớ đệm bị xóa trước khi xác minh hay lưu tạm lại. Chưa nghiệm thu staging, chưa đo hiệu năng.

**S141**. Thử phản hồi có ID trùng mục đã tồn tại, ID thuộc trang khác và hủy bản tạm trong lúc chờ phản hồi.

## S139 · 30/12/2026 · ID tạo mới về muộn và hết dung lượng lưu tạm

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Đã sửa 2 lỗi Web trong FamilyEditorPage.jsx, gồm 0 P0, 1 P1, 1 P2, 0 P3.

- **P1 · Không xác nhận được lần tạo mới sau khi quay lại**. Trong ca tạo từ vựng, người dùng rời trang sau POST và mở lại trước khi có ID. ID được ghi vào bản tạm sau đó, nhưng trình sửa vẫn kiểm tra bằng dữ liệu cũ. Nay Web dùng mã riêng cho từng lần tạo. Khi bấm Kiểm tra lại, Web chỉ nhận ID đến muộn nếu mã trùng khớp rồi đối chiếu nội dung đọc được. Thử đổi mã sang một lần tạo khác không cho kết quả thành công. Khôi phục mã đúng cho phép kiểm tra từ vựng và hiển thị cảnh báo thiếu âm thanh. Chỉ có một POST.
- **P2 · Cảnh báo rời trang khi bản mới chưa lưu tạm**. Khi trình duyệt hết chỗ, bản cũ có thể vẫn còn trên tab. Trước khi sửa, thông báo lỗi có thể bị thay thế và hộp thoại rời trang chỉ nhắc chưa lưu lên máy chủ. Nay Web hiển thị cảnh báo riêng, nhắc nguy cơ mất nội dung và cho thử lưu tạm lại sau khi giải phóng dung lượng. Đã thử khôi phục bản mới qua tải lại, hủy sửa để xóa bản cũ, và lưu lại ID khi hết chỗ sau POST trong lúc trình sửa vẫn mở.

**Kết quả**. final.log ghi nhận 39/39 ca Chromium chọn lọc đạt. Đạt 104/104 kiểm thử Node, lint, build và git diff --check. 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE.

**Bằng chứng**. Xem D:/SEP490/outputs/S139. before.log ghi nhận hai lỗi ban đầu. Ở after.log, bài thử đòi thông báo thành công chung trong khi mục từ vựng thiếu âm thanh có cảnh báo riêng. Đã sửa kỳ vọng và kiểm tra thêm nút xóa từ vựng, số POST và trường hợp sai mã. check.log ghi nhận 4/4 ca mới đạt.

**Giới hạn**. Playwright dùng API giả lập trên máy và mô phỏng QuotaExceededError khi ghi bản tạm. Chưa thử thiết bị thật, đầy ổ đĩa hay staging. Không đo hiệu năng. Không phát hiện vấn đề API mới trong phạm vi thử. Vẫn còn 19 mục BE mở.

**S140**. Thử kết hợp ID về muộn sau khi đóng trình sửa và lỗi ghi bộ nhớ tab. Kiểm tra phản hồi tạo mới thiếu ID, bảo đảm không xác nhận nhầm hoặc tự tạo lại.

## S138 · 30/12/2026 · Khôi phục bản nháp sau khi rời trang

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Đã sửa 3 lỗi Web, gồm 0 P0, 2 P1, 1 P2, 0 P3.

- **P1 · Lệnh chờ vẫn ghi sau khi rời trang**. Một tab giữ khóa ghi. Tab thứ hai bấm lưu, về thư viện rồi quay lại nhập nội dung mới. Khi nhả khóa, Web cũ vẫn gửi PUT chứa nội dung trước đó. FamilyEditorPage.jsx hiện kiểm tra trình sửa còn mở khi lấy được khóa và sau bước đọc trước khi ghi. Lệnh cũ dừng, bản tạm mới còn nguyên sau khi tải lại.
- **P1 · Phản hồi cũ xóa bản sửa mới**. Máy chủ giả lập đã ghi nhưng giữ phản hồi PUT. Người dùng rời trang, quay lại, kiểm tra kết quả rồi nhập tiếp. Khi phản hồi cũ về, trình sửa cũ từng xóa bản tạm khiến tải lại mất phần vừa nhập. Giờ trình sửa đã đóng không được làm mới hoặc ghi lại bản tạm từ kết quả cũ. Lệnh đã gửi vẫn cần kiểm tra. Với POST, Web chỉ bổ sung ID khi bản ghi chờ còn khớp.
- **P2 · Chỉ dẫn sai khi chờ xác nhận**. Sau khi tải lại, Web từng chỉ báo mở lại bản nháp và hướng dẫn bấm lưu khi có mạng. Nay Web nêu rõ lần lưu trước chưa xác nhận và hướng dẫn Kiểm tra lại. Thử ở chiều rộng 320 và 390 px với tiêu đề dài, mất mạng rồi kết nối lại. Nút kiểm tra bị vô hiệu khi ngoại tuyến. Mỗi ca chỉ có một PUT, không tràn ngang toàn trang.

**Kết quả**. Đạt 23/23 ca Chromium chọn lọc, gồm 4 ca mới trong parent-live-profiles.spec.js, và 104/104 kiểm thử Node. Lint, build và git diff --check đạt. Cả 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE.

**Bằng chứng**. D:/SEP490/outputs/S138 có before.log, queue-before.log, late-before.log và final.log. Ca quay về thư viện ban đầu chạy Back quá sớm. Đã chờ vùng Truyện gia đình hiển thị và chạy lại trên mã cũ để xác nhận có PUT ngoài dự kiến.

**Giới hạn**. Dùng Chromium với API giả lập và kích thước màn hình mô phỏng. Chưa xác minh trên thiết bị thật hay staging. Khóa trình duyệt không giải quyết xung đột ghi giữa các thiết bị (BE-24).

**S139**. Kiểm tra riêng ID trả về muộn khi tạo mới và tình huống trình duyệt hết chỗ lưu tạm.

## S137 · 30/12/2026 · Điều hướng, đổi tài khoản và nhiều tab

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d. Đã tái hiện hai lỗi P1 trên Web, gồm 0 P0, 2 P1, 0 P2 và 0 P3.

- **P1 · Xuất bản hoặc xóa khi tab khác đang sửa**. Mỗi tab có sessionStorage riêng. Trước khi sửa, tab thứ hai vẫn gửi được lệnh xuất bản có phí hoặc xóa khi tab đầu có nội dung chưa lưu. FamilyEditorPage.jsx và familyDraftLock.js giữ khóa chia sẻ theo tài khoản và truyện. familyRelease.js kiểm tra khóa độc quyền ngay trước khi gửi. Đã thử cả khi người dùng bắt đầu sửa trong lúc Web đọc lại dữ liệu trước khi xóa. Khi tab kia hủy sửa hoặc đóng và nhả khóa, người dùng có thể chủ động thử lại.
- **P1 · Mất trạng thái chờ xác minh khi đổi phiên**. HTTP client có thể phát sinh SESSION_CHANGED với status 409 sau khi đã gửi yêu cầu. FamilyEditorPage.jsx từng báo máy chủ từ chối lưu, còn storyUnpublish.js xóa dấu chờ xác minh. Web hiện giữ dấu chờ, ngăn việc dùng phiên mới để gửi lại. Với Admin, sau khi trở về tài khoản cũ và tải lại, Kiểm tra lại chỉ gửi GET. Xung đột 409 hoặc 412 từ máy chủ khi lưu bản nháp vẫn giữ nội dung cục bộ để rà soát.

**Phạm vi thử**. Hai bộ parent-live-profiles.spec.js và admin-story-visibility.spec.js thêm 8 ca. Bao gồm hủy Back, chấp nhận rời trang rồi Forward, tách bản tạm khi đổi tài khoản, đổi phiên trước và sau khi gửi, cùng các tình huống hai tab.

**Kết quả**. Đạt 39/39 ca Chromium chọn lọc và 104/104 kiểm thử Node. Lint, build và git diff --check đạt. Cả 202 thao tác Web khớp phương thức và đường dẫn trong 240 thao tác BE. Bằng chứng tại D:/SEP490/outputs/S137 gồm before.log, edge.log, admin-before.log, check.log và final.log.

**Giới hạn**. Playwright dùng API giả lập trên máy, không ghi lên production hay trừ phí thật. Khóa chỉ có tác dụng trong cùng hồ sơ trình duyệt và cùng origin khi trình sửa còn mở và có Web Locks. Bản tạm sau khi rời trình sửa chỉ được kiểm tra trong tab đó. BE-24 còn mở cho tình huống ghi đồng thời từ các thiết bị độc lập.

**S138**. Kiểm tra phục hồi sau gián đoạn, thao tác từ tab khác và giao diện di động. Khi có staging riêng, kiểm tra BE-24 và trường hợp thay tệp nhưng URL giữ nguyên.

## S136 · 30/12/2026 · Rời trang và thay nhiều tệp

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d trùng origin/main. Đã sửa 4 lỗi Web trên dữ liệu giả lập, gồm 0 P0, 2 P1, 2 P2, 0 P3.

- **P1 · Điều hướng khi còn bản sửa**. Trước sửa, đi từ trình chỉnh sửa tới màn hình đọc thử có thể làm mất tệp vừa chọn mà không hỏi. FamilyEditorPage.jsx dùng hộp thoại xác nhận khi chuyển sang đường dẫn khác trong ứng dụng, trừ chuyển hướng xác thực. Chọn Ở lại hoặc Escape giữ tệp trong tab. Nếu rời trang, bản tạm đã lưu được mở lại khi quay về cùng tab, các tệp phải chọn lại. Không tự gửi dữ liệu khi chuyển trang.
- **P1 · Xác nhận tệp thứ hai**. Trong fixture, phát âm tiếng Việt đã đổi nhưng tiếng Anh chỉ trả khoảng trắng, Web vẫn báo lưu thành công. familyEditor.js hiện đối chiếu từng đường dẫn sau khi loại khoảng trắng. Giá trị trống, giá trị mẫu string và đường dẫn cũ chưa đủ để báo thành công. Kiểm tra lại chỉ đọc dữ liệu. Đã thử cả cặp ảnh và audio quiz, cùng hai tệp phát âm tiếng Việt và Anh.
- **P2 · Tệp bị từ chối**. Phản hồi 413 hoặc 415 trực tiếp từ thao tác ghi trước đây đưa Web vào trạng thái chờ kiểm tra. Hiện Web giữ nội dung nhập, cho thay tệp và chờ người dùng chủ động lưu lại. Trường hợp mất phản hồi vẫn chỉ đối soát.
- **P2 · Báo lỗi tại ô chọn tệp**. Khi gặp tệp trống hoặc sai loại MIME, FamilyDraftFields.jsx loại tệp khỏi dữ liệu gửi, hiển thị lỗi ngay tại ô và khóa lưu cho tới khi chọn tệp hợp lệ hoặc bỏ thay đổi tệp. Giới hạn kích thước giữ nguyên.

**Kết quả**. 104/104 kiểm thử Node, 18/18 ca Chromium chọn lọc đạt. Lint, build và diff --check đạt. 202 phương thức và đường dẫn Web khớp 240 thao tác trong source. Bằng chứng lưu tại D:/SEP490/outputs/S136 gồm before.log, partial-before.log, nav.log và final.log.

**Giới hạn**. Playwright dùng API giả lập, tệp thử và các URL trả về. Kiểm tra đường dẫn không xác minh nội dung nhị phân trên máy chủ. Nếu server thay tệp nhưng giữ URL, Web chưa có dữ liệu phiên bản để xác minh. Chưa nghiệm thu staging.

**S137**. Kiểm tra luồng rời trang từ nút Back, đổi tài khoản và lưu khi tab khác vừa cập nhật. Đối chiếu việc thay file giữ nguyên URL khi có staging riêng.

## S135 · 30/12/2026 · Khôi phục tệp trong bản nháp gia đình

**Phạm vi**. Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d trùng origin/main. Không ghi dữ liệu thật. 0 P0, 1 P1, 1 P2, 0 P3 trong phạm vi này.

- **P1**. Trước sửa, sau khi tải lại, phụ huynh có thể lưu lời kể đã sửa dù bản ghi âm đã chọn bị mất. FamilyEditorPage.jsx hiện chặn cả nút lưu và sự kiện gửi biểu mẫu khi chưa chọn lại hoặc chủ động bỏ từng thay đổi tệp. Đã kiểm tra chiều rộng 390 px.
- **P2**. Chỉ chọn tệp mà không sửa chữ trước đây không tạo bản tạm. Giờ đây phiên của tab lưu tên trường trong fileFields, không lưu tên tệp cục bộ hay dữ liệu nhị phân. FamilyDraftFields.jsx hiển thị hướng dẫn ở từng ô cần chọn lại. Bỏ một tệp vẫn giữ các chỉnh sửa khác. Bản tạm cũ chưa có fileFields không thể khôi phục thông tin này.
- **Ngoại tuyến**. Nếu tab vẫn mở, tệp đang chọn được giữ trong bộ nhớ. Khi kết nối lại, người dùng cần bấm lưu. Nếu trình duyệt tải lại, cần chọn lại tệp. Các thao tác đang đối soát không tự gửi lại.

**Hiệu năng xử lý tại máy**. familyActivities.js dùng tập ID trang để lọc một lần từng danh sách vị trí nhân vật, quiz và từ vựng khi đối soát một trang. Loại trang đã xóa và tải lại dữ liệu của trang đang sửa hoặc trang mới. Không đổi số GET. API hiện tại tải vị trí và từ vựng theo trang. Trên fixture 20 trang, vẫn có 63 GET truyện hoàn tất và một GET bị hủy khi chạy bản phát triển.

Đo riêng bước lọc bằng Node với 3 mục mỗi loại mỗi trang. So sánh kết quả cũ và mới trước khi đo. Sau 40 lượt làm nóng, lấy 100 mẫu mỗi bản, mỗi mẫu trung bình 10 lần. Trung vị ở 20, 50, 100 trang lần lượt từ 0,0410 / 0,3022 / 1,3278 ms xuống 0,0091 / 0,0188 / 0,0411 ms. Không suy rộng số đo này thành thời gian phản hồi toàn trang.

**Kiểm thử**. 104/104 Node, 26/26 Chromium trên API giả lập. Lint, build, git diff --check và đối chiếu 202 thao tác Web với 240 thao tác trong source Backend đạt. Log và mã đo tại D:/SEP490/outputs/S135, gồm before.log, final.log, perf.log và measure.mjs.

**S136**. Kiểm tra chuyển trang khi còn bản sửa, thay thế nhiều tệp trong quiz và từ vựng, xử lý tệp không hợp lệ. Vẫn cần staging riêng để nghiệm thu phí, ID sau sao chép, gỡ xuất bản và ghi đồng thời.

## S134 · 30/12/2026 · Truyện gia đình

Web 42a2e88 cùng thay đổi tại máy, BE 8bfa99d trùng origin/main. Đã sửa hai lỗi Web trên dữ liệu giả lập, gồm 0 P0, 1 P1, 1 P2, 0 P3.

- **P1 · Kiểm tra tham chiếu audio**. Khi assetId đúng nhưng ID page-audio-track vẫn gắn trang gốc, trình sửa cho phép mở bản nháp. Đọc thử cũng bỏ sót tài sản lời kể cũ chưa gắn vào track. Dùng chung hasForeignNarration trong familyPreview.js và familyEditor.js. Đã thử track hợp lệ, track và tài sản trang cũ, vai nhân vật sai, slot, animation và phản hồi quiz tham chiếu ID cũ. Chưa kiểm chứng việc chuyển đổi ID trên máy chủ (BE-21).
- **P2 · Phản hồi xung đột**. Trước sửa, Web hiển thị chờ đối soát khi PUT bị từ chối rõ ràng bằng 409 giả lập. FamilyEditorPage.jsx hiện giữ văn bản tạm, báo xung đột và khóa lưu khi thao tác ghi trả 409 hoặc 412. Mất phản hồi vẫn chỉ đọc lại. Đã kiểm tra hai tab dùng Web Locks chỉ gửi một PUT khi lưu chồng thời gian. Với hai ngữ cảnh độc lập, cả hai PUT đến API giả lập, một được chấp nhận và một bị từ chối. Sau tải lại, phiên bị từ chối vẫn giữ văn bản. Chưa xác nhận BE thực hiện kiểm tra phiên bản (BE-24).

**Hiệu năng**. Bản nháp 20 trang thiếu lựa chọn nhúng ở 19 trang. Dùng GET /story-custom/{storyCustomId}/quizzes thay 20 lần tải quiz theo trang khi mở toàn bộ truyện. Số GET truyện hoàn tất giảm từ 82 xuống 63, tương đương 23,2%. Cả hai lượt đều có thêm một GET bị hủy trong môi trường phát triển. Đối chiếu một trang sau khi sửa vẫn tải quiz theo trang. Không mở trình sửa khi kiểm tra credit bị từ chối, quiz trùng ID, trỏ ra ngoài truyện hoặc không tải được.

**Kết quả**. 102/102 Node và 46 ca Chromium khác nhau đạt sau sửa. Log ở D:/SEP490/outputs/S134 gồm before, conflict-before, baseline, family, final, guards và cases.txt. Lint, build và diff --check đạt. Vite cảnh báo thời gian xử lý plugin cao, build mất 18,78 giây. 202 phương thức và đường dẫn Web khớp 240 thao tác trong source và bản Swagger lưu ở S132. Chưa chạy toàn bộ Playwright hoặc ghi dữ liệu thật.

**S135**. Kiểm tra bảo toàn tệp đính kèm khi mất mạng hoặc xung đột, và chi phí tải vị trí nhân vật cùng từ vựng ở truyện dài. Nghiệm thu BE-21, BE-22, BE-24, BE-27 khi có staging riêng.

## S133 · 30/12/2026 · Đối chiếu bản sao và dữ liệu rẽ nhánh

**Web**. 0 P0, 2 P1, 0 P2, 0 P3. Đã sửa hai lỗi trên dữ liệu giả lập.

- Sau POST sao chép trả 201, Web chỉ kiểm tra ID, chủ sở hữu và trạng thái Draft. Fixture có lời kể sai vẫn hiện liên kết đọc thử trước sửa. CloneFamilyBook.jsx nay đọc lại danh sách trang, kiểm tra số lượng, nội dung, bố cục, media và đồ thị lựa chọn. familyClone.js đối chiếu theo số trang duy nhất và đích nhánh trong từng bản, không ghi lại ID. Nếu không xác nhận được, Web đọc lại danh sách truyện gia đình và không tự gửi POST lần hai.
- Danh sách trang riêng có thể trả outgoingChoices rỗng dù trang có nhánh. Ở BE 8bfa99d, StoryPageCustomRepository.GetPagesByStoryIdAsync lấy trang Active nhưng không nạp OutgoingChoices. Đã nối GET /story-pages-custom/{pageId}/choices khi trang có isEndingPage=false và thiếu lựa chọn. Áp dụng cho đọc thử, chỉnh sửa, kiểm tra phát hành và xác minh sau sao chép. Không dùng nhánh trỏ đến trang ngoài bản sao.

**Chi phí**. Sau khi xác nhận bản nháp và số trang, thêm một GET danh sách trang. Khi có N trang chưa kết thúc thiếu nhánh, thêm tối đa N GET cho một lượt tải, tối đa 4 yêu cầu nhánh cùng lúc. Fixture hai trang có một trang thiếu nhánh phát sinh đúng một GET lựa chọn. Chưa đo trên máy chủ thật.

**Kiểm tra khác**. Hai ngữ cảnh Chromium độc lập dùng chung dữ liệu giả lập. Phiên đọc bản cũ bị chặn trước khi ghi khi phiên kia đã lưu. Chưa kiểm tra hai giao dịch đồng thời trên hai thiết bị. Khi gỡ xuất bản và danh sách của bé thứ hai chưa đồng bộ, Web báo chờ. Kiểm tra lại sau khi dữ liệu đồng bộ chỉ đọc, tổng cộng một POST gỡ.

**Kết quả**. 102/102 Node, 41/41 Chromium gồm 39 ca trong family.log và 2 ca trong edges.log ở D:/SEP490/outputs/S133. before.log ghi nhận ca sai nội dung thất bại trước sửa. Lint, build và kiểm tra route đạt. 201 thao tác Web khớp 240 thao tác tại source 8bfa99d và Swagger đã tải ở S132. Không ghi lên Render.

**S134**. Xác minh trên staging khi có môi trường riêng. Đối chiếu slot, quiz, vai, âm thanh và animation sau khi đổi ID (BE-21), thử hai lần lưu đồng thời (BE-24) và mã trả về sau POST (BE-27). Giữ 19 mục Backend mở. Việc đối chiếu nội dung trang chưa xác nhận từng bản ghi con hay bảo đảm giao dịch đồng thời.

## S132 · 30/12/2026 · Sao chép truyện gia đình

**Web**. 0 P0, 1 P1, 0 P2, 0 P3. Trong fixture, phụ huynh mở mẫu có lời kể cũ. Lần GET trước khi tạo bản riêng trả lời kể khác nhưng ID trang và compositionJson không đổi. Web vẫn gửi POST và hiện liên kết bản nháp. Đã tái hiện trước sửa trong before.log.

**Đã sửa**. parentCatalogService.js giữ các trường của trang mẫu trước khi Reader xử lý tư liệu. familyClone.js đối chiếu số trang, ID, trạng thái, thứ tự, nội dung, bố cục, media, cờ bắt đầu và kết thúc, lời nhắc, các lựa chọn và updatedAt khi có. Thứ tự mảng từ server có thể đổi nếu displayOrder giữ nguyên. CloneFamilyBook.jsx yêu cầu tải lại khi dữ liệu khác và không gửi POST. Không tăng số yêu cầu mạng.

**Giới hạn**. GET trang không bao gồm toàn bộ vai, slot, quiz và từ vựng. Thay đổi sau lần GET cuối vẫn có thể xảy ra. Chưa đóng BE-21 và BE-24. Không thấy staging riêng trong cấu hình. Chỉ tải Swagger công khai, không ghi dữ liệu hoặc dùng credit. Bổ sung [BE-27](api/BACKEND_ISSUES.md) mức P2 cho khác biệt 200 và 201. Còn 19 mục bàn giao gồm 5 P0, 11 P1, 3 P2.

**Xác minh**. 100/100 Node, 15/15 ca Chromium khác nhau với API giả lập. D:/SEP490/outputs/S132/after.log có 14 ca, contract.log có 4 ca với 3 ca trùng. Bao gồm xung đột hai tab, thay đổi phí, lỗi mạng và các phản hồi sao chép. Lint, build và đối chiếu 200 thao tác Web với 240 thao tác trong source đạt.

**S133**. Nghiệm thu sao chép với mã phản hồi thực, đối chiếu tham chiếu sau khi đổi ID và kiểm tra phiên bản giữa hai thiết bị khi có staging. Tiếp tục kiểm tra gỡ xuất bản và phí trên dữ liệu thử.

## S131 · 30/12/2026 · Reader và truyện gia đình

**Máy chủ**. Cấu hình local và production dùng chung host Render. Không xác định được staging riêng. Chỉ đọc [Swagger công khai](https://sketch-tale-be.onrender.com/swagger/v1/swagger.json) bằng GET, HTTP 200. Khớp đủ 200 phương thức và đường dẫn Web với cả Swagger và source BE 8bfa99d, mỗi nguồn có 240 thao tác. Swagger chưa cho biết StoryCustomDto đã thu phí hay chi phí lần sau. Giữ BE-21, BE-22, BE-24, BE-26 và BE-04 mở.

**Lỗi mới**. 0 P0, 0 P1, 1 P2 chỉ ở mock, 0 P3. Admin vào Reader từ kho truyện bị từ chối khi đọc preview và tư liệu. Đã cho phép GET preview và GET danh sách tư liệu theo bộ lọc hiện có trong mockServer.js. Giữ điều kiện ghi cũ. Đã bỏ đoạn ghi đè dịch vụ trong test mở rộng Reader để dùng cùng đường đọc với ứng dụng.

**Kiểm thử**. Lượt đầu 8/12 đạt, gồm một lỗi Admin và ba ca thư viện còn kỳ vọng báo cáo tự chuyển hướng. Đã cập nhật test thư viện theo luồng tìm kiếm, đọc, chuyển trang, chọn nhiều hồ sơ bằng checkbox và lưu đề xuất theo từng tài khoản. Kiểm tra riêng hồ sơ trống ở 390 px bằng API giả lập. Đã kiểm tra vòng lặp BE-26 bằng test Node với hai bộ kỹ năng.

**Kết quả cuối**. 97/97 Node, 26/26 ca Chromium khác nhau qua các lượt chạy. Trong D:/SEP490/outputs/S131, lấy 9 ca ngoài parent-library từ reader.log, 3 ca từ library-final.log và 14 ca từ family131.log. Có kiểm tra gỡ xuất bản, lịch sử nhánh, sao chép có tham chiếu cũ, thay đổi giữa hai tab, chặn phát hành lần đầu và đối soát phí. Lint, build, đối chiếu route và git diff --check đạt. Build báo thời gian xử lý plugin cao, chưa đo lại trong điều kiện máy rảnh.

**S132**. Cần URL staging riêng và dữ liệu thử để nghiệm thu chuyển trạng thái sau gỡ, tính nhất quán của bản sao và phí thực tế. Chưa gọi API ghi trên Render, chưa tạo audio hay dùng credit. Chưa chạy toàn bộ Playwright.

## S110–S130 · 30/12/2026

Đối chiếu Web 42a2e88 cùng thay đổi tại máy với BE main 8bfa99d. Bản sao kiểm thử tại D:/SEP490/outputs/S110-130 dùng Vite trên loopback và API giả lập. Các mốc cũ bên dưới giữ nguyên phạm vi từng lần chạy.

### Phát hiện mới và cách kiểm tra lại

Web có 0 P0, 1 P1, 2 P2, 0 P3 trong phạm vi này. Đã sửa cả ba.

- **P1 · S112**. Khi giả lập POST gỡ xuất bản trả 409, Web giữ cờ chờ đối soát qua cả lần tải lại. Admin không thể xác nhận lại dù truyện vẫn Active. storyUnpublish.js xóa cờ khi bị từ chối rõ ràng, yêu cầu người dùng xác nhận lại và đọc trạng thái mới trước lần ghi tiếp theo. Khi mất phản hồi hoặc gặp 503, chỉ dùng GET để đối soát. Ca S112 trong admin-story-visibility.spec.js thất bại trước sửa, đạt sau sửa. Chưa có bằng chứng BE đang trả 409 cho thao tác này.
- **P2 · S121**. Chọn trang 50 rồi đổi sang danh sách khiến dòng được chọn nằm ngoài vùng nhìn. BranchCanvas.jsx cuộn tới dòng đó và căn lại trang khi về sơ đồ. Ca S121 trong content-integration.spec.js kiểm tra cả hai chiều.
- **P2 · S128**. Ở 768 px, bảng cấu hình che thẻ và công cụ. storyBranches.css chia hai cột cho vùng chứa rộng 660–980 px. Đã xem lại ảnh 768 px và kiểm tra cạnh thẻ với cạnh bảng ở 768, 1024, 2560 px. S129 kiểm tra focus bàn phím và Enter trên trang 30.

### Kết quả và giới hạn

- Lint, build, git diff --check và 96/96 kiểm thử Node đạt. Không thiếu cặp phương thức và đường dẫn trong 200 thao tác Web đối chiếu với 240 thao tác BE. Việc này chưa xác nhận payload, trạng thái triển khai hoặc dữ liệu thực.
- Playwright đạt 175 cặp ca và trình duyệt sau khi loại lượt chạy lặp. Chromium 157, Firefox 9, WebKit 9. S106 được bỏ qua ở cấu hình API thường và đã đạt cùng S91 ở cấu hình mixed-rules. Không tính lần đo hiệu năng riêng. Danh sách trong cases.txt và log first, family, studio, regression, mixed, map-final, firefox, webkit. Đây là các nhóm chọn lọc.
- Đã kiểm tra gỡ truyện từ danh mục và báo cáo, kiểm duyệt, đăng nhập và khôi phục phiên, truyện gia đình, hành vi thanh toán, audio, trình biên tập, đường đi và lịch sử đọc. Các phép thử trên Firefox và WebKit chỉ bao phủ chín ca trọng tâm mỗi trình duyệt.
- Fixture ba trang mở với 11 yêu cầu riêng biệt ngoài xác thực. Điều hướng trên sơ đồ 100 trang đã tải không sinh thêm yêu cầu API. Xem [phép đo S128](roles/CONTENT_MANAGER_SAVE_PERF.md).
- [Bàn giao Backend](api/BACKEND_ISSUES.md) còn 18 mục từ các đợt kiểm tra, gồm 5 P0, 11 P1 và 2 P2. BE-20 đã lọc Active trong source, còn cần xác nhận NeedReview và Reject. Chưa gọi dịch vụ AI, tạo audio thật, thanh toán hoặc ghi dữ liệu staging.

### Danh sách nghiệm thu staging còn mở sau S131

- [ ] Trên staging dùng truyện thử, kiểm tra gỡ từ danh mục và báo cáo. Đọc lại trạng thái truyện, trang và dữ liệu liên quan, kiểm tra Reader sau khi gỡ.
- [ ] Xác minh ID sau sao chép và điều kiện phí trước khi mở xuất bản truyện gia đình (BE-21, BE-22). Kiểm tra xung đột hai phiên (BE-24).
- [ ] Đối chiếu cách xét vòng lặp có lối ra yêu cầu kỹ năng (BE-26), kiểm tra quota và giữ audio khi sửa (BE-04). Chạy lại bộ Playwright đầy đủ trước khi phát hành.

## Mốc kiểm tra trước ngày 30/12

**Kiểm tra lại route ngày 26/12** — BE bd129b8, FE 167, BE 199, unmatched 0 sau khi nối Azure và hai route tải phát âm. Kết quả khớp route bên dưới chỉ áp dụng cho phiên bản cũ. Theo dõi tại [A1–A5](plans/CM_AUDIO_SYNC.md). Chưa chạy lại toàn bộ audit.

FE Web 42a2e88c6c95e302e8a1a624d8f74ed12ad36698 + thay đổi tại máy. BE d95cf4b sạch, trùng origin/main theo ls-remote. Không có bản phát hành được xác minh.

## S102–S109 · 25/12/2026

### Admin · Đối chiếu sau ghi và kết nối gián đoạn

FE Web 42a2e88 với các thay đổi tại máy. BE d95cf4b sạch và trùng origin/main theo ls-remote. Playwright chạy trên bản sao Vite loopback, tài khoản giả, chặn HTTP. Mô phỏng sự kiện offline và online của trình duyệt. Không ghi dữ liệu thật.

| Phiên | Mức FE | Kết quả |
|---|---|---|
| S102 | P2 | Sau PATCH khóa gói trả 204, Web nhắc làm mới dù GET đang chờ mạng. Nay hiển thị lý do, khóa thao tác sửa và tải lại thủ công. Có mạng trở lại chỉ thêm 1 GET danh sách, tổng 1 PATCH |
| S103 | Không lỗi mới | Rời trang và quay lại khi mất mạng giữ trạng thái chưa xác nhận. Sau kết nối lại chỉ 1 GET danh sách và không lặp PATCH |
| S104 | Không lỗi mới | Đổi phiên khi đang chờ đọc lại. Khi có mạng, Web báo tài khoản thay đổi và không đọc danh sách bằng phiên mới |
| S105 | P1 | Lần đầu mở danh mục thiếu mạng có thể báo rỗng và cho thêm mới. Ẩn kết luận rỗng và chặn thao tác khi chưa có dữ liệu. Kiểm tra trực tiếp ở Chi phí credit |
| S106 | P2 | Danh mục chủ đề mẫu bị chặn theo mạng như API thật. Cho phép đọc danh sách và chi tiết tại máy trong chế độ mẫu. Mở, xem và khóa không tăng GET danh sách hay gửi ghi tới API WF-05 |
| S107 | P2 | Khi PATCH loại nhân vật trả 503, bấm đối chiếu lúc offline không có hướng dẫn trong hộp thoại. Nay giải thích cách thử lại và giữ bản nháp. Sau kết nối, một lần đối chiếu chỉ thêm 1 GET, tổng 1 PATCH |
| S108 | P2 | Hàng chờ báo 0 đề xuất khi GET đang tạm dừng. Báo chờ kết nối, không kết luận rỗng. Nút làm mới chung nhận biết danh mục cần mạng |
| S109 | P1 | Vẫn cho duyệt khi offline hoặc gửi quyết định nếu mất mạng giữa GET chi tiết và PATCH. Khóa thao tác ngoại tuyến và kiểm tra lại trước khi ghi. Hai ca kiểm tra không ghi tự động, chủ động duyệt sau khi trực tuyến chỉ gửi 1 PATCH |

Tổng 0 P0, 2 P1, 4 P2, 0 P3. Tệp chính trong src/features/admin gồm useCatalogActions.js, useAdminSession.js, AdminCatalogPage.jsx, AdminRestrictionsPage.jsx, AdminModerationCatalogPage.jsx, AdminContentRulesPage.jsx và AdminModerationQueuePage.jsx. Bổ sung tests/admin-api-ux.spec.js, playwright.roles-regression.config.js và playwright.mixed-rules.config.js.

### Kiểm thử

- Nhật ký tại D:/SEP490/outputs, tiền tố s102-. Trước sửa, before lỗi 2/4, local-before lỗi 1/1, extra-before lỗi 2/2, decision-before lỗi 2/2. S109 có hai ca cùng nguyên nhân. Lần gọi cross bị trùng cổng và mixed-before thiếu cấu hình trong bản sao, đã chạy lại riêng và không tính hai lượt lỗi thiết lập.
- Sau sửa, browsers đạt 8/8 Firefox và WebKit, final đạt 48/48 Chromium, cross-final đạt 14/14 Firefox và WebKit. Cấu hình kết hợp đạt 4/4 ở mixed, 2/2 ở local và 4/4 ở mixed-final. Sau loại trùng theo tên ca và trình duyệt, 70 tổ hợp đạt, trong đó 9 ca mới trên 3 trình duyệt. Lũy kế từ S21 có 808 tổ hợp đạt qua nhiều phiên, chưa chạy lại toàn bộ trên bản cuối.
- Node 73/73. Lint, build s109-production và git diff --check đạt. 165 thao tác FE và 196 BE không lệch phương thức hoặc đường dẫn. Không phát hiện API thiếu hoặc sai mới. Tiếp tục kiểm tra [BE-19](api/BACKEND_ISSUES.md) với hai tài khoản thật.
- Chưa xác minh mất gói thật, độ trễ triển khai hay giao dịch trên DB. HTTP 503 trong S107 mô phỏng kết quả ghi chưa rõ, không chứng minh máy chủ đã lưu hay chưa lưu.

### Nghiệm thu tiếp

- [ ] S110 kiểm tra trường hợp mất kết nối khi PATCH duyệt đã gửi, GET chi tiết sau đó lỗi và Admin đổi thẻ. Đối chiếu cả khi tải lại trang hoặc đăng nhập lại bằng cùng tài khoản.

## S95–S101 · 25/12/2026

### Admin · Mở lại biểu mẫu và lưu khi kết nối gián đoạn

Web 42a2e88 tại máy. Đối chiếu BE d95cf4b sạch, trùng origin/main theo ls-remote. Chạy bản sao Vite trên loopback với tài khoản giả và HTTP chặn bằng Playwright. Không đổi Backend hoặc ghi dữ liệu thật.

| Phiên | Mức FE | Bằng chứng và xử lý |
|---|---|---|
| S95 | Không có lỗi mới | Đóng mục Mèo khi GET chậm rồi sửa Chó. Chỉ PATCH đúng c2 một lần. Đổi phiên khi GET còn chạy chặn dữ liệu phiên cũ và thao tác thử lại, không ghi |
| S96 | P1 | Nút sửa ngoài danh sách bị khóa với mục Pending nhưng chi tiết mới chuyển sang Pending vẫn mở được. Chặn ngay khi đọc chi tiết loại nhân vật, không gửi PATCH |
| S97 | P2 | Biểu mẫu mở lại còn hiện tên hết hạn khi chờ GET. Ẩn dữ liệu cũ khi chờ hoặc lỗi, chỉ hiện tên mới sau khi thử lại thành công |
| S98 | P2 | GET cuối trả Pending bị báo nhầm là lỗi đọc. Giữ thông báo chờ duyệt do Web tạo, giữ bản nháp của loại nhân vật và chủ đề cấm. Cả hai ca gửi 0 PATCH |
| S99 | P1 | GET bị tạm dừng khi mất kết nối nhưng trường nhập với dữ liệu cũ vẫn bật. Đợi truy vấn hoàn tất và báo đang chờ kết nối. Mở lại khi offline thêm 0 GET, khi online thêm đúng 1 GET chi tiết |
| S100 | P1 | Bấm Lưu khi offline làm kẹt hộp thoại ở Đang lưu, nút Hủy bị khóa. Chặn trước khi xếp lệnh ghi API, cho hủy hoặc chủ động lưu lại. Sau online có 0 lần ghi tự động, bấm Lưu lần nữa có đúng 1 PATCH |
| S101 | Cùng P1 của S100 | Áp dụng kiểm tra chung trước khi lưu và khóa hoặc mở khóa danh mục. Kiểm tra lại kết nối ngay trước POST hoặc PATCH. Dùng cùng cơ chế cho gói, credit, chủ đề giáo dục, loại nhân vật, chủ đề cấm và từ khóa. Chế độ mẫu được tách riêng |

S100 và S101 dùng chung một nguyên nhân. Tổng 0 P0, 3 P1, 2 P2 và 0 P3. Các tệp chính gồm AdminCatalogPage.jsx, AdminRestrictionsPage.jsx, AdminModerationCatalogPage.jsx, adminModerationCatalogService.js, useCatalogActions.js, src/lib/catalogRows.js, tests/admin-api-ux.spec.js và playwright.roles-regression.config.js.

### Kiểm thử

- Nhật ký trong D:/SEP490/outputs, tiền tố s95-. Trước sửa, before đạt 2/4 trên Chromium, pilot đạt 4/5 và còn sai thông báo S98. paused-before lỗi 1/1 trên Chromium, offline-before lỗi 2/2 trên Firefox và WebKit.
- S95–S98 đạt 34/34 Chromium (final), 12/12 Firefox và WebKit (browsers). Sau S99–S100, offline đạt 17/17 và offline-cross đạt 10/10. Chạy riêng tám ca mới, verified và verified-cross đạt 24/24.
- S101 trước sửa, confirm-before lỗi 3/3. Sau sửa confirm đạt 40/40 Chromium, confirm-cross 16/16 Firefox và WebKit. Mất kết nối khi chờ GET cuối của thao tác khóa loại nhân vật không gửi PATCH. Thử khóa gói và loại nhân vật, lưu gói khi ngoại tuyến rồi kết nối lại, mỗi ca chỉ ghi một lần sau khi chủ động xác nhận lại.
- Sau loại trùng theo tên ca và trình duyệt có 79 tổ hợp Playwright đạt qua các lượt hồi quy, gồm 12 ca mới trên ba trình duyệt. Lũy kế từ S21 có 781 tổ hợp đạt qua nhiều phiên, chưa chạy lại toàn bộ trên bản cuối. Node đạt 73/73. Lint, build s101-production và git diff --check đạt. 165 thao tác FE và 196 BE không lệch phương thức hoặc đường dẫn.
- Mô phỏng sự kiện offline và online của trình duyệt, không ngắt mạng vật lý. Chưa đo độ trễ thật, chưa xác minh giao dịch trên DB hoặc phản hồi thất lạc sau khi máy chủ đã ghi. Không phát hiện API thiếu mới. Cần đối chiếu [BE-19](api/BACKEND_ISSUES.md) với hai Admin thật. Không suy rộng sang các chức năng ngoài danh mục.

### Nghiệm thu tiếp

- [x] S102–S109 kiểm tra trường hợp mất kết nối sau khi PATCH đã gửi, GET đối chiếu bị tạm dừng, người dùng chuyển trang rồi trở lại. Kiểm tra riêng danh mục dùng dữ liệu mẫu và tình huống đổi tài khoản trước khi có mạng.

## S89–S94 · 25/12/2026

### Admin · Đề xuất, chủ đề cấm và loại nhân vật

Web 42a2e88 tại máy, BE d95cf4b. Dùng Vite loopback, tài khoản giả và HTTP do Playwright chặn. Mỗi dòng dưới đây tính một nguyên nhân FE. Tổng 0 P0, 3 P1, 2 P2, 0 P3. S91 chỉ ảnh hưởng cấu hình phát triển.

| Phiên | Mức | Trước sửa | Sau sửa |
|---|---|---|---|
| S89 | P1 | Lỗi cả hai danh sách che thao tác đối chiếu quyết định | Giữ đối chiếu khi tải hoặc lỗi. Thử lại cả hai đọc 2 GET, phục hồi một phần rồi thử tiếp chỉ đọc 1 GET. Quyết định chưa rõ chỉ có 1 PATCH trong toàn luồng |
| S90 | P2 | Dòng báo đã duyệt vẫn hiện khi dữ liệu mới quay về chờ duyệt | Gắn thông báo với bản ghi và thời điểm tải đã xác nhận. Phản hồi chủ đề chậm không ghi đè từ khóa, mỗi danh sách đọc một lần khi làm mới |
| S91 | P1 | Danh mục mẫu thiếu tuyến /prohibited-themes, mất chức năng thêm mục | Bổ sung tuyến trong mockServer, nhãn dữ liệu mẫu và khởi tạo cho kho cũ. Tạo, khóa và làm mới không tăng số GET danh sách chủ đề qua HTTP, không ghi HTTP. Duyệt từ hàng chờ gửi 1 PATCH tới fixture |
| S92 | P1 | Khóa loại nhân vật vẫn gửi PATCH nếu tên đã đổi, thiếu canSwim hoặc category ngoài miền | Kiểm tra chi tiết và so sánh trường sẽ gửi. Giảm từ 1 PATCH xuống 0 trong từng ca. Giữ 0 và false với dữ liệu hợp lệ |
| S93 | P2 | Nhiều nút sửa đều có tên “Sửa mục” | Bổ sung tên tiếng Việt cho tooltip và tên truy cập. Enter mở đúng bản ghi, Escape trả tiêu điểm về nút vừa dùng |

Các tệp chính gồm AdminModerationQueuePage.jsx, AdminModerationCatalogPage.jsx, adminModerationCatalogService.js, src/mocks/mockServer.js, tests/admin-api-ux.spec.js và hai cấu hình playwright.roles-regression.config.js, playwright.mixed-rules.config.js.

### Bằng chứng

- Nhật ký trong D:/SEP490/outputs, tiền tố s89-. Trước sửa, before lỗi 2/4, mixed-before lỗi 1/1, character-before lỗi 3/3, keyboard-before lỗi 1/1.
- Sau sửa, final đạt 31/31, roles 14/14, mixed và mixed-chrome 3/3, character và character-cross 22/22. Trong keyboard và keyboard-cross, Chromium và WebKit mỗi trình duyệt lỗi một lần do phép đo tính cả lần tải đầu. Sau khi tách hai giai đoạn, focus và focus-cross đạt 6/6 qua hai lượt mỗi trình duyệt. Trên Vite dev, Chromium và WebKit gọi 2 GET danh sách khi mở trang, Firefox gọi 1. Mở biểu mẫu và đóng bằng bàn phím chỉ thêm 1 GET chi tiết và 0 lần ghi.
- S94 chạy lại ca S93 bằng vite build và vite preview ở 127.0.0.1:5260. Cấu hình tại D:/SEP490/outputs/web-audit-2412/s94.config.js kế thừa playwright.roles-regression.config.js. Nhật ký s94-chromium và s94-cross đạt 6/6. Cả sáu lượt chỉ có 1 GET danh sách trước khi mở biểu mẫu và 1 GET đúng chi tiết sau đó. Không tái hiện lượt tải lặp trên bản build tại máy. Không đổi chính sách cache hay hủy yêu cầu.
- Sau loại trùng theo tên ca và trình duyệt, 69 tổ hợp Playwright đạt, gồm 9 ca mới trên 3 trình duyệt. Lũy kế S21–S94 có 745 tổ hợp đạt qua nhiều phiên, chưa chạy lại toàn bộ. Node 73/73, lint, build s93-production và git diff --check đạt. Kiểm tra 165 thao tác FE và 196 BE không lệch phương thức hoặc đường dẫn.
- Chưa thấy thiếu API mới. Bổ sung kịch bản loại nhân vật vào [BE-19](api/BACKEND_ISSUES.md). Chưa xác minh BE-19 với hai Admin thật, độ trễ sau ghi, trình đọc màn hình hoặc môi trường triển khai.

### Nghiệm thu tiếp

- [x] S95 kiểm tra khi phản hồi chi tiết loại nhân vật chậm, Admin đóng biểu mẫu rồi mở mục khác. Thử mất phiên và thay đổi dữ liệu trong lúc chờ.

## S81–S88 · 25/12/2026

### Hàng chờ và danh mục nội dung cấm

Web 42a2e88 có thay đổi tại máy. BE d95cf4b sạch và trùng origin/main khi kiểm tra bằng ls-remote. Kiểm tra trang /admin/moderation, các đường dẫn cũ và hồi quy luồng gửi đề xuất của CM. Chạy Vite loopback trên bản sao với tài khoản giả và chặn HTTP. Không ghi lên máy chủ thật.

| Phiên | Mức | Hiện tượng và thay đổi |
|---|---|---|
| S81 | P2 | Danh mục và hàng chờ đọc cùng dữ liệu qua hai khóa cache. Dùng chung theo tài khoản và loại quy tắc, chỉ tải lại danh sách thuộc thẻ đang xem. Tách riêng khi danh mục chủ đề dùng dữ liệu giả |
| S82 | P1 | Một API chậm che cả hàng chờ. Hiển thị từng phần độc lập, cho xử lý phần đã tải và chỉ thử lại danh mục lỗi |
| S83–S84 | P0 | Trang cũ sau khi đổi token có thể gửi GET bằng phiên mới. Kiểm tra phiên gốc trước khi đọc, kể cả khi mở thẻ lần đầu. Tái hiện trong cùng tab với token giả, chưa có bằng chứng rò rỉ thật |
| S86 | P1 | GET chi tiết khớp nhưng danh sách vẫn chờ duyệt. Giữ khóa theo loại và mã đề xuất, chỉ hiện thành công khi danh sách cũng khớp |
| S87 | P1 | Rời trang rồi quay lại làm mất cảnh báo hoặc mở nút duyệt trong khi PATCH còn chạy. Theo dõi quyết định và yêu cầu đang chạy trong cache tạm theo Admin |
| S88 | P1 | Khi cùng Admin đăng nhập lại rất nhanh, WebKit có thể giữ kiểm tra phiên cũ và chặn tải hàng chờ mới. AuthProvider đánh số lần đăng nhập hoặc khôi phục thành công để khởi tạo lại trang. Cập nhật hồ sơ thông thường giữ nguyên số này |

Tổng FE theo nguyên nhân có 1 P0, 4 P1, 1 P2 và 0 P3. Không thêm endpoint. Cần kiểm tra [BE-19](api/BACKEND_ISSUES.md) với hai tài khoản được cấp quyền.

### Kiểm thử và số đo

- Trước sửa, s81-before lỗi 5/5 trên Chromium. Khi đã thăm cả ba thẻ, làm mới Từ cấm giảm từ bốn GET danh sách xuống một. Sau duyệt từ khóa, GET danh sách giảm từ hai xuống một. Luồng vẫn đọc chi tiết trước và sau PATCH. Khi một API lỗi, thử lại giảm từ hai GET xuống một. Đổi phiên trong cùng tab giảm từ hai GET ngoài phiên xuống không.
- S85 dùng page.reload để kiểm tra lại trạng thái từ máy chủ giả, không phát lại PATCH. Sau khi rời danh mục và tua đồng hồ trình duyệt sáu phút, quay lại đọc được nội dung mới. Đây là kiểm thử hành vi tải lại, không đo dung lượng bộ nhớ hay độ trễ thật.
- S86 tái hiện ở s81-pilot trên Firefox. S87 tái hiện cả hai trường hợp ở s81-nav-before. S88 kiểm tra khi danh sách lỗi sau PATCH và khi cùng Admin đăng nhập lại bằng phiên khác. Cảnh báo chỉ lưu tạm trong tab, không phục hồi sau tải lại toàn bộ trang.
- Tệp chính trong src/features/admin gồm pages/AdminContentRulesPage.jsx, pages/AdminModerationQueuePage.jsx, pages/AdminRestrictionsPage.jsx, pages/AdminModerationCatalogPage.jsx, services/adminRuleQueries.js, useAdminSession.js và useCatalogActions.js. Cập nhật thêm src/features/auth/AuthProvider.jsx. Bổ sung tests/admin-api-ux.spec.js và playwright.roles-regression.config.js.
- Nhật ký D:/SEP490/outputs. Lượt s81-after có một ca S54 hết thời gian trong lúc sửa lỗi xuất trang Admin. Chạy lại s81-final đạt 49/49 Chromium, s81-roles 20/20 Firefox và WebKit. Sau bổ sung S87–S88, s81-verified đạt 27/27 và s81-verified-cross đạt 11/12. Ca WebKit đăng nhập lại cùng tài khoản bị chặn nhầm. Sau sửa s81-session đạt 29/29 gồm sáu ca xác thực, s81-session-cross đạt 4/4 khi lặp ca đổi phiên hai lần trên mỗi trình duyệt.
- Sau loại lượt trùng theo tên ca và trình duyệt, có 88 ca Playwright đạt, trong đó 13 ca mới trên ba trình duyệt. Node 73/73. Lũy kế từ S21 có 718 ca Playwright đạt qua nhiều phiên. Chưa chạy lại toàn bộ trên bản cuối. Lint, build s88-session-production và git diff --check đạt. Đối chiếu 165 thao tác FE và 196 BE không lệch phương thức hoặc đường dẫn.

### Nghiệm thu tiếp

- [x] S89–S91 kiểm tra hàng chờ khi cả hai API cùng lỗi, phục hồi từng phần và phản hồi đến sai thứ tự. Kiểm tra riêng cấu hình WF-05 thật cùng danh mục chủ đề giả lập.
- [ ] Đo độ trễ đọc sau ghi trên môi trường kiểm thử có quyền. Kiểm tra quyền sở hữu và phiên bản quyết định bằng hai tài khoản thật. Chưa đo môi trường triển khai, chưa thử giao dịch đồng thời tại DB.

## S75–S80 · 25/12/2026

### Rời danh mục và thay đổi phiên Admin

Web 42a2e88 có thay đổi tại máy. BE d95cf4b sạch và trùng origin/main khi kiểm tra bằng ls-remote. Đã đọc AuthProvider, sessionGuard, HTTP client và luồng React Query trong ba trang Admin dùng chung cho sáu danh mục. Chạy trên bản sao Vite loopback, tài khoản giả và HTTP chặn bằng Playwright. Các ca điều hướng mới tập trung ở gói sử dụng và chi phí credit.

| Phiên | Mức | Nguyên nhân và thay đổi |
|---|---|---|
| S75 | P1 | Cảnh báo sau PATCH mất khi rời trang. Lưu thông tin chờ đối chiếu theo tài khoản và danh mục trong bộ nhớ React Query. Khi quay lại với danh sách cũ, đọc lại trước khi tiếp tục |
| S76 | P1 | Trang mới mở lại nút sửa khi PATCH cũ vẫn chạy. Theo dõi yêu cầu ghi của cùng danh mục qua các lần mở trang và cập nhật danh sách khi có phản hồi |
| S77 | P0 | Khi token đã đổi mà trang cũ vẫn còn, nút làm mới gửi GET bằng phiên mới. Kiểm tra phiên trước khi truy vấn danh sách và chi tiết. Không cho ghi khi phiên đã đổi |
| S79 | P1 | Sau lỗi 503, chuyển trang làm mất yêu cầu kiểm tra lại. Giữ mốc số lần đọc thành công và chỉ gỡ chặn khi có lần đọc thành công mới |

Tổng FE theo nguyên nhân có 1 P0, 3 P1, 0 P2 và 0 P3. S77 tái hiện bằng cách đổi token trong cùng tab mà không phát sự kiện storage. Không có bằng chứng rò rỉ dữ liệu thật. S78 kiểm tra riêng hai tab dùng chung localStorage. Tab thứ hai đổi tài khoản trong khi tab thứ nhất đang đợi GET sau PATCH. Khi phản hồi cũ hoàn tất, chỉ dữ liệu của tài khoản mới hiển thị, không có thông báo thành công cũ.

### Kiểm thử và số đo

- Nhật ký trong D:/SEP490/outputs. Lượt s75-before thiếu dữ liệu giả cho trang credit. Sau khi bổ sung, s75-baseline lỗi 3/4 trước sửa. s75-pilot tái hiện lỗi S79 trên Firefox. Lượt s75-after phát hiện hai GET khi trở lại trang cần đối chiếu. Hoãn đọc đến khi xác nhận trang còn mở và dùng chung yêu cầu đang chạy đã giảm từ hai GET xuống một. Trở về trang còn hạn và không có thay đổi thêm 0 GET. S77 giảm từ một GET ngoài phiên xuống 0.
- S80 xác nhận rời trang trước khi GET chi tiết hoàn tất không gửi PATCH. Nếu đã gửi PATCH thì chỉ ghi một lần. Sau khi rời trang và quay lại, lựa chọn dùng danh sách hiện tại không mở sẵn từ lần kiểm tra trước.
- Chromium s75-final 37/37 và s75-extra 8/8. Firefox cùng WebKit s75-roles 18/18 và s75-extra-cross 4/4. Sau loại lượt lặp theo tên và trình duyệt có 61 ca Playwright đạt. Tám ca mới đều đạt trên cả ba trình duyệt. Node 73/73. Lũy kế từ S21 có 679 ca Playwright đã đạt qua nhiều phiên, chưa chạy toàn bộ trên bản mới nhất.
- Lint, build s80-production và git diff --check đạt. Đối chiếu 165 thao tác FE với 196 BE không lệch phương thức hoặc đường dẫn. Không phát hiện API thiếu mới. Vẫn cần [BE-19](api/BACKEND_ISSUES.md) cho ghi đồng thời.
- Tệp chính trong src/features/admin gồm useCatalogActions.js, pages/AdminCatalogPage.jsx, pages/AdminModerationCatalogPage.jsx và pages/AdminRestrictionsPage.jsx. Kiểm thử ở tests/admin-api-ux.spec.js và playwright.roles-regression.config.js. Không đổi Backend hoặc Mobile.

### Nghiệm thu tiếp

- [x] S81–S88 kiểm tra làm mới ở trang quản lý nội dung cấm khi nhiều thẻ đã mở, lỗi GET từng danh mục và đổi tài khoản giữa các thao tác. Kiểm tra cảnh báo khi chưa xác nhận kết quả tạo hoặc sửa.
- [x] S85 kiểm tra tải lại toàn bộ trang và hết hạn cache bằng dữ liệu giả. Cơ chế hiện tại chỉ giữ trạng thái đối chiếu trong bộ nhớ của tab. Chưa đo độ trễ máy chủ, kiểm tra đăng nhập thật, hai thiết bị hoặc giao dịch đồng thời trên DB.

## S68–S74 · 25/12/2026

### Xác nhận dữ liệu sau khi lưu danh mục

Web 42a2e88 có thay đổi tại máy. Backend d95cf4b sạch, trùng origin/main theo ls-remote. Đã đọc controller, DTO và luồng HTTP của sáu danh mục. Kiểm thử trên bản sao Vite loopback với HTTP và tài khoản giả. Phạm vi Admin cùng các ca hồi quy danh sách kiểm duyệt của Content Manager.

| Phiên | Mức | Hiện tượng và thay đổi |
|---|---|---|
| S68 | P1 | Danh sách cũ trả 200 sau PATCH vẫn cho tiếp tục sửa. Trang gói còn báo thành công. So sánh mã và từng trường đã gửi trước khi bỏ cảnh báo |
| S69 | P1 | Sau POST, Web bỏ qua mã trả về. Khi danh sách chỉ có một mục khác cùng tên, Web vẫn mở lại nút tạo. Đối chiếu đúng mã, cảnh báo riêng nếu thiếu mã |
| S70 | P1 | Sau khi xác nhận khóa, lần đọc sau thấy mục biến mất hoặc mở lại khiến cả danh mục bị khóa. Kết thúc đối chiếu khi đã thấy trạng thái mong đợi. Lần đọc sau dùng trạng thái mới |
| S72 | P1 | Danh mục gói và loại nhân vật chấp nhận danh sách thiếu trang. Dùng chung kiểm tra đủ trang, định dạng và tính duy nhất của mã. Giữ dữ liệu cũ ở chế độ chỉ đọc khi tải lại lỗi |

Tổng FE theo nguyên nhân có 0 P0, 4 P1, 0 P2 và 0 P3. Không có bằng chứng ghi sai dữ liệu thật. Tình huống xóa hoặc mở lại chỉ mô phỏng bằng thay đổi phản hồi GET.

- S71 bổ sung nút “Dùng danh sách hiện tại” khi người dùng chủ động đọc lại thành công nhưng nội dung vẫn khác. Nếu tải lỗi hoặc thiếu trang thì không có nút này. Kiểm tra bằng danh sách rỗng sau khi khóa, một lần làm mới thành công thêm đúng một GET. Chọn dùng dữ liệu hiện tại không thêm GET hoặc PATCH, không hiện thành công giả. Tổng cộng một PATCH.
- S73 kiểm tra GET đầu tiên thất bại, lần kế tiếp vẫn là hành động cũ và lần cuối mới đúng. Chỉ có một PATCH từ khóa. Khi POST không trả mã, không suy ra kết quả từ tên. S74 kiểm tra chi phí 0 và isActive bằng false lần lượt so với null. Hai lượt tải lại không tăng số PATCH. Chưa đo độ trễ mạng thật.
- Tệp chính gồm src/features/admin/useCatalogActions.js, components/AdminCatalogWarning.jsx, admin.css, ba trang AdminCatalogPage, AdminModerationCatalogPage và AdminRestrictionsPage, ba adapter Admin, moderationRuleService.js và src/lib/catalogRows.js. Kiểm thử ở tests/admin-api-ux.spec.js, tests/catalog-rows.test.mjs và playwright.roles-regression.config.js.
- Nhật ký D:/SEP490/outputs. Trước sửa s68-before lỗi 5/5 trên Chromium và s68-partial-before lỗi 2/2 trên Firefox. Sau sửa Chromium s68-after 18/18, s68-final 39/39, s68-verified 14/14 và s68-complete 11/11. Firefox cùng WebKit s68-roles 20/20 và s68-verified-cross 22/22. Sau loại lượt lặp theo tên và trình duyệt, 65 ca Playwright đạt. Riêng 11 ca mới đã chạy lại trên cả ba trình duyệt sau lần chỉnh cuối. Node 73/73, gồm ba ca mới kiểm tra danh sách.
- Lint hết cảnh báo, build s74-production và git diff --check đạt. Đối chiếu 165 thao tác FE và 196 BE, không lệch phương thức hoặc đường dẫn. Lũy kế S21–S74 có 655 ca Playwright đã đạt qua các phiên. Chưa chạy lại toàn bộ trên bản mới nhất.
- Không phát hiện API thiếu mới. Cần kiểm tra [BE-19](api/BACKEND_ISSUES.md) và độ trễ đọc sau ghi trên môi trường được cấp quyền. Dữ liệu chờ đối chiếu chỉ tồn tại khi trang danh mục đang được gắn. Chưa kiểm thử lại Parent và Story Editor trong đợt này.

### Nghiệm thu tiếp

- [x] S75–S80 kiểm tra khi rời trang rồi quay lại trong lúc đối chiếu, thay đổi tài khoản giữa lần ghi và lần tải lại, bảo đảm thông báo và dữ liệu của người dùng trước không xuất hiện ở phiên mới.
- [ ] Trên môi trường kiểm thử có quyền, kiểm tra đọc sau ghi và hai Admin cùng cập nhật một bản ghi. Đối chiếu quyền của CM và áp dụng quy tắc theo BE-20.

## S62–S67 · 25/12/2026

### Quản lý chủ đề cấm và đối chiếu sau khi ghi

Web 42a2e88 và thay đổi tại máy. BE d95cf4b sạch, trùng main khi kiểm tra bằng ls-remote. Đọc ProhibitedThemeController, ProhibitedThemeService và DTO. Chạy Vite loopback trên bản sao, chặn HTTP với fixture và phiên giả.

| Phiên | Mức | Nguyên nhân và cách kiểm tra |
|---|---|---|
| S62 | P0 | Hàng Active đã chuyển sang Pending khi mở chi tiết nhưng biểu mẫu vẫn gửi PATCH áp dụng. Chặn sửa trực tiếp, yêu cầu xử lý qua hàng chờ |
| S62 | P0 | Xác nhận khóa chỉ so mã và trạng thái. Đọc lại tên và hành động trước PATCH, dừng khi một trong hai thay đổi |
| S63 | P1 | Sau lỗi POST, đối chiếu xong vẫn có thể lưu trùng. Dùng quy tắc so tên của CM, giữ bản nhập và chặn cả hai nút lưu nếu tên đã xuất hiện |
| S63 | P1 | Danh sách thiếu trang vẫn mở lại nút lưu sau lỗi PATCH. Kiểm tra độ đầy đủ, tính duy nhất của mã và cho đọc lại trong biểu mẫu |
| S64 | P2 | Hộp sửa không đóng bằng Escape. Dùng AdminDialog, trả tiêu điểm về nút mở và kiểm tra chiều rộng hộp ở 390 × 844 |
| S66 | P1 | Lần GET tiếp theo vẫn trả trạng thái cũ nhưng xóa cảnh báo. Giữ cảnh báo cho đến khi danh sách xác nhận thay đổi trong phiên hiện tại |
| S66 | P1 | Sau PATCH khóa trả 503, nút sửa hoạt động ngay. Chặn ghi cho đến khi đọc lại danh sách thành công, phân biệt với lỗi GET trước khi ghi |

Tổng FE có 2 P0, 4 P1, 1 P2 và 0 P3. Hiển thị thêm hành động xử lý ở từng dòng và vô hiệu hóa thao tác trên chủ đề có trạng thái hoặc hành động chưa xác định.

- S65 dùng hai phiên riêng. Sau khi Admin khóa, CM làm mới và thấy chủ đề rời danh mục áp dụng. Từ khóa trùng mã vẫn còn. CM chỉ gửi GET. Khi khóa có một GET chi tiết và một PATCH giữ mô tả mới nhất. Khi lưu nháp có hai GET chi tiết gồm lúc mở và trước lúc ghi, một PATCH với action và status cùng bằng 0.
- S67 kiểm tra POST trả 201 với action bằng 1, danh sách hiển thị đúng chủ đề mới. Đổi phiên trước khi tạo hoặc ngay trong lần đọc cuối đều không ghi. Bản nhập còn nguyên khi người khác thay đổi mô tả. Chưa xác minh môi trường thật hoặc độ trễ ngoài mạng.
- Trước sửa, s62-before có 6/7 ca lỗi. Chạy lại ca tạo với lựa chọn hành động rõ ràng trong s62-before-post xác nhận nút áp dụng mở lại sai. Ba tình huống Pending, đổi tên và đổi hành động đều giảm từ một PATCH xuống 0. S66 tái hiện lỗi sau 503 trong s62-retry-before và lỗi mất cảnh báo trong s62-baseline sau khi sửa phép đếm GET theo chênh lệch. Mỗi lần đối chiếu chỉ thêm một GET, tổng số PATCH vẫn là một.
- Tệp chính trong src/features/admin gồm pages/AdminModerationCatalogPage.jsx, pages/AdminRestrictionsPage.jsx, pages/AdminCatalogPage.jsx, services/adminModerationCatalogService.js và useCatalogActions.js. Dùng chung kiểm tra danh sách từ src/features/moderation/services/moderationRuleService.js. Kiểm thử ở tests/admin-api-ux.spec.js và playwright.roles-regression.config.js.
- Nhật ký D:/SEP490/outputs. Chromium s62-after 29/29, s62-final 27/27 và s62-extra 5/5. Firefox và WebKit s62-roles 24/24, s62-cross 10/10 và s62-extra-cross 6/6. Sau loại lượt trùng theo tên ca và trình duyệt, 80 ca Playwright đạt, gồm 15 ca mới trên cả ba trình duyệt. Node 70/70. Lũy kế S21–S67 có 622 Playwright đã đạt qua nhiều phiên. Chưa chạy lại toàn bộ 622 ca trên bản cuối.
- Lint, build s67-production và git diff --check đạt. Route FE 165, BE 196, không lệch phương thức hoặc đường dẫn. Không phát hiện endpoint thiếu mới. [BE-19](api/BACKEND_ISSUES.md) mở rộng sang chủ đề cấm. Chưa kiểm tra giao dịch đồng thời trên DB.

### Nghiệm thu tiếp

- [x] S68–S74 kiểm tra cảnh báo sau phản hồi ghi thành công nhưng danh sách vẫn trả nội dung cũ khi tạo hoặc sửa. Kiểm tra trường hợp bản ghi bị xóa hoặc đổi trạng thái bởi Admin khác sau khi khóa.
- [ ] Kiểm tra BE-19 với tài khoản được cấp ở môi trường kiểm thử. BE-20 cần dịch vụ tạo nội dung giả. Parent và Story Editor không thuộc đợt kiểm thử này.

## S57–S61 · 25/12/2026

### Admin quản lý từ khóa hạn chế

Đối chiếu RestrictedKeywordService, DTO và enum tại d95cf4b. Kiểm tra Web trên bản sao Vite loopback, HTTP và phiên giả. Đã chạy lại luồng CM gửi đề xuất và Admin xử lý. Không kiểm thử lại Parent, Editor hoặc thiết bị thật trong nhóm này.

| Phiên | Mức | Nguyên nhân và thay đổi |
|---|---|---|
| S57 | P0 | Biểu mẫu cũ vẫn gửi lệnh dưới phiên khác. Tách theo người dùng và kiểm tra phiên khi ghi |
| S58 | P0 | Dữ liệu danh sách cũ có thể ghi đè hành động hoặc mô tả. Đọc chi tiết trước PATCH, giữ nháp nếu xung đột và lấy mô tả mới nhất khi khóa |
| S58, S60 | P0 | Xác nhận khóa vẫn có hiệu lực sau khi đổi tên hoặc chuyển sang Pending. So lại mã, tên, hành động và trạng thái |
| S59 | P1 | Tải lại lỗi hoặc dữ liệu vẫn cũ có thể hiện thành công. Chặn thao tác chồng nhau, cảnh báo và cho tải lại. S60 kiểm tra thêm dòng null |
| S59 | P1 | Bộ lọc URL bị bỏ qua và trạng thái null thành nháp. Lọc tại máy, hiển thị trạng thái chưa xác định và vô hiệu hóa thao tác trên dòng này |
| S59 | P1 | Khi chưa rõ kết quả ghi, biểu mẫu cho phép thử lại ngay. Giữ bản nhập và yêu cầu đọc lại danh sách |
| S60 | P2 | Hộp sửa thiếu hỗ trợ Escape. Dùng AdminDialog, trả tiêu điểm và kiểm tra trang cùng hộp thoại ở 390 × 844 với từ khóa dài |
| S61 | P1 | Sau đối chiếu lỗi POST, nút lưu mở lại cả khi tên đã xuất hiện. So tên theo quy tắc CM và chặn gửi trùng trong biểu mẫu hiện tại |

Tổng FE theo nguyên nhân có 3 P0, 4 P1, 1 P2 và 0 P3. Các tệp chính trong src/features/admin gồm pages/AdminRestrictionsPage.jsx, services/adminService.js, useCatalogActions.js và content-rules.css. Bổ sung tests/admin-api-ux.spec.js và playwright.roles-regression.config.js.

### Kết quả và số đo

- Trước sửa, s57-before lỗi 10/10, s57-dialog-before lỗi 2/3 và s57-extra-before lỗi 1/2. Sau sửa, cả 15 ca mới đạt trên Chromium, Firefox và WebKit qua các lượt chạy. Khi đổi phiên, số lệnh ghi từ 1 về 0 trong từng ca tạo, sửa và khóa. Lọc không tăng số GET. Sửa hoặc khóa hợp lệ thêm một GET chi tiết trước một PATCH. Đã xác nhận action và status cùng bằng 0 khi lưu nháp. Sau 503, đối chiếu không tăng số lần ghi. Chưa đo độ trễ trên mạng thật.
- Nhật ký D:/SEP490/outputs. Chromium s57-after 16/16, s57-final 35/35, s57-extra 15/15. Firefox và WebKit s57-roles 25/26. WebKit hết 45 giây khi chờ bấm khóa mục chuyển Pending, chạy riêng s57-retry đạt 2/2, chưa rõ nguyên nhân. s57-extra-cross đạt 6/6. Theo tên ca và trình duyệt có 67 ca đạt sau loại lượt lặp. Cộng dồn S21–S61 có 577 ca Playwright đã đạt, không phải một lượt chạy toàn bộ trên bản mới nhất.
- Node 70/70, lint, build s61-production và git diff --check đạt. 165 thao tác FE, 196 BE, 0 lệch phương thức hoặc đường dẫn. Chưa phát hiện endpoint thiếu mới trong phạm vi này. Đã mở rộng [BE-19](api/BACKEND_ISSUES.md) cho thao tác cập nhật từ khóa. GET không đảm bảo dữ liệu còn nguyên tại thời điểm PATCH.

### Nghiệm thu tiếp

- [x] S62 rà soát tạo và sửa chủ đề cấm của Admin khi phản hồi mất hoặc đổi phiên. Kiểm tra trường hợp hai danh mục trùng mã và đối chiếu danh sách sau khi lưu.
- [ ] Kiểm tra BE-19 bằng hai phiên trên môi trường kiểm thử có quyền. Kiểm tra BE-20 với dịch vụ tạo nội dung giả. Chưa xác minh bản triển khai hoặc ghi đồng thời tại DB.

## S51–S56 · 25/12/2026

### Đề xuất kiểm duyệt giữa Content Manager và Admin

FE 42a2e88 có thay đổi tại máy. BE d95cf4b sạch, trùng main theo ls-remote. Đọc DTO, CommonStatus, ModerationAction và service cho từ khóa hạn chế và chủ đề cấm. Playwright chạy trên bản sao Web với Vite loopback, chặn HTTP và dùng hồ sơ giả. Không đăng nhập hoặc ghi lên máy chủ thật.

| Phiên | Mức | Hiện tượng và cách xử lý |
|---|---|---|
| S51 | P1 | Thiếu lệnh trả về nháp theo WF-05. Thêm xác nhận, hiển thị hành động của quy tắc và giữ nguyên nội dung |
| S52 | P0 | Đọc lại bản ghi khác mã, người tạo hoặc hành động mà vẫn duyệt. Dừng trước PATCH nếu không còn đúng đề xuất đã xem |
| S52 | P0 | Kiểm tra trạng thái sau ghi bỏ sót nội dung bị thay đổi. Đối chiếu cả nội dung và người tạo khi xác nhận |
| S52 | P1 | Lỗi GET trước ghi bị coi là đã gửi. Báo rõ khi chưa gửi và cho thử lại |
| S53 | P0 | Gửi hoặc duyệt từ phiên cũ. Tách biểu mẫu theo người dùng, kiểm tra phiên tại các bước đọc và ghi |
| S53 | P0 | Nháp vẫn ở Draft nhưng nội dung đã bị sửa nơi khác. So với bản mở lúc đầu, giữ phần đang nhập nếu xung đột |
| S53 | P1 | Nút đối chiếu nằm ngoài hộp thoại bị khóa. Cho kiểm tra lại trong biểu mẫu và chỉ mở khóa khi xác minh được kết quả |
| S54 | P1 | Hai danh mục trùng mã có thể khóa nhầm mục hoặc làm mất cảnh báo cũ. Theo dõi theo loại và mã, thêm làm mới phía CM |
| S55 | P1 | Kiểm tra trùng có thể dùng danh sách thiếu. Từ chối kết quả chưa đầy đủ. Nếu POST không trả mã, kiểm tra đúng một mục của người tạo rồi GET chi tiết |

Tổng FE 4 P0, 5 P1, 0 P2 và 0 P3 theo nguyên nhân. Không thêm trạng thái từ chối. Trả về Draft theo tài liệu WF-05. Chưa xác nhận quyền tại môi trường thật. Xem [hướng dẫn Admin](roles/ADMIN.md) và [CM](roles/CONTENT_MANAGER.md).

### Kiểm thử và số đo

- Trước sửa, s51-before có 10/11 ca lỗi. Trạng thái không còn Pending đã được chặn. Với ba fixture thay đổi action, createBy hoặc id giữa danh sách và chi tiết, số PATCH giảm từ một xuống không trong từng ca.
- Hai phiên trình duyệt độc lập dùng chung dữ liệu mẫu. CM gửi, Admin trả nháp, CM gửi lại, Admin duyệt. Bốn lần ghi có trạng thái lần lượt 1, 0, 1, 2. CM làm mới để thấy quy tắc được áp dụng. Đây là kiểm thử luồng thủ công làm mới, không có đồng bộ thời gian thực.
- Trường hợp POST chủ đề thiếu mã có đúng một POST. Khi có hai bản khớp của cùng chủ, Web giữ khóa. Khi còn đúng một bản, Web kiểm tra chi tiết, không gửi lại. Chưa đo độ trễ môi trường thật.
- Nhật ký trong D:/SEP490/outputs, kiểm thử tại tests/admin-api-ux.spec.js. s51-final 18/18 Chromium, s51-roles 26/26 Firefox và WebKit. s51-extra 2/2 và s51-extra-cross 4/4. Tổng 50 Playwright và 70 Node đạt, không còn lỗi trong nhóm đã chạy. Cộng dồn từ S21 có 532 Playwright sau khi loại lượt lặp và 70 Node.
- Lint, build s55-production và git diff --check đạt. Kiểm tra route có 165 thao tác Web, 196 BE và 0 lệch verb/path. Hai tệp .env.development và .env.production tại máy đều có cờ WF-05 real. Không đổi cấu hình hoặc suy ra cờ runtime.
- S56 rà luồng tạo nhân vật từ DrawingController đến repository. [BE-20](api/BACKEND_ISSUES.md) là một rủi ro P1 riêng phía BE. Chưa kiểm thử runtime hoặc gọi dịch vụ AI. Chưa xác minh cách áp dụng chủ đề cấm ở các luồng khác.

### Nghiệm thu tiếp

- [x] S57–S61 kiểm tra danh mục từ khóa Admin khi đổi phiên, tải lại dữ liệu cũ và thay đổi trạng thái trên fixture. BE-20 còn mở.
- [ ] Kiểm tra đồng thời ở máy chủ với hai Admin và hai CM, quyền sở hữu, thay đổi sau GET và truy vết quyết định.
- [ ] Xác nhận cờ WF-05 trên bản triển khai, kiểm tra staging với tài khoản thật được cấp và sandbox thanh toán.

## S46–S50 · 25/12/2026

### Danh mục Admin

FE 42a2e88 có thay đổi tại máy. BE d95cf4b sạch, trùng origin/main bằng ls-remote. Đọc DTO, controller và service. Kiểm thử Vite trên loopback với HTTP chặn trong bản sao. Không thay đổi danh mục hoặc tài khoản thật. Các mức ưu tiên dưới đây đánh giá tác động trên dữ liệu kiểm thử.

| Phiên | Mức | Tình huống và xử lý |
|---|---|---|
| S46 | P0 | Đổi phiên khi đang sửa loại nhân vật hoặc xác nhận chủ đề. Kiểm tra phiên trước và sau thao tác, tách biểu mẫu theo người dùng |
| S47 | P0 | Chi tiết loại nhân vật trả mã khác nhưng có thể dùng cho bản ghi đang sửa. Từ chối phản hồi và khóa lưu |
| S47 | P1 | Khi xác nhận khóa, bản ghi mới nhất đã đổi trạng thái. Kiểm tra lại mã và trạng thái, dừng trước PATCH |
| S48 | P1 | Danh sách tải lại lỗi nhưng giao diện vẫn báo thành công. Hiện cảnh báo và cho làm mới bằng GET |
| S48 | P1 | Sau PATCH, GET thành công nhưng trạng thái trong danh sách còn cũ. Chỉ báo thành công khi mục trả về khớp |
| S48 | P1 | Có thể sửa cùng lúc với khóa chậm và dùng lại chi tiết cũ. Tạm khóa thao tác, đọc lại chi tiết khi mở |
| S48 | P0 | Lỗi mạng hoặc 5xx khi lưu cho phép gửi lặp. Yêu cầu đọc danh sách trước khi cho gửi tiếp và giữ bản nháp |
| S49 | P0 | Khi sửa tên, dữ liệu cũ có thể ghi đè giá gói hoặc thuộc tính nhân vật mà người khác đã sửa. So sánh bản gốc với GET mới theo các trường sẽ ghi. Tách lỗi đọc trước ghi khỏi trường hợp chưa rõ kết quả lưu |

Tổng FE 4 P0, 4 P1, 0 P2 và 0 P3, tính theo nguyên nhân. Xem useCatalogActions.js, AdminCatalogPage.jsx, AdminModerationCatalogPage.jsx và adminModerationCatalogService.js. [BE-19](api/BACKEND_ISSUES.md) theo dõi việc kiểm soát ghi đồng thời.

### Số đo và kiểm thử

- Trong tests/admin-api-ux.spec.js, trước sửa s46-before có 8/9 ca thất bại. Đổi phiên giữa GET đã được httpClient xử lý. s46-retry-before có 2/3 ca thất bại. s46-conflict-before có 3/3 ca thất bại.
- Hai fixture thay giá từ 10 thành 25 và đổi canFly từ false thành true. Bản cũ gửi một PATCH trong từng ca. Bản mới đọc thêm một GET chi tiết trước khi sửa. Trường hợp GET lỗi dừng trước khi ghi. Khi GET kiểm tra sau PATCH lỗi, bấm làm mới không gửi lại PATCH. Chưa đo thời gian mạng thật.
- S50 mở rộng từ gói sử dụng, chủ đề giáo dục và loại nhân vật sang chi phí credit và chủ đề cấm. Khi nhập 0, Web yêu cầu xác nhận rồi gửi đúng một PATCH giữ isActive=false. Trên trang kiểm duyệt, khóa chủ đề giữ action=0, chuyển status sang 3. Sau lỗi tải danh sách, thử lại chỉ gửi GET. Việc tải lại danh sách không chứng minh một POST trước đó đã thành công.
- D:/SEP490/outputs có s46-admin 68/68 Chromium và s46-roles 26/26 Firefox, WebKit. Sau S49, s46-final 20/20, s46-final-cross 16/16. S50 có s46-extra 2/2 và s46-extra-cross 4/4. Loại lượt chạy lặp theo tệp, tên và trình duyệt còn 109 Playwright đạt, 0 lỗi. Tổng S21–S50 qua nhiều phiên đạt 487 Playwright và 70 Node.
- Node 70/70, lint, build s50-production và git diff --check đạt. check:routes có 165 thao tác Web và 196 BE, 0 lệch verb/path. Chưa đối soát dữ liệu thật trên staging.

### Nghiệm thu tiếp

- [ ] S51 kiểm tra hàng đợi đề xuất kiểm duyệt, chuyển phiên khi duyệt và phát hiện bản ghi đã được quyết định ở nơi khác.
- [ ] Thử cập nhật thực sự đồng thời trên DB test khi có phiên bản bản ghi. Kiểm tra chính sách ghi danh mục với BE trên staging.
- [ ] Hoàn tất kiểm thử CM có đăng nhập và thanh toán sandbox khi có môi trường cô lập.

## S42–S45 · 25/12/2026

### Nhật ký và tài khoản Admin

Web 42a2e88 có thay đổi tại máy. BE d95cf4b sạch và trùng main qua ls-remote. Kiểm tra source, Vite loopback và Playwright trên bản sao chặn HTTP. Không gọi dịch vụ thật để đọc nhật ký hoặc ghi tài khoản.

| Phiên | Mức | Phát hiện và cách xử lý |
|---|---|---|
| S42 | P2 | React StrictMode khởi động trùng tìm kiếm. Kiểm tra hủy trước khi gọi các nguồn dữ liệu |
| S43 | P0 | Hồ sơ có id khác URL vẫn được mở để sửa. Đối chiếu id trước khi hiển thị |
| S43 | P0 | Hồ sơ Parent lồng trong tài khoản có userId khác vẫn được ghép. Chặn dữ liệu không khớp |
| S43 | P0 | Chi tiết thao tác sai mã được ghép với dòng đang mở. So mã và người thực hiện, giữ dòng gốc kèm cảnh báo khi sai |
| S43 | P1 | Nút sửa vẫn mở được khi đọc lại thất bại. Khóa sửa và lưu đến khi xác minh thành công |
| S44 | P1 | Kết quả thiếu nguồn hoặc chỉ có một trang bị coi là đầy đủ. Bỏ nguồn thiếu, báo rõ phạm vi và cho làm mới |
| S44 | P1 | Khi tải lại lỗi, dữ liệu cũ thiếu cảnh báo. Đánh dấu bản đã tải và khôi phục khi thử lại |
| S44 | P2 | Mở chi tiết tải lại toàn bộ danh bạ. Dùng thông tin của dòng đã chọn khi cùng người thực hiện |
| S45 | P0 | Biểu mẫu cũ gửi thao tác bằng phiên mới. Kiểm tra phiên trước và sau khi tạo, đổi trạng thái hoặc sửa tài khoản. Tách trạng thái trang theo Admin |
| S45 | P2 | Cùng một lỗi sửa tài khoản được đọc hai lần. Chỉ giữ một cảnh báo |

Tổng 4 P0, 3 P1, 3 P2, 0 P3 phía Web. Chưa xác minh chính sách thực tế trên staging. Web chỉ có tra cứu nhật ký thao tác liên quan đến credit. Chưa nối hoặc kiểm thử phân trang lịch sử số dư vì API trả danh sách nguyên và chưa xác nhận quyền.

### Đo và kiểm thử

- Chromium trên bản phát triển với StrictMode, tra cứu CreditTransactionLog rồi lọc và xóa từ khóa trên 12 dòng. GET theo tên đối tượng từ 2 xuống 1, không gọi GET toàn bộ hay API lịch sử credit. Mở chi tiết sau tìm kiếm, tổng GET /users từ 3 xuống 1. Không suy ra thời gian đáp ứng production.
- Trước sửa, s42-before có 6 ca lỗi. s42-session-before ghi nhận POST, PATCH và PUT trên các fixture đổi phiên. Sau sửa kiểm tra số lần ghi bằng 0 trong cả ba ca. Test cũ kiểm tra kết quả rỗng nay cung cấp danh bạ rỗng hợp lệ để phân biệt với lỗi 404. Lần WebKit dừng ở màn hình mở trang được chạy lại sau khi chờ tiêu đề. Firefox và WebKit tìm thấy cảnh báo trùng ở bước sửa tài khoản.
- s42-admin đạt 53/53 Chromium, s42-roles đạt 17/18 trước khi bổ sung chờ mở trang. Sau sửa, s42-final đạt 14/14 Chromium, s42-verified-cross đạt 8/8 Firefox và WebKit gồm cả ca từng hết thời gian. Loại lượt lặp theo tệp, tên và trình duyệt còn 80 Playwright đạt, không còn ca lỗi trong phạm vi đã chạy. S21–S45 cộng dồn 434 Playwright và 70 Node.
- Node đạt 70/70. Lint, build s45-final-production, git diff --check và check:routes đạt. 165 thao tác FE, 196 BE, 0 lệch verb/path. Xem tests/admin-api-ux.spec.js và playwright.roles-regression.config.js. Nhật ký trong D:/SEP490/outputs.

### Nghiệm thu tiếp

- [ ] S46 kiểm tra thay phiên khi đang mở biểu mẫu danh mục Admin, yêu cầu ghi chậm và lỗi tải lại.
- [ ] Chốt quyền đọc nhật ký với BE. Sau khi có nguồn phù hợp, đối chiếu số dư và kiểm tra lọc, biên trang, nhận diện chủ hồ sơ bằng DB test.
- [ ] Kiểm chứng phiên nhiều tab, luồng CM có đăng nhập và thanh toán sandbox trên staging.

## S38–S41 · 25/12/2026

### Dashboard Admin

Đối chiếu FE 42a2e88 có thay đổi tại máy và BE d95cf4b. Các lỗi dưới đây được tái hiện trên Web với phản hồi HTTP giả lập, không kết luận số liệu thật đã sai.

| Phiên | Mức | Hiện tượng và cách xử lý |
|---|---|---|
| S38 | P0 | Một gói 60.000 trên tổng 120.000 VND vẫn chiếm 100% biểu đồ. Đối chiếu riêng doanh thu theo gói, theo kỳ và số giao dịch. Chỉ ẩn biểu đồ có chênh lệch và báo cách làm mới |
| S38 | P0 | Gói giá hiện tại bằng 0 mất khỏi thống kê dù có doanh thu. Giữ dòng có số tiền hoặc số giao dịch dương |
| S39 | P0 | Dòng null trong revenueByPlan làm lỗi toàn trang. Kiểm tra cấu trúc từng nhóm trước khi render và cho thử lại độc lập |
| S39 | P1 | Cơ cấu lượt mua thiếu dòng vẫn hiện 100%. Đối chiếu với tổng mua mới và gia hạn |
| S40 | P1 | Tab qua ngày mới giữ kỳ cũ. Cập nhật theo nửa đêm Việt Nam và kiểm tra lại khi tab được mở lại |
| S41 | P1 | Biểu đồ phân bổ credit và lượt tạo thành công không phản ánh chênh lệch với tổng. Kiểm tra riêng từng chuỗi trong phản hồi ai-credits |
| S41 | P2 | Khi chưa dùng credit lại hiện thông báo về mua gói. Đổi thông báo, vẫn hiển thị credit đã hoàn |

Tổng FE 3 P0, 3 P1, 1 P2, 0 P3. BE-15 là yêu cầu xác nhận nguồn dữ liệu riêng. Xem [contract](api/CONTRACTS.md) và [Admin](roles/ADMIN.md).

### Kiểm thử và số đo

- Vite loopback, Playwright chặn HTTP trong bản sao Web, test tại tests/admin-api-ux.spec.js và tests/admin-dashboard-load.spec.js. Nhật ký trước sửa s38-before, s38-midnight-before, s38-credit-before có lần lượt 4, 1, 2 ca thất bại. Ca riêng cho gói sử dụng bổ sung sau sửa.
- Các log trong D:/SEP490/outputs gồm s38-admin 43/43 Chromium, s38-roles 12/12 Firefox và WebKit, sau S41 chạy lại s38-verified 12/12 Chromium và s38-verified-cross 16/16 Firefox và WebKit. Loại lượt lặp còn 61 Playwright đạt, 0 lỗi. Cộng dồn S21–S41 có 399 Playwright đạt qua nhiều phiên.
- Thử lại nhóm Kinh doanh sau lỗi cấu trúc chỉ có 1 GET dashboard/revenue. Khi chuyển từ 31/12/2026 sang 01/01/2027, trước sửa có 0 yêu cầu cập nhật. Sau sửa có đúng 6 GET theo ngày, không tải lại 3 nhóm độc lập do thay kỳ. Bài kiểm tra bộ điều phối 9 GET giữ tối đa 3 đồng thời. Chưa đo thời gian mạng thật.
- Node 70/70, lint, build s41-production, git diff --check đạt. 165 thao tác FE, 196 BE, 0 lệch verb/path. Không kiểm chứng nội dung phản hồi thực qua kiểm tra route.

### Nghiệm thu tiếp

- [ ] S42 kiểm tra lọc và phân trang nhật ký credit, tách dữ liệu khi chuyển tài khoản, trạng thái lỗi và rỗng.
- [ ] Đối soát từng đơn ở sandbox sau khi chốt [BE-07 và BE-15](api/BACKEND_ISSUES.md). Kiểm tra giao dịch sát biên ngày, giá gói thay đổi và webhook gửi lặp.
- [ ] Đo trên staging chi phí tải giao dịch trước khi lọc kỳ trong AdminDashboardService.GetRevenueAsync. Chưa có số đo DB, kiểm thử CM bằng tài khoản thật hay kết luận sẵn sàng phát hành.

## S35–S37 · 24/12/2026

### Admin xử lý báo cáo

Web 42a2e88 có thay đổi sẵn. BE d95cf4b sạch, trùng main theo ls-remote. Chạy Vite tại loopback và Playwright chặn API trong bản sao Web. Không gửi quyết định tới máy chủ thật.

| Phiên | Mức | Lỗi tái hiện và xử lý |
|---|---|---|
| S35 | P0 | Parent đã đổi lý do nhưng PATCH vẫn gửi lại lý do cũ. Đọc lại trước khi ghi và dừng nếu bản ghi đã thay đổi |
| S35 | P0 | Người khác đã đóng báo cáo nhưng Admin vẫn có thể gửi quyết định ngược lại. Hiện trạng thái mới và bỏ yêu cầu cũ |
| S35 | P0 | Đổi phiên rồi quyết định trên màn hình cũ. Kiểm tra phiên trước và sau GET, không gửi PATCH nếu đã rời trang trong lúc chờ |
| S35 | P1 | Chỉ kiểm tra trạng thái dẫn đến báo thành công dù đối tượng đã đổi. So sánh cả lý do, đối tượng và nguồn báo cáo |
| S35 | P1 | PATCH được nhận nhưng GET còn cũ vẫn cho thao tác tiếp. Khóa quyết định trong khi chờ xác minh, dùng GET để kiểm tra lại |
| S36 | P1 | Phần xem trước có thể hiển thị trang khác hoặc trộn trang của nhiều truyện. Kiểm tra ID, tách cache theo đối tượng và chặn hành động khi sai mã |
| S37 | P2 | Tải vị trí nhân vật đồng loạt cho toàn bộ truyện. Giới hạn nhóm tải vai và vị trí ở 4 yêu cầu đồng thời. Dừng cấp yêu cầu mới khi lỗi |

Tổng 3 P0, 3 P1, 1 P2 và 0 P3. Đây là mức độ tác động trên fixture, chưa có bằng chứng ghi đè dữ liệu thực. Luồng kiểm tra dùng chung sessionGuard.js với Parent. Xem AdminContentReportsPage.jsx, adminService.js và tests/admin-api-ux.spec.js.

### Hồi quy và số đo

- Nhật ký trước sửa s35-before.log có 6 lỗi và s37-before.log có 1 lỗi. Sau sửa s35-admin.log đạt 39/39 Chromium, s35-roles.log đạt 20/20 Firefox và WebKit. Sau thay đổi cách tải, s37-verified.log đạt 8/8 Chromium và s37-slots.log đạt 8/8 Firefox và WebKit.
- Sau loại lượt lặp theo tên, tệp và trình duyệt, S35–S37 có 62 lượt Playwright và 70 ca Node đạt, không còn ca lỗi trong nhóm đã chạy. Cộng dồn S21–S37 có 375 Playwright và 70 Node đạt qua nhiều phiên. Ca CM cần tài khoản thật vẫn chưa chạy.
- Truyện mẫu 20 trang, trì hoãn 40 ms tại fetch lấy vị trí mỗi trang. Chromium trước sửa có 20 yêu cầu lấy vị trí đang chờ đồng thời. Sau sửa cả ba engine có tối đa 4, vẫn lấy đủ 20 trang đúng thứ tự. Khi GET vị trí đầu tiên trả 503 ngay, số GET vị trí khởi chạy giảm từ 20 xuống 3. Không tính GET vai trong số này. Không suy ra giảm thời gian tải thực tế. S35 thêm một GET trước PATCH và S36 không tải lại đối tượng cũ nếu làm mới thấy đối tượng mới.
- npm run lint, test:node, check:routes, build và git diff --check đều đạt. 165 thao tác Web, 196 BE, 0 lệch verb/path. Nhật ký và bản build s37-production ở D:/SEP490/outputs. Chạy playwright.roles-regression.config.js với bộ lọc S35, S36, S37 để kiểm tra đa trình duyệt.

### Nghiệm thu tiếp

Kiểm tra giao dịch giữa hai Admin và Parent trên DB test, đối chiếu audit log và phiên bản ghi ở [BE-19](api/BACKEND_ISSUES.md). Xác minh cách lấy bằng chứng cho nhân vật, khả năng đọc gộp theo BE-09 và đo p95 qua mạng staging. GET cuối chưa loại trừ thay đổi ngay trước PATCH. Web không thu hồi được yêu cầu đã gửi.

## S33–S34 · 24/12/2026

### Tủ truyện và duyệt nhân vật

FE Web 42a2e88 có thay đổi sẵn. BE d95cf4b sạch và trùng main khi đối chiếu bằng ls-remote. Chỉ kiểm tra phản hồi giả lập qua Playwright ở loopback. Không ghi trên môi trường thật.

| Phiên | Mức | Hiện tượng và cách sửa |
|---|---|---|
| S33 | P0 | Truyện đã tạo hoặc lịch sử của bé khác có thể đưa tên, bìa hay liên kết vào hồ sơ đang xem. Kiểm tra từng dòng và tách bộ nhớ đệm theo Parent, bé và nguồn |
| S33 | P1 | Thẻ có thể ghép tên từ sai mẫu truyện hoặc hiện truyện đã ẩn. Lọc Hidden, khớp cả mã truyện đã tạo và mã mẫu, ưu tiên lượt mới nhất theo thứ tự BE |
| S33 | P1 | Khi chỉ một nguồn lỗi, Web vừa báo lỗi vừa báo danh sách trống và không thể thử lại riêng. Tách trạng thái và nút tải lại theo từng nguồn |
| S34 | P0 | Đổi phiên đăng nhập vẫn có thể gửi quyết định từ hộp thư cũ. Kiểm tra phiên trước và sau khi lấy lại chi tiết, hủy bước kiểm tra khi đổi bé |
| S34 | P0 | Có thể duyệt sau khi hình đã thay đổi. Đọc lại chi tiết, chặn PUT và hiển thị bản mới nếu thông tin thay đổi hoặc đã hết Pending |
| S34 | P1 | Liên kết tới yêu cầu đã biến mất tự chọn tranh đầu tiên. Hiển thị thông báo và chờ chọn lại, chặn danh sách trùng mã |

Tổng 3 P0, 3 P1, 0 P2, 0 P3 theo tác động trên fixture. Yêu cầu xác minh phân quyền đã ghi trước đó ở SEC-GEN-18. Xem [danh sách BE](api/BACKEND_ISSUES.md).

### Kiểm thử và số yêu cầu

- Nhật ký trước sửa s33-before.log có bốn lỗi về nội dung và một ca chờ đúng một GET nhưng môi trường dev khởi động hai lượt. Ca chuyển hồ sơ giờ chờ yêu cầu bắt đầu và kiểm tra kết quả thực sau khi đổi bé. s34-before.log tái hiện ba lỗi quyết định.
- Sau sửa, Chromium đạt 12/12 trong s33-final.log và 10/10 trong s34-final.log. s34-roles.log đạt 24/26, hai ca WebKit hết 5 giây khi còn ở trạng thái Đang mở trang. Tách bước chờ tiêu đề của route trước khi đo phản hồi, giữ các kiểm tra dữ liệu. Chạy riêng WebKit với một worker đạt 6/6 trong s34-webkit.log. Chưa kết luận về độ trễ dưới tải song song.
- S33–S34 có 48 lượt Playwright riêng biệt và 70 ca Node đạt. Không còn ca lỗi trong phạm vi chạy lại. Cộng dồn S21–S34 có 342 lượt Playwright và 70 Node sau loại trùng. Đây là kết quả qua nhiều phiên. Ca CM cần tài khoản thật vẫn chưa chạy.
- Tại 390 px, tải lại lịch sử sau 503 chỉ thêm một GET lịch sử, không gọi lại danh mục hay truyện đã tạo. Tủ truyện không cần GET education-themes. Đổi lại, mỗi lần duyệt hoặc từ chối có thêm một GET chi tiết. Hủy trước khi xác minh xong không gửi PUT. Kiểm thử từ chối xác nhận đúng một PUT không có body.
- Nguồn kiểm thử tests/parent-live-profiles.spec.js và tests/parent-audit.spec.js. Chạy playwright.roles-regression.config.js với bộ lọc S33 hoặc S34 trên Firefox và WebKit. Cấu hình dùng chung một webServer để tránh khởi động hai lần cùng cổng. Chromium dùng bộ API và parent-live trong playwright.parent-integration.config.js.
- npm run lint, test:node, check:routes, build và git diff --check đạt. 165 thao tác Web, 196 thao tác BE, 0 lệch phương thức hoặc đường dẫn. Bản build tại D:/SEP490/outputs/s34-production.

### Nghiệm thu tiếp

Xác minh phạm vi dữ liệu với dữ liệu gia đình cô lập. Đối chiếu chính sách ẩn truyện và lịch sử đọc, quyền sửa yêu thích, trường hợp đổi tệp tại cùng URL và hai phiên quyết định cùng lúc. Web không thể phát hiện mọi thay đổi giữa GET cuối và PUT hoặc thu hồi PUT đã gửi. Chưa kiểm tra staging.

## S30–S32 · 24/12/2026

### Tiến độ của bé

Web 42a2e88 có thay đổi sẵn. BE main d95cf4b sạch và trùng ls-remote. Các tình huống dưới đây dùng API giả lập qua Playwright ở loopback. Chỉ sửa Web và tài liệu.

| Phiên | Mức | Trước sửa | Kết quả kiểm tra |
|---|---|---|---|
| S30 | P1 | PUT khôi phục hạn mức trả 30 phút nhưng GET trả 20, không có cảnh báo | Hiển thị 20 theo GET, cảnh báo và khóa gửi lại trong lúc chờ kiểm tra. Sau khi GET trả 30 mới xác nhận |
| S30 | P1 | Không phân biệt phản hồi khôi phục của bé khác | Kiểm tra mã bé, ngày và cả hai hạn mức. Không xác nhận phản hồi sai bé |
| S31 | P0 | Hai từ có thể dùng chung mã bản ghi tiến độ trong phản hồi lỗi và đều cho đặt lại | Chặn danh sách có mã tiến độ trùng, kể cả khác hoa thường. Không gửi PUT |
| S31 | P1 | Sau khi đặt lại từ, dữ liệu cũ vẫn cho thao tác mà chưa đối chiếu | So sánh đúng mã bé, từ và tiến độ. Kiểm tra chưa học và 0 lượt nghe ở danh sách và chi tiết đang mở |
| S32 | P1 | Tổng lượt nghe 999 trong khi chi tiết chỉ có 2 | Ẩn phần không nhất quán và nút đặt lại. Tải lại dữ liệu đúng sẽ mở lại danh sách |
| S32 | P1 | Chấp nhận tổng phút sai do cộng giá trị đã làm tròn | Hai ngày dùng 4 giây mỗi ngày cho tổng 0,1 phút. Từ chối tổng 0,2 phút. Kiểm tra thêm lượt đọc và số nhân vật |

Tổng mới 1 P0, 5 P1, 0 P2 và 0 P3. Mức độ dựa vào tác động trên fixture. Lỗi khôi phục phút cần BE xử lý theo [BE-13](api/BACKEND_ISSUES.md). Chưa thấy bằng chứng BE thật trả trùng mã hoặc lẫn hồ sơ.

### Kiểm thử

- Trước sửa, 4 ca Chromium trong s30-before.log và 4 lượt Firefox/WebKit trong s32-before.log thất bại đúng các tình huống trên.
- Sau sửa đạt 42/42 Chromium trong s30-suite.log và 16/16 Firefox/WebKit trong s30-cross.log. S32 chạy lại các nhóm liên quan, đạt 18/18 Chromium trong s32-learning.log và 8/8 Firefox/WebKit trong s32-cross.log. Sau loại trùng trong S30–S32 có 64 lượt Playwright đạt và 70 ca Node đạt. Không còn ca lỗi trong phạm vi chạy lại.
- Tại 390 px, GET lỗi 503 sau khi máy chủ nhận yêu cầu có thể thử lại mà không tràn ngang. Cả hai ca dữ liệu cũ chỉ gửi 1 PUT kể cả khi kiểm tra lại. Hủy xác nhận hoặc đổi phiên trước khi đặt lại từ không gửi PUT. Các truy vấn liên quan sau khi đặt lại từ được làm mới song song, chưa đo mức giảm độ trễ thực tế.
- Đã chạy npm run lint, test:node, check:routes (165 FE, 196 BE, 0 lệch verb/path), build ra D:/SEP490/outputs/s32-production và git diff --check. Nhật ký ở D:/SEP490/outputs. Chạy lại bằng playwright.roles-regression.config.js với bộ lọc S30, S31, S32.
- Tệp chính gồm childLearningService.js, useProgressReset.js, LiveChildProgressPage.jsx, parent-progress.css, parentSession.js và tests/parent-live-profiles.spec.js. Guard phiên được dùng chung cho đề xuất truyện, cài đặt và tiến độ.

### Nghiệm thu tiếp

Trên DB test, thử khôi phục khi đã dùng 10/30 phút, đối chiếu GET hôm nay với hồ sơ, ghi hoạt động kế tiếp và kiểm tra chuyển ngày UTC+7. Thử học lại từ ở thiết bị khác giữa PUT và GET. Kiểm tra phân quyền, hạn mức và lịch sử trên Web và Mobile. Chưa xác minh staging hoặc ca CM cần tài khoản thật.

## S29 · 24/12/2026

### Hồ sơ nhiều phiên

Phát hiện mới 1 P0, 0 P1, 0 P2, 0 P3. Trước sửa, khi A đổi tên sau khi B đã đổi hai hạn mức, PUT từ A gửi lại cả hai số cũ. Khi A chỉ sửa hạn mức nhân vật, PUT cũng gửi tên và thời lượng cũ. Hai ca tái hiện trong s29-before.log. Chưa có bằng chứng mất dữ liệu trên môi trường thật.

LiveChildProfilePage.jsx nay chỉ gửi giá trị đã sửa theo UpdateChildProfileDto. Trong hai ca trên, số trường ghi giảm từ 3 xuống 1, không tăng số request. Khoảng trắng ngoài tên không kích hoạt lưu. GET sau PUT phải khớp phần đã gửi. Tên và hạn mức khác được đồng bộ từ GET. Nếu thiếu hạn mức đã biết, giữ bản nhập và chỉ cho tải lại, không cho dùng bản thiếu làm hồ sơ mới. Khi hai bên cùng sửa một trường vẫn cần kiểm tra phiên bản ở máy chủ. Xem [contract](api/CONTRACTS.md).

### Kết quả cộng dồn S21–S29

- Tổng 15 phát hiện Web gồm 5 P0, 8 P1, 2 P2 và 0 P3. Danh sách 12 mục BE theo dõi riêng. Chưa nghiệm thu trên staging.
- S29 trước thay đổi payload có 10/10 lượt WebKit đạt ở 390 và 768 px, mỗi cỡ 5 lượt (s29-webkit.log). Chưa tái hiện được hiện tượng S20 trong đợt này. Sau sửa chạy lại các cỡ 390, 768 và 1366 px trên cả ba engine.
- Sau sửa s29-checked đạt 28/28, s29-cross đạt 20/20, s29-integration đạt 4/4, s29-final và s29-final-cross đạt 9/9. Ca đọc lại thiếu hạn mức xác nhận đúng một PUT dù thử lại. Đã cập nhật kiểm thử ở parent-live-profiles.spec.js và parent-integration.spec.js để kiểm tra chính xác từng trường được phép gửi.
- Thêm 25 lượt riêng sau loại trùng, nâng tổng lên **279 Playwright và 70 Node đạt, 0 lỗi còn lại trong phạm vi đã chạy lại**. Một ca CM cần tài khoản thật chưa chạy. Bộ Chromium 187 ca chạy ở S24, các thay đổi sau đó chạy lại nhóm liên quan.
- npm run lint, test:node, check:routes, build và git diff --check đều đạt. FE 165, BE 196, không lệch phương thức và đường dẫn. Bản build tại D:/SEP490/outputs/s29-production. Không sửa Backend, Mobile, DB hoặc phát hành. Tiếp tục theo checklist S21–S28 và thử hai thiết bị sửa cùng một trường trên môi trường kiểm thử.

## S21–S28 · 24/12/2026

Web 42a2e88 có thay đổi sẵn từ các phiên trước. BE main d95cf4b sạch. Chỉ chỉnh Web và tài liệu. Chạy bản sao Web trong D:/SEP490/outputs, dùng Vite ở loopback và Playwright chặn API. Không ghi DB, không dùng thanh toán thật và không xác minh bản triển khai.

### 14 phát hiện FE theo nguyên nhân

Mức độ theo tác động khi tái hiện bằng fixture. Không có bằng chứng các tình huống này đã xảy ra trên production.

| Phiên | P0 | P1 | P2 | P3 | Hiện tượng trước sửa và xử lý trên Web |
|---|---:|---:|---:|---:|---|
| S21 | 1 | 2 | 1 | 0 | Hiển thị từ và nút đặt lại của bé khác. Chi tiết có thể nhầm từ. Câu hỏi có thể gắn sai trang hoặc trùng mã. Kiểm tra các mã trước khi hiển thị. Bổ sung Escape, tiếp tục và quản lý tiêu điểm trong hộp thoại ôn tập |
| S22 | 1 | 1 | 0 | 0 | Mất thay đổi ở tab khác khi ghi cả danh sách. Mất lựa chọn của bé chưa lưu khi gặp 503. Đọc danh sách mới, ghép thay đổi và giữ lựa chọn chưa xác nhận theo bé |
| S23 | 0 | 2 | 0 | 0 | Đáp án mới có thể mâu thuẫn với kết quả cũ. Số liệu sai hoặc lượt trùng vẫn được hiển thị. Ẩn lựa chọn mâu thuẫn, giữ điểm đã ghi khi hợp lệ và báo lỗi khi tổng không khớp |
| S24 | 0 | 0 | 0 | 0 | Hồi quy Chromium gồm xác thực, Admin, CM, Parent, Reader, editor và xử lý lỗi |
| S25 | 0 | 2 | 0 | 0 | Thử lại có thể khôi phục đề xuất đã bị gỡ sau khi lưu bé đầu. Kết nối lại sau khi cache hết hạn làm mất hai bản đang chỉnh. Loại bé đã xác nhận khỏi danh sách chờ và giữ bản đang sửa khi có mạng lại |
| S26 | 1 | 0 | 0 | 0 | Nếu phiên đổi lúc PUT trả 200 hoặc 503, nhánh xử lý lỗi vẫn gọi GET cho hai bé của phiên cũ. Kiểm tra phiên trước khi đọc lại và ghi tiếp, yêu cầu tải lại màn hình |
| S27 | 1 | 1 | 1 | 0 | Nhật ký có thể lẫn bé khác, chi tiết có thể nhầm ngày, đổi khoảng vẫn hiện chi tiết cũ. Kiểm tra từng dòng, số ngày, giới hạn khoảng, ngày chi tiết và đóng chi tiết khi đổi bộ lọc |
| S28 | 0 | 0 | 0 | 0 | Bổ sung kiểm tra ngày nhuận, ngày sai, trùng, thiếu và ngoài khoảng. Chạy lại các luồng Parent liên quan và kiểm tra build |
| Tổng | 4 | 8 | 2 | 0 | Hai rủi ro cần thêm bảo đảm từ BE được ghi riêng trong BE-11 và BE-12 |

### Kiểm thử và số đo

Tính theo tệp, tên ca và trình duyệt hoặc cấu hình, bỏ các lần lặp. Nhật ký ở D:/SEP490/outputs. Kết quả cộng dồn các phiên, không phải một lần chạy toàn repo.

| Phạm vi | Lượt đạt riêng | Nhật ký và ghi chú |
|---|---:|---|
| Chromium API S24 | 186 | s24-full-api.log, bỏ qua một ca cần tài khoản CM thật |
| Chromium S28 | 8 | s28-profiles.log chạy 38 ca, 30 ca đã có ở S24 |
| Parent tích hợp | 26 | s28-parent.log và s27-integration.log. Có 25 ca parent-live và 1 ca riêng parent-catalog-only. Các ca không phù hợp cấu hình bị bỏ qua và đã chạy ở cấu hình đúng |
| Firefox và WebKit | 34 | s21-reader.log, s26-after.log, s27-verified.log, s28-dates.log |
| Node | 70 | s28-test-node.log |
| Tổng | 324 | 254 Playwright và 70 Node. Không còn ca lỗi trong phạm vi đã chạy lại |

Trước sửa xem s21-before, s22-before, s23-before, s25-before, s25-expired, s26-before và s27-baseline (.log). S27 ban đầu bộ chọn nút ngày khớp cả nút từ vựng. Đã giới hạn vào bảng nhật ký và tái hiện ba lỗi trên bản sao Chromium trước sửa. s26-parent.log có một kỳ vọng cũ tự thay tên khi GET trả chữ hoa. Theo S20, tests/parent-integration.spec.js nay kiểm tra giữ bản đang sửa, chưa báo thành công, bấm Dùng dữ liệu máy chủ rồi nhận tên viết hoa. Vẫn kiểm tra đúng một PUT.

S22 không gửi PUT nếu thay đổi đã có trên máy chủ. Khi B lỗi sau khi A đã lưu, chuỗi PUT là A, B, B. S26 loại hai GET sau khi đổi phiên. Đổi lại, mỗi danh sách cần ghi có thêm một GET trước PUT. [Số đo editor](roles/CONTENT_MANAGER_SAVE_PERF.md) chỉ phản ánh fixture tại máy. Chưa kết luận cải thiện độ trễ thực.

Kiểm tra cuối bằng npm run lint, npm run test:node, npm run check:routes (165 thao tác FE, 196 BE, 0 lệch verb/path), npm run build -- --outDir ../outputs/s28-production và git diff --check. Dùng tests/parent-live-profiles.spec.js, parent-audit.spec.js, parent-integration.spec.js, content-integration.spec.js cùng hai cấu hình regression cho vai trò và editor. Chạy hai cấu hình lần lượt vì chung cổng.

### Việc tiếp theo

1. Đối chiếu [12 vấn đề BE](api/BACKEND_ISSUES.md), ưu tiên quyền, nội dung Draft, gia hạn và đối soát đơn. Thử BE-11 trên hai phiên cùng sửa một danh sách và BE-12 khi đổi thứ tự đáp án.
2. Xác nhận SHA staging và chạy ca CM bị bỏ qua trên môi trường kiểm thử có tài khoản đúng vai trò. Đối chiếu lịch sử sau sửa quiz, giới hạn và thanh toán sandbox với dữ liệu cô lập.
3. Đo CDN và mạng chậm, kiểm tra trình đọc màn hình, WebKit khi sửa nhanh hồ sơ và [các mục còn mở](BACKLOG.md).

## S20 · 24/12/2026

Web 42a2e88, đầu phiên có 86 tệp tracked thay đổi và 220 mục chưa theo dõi. BE main d95cf4b sạch, trùng origin/main qua ls-remote. Không sửa Backend, Mobile hay DB. Dùng bản sao FE trong D:/SEP490/outputs, adapter real với phản hồi chặn tại máy và bộ kiểm thử mock riêng.

### Phát hiện và cách kiểm tra S20

| Mức | Trước sửa | Sau sửa |
|---|---|---|
| P0 | StoryForm xóa lựa chọn bìa chưa lưu trước khi biết tệp thay thế có tải được không. CDN trả 503 làm mất tệp cũ trong biểu mẫu | Chỉ thay khi chuẩn bị xong. Giữ tiêu đề, tệp và xem trước. Thử lại thành công sau 503. Ca 404 kiểm tra multipart vẫn chứa favicon.png trước khi trả 400 giả lập |
| P0 | Form Parent chấp nhận GET trả đúng ID nhưng sai nội dung sau PUT, thay mất bản đang nhập và báo thành công | LiveChildProfilePage.jsx đối chiếu tên và hai giới hạn, giữ bản nhập khi không khớp, cho đọc lại bằng GET hoặc chủ động dùng kết quả máy chủ. Cả hai nhánh chỉ có một PUT |
| P1 | Chuẩn bị ảnh bìa khóa thao tác chọn ảnh khác, fetch không có thời hạn | StoryForm.jsx và assetService.js dùng AbortController, chỉ áp dụng kết quả mới nhất. Hủy khi đổi ảnh, rời form hoặc quá 20 giây. Kiểm tra hủy thủ công, thay từ thư viện, thay từ máy và thử lại sau thời hạn |
| P1 | MIME image/png với dữ liệu hỏng lọt qua kiểm tra định dạng và kích thước | Chế độ API thật kiểm tra ảnh từ kho và máy bằng Image.decode trước khi dùng, thu hồi URL tạm. Bản hợp lệ trước đó còn nguyên sau lỗi |
| P1 | Xóa số giới hạn cũ đưa null vào yêu cầu trong khi BE bỏ qua null | Trường đã có số bắt buộc nhập lại. Kiểm tra thời gian trống bị chặn và 0 vẫn gửi được |
| P1 | Khi chuyển sang Cài đặt, callback requestAnimationFrame của RouteEffects có thể lấy mất tiêu điểm ô vừa được chọn | App.jsx giữ tiêu điểm nếu người dùng đã vào trường nhập liệu hoặc hộp thoại. Kiểm thử chủ động đặt tiêu điểm khi form xuất hiện rồi kiểm tra sau hai khung hình và gõ thêm ký tự |
| P2 | Tiêu đề bìa đánh dấu bắt buộc dù tạo nháp cho phép bỏ qua | Bỏ dấu bắt buộc, thêm trạng thái tải, hủy, thử lại và giải thích khi vẫn giữ tệp trước. content.css hỗ trợ xuống dòng, kiểm tra 390 px |

Tổng 2 P0, 4 P1, 1 P2 và 0 P3. Mức P0 phản ánh mất thay đổi trên biểu mẫu hoặc báo sai dữ liệu trong fixture. Chưa có bằng chứng mất dữ liệu trên máy chủ triển khai.

### Kiểm thử S20

Kết quả sau sửa trong các nhóm đã chọn là **148 lượt đạt, 0 lỗi còn lại**. Đếm từng tên test theo tệp và engine, loại các lần lặp. Nhật ký ở D:/SEP490/outputs.

| Nhóm | Đạt | Log |
|---|---:|---|
| Node | 70 | s20-final-test-node.log |
| Chromium mock, hai worker | 9 | s20-mock.log |
| Chromium API giả lập | 27 | s20-verified.log, s20-profiles.log, s20-recovery.log và s20-final-profile.log sau loại trùng |
| Firefox và WebKit | 42 | s20-verified-cross.log 14, s20-final-roles.log 18, chỉ 10 ca Admin của s20-roles.log |

Ca giữ tiêu điểm và hồ sơ ở 390, 768, 1366 px đạt trên ba engine ở lượt cuối. Đã kiểm tra npm run lint, npm run test:node, npm run check:routes (165 FE, 196 BE, 0 lệch), npm run build -- --outDir ../outputs/s20-final-production và git diff --check. Không chạy toàn bộ test repository.

Nguồn kiểm thử ở tests/content-integration.spec.js và tests/parent-live-profiles.spec.js. Dùng playwright.editor-regression.config.js và playwright.roles-regression.config.js với -g S20, chạy lần lượt vì chung cổng. Nhật ký trước sửa s20-before.log và s20-profile-before.log. WebKit chặn blob nội bộ khi dùng route chặn host ngoài, đã tái hiện riêng cùng ảnh 64 px. Matcher trong setup chỉ miễn kiểm tra host cho URL blob có nguồn localhost hoặc 127.0.0.1. API vẫn được chặn tại máy.

**Parent**. ParentChildExperience.jsx giữ một chỗ sửa tên trong Cài đặt và Hồ sơ để tránh hai biểu mẫu dùng dữ liệu khác nhau. Tổng quan vẫn có đổi tên nhanh. Lượt WebKit ban đầu ở 768 px từng gửi tên cũ và một ca phản hồi sai định dạng hết thời gian chờ khi trang còn đang tải. Chạy lại riêng hai ca đều đạt trước khi sửa (s20-parent-before.log). Lượt sau ở 390 px cũng ghi nhận tên cũ trong PUT. Tách ca mất tiêu điểm trong s20-focus-before.log trên Chromium. Chưa chứng minh hiện tượng này giải thích mọi lần WebKit gửi tên cũ. Ca đọc lại sai dữ liệu sau PUT được tái hiện độc lập.

**Admin**. Chạy lại kiểm duyệt, khóa danh mục, nhật ký, báo cáo và đổi tài khoản. **Backend**. Chưa phát hiện API thiếu mới, vẫn có [10 vấn đề](api/BACKEND_ISSUES.md). Xem [contract](api/CONTRACTS.md) và [phép đo bìa](roles/CONTENT_MANAGER_SAVE_PERF.md). Không suy ra tốc độ CDN từ fixture.

**Tiếp theo**. Theo dõi WebKit khi nhập tên và sửa giới hạn liên tiếp, kiểm tra bàn phím và trình đọc màn hình trên các cảnh báo. Đối chiếu CDN thật, quyền và ghi đồng thời khi có staging. Chưa nghiệm thu production.

## S19 · 24/12/2026

Đầu phiên có 86 tệp tracked thay đổi và 220 mục chưa được theo dõi ở Web. Đối chiếu BE sạch, HEAD và origin/main cùng d95cf4b. Chỉ sửa Web, chạy test trên bản sao tại D:/SEP490/outputs. Không ghi dữ liệu thật.

### Content Manager và bộ chọn tư liệu

| Mức | Hiện trạng tái hiện | Thay đổi và tiêu chí |
|---|---|---|
| P1 | Enter trong ô tìm rồi Ctrl+S làm form truyện bên dưới nhận hai sự kiện submit dù hộp chọn bìa đang mở | AssetPicker.jsx cô lập phím tắt, giữ hoạt động nhập liệu của bộ gõ. Kiểm tra ở 390 × 844, 0 submit, 0 ghi API và hộp không tràn ngang. Ca trước sửa chỉ ghi nhận sự kiện, chưa chứng minh dữ liệu đã lưu lên máy chủ |
| P2 | Tab đi ra khỏi hộp chọn và Escape có thể mất tiêu điểm khi đang tải | Dùng dialog của trình duyệt, đưa tiêu điểm vào ô tìm, giới hạn vòng Tab và trả lại nút mở sau khi đóng |
| P2 | Bộ chọn không giới hạn số phần tử. Với 2.000 URL, nền hiển thị 2.001 nút kể cả bìa hiện có | AssetPicker.jsx và workspace.css hiển thị tối đa 24 mục mỗi trang. Chọn trang 2, tìm tên tiếng Việt ở cuối danh sách, chọn ảnh và xóa bộ lọc về trang đầu. Một GET danh sách, độ trễ giả lập 300 ms |

**Quyền điều hướng**. Ba hồ sơ giả lập, mỗi hồ sơ hai URL ngoài quyền, không gửi API nghiệp vụ. Parent thử kho ảnh và quản lý tài khoản. Content Manager thử hồ sơ bé và quản lý tài khoản. Admin thử hồ sơ bé và sửa trang truyện. Cả sáu chuyển đến /403. Chưa kiểm tra phân quyền phía BE trên staging. Giữ [10 vấn đề BE](api/BACKEND_ISSUES.md) gồm 6 P0, 2 P1, 2 P2. BE-09 vẫn có 45 GET khi mở truyện 20 trang. BE-10 chưa có ghi nguyên tử theo phiên bản.

**Phép đo**. Xem [hiệu năng editor](roles/CONTENT_MANAGER_SAVE_PERF.md). Lần đầu WebKit tính GET kho lúc mở vào phần chuyển trang. Trace s19-cross chỉ có một GET kho trong toàn phiên. tests/content-integration.spec.js nay xác nhận đúng một GET thành công khi khởi tạo trước khi đặt lại bộ đếm, sau đó vẫn yêu cầu 0 API trong lúc chuyển. Bộ chọn nhận sẵn danh sách cũng không tự khởi động truy vấn khác.

### Kiểm thử S19

Trong phạm vi S19 ghi nhận 0 P0, 1 P1, 2 P2, 0 P3. Kết quả cuối 127 lượt đạt, 0 lỗi, tính mỗi ca một lần theo engine. Node 70 (s19-verified-test-node.log), Chromium adapter real có chặn API 30 (s19-verified.log), Firefox và WebKit 9 mỗi engine (s19-verified-cross.log), Chromium mock 9 (s19-serial.log). Hai ca mock tải ảnh và bản nháp từ vựng từng quá 30 giây khi chạy song song với các nhóm khác. Chạy lại nhóm mock một worker, giữ nguyên timeout và assertion, cả 9 đạt. Chưa xác định nguyên nhân timeout khi chạy song song.

npm run lint, npm run test:node, npm run check:routes (165 FE, 196 BE, 0 lệch), npm run build -- --outDir ../outputs/s19-verified-production và git diff --check đạt. Các log nằm ở D:/SEP490/outputs.

Bằng chứng trước sửa ở s19-before.log và s19-keys.log. Cấu hình playwright.editor-regression.config.js chọn S19, có thể chạy riêng bằng npx playwright test -c playwright.editor-regression.config.js -g S19. Các request nghiệp vụ được chặn tại máy, dữ liệu media lấy từ dự án.

**Tiếp theo**. Thử điều hướng bàn phím với trình đọc màn hình, ảnh CDN lỗi hoặc chậm khi đổi bìa và các phiên làm việc kéo dài với media khác nhau. Khi có staging được phép, đối chiếu phân quyền BE, ghi cùng phiên bản từ hai thiết bị và thanh toán sandbox. Chưa nghiệm thu production.

## S18 · 24/12/2026

**Content Manager, editor và kho ảnh.** Đầu phiên Web có 85 tệp tracked thay đổi và nhiều tệp mới. BE main d95cf4b sạch. Chỉ sửa Web và tài liệu. Không kiểm lại toàn bộ Parent và Admin trong phiên này.

| Mức | Trước sửa và nguyên nhân | Sau sửa |
|---|---|---|
| P0 | Khi chỉ URL ảnh nền hoặc lời kể đổi, kiểm tra văn bản và bố cục bỏ lọt việc thay tệp mới hơn | contentService.js đối chiếu URL loại tệp đang thay sau GET nếu có trang gốc. Hai fixture trả lỗi xung đột nội bộ và không gửi PUT |
| P1 | Tab A tiếp tục gửi âm thanh sau khi B đã sửa bản nháp trong lúc chờ GET. Phản hồi PUT đến muộn còn gắn track vào tab đã bị khóa | StoryPagesPage.jsx kiểm tra lại ngay trước ghi, chặn gắn track vào bản nháp xung đột. Trước gửi từ 1 xuống 0 PUT. Nếu PUT đã gửi, giữ đúng 1 PUT và giữ bản nháp B |
| P1 | Danh sách URL sai định dạng vừa hiện cảnh báo vừa báo kho trống | AssetsPage.jsx chỉ báo kho trống khi truy vấn thành công. Kiểm tra nút Thử lại duy nhất và tải lại thành công |
| P2 | Kho dựng tất cả ảnh, thiếu tìm theo tên, bộ chọn so khớp nguyên dấu | AssetsPage.jsx, AssetPicker.jsx, assetService.js, assetSearch.js, content.css hỗ trợ tên mã hóa URL và tìm không dấu, giới hạn 30 thẻ mỗi trang ở kho. Escape và xóa tìm kiếm trả tiêu điểm đúng vị trí |

**Kết quả** 1 P0, 2 P1, 1 P2, 0 P3. 116 lượt đạt, 0 lỗi trong bộ đã chọn sau sửa. Không cộng các lần chạy lại. Nhật ký ở D:/SEP490/outputs.

- 70 Node (s18-test-node.log), 9 Chromium mock (s18-mock.log), 21 Chromium qua adapter real với API chặn tại máy (s18-final.log), 8 Firefox và 8 WebKit (s18-cross.log). S18 trong tests/content-integration.spec.js, chạy lại bằng npx playwright test -c playwright.editor-regression.config.js -g S18. Kiểm tra rời kho hủy tín hiệu GET. Tìm cục bộ không có request cần hủy.
- s18-before.log ghi nhận lỗi thay media và 65 thẻ. Hai ca hai tab ban đầu bị sai phiên fixture. Sau khi sửa thiết lập phiên, s18-raceBefore.log tái hiện PUT và track đến muộn trên mã cũ. Các ca kho mới chuyển sang spec đa trình duyệt do spec Parent ép Chromium.
- npm run lint, npm run test:node, npm run check:routes (FE 165, BE 196, lệch 0), npm run build -- --outDir ../outputs/s18-production và git diff --check đạt. Đối chiếu route không xác minh phân quyền hay payload.
- [Đo chuyển trang, JS heap và kho ảnh](roles/CONTENT_MANAGER_SAVE_PERF.md). [Giới hạn API](api/BACKEND_ISSUES.md) giữ 10 mục, gồm 6 P0, 2 P1 và 2 P2. BE-10 vẫn cần điều kiện ghi nguyên tử. Chưa kiểm tra máy chủ thật, thay tệp tại cùng URL hoặc hai PUT sát nhau.
- Phiên tiếp theo đo phiên dài có media và kho lớn, kiểm tra hai thiết bị trên DB test khi được phép, đối chiếu BE-09/10 và tiếp tục kiểm thử quyền theo vai trò, trình đọc màn hình và thanh toán sandbox. Chưa nghiệm thu phát hành.

## S17 · Editor nhiều tab, tài nguyên, Parent và Admin · 24/12/2026

Đầu phiên có 85 tệp tracked thay đổi tại Web 42a2e88. Đã kiểm tra diff, BE d95cf4b sạch và trùng origin/main qua ls-remote. Chỉ thay đổi Web và bản sao kiểm thử. Kết quả dưới đây áp dụng cho phạm vi S17, không cộng với các phiên trước.

| Mức | Hiện trạng trước sửa | Cách sửa và kiểm chứng |
|---|---|---|
| P0 | Khi hai tab mở cùng truyện, ghi lúc rời tab có thể thay bản nháp mới hơn | editorRecovery.js và StoryPagesPage.jsx so với bản đã đọc, theo dõi thay đổi localStorage, khóa tự lưu, lưu và xuất bản. Test tải JSON chứa Tab A và xác nhận Tab B còn nguyên sau khi đóng A và reload B |
| P0 | Nội dung RawText đổi mà composition giữ nguyên có thể bị ghi đè | contentService.js so văn bản đã mở với GET trước PUT khi có bản gốc. Fixture xác nhận 409 nội bộ và không có PUT. Giữ chuẩn hóa xuống dòng |
| P1 | Kho mock xóa được ảnh đang dùng trong bản nháp chưa ghi lên truyện | assetService.js kiểm tra tham chiếu trong bản nháp v2 đang lưu theo tài khoản. mockServer.js thông báo khi truyện đang dùng ảnh. Kiểm tra xóa trước/sau lưu, xóa ảnh rời và chặn DELETE từ xa chưa hỗ trợ |
| P2 | Đóng nhật ký Admin bằng Escape trên WebKit không trả focus | AdminAuditPage.jsx đặt focus vào nút mở trước khi hiện dialog. Cả Firefox và WebKit đều trả focus về đúng nút |

### Kiểm thử S17

Đã chạy 118 lượt đạt, không còn ca lỗi trong các nhóm dưới đây. Tính mỗi ca một lần trên từng engine. Chưa chạy lại toàn bộ repository. Logs nằm ở D:/SEP490/outputs.

| Nhóm | Đạt | Bằng chứng |
|---|---:|---|
| Node | 70 | s17-test-node.log, gồm tests/editor-recovery.test.mjs |
| Chromium mock editor | 9 | s17-final-mock.log, gồm tests/story-editor-recovery.spec.js |
| Chromium API interception | 19 | s17-api-fixed.log và s17-final-api.log, 13 + 8 trừ 2 ca trùng trong tests/content-integration.spec.js |
| Firefox và WebKit | 20 | s17-roles-fixed.log, mỗi engine 5 ca Parent và 5 ca Admin |

Bản chạy trước sửa ở s17-before.log. Test hai tab cuối cho B khôi phục bản A rồi sửa tiếp, kiểm tra tab A bị khóa và tải bản sao. Node thử cả trường hợp chưa nhận sự kiện storage. Ca đo lưu cũ từng chèn một PUT sau khi editor đã mở, tạo xung đột thực sự với dữ liệu gốc. Đã chuyển PUT đo đối chứng lên trước lúc mở và giữ ca riêng kiểm tra xung đột. Parent bỏ cấu hình ép Chromium trong spec để project chọn đúng browser.

Chạy npx playwright test -c playwright.roles-regression.config.js --project=firefox --project=webkit với PLAYWRIGHT_BROWSERS_PATH trỏ D:/SEP490/outputs/s16-browsers. Cấu hình editor-regression và roles-regression dùng cùng cổng 5260, chạy lần lượt. Chromium API dùng localhost với mạng bị chặn theo fixture. Kiểm tra npm run test:node, npm run lint, npm run check:routes và npm run build -- --outDir ../outputs/s17-production đều đạt. Lint 0 cảnh báo, 165/196 mẫu route, 0 lệch FE.

### Giới hạn và bước tiếp theo

- [Đo hiệu năng](roles/CONTENT_MANAGER_SAVE_PERF.md) trên 20 vòng với độ trễ giả lập 25 ms/request. p95 truy vấn editor khi cache trống 272,7 ms, khi còn hạn 0,1 ms, lưu có xác minh 117,2 ms. Đo tầng dữ liệu, chưa bao gồm render. Toàn màn hình vẫn 45 GET ở 20 trang.
- Web không thể đảm bảo thao tác kiểm tra rồi ghi là nguyên tử. Xem [BE-10](api/BACKEND_ISSUES.md). Tổng danh sách BE là 6 P0, 2 P1 và 2 P2. Chưa thử hai PUT đồng thời trên staging.
- Bản sao của tab xung đột phải tải trước khi đóng. Không tự hợp nhất, không bao gồm tệp media hay mọi form con. Chặn xóa dựa trên bản v2 đã được ghi, chưa bao phủ khoảng chờ ghi, bản sao lịch sử hoặc thiết bị khác.
- Tiếp tục thử nhiều tab khi upload, đo p95 toàn màn hình, bộ nhớ, gallery và hủy tìm kiếm. Nghiệm thu quyền, media, sandbox thanh toán và phiên dài khi có môi trường được phép.

## S16 · Story Editor và Public · 24/12/2026

Đầu phiên có 78 tệp tracked thay đổi. FE vẫn ở 42a2e88 và BE sạch tại d95cf4b trùng origin/main, kiểm tra lại bằng ls-remote. Không thay đổi BE, Mobile, DB hay cấu hình triển khai. Ưu tiên kết quả S16 cho các mục trùng S15.

| Mức | Phát hiện mới | Xử lý và bằng chứng |
|---|---|---|
| P0 | Bản nháp từ vựng chuyển theo trang đang chọn, có nguy cơ gửi sai trang khi hai trang có cùng từ | Test trước sửa cho thấy nút vẫn bật. StoryVocabularyPage giữ pageId gốc, khóa lưu tại trang khác, cho quay lại hoặc hủy có xác nhận. Test xác minh một POST đúng trang |
| P0 | Bản v2 bị hỏng có thể đưa hàng null vào editor, lỗi parse làm mất đường tải bản gốc. Ghi lặp có thể thay backup bằng cùng dữ liệu | editorRecovery kiểm tra cấu trúc, ID và baseline, giữ raw khi lỗi, bỏ qua lần ghi y hệt. Ba test Node gồm cả lỗi quota. Chưa xử lý mọi xung đột đa tab |
| P1 | Tải ảnh nền mock đi vào luồng PUT dành cho bản thật, không tạo được ảnh cục bộ đúng cách | StoryPagesPage dùng kho ảnh mock, kiểm tra ảnh được chọn và URL blob trước, sau lưu và reload |
| P1 | Nút xóa chưa xét đủ trạng thái tải tư liệu và chu kỳ tự lưu | Chặn khi đang xử lý, test khóa xóa khi tải ảnh và âm thanh, vẫn chuyển trang được |
| P2 | Dữ liệu bảng giá tải hai lần khi StrictMode gắn lại trang chủ ở dev | Firefox ghi nhận hai GET subscription-plans. usePublicData dùng React Query, không tự retry. Test 503 rồi bấm tải lại, đúng một GET mỗi lần |

Đã xử lý thêm 11 cảnh báo lint và cảnh báo nhiều blocker từng ghi nhận ở S15. StoryEditorLayout có Suspense riêng cho công cụ con. Test lưu metadata rồi chuyển trang kiểm tra cả dữ liệu lẫn console. Chưa khẳng định mọi route đều hết cảnh báo. StoryForm và StoryPagesPage dùng LocalImagePreview thu hồi URL khi thay tệp hoặc tháo ảnh. AssetPicker, StoryEditorParts, PublishIssues, StoryPageRenderer và hai form editor không còn các effect đặt lại state gây cảnh báo.

### Kết quả S16

130 lượt đạt, 0 lỗi còn lại trong phạm vi dưới đây. Mỗi ca được tính một lần trên mỗi engine, không cộng với tổng lịch sử. Đây là nhiều lượt chạy theo nhóm và chạy lại sau sửa, không phải toàn bộ repository trên một bản duy nhất.

| Nhóm | Đạt | Bằng chứng trong D:/SEP490/outputs |
|---|---:|---|
| Node | 68 | s16-last-test-node.log |
| Chromium API fixture | 33 | s16-verify.log có 32 ca. s16-check.log chạy lại 9 ca và thêm bảng giá |
| Chromium mock editor và Reader | 11 | s16-final-mock.log, gồm recovery v2, draft, tải nền và audio, xóa vai có chuyển động, loading, Reader ba vai trò |
| Chromium Public và Axe | 4 | s16-public.log |
| Firefox và WebKit | 14 | s16-cross.log và s16-xverify.log, mỗi engine 7 ca |

Lần chạy Firefox ban đầu thiếu winldd khi Playwright đang cài. Sau cài, ca giới hạn GET bị ảnh hưởng bởi request từ trang chủ dùng khởi tạo fixture. Đã chuyển bước khởi tạo sang /auth/login và kiểm thử độc lập trang chủ, vẫn yêu cầu chính xác 11 GET không trùng trên 3 trang. Các ca recovery dùng lựa chọn phụ đề, v2, tự phục hồi khi khớp và cho tải bản xung đột theo giao diện hiện tại. Bản v1 cũ không còn là khóa ghi chính.

- Chạy npm run lint, npm run test:node, npm run check:routes và npm run build -- --outDir ../outputs/s16-production. Lint 0 lỗi, 0 cảnh báo. Route 165/196, 0 lệch. Build đạt. git diff --check đạt.
- Test mới hoặc cập nhật ở tests/editor-recovery.test.mjs, content-integration.spec.js, story-editor-background-upload.spec.js, story-editor-drafts.spec.js và story-editor-recovery.spec.js. Chạy npx playwright test -c playwright.editor-regression.config.js với browser do Playwright cài. Firefox và WebKit phiên này nằm trong D:/SEP490/outputs/s16-browsers. Đặt PLAYWRIGHT_BROWSERS_PATH đến đó khi chạy riêng hai project này. Chromium dùng cache mặc định.
- Các ca đa trình duyệt gồm mở ba trang và đổi trang, 20 trang và reload sau lưu, từ vựng khác trang, lưu hai lần rồi undo/redo, phản hồi TTS đến muộn khi đổi trang hoặc sửa phụ đề và thử lại bảng giá. Dùng interception, không tạo audio thật.
- [Đo CPU và số request](roles/CONTENT_MANAGER_SAVE_PERF.md). 20 trang vẫn 45 GET. Đã thêm [BE-09](api/BACKEND_ISSUES.md) mức P2. Tổng danh sách BE hiện 6 P0, 1 P1, 2 P2. Chưa có API gộp đã xác nhận.
- Phiên sau cần staging có phân quyền và dữ liệu riêng, đối soát PayOS sandbox, media thật theo hạn mức được phép, kiểm tra phục hồi đa tab, xóa tài nguyên đang tham chiếu, p95 cache nóng/lạnh và mở rộng kiểm tra trình duyệt ngoài 7 ca. Xem [backlog](BACKLOG.md).

## S8–S15 · Kết luận và phạm vi

Đã sửa Web và kiểm thử bằng Node, Chromium, API interception và mock. Chưa đủ bằng chứng nghiệm thu production. Chưa xác minh tài khoản thật, toàn bộ DTO của 165 mẫu, tất cả màn hình, thiết bị hoặc kịch bản đồng thời. Chỉ đọc source BE và Swagger công khai. Không ghi production, chạy dịch vụ tính phí, gửi email, thay đổi DB, deploy hay commit.

| Phiên | Nội dung đã kiểm tra | Còn mở |
|---|---|---|
| S8 | Tình trạng Git, cấu hình, route, controller, DTO, service và repository cho các rủi ro chính. Swagger Render 153 path, 196 thao tác. 165 mẫu FE đều có đối ứng | Kiểm chứng phân quyền bằng staging, lập ma trận từng field và phiên bản deploy |
| S9 | Public, Auth, menu di động, liên kết, kiểm tra biểu mẫu, logout chậm 200/401/500, refresh đồng thời, lỗi HTTP | Reset qua email thật, phiên dài qua nhiều tab |
| S10 | CM, danh sách và phân quyền, dashboard, gallery, đề xuất, metadata, nhân vật, trang, từ vựng, quiz, nhánh và publish | Media, mapping cũ, race khi xóa, nhiều người cùng sửa |
| S11 | Parent, tạo và sửa bé, hạn mức, duyệt, quiz, Reader, đổi tài khoản, subscription, checkout và PayOS return | Đối soát đơn, giao dịch và entitlement sau webhook |
| S12 | Admin, tài khoản, catalog, quy tắc, báo cáo, lọc nhật ký, dashboard, Reader | Quyền thực tế, toàn vẹn audit và dữ liệu doanh thu |
| S13 | Đếm request, chuỗi JSON, reload, timeout, lỗi ghi và GET xác nhận, kiểm tra phản hồi chậm | Cache nóng/lạnh, thiết bị yếu, p95, rò bộ nhớ |
| S14 | Axe trên Public, bàn phím menu, layout Reader theo vai trò, ảnh form Parent ở sáu kích thước | Đọc màn hình, Firefox, WebKit và phần còn lại của ứng dụng |
| S15 | Chạy lại theo nhóm, lint, build và bàn giao | Chạy CM live khi có môi trường cho phép |

## Lỗi Web theo nguyên nhân

Mỗi dòng tính một nhóm, không tính số test đỏ hoặc số trường bị ảnh hưởng. Đã sửa 4 P0, 6 P1 và 5 P2. Một P3 còn mở. Tách riêng [8 vấn đề BE tại S15](api/BACKEND_ISSUES.md), gồm 6 P0, 1 P1, 1 P2. Các rủi ro BE dựa trên source chưa phải kết luận production.

| ID | Trước và nguyên nhân | Sau và cách kiểm tra |
|---|---|---|
| P0-01 | PayOS return có thể báo thành công chỉ từ query | Hiện chờ xác nhận, Parent xem lại quyền trên trang gói. Test URL PAID với khách và Parent, không tự cấp quyền |
| P0-02 | HTTP có thể nhận 2xx HTML hoặc JSON hỏng như kết quả thành công | Báo INVALID_RESPONSE, giữ lỗi đọc body. Test POST chỉ một lần |
| P0-03 | Xác minh PUT trang chỉ so một phần dữ liệu, có thể bỏ qua mất field không sửa | So cả truyện cha, URL, cờ, câu dẫn và lựa chọn. Năm test làm mất từng trường đều phát hiện, không lặp PUT |
| P0-04 | Gửi lại quy tắc thiếu action có thể đổi quyết định mặc định | CM và Admin giữ enum, đọc lại, loại trường ngoài DTO. Kiểm tra fixture đề xuất và catalog |
| P1-01 | Danh sách quản lý CM lẫn truyện khác chủ | Lọc theo người tạo ở danh sách, giữ chặn ghi. Thống kê hệ thống vẫn theo scope BE |
| P1-02 | Tạo tài khoản bé chấp nhận chuỗi toàn khoảng trắng hoặc ánh xạ năm không hợp lệ | Lỗi tại trường, giữ input, focus và chặn POST. Kiểm tra biên tuổi bằng Node |
| P1-03 | HTTP thiếu thời hạn chung, có thể chờ vô hạn | Giới hạn thời gian và thông báo khi mạng gián đoạn. Ma trận lỗi 400/401/403/404/409/413/422/429/500/502/503, chưa đo mọi timeout thực |
| P1-04 | Bộ lọc báo cáo khó trở về tất cả do lẫn mặc định với trạng thái xóa lọc | Tách giá trị ban đầu và thao tác xóa lọc, sửa điều hướng từ danh sách hạn chế |
| P1-05 | Menu Public trên màn hình hẹp thiếu đích điều hướng | Bổ sung mục tính năng, truyện, giá và kiểm tra bàn phím |
| P1-06 | Reader catalog thật khi profile mock hiện hai trẻ mẫu trong menu đề xuất ở dev | Chỉ cho preview với catalog demo. Kiểm tra không có checkbox hoặc request lấy profile ở chế độ catalog riêng |
| P2-01 | Nút menu mobile có thể che ô nhập khi focus báo lỗi | Điều chỉnh vị trí và kiểm tra giao nhau, tràn ngang ở 390×844, 768×1024, 1024×768, 1366×768, 1536×864, 1920×1080 |
| P2-02 | Mã PROPLAN tạo class proplan, CSS dùng pro | Chuẩn hóa khóa hiển thị, giữ nguyên mã và UUID, kiểm thử màu nhãn hiện dùng và khóa hạ gói |
| P2-03 | Khó đối chiếu biểu đồ và phân biệt thiếu dữ liệu với 0 | Bảng theo thời gian có nhãn, tính tổng lũy kế một lượt. Kiểm tra lỗi từng nhóm dashboard |
| P2-04 | Parse lặp composition giống hệt, lưu lịch sử đo không giới hạn | So chuỗi trước, giữ kiểm tra cấu trúc, giới hạn 100 mẫu. Xem phép đo bên dưới |
| P2-05 | Hai Vite dev server dùng chung cache, từng xuất hiện EPERM và lỗi React context | Tách cache theo cổng kiểm thử. Chạy lại hai cấu hình Parent |
| P3-01 | Module editor lớn, nhiều effect đồng bộ state | Còn mở. Tách từng phần khi có kiểm thử điều hướng và khôi phục draft |

Điều chỉnh thêm cách hiển thị lỗi gallery và phê duyệt, tên truy cập cho tài nguyên, focus khi đóng hộp thoại, ảnh lỗi khi đổi URL và lọc audit theo ngày Việt Nam. Kết quả lọc client phụ thuộc dữ liệu đã tải. Cảnh báo React Router về nhiều blocker vẫn xuất hiện ở nhóm draft. Chưa xác định được mất dữ liệu từ cảnh báo này.

## Độ phủ dữ liệu và hiệu năng

- Kiểm tra trước ghi, PUT, GET và mở lại với fixture có trạng thái. Có ca lưu khi đang sửa tiếp, cập nhật muộn, lỗi ghi không rõ kết quả, stale composition, sai truyện, GET lỗi, upload 403, chuyển khỏi preview TTS, audio không hợp lệ, chặn publish khi đang upload, nhánh lỗi, sắp xếp và quiz. Không thực hiện TTS thật.
- Node dựng 1/5/10/20 trang, mỗi trang 8 slot extensions, ảnh, clip và phụ đề, tối đa hai kết thúc. Chromium dùng fixture riêng, kiểm tra đổi phụ đề, URL, nhánh, extension chưa biết, các trang khác và reload. Chưa chạy mọi tổ hợp stress với mọi field. Cần bổ sung xóa khi upload, undo/redo sau lưu, refresh khi chưa lưu, TTS và sửa phụ đề đồng thời, xóa nhân vật kèm animation, xóa asset đang dùng và kiểm tra mapping xuyên thiết bị.
- Ca 3 trang giữ 11 GET khi mở, 0 khi chuyển và 3 request khi lưu. Ca 20 trang còn 45 GET khi mở. So JSON giống nhau ở 20 trang giảm từ 47,791 xuống 0,145 ms cho 5 lượt trong microbenchmark. Xem [điều kiện đo và toàn bộ số liệu](roles/CONTENT_MANAGER_SAVE_PERF.md).
- [Contract](api/CONTRACTS.md) ghi rõ phần ngoài 165 mẫu. Cấu hình production khai báo Auth và CM real, cờ tổng Parent và Admin còn mock với nhiều ngoại lệ real theo module như profile, catalog, quiz, payment, approvals, subscription, report và quản trị catalog. Không suy ra route thực tế chỉ từ cờ tổng. Public demo, dữ liệu preview, local draft và export chưa hỗ trợ không dùng làm bằng chứng ghi server. Chưa kiểm kê xong mọi nhánh fallback.

## Kiểm thử và cách chạy lại

Baseline Chromium API 106 đạt, 23 lỗi và 1 bỏ qua. Sáu ca S8 thêm để tái hiện lỗi đều đỏ trước sửa. Không đồng nhất số test hỏng với số lỗi sản phẩm. Các suite sau sửa có thêm ca mới.

| Nhóm | Đạt | Lỗi | Bỏ qua | Log tại D:/SEP490/outputs |
|---|---:|---:|---:|---|
| npm run test:node | 65 | 0 | 0 | verified-test-node.log |
| Playwright Chromium với apiSpecs, gồm 4 ca S13 | 142 | 0 | 1 | s15-final-api.log |
| Public, layout Reader, draft và upload ở mock | 10 | 0 | 0 | verified-mock.log |
| parent-live với API fixture | 23 | 0 | 0 | parent-all.log |
| parent-catalog-only với API fixture | 3 | 0 | 0 | cat-all.log |
| Tổng số lượt theo cấu hình | 243 | 0 | 1 | Không cộng ca chạy lại |

Ca live CM có điều kiện bỏ qua từ trước vì thiếu tài khoản. Không bỏ qua ca đang lỗi. Cấu hình Parent chạy các ca phù hợp từng project. Tám ca API liên quan Reader, gói và thanh toán đã chạy lại sau chỉnh sửa cuối, đều đạt (post-parent.log). Không chạy lại toàn bộ repository sau từng thay đổi.

- Chạy npm run check:routes -- --inventory, npm run lint, npm run test:node và npm run build -- --outDir ../outputs/s15-build-verified. Route 0 lệch, lint exit 0 với 11 cảnh báo react/set-state-in-effect trong editor, build đạt. Entry 461,09 kB (gzip 139,27), StoryPagesPage 136,58 kB (gzip 40,59). Build tách khỏi dist có sẵn.
- Dùng bản sao Web với Vite loopback, Chromium và Playwright. Cấu hình chạy ở web-audit-regression-2412/audit.config.js, web-audit-2412/verify-parent.config.js và web-audit-mock-2412/local.config.js trong outputs. Chạy npx playwright test -c tên-config từ bản sao tương ứng, chỉ chọn spec nêu trên với local.config.js. Không dùng tài khoản thật. Xem ảnh parent-review.png và thư mục s15-final-api. Đối chiếu baseline web-audit-before-2412/api.log và before.log. Bản sao backlog gốc ở BACKLOG-before-s15.md.
- Test cũ đã được đối chiếu với router, component và controller. Đường checkout trực tiếp quay về gói. Reports và exports chưa hỗ trợ phải giải thích, không tạo tệp demo. Reader chi tiết tách khỏi preview và có thanh Tiến độ truyện. Refresh yêu cầu Bearer theo Authorize. Màn hình hoạt động dùng dấu gạch khi API lỗi. Bộ kiểm tra giữ yêu cầu về số lần ghi, giá trị đọc lại, chặn sai quyền, lỗi và không trộn dữ liệu mẫu. Không lấy kết quả này làm bằng chứng server thực thi đúng quyền.

## Tệp đã chỉnh

- src/lib/ — api/errors.js, api/httpClient.js
- src/features/admin/ — admin-overview.css, admin.css, pages/AdminAuditPage.jsx, pages/AdminContentReportsPage.jsx, pages/AdminModerationCatalogPage.jsx, pages/AdminOverviewPage.jsx, pages/AdminRestrictionsPage.jsx, services/adminModerationCatalogService.js
- src/features/content/ — components/StoryAnimationEditor.jsx, components/StoryPageRenderer.jsx, hooks/contentCatalogQueries.js, pages/AssetsPage.jsx, pages/ContentStatisticsPage.jsx, pages/ContentStoriesPage.jsx, pages/StoryPagesPage.jsx, services/assetService.js, services/contentService.js
- src/features/moderation/ — pages/ContentModerationPage.jsx, services/moderationRuleService.js
- src/features/parent/ — parent.css, components/ParentApprovalsLive.jsx, pages/NewChildPage.jsx, pages/ParentPaymentReturnPage.jsx, pages/ParentPlanPage.jsx, services/childAgeGroup.js, pages/ParentStoryReaderPage.jsx
- src/features/public/ — layouts/PublicLayout.jsx, services/publicService.js
- scripts/ — check-backend-routes.mjs
- tests/ — admin-api-ux.spec.js, child-age-group.test.mjs, content-integration.spec.js, content-moderation.spec.js, content-statistics.spec.js, parent-audit.spec.js, parent-experience-v2.spec.js, parent-integration.spec.js, parent-live-profiles.spec.js, parent-product-flows.spec.js, story-graph.test.mjs, user-facing-errors.spec.js, support/editor-save-harness.jsx
- Cấu hình — package.json, vite.config.js, playwright.api.config.js, playwright.parent-integration.config.js.
- Tài liệu — báo cáo này, [tổng quan](PROJECT_SUMMARY.md), [backlog](BACKLOG.md), [API](api/CONTRACTS.md), [báo cáo BE](api/BACKEND_ISSUES.md), [Admin](roles/ADMIN.md), [CM](roles/CONTENT_MANAGER.md), [Parent](roles/PARENT.md) và [đo lưu trang](roles/CONTENT_MANAGER_SAVE_PERF.md).

## Phiên tiếp theo

1. Chốt staging, SHA, tài khoản đúng vai trò và dữ liệu thử cô lập. Ưu tiên BE-02, BE-04 và BE-06, rồi chạy lại CM live.
2. Kiểm tra thanh toán trong sandbox sau khi chốt BE-07. Xác nhận hạn mức media BE-08 trước khi kiểm thử tệp lớn.
3. Chạy phần stress còn thiếu, kiểm tra khôi phục draft và cảnh báo nhiều blocker. Đo lại với mạng chậm và cache nóng/lạnh.
4. Hoàn tất ma trận DTO, cờ mock, trình duyệt và accessibility theo [backlog](BACKLOG.md).
