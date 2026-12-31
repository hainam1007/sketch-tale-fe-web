# Đối chiếu Reader Mobile với Web và Backend

Ngày 25/12/2026. Mobile main `69517c0` cùng các sửa đổi cục bộ, Backend main `d95cf4b`. Đối chiếu source và fixture, chưa nghiệm thu trên thiết bị với dữ liệu thật.

## Đã sửa ở Mobile

- Reader lọc Active cho truyện, trang và quiz. Chỉ nhận trang thuộc đúng truyện. Không gọi lại all-pages, all-roles hoặc all-quizzes khi API dành cho trẻ rỗng hoặc lỗi.
- Dùng `isStartPage`, `isEndingPage` và `outgoingChoices` từ GET `/api/storypage-template/page/{id}`. Chỉ đọc chi tiết khi cần đi tiếp. Điều kiện bay/bơi xét trên một vai chính. Truyện cũ chỉ đọc tuần tự nếu thiếu hoàn toàn metadata điều hướng.
- Tải quiz theo truyện một lần. Lúc kết thúc lọc theo `storyPageTemplateId` trên đường đã chọn. Quay lại và đổi lựa chọn loại câu hỏi ở nhánh đã bỏ.
- Giữ đúng URL lời kể của CM, kể cả tên truyện có Sharing hoặc Picnic. Không dùng giọng kể mẫu khi thiếu file hoặc phát lỗi.

## Việc còn mở

| Ưu tiên | Phần cần kiểm tra | Tiêu chí nghiệm thu |
|---|---|---|
| P0 | Backend lọc dữ liệu phát hành, xem [BE-02](BACKEND_ISSUES.md#be-02--p0--data_integrity--dữ-liệu-chưa-phát-hành-trong-reader) | Không trả trang, nhánh hay quiz Draft cho trẻ, kể cả khi gọi trực tiếp. |
| P1 | Tiếp tục phiên và làm lại quiz từ bộ sưu tập | Xác nhận cách lưu đường đi theo readingLogId. Một số trang hiện tại không đủ để khôi phục lịch sử lựa chọn khi nhiều nhánh hội tụ. Phiên phân nhánh mới bắt đầu tại trang mở đầu. |
| P1 | Điều kiện và vòng lặp | Mobile kiểm tra từng cạnh khi mở trang. Web có kiểm tra đường đến kết thúc trên toàn đồ thị. Thử vòng lặp thiếu lối ra với vai không biết bay, cho phép quay lại. |
| P1 | Media lựa chọn | Kiểm tra nhu cầu phát choicePromptAudioUrl, choiceAudioUrl và hiển thị choiceIconUrl. Hộp chọn hiện dùng chữ. |
| P2 | Hoạt ảnh | Đã đối chiếu 20 tên preset trong storyAnimation.js và story_animation.dart. So sánh trên thiết bị ở đầu, giữa và cuối clip, gồm ảnh phụ, tọa độ và thời gian lời kể. |

## Kiểm thử

Chạy `flutter test test/reading_path_test.dart` trong repo Mobile với Dart tương thích pubspec. Dùng truyện staging có trang mở đầu khác trang số 1, hai lựa chọn dẫn đến hai quiz riêng và một kết thúc chung. Thử quay lại đổi nhánh ở chế độ thường và toàn màn hình. Kiểm tra đường đọc, quiz cuối truyện và trang im lặng. Chỉ dùng tài khoản thử nghiệm vì ứng dụng ghi tiến độ khi đọc.
