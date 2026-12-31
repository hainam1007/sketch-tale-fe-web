# Đồng bộ Web với Backend dee9623

**S179** · Đã kiểm tra câu hỏi đến muộn với HTTP giả lập, âm thanh và điều hướng bàn phím. Không đổi API.

**S178** · Đã mô phỏng phản hồi thành công và lỗi đến sau khi chuyển trang, rời trình đọc khi đang tải và thử lại nhiều lần. Không đổi API.

**S177** · Đã mô phỏng lỗi 503, dữ liệu sai trang và thử lại khi mất mạng. Trình đọc ẩn nội dung lỗi đến khi có dữ liệu hợp lệ, không đổi API.

**S176** · Tiến độ ôn tập dựa vào ID và nội dung câu hỏi trong lượt xem trang hiện tại. Đã kiểm tra thêm, gỡ, sửa và đảo câu khi tải lại danh sách. Không đổi API hoặc ghi điểm.

**S175** · Đã kiểm tra tải riêng từ vựng và bài tập sau khi kết nối lại, cùng trường hợp kiểm tra lại toàn bộ truyện. Không đổi API, không ghi điểm.

**S174** · Đã kiểm tra chuyển trang, chọn nhánh, đọc lại và thoát chế độ mở rộng bằng bàn phím với HTTP giả lập. Không đổi API.

**S173** · Mô phỏng giới hạn ghi lịch sử, kiểm tra 10.000 vòng lặp nạp sẵn, chuyển sang tuyến tính và điều khiển lời kể sau F5. Không đổi API.

**S172** · Vị trí đọc và chuỗi lựa chọn lưu trong lịch sử trình duyệt. Đã kiểm tra đổi tài khoản và khôi phục phiên Chromium với dữ liệu thử nghiệm. Không đổi API.

**S171** · Đã mô phỏng sắp xếp lại trang, xóa trang, đổi đích của lựa chọn, thay đổi điều kiện kỹ năng và thay nguồn lời kể khi kết nối lại. Không đổi API.

**S170** · Đã mô phỏng 403 trong lúc kiểm tra lại quyền, phục hồi kết nối và cấp lại quyền cho truyện mẫu. Không đổi API. Chưa xác minh staging.

**S169** · Mô phỏng API chi tiết trả 404, 410, trạng thái ngừng phát hành hoặc lỗi 503. Lỗi 404 ở API trang không được suy diễn thành truyện đã gỡ. Chưa xác minh staging. Không đổi API.

**S168** · Web dùng ID đã đối chiếu từ API chi tiết để lấy vai và trang. Kiểm tra phản hồi đến muộn sau khi đổi tài khoản bằng HTTP giả lập. Không đổi API.

**S167** · Web kiểm tra tài khoản và mã đăng nhập cục bộ trước khi khôi phục lịch sử thư viện và trình đọc phụ huynh. Đã thử hai tab trên Chromium với API mô phỏng. Không đổi hợp đồng API.

**S166** · Web lưu vị trí theo mục lịch sử của thư viện thay cho cache truy vấn. Khi mất mạng, Web chờ kết nối để kiểm tra lại danh sách. Đã thử gỡ truyện bằng API mô phỏng, chưa nghiệm thu staging. Không đổi API.

**S165** · Web gọi lại GET /story-template/stories khi trở về từ trình đọc có lưu vị trí. Tránh gửi yêu cầu đã bị hủy trong lần gắn lại của StrictMode. Không đổi API. Đã mô phỏng gỡ truyện và đổi thứ tự tại máy.

**S164** · Đã kiểm tra thao tác bằng bàn phím và hiển thị lại chủ đề khi tải lại hoặc trở về từ trình đọc. Chỉ thay đổi Web, giữ nguyên API.

**S163** · Kiểm tra Back, Forward và tải lại thư viện khi có đủ từ khóa, chủ đề, cách sắp xếp và kiểu hiển thị. Đã sửa tiêu điểm và tràn ngang trên Web. Không thay đổi API.

**S162** · Thư viện dùng educationThemeId của truyện để lưu categoryId trên URL Web. Liên kết category cũ và chế độ mock tiếp tục lọc theo tên. Khi ID không còn trong các chủ đề có truyện, Web cho bỏ lọc riêng. Không thay đổi API.

**S161** · Thư viện, chi tiết và trình đọc phụ huynh dùng truy vấn chủ đề riêng theo tài khoản. Khi thử lại chủ đề, Web không tải lại danh sách truyện. Dữ liệu chi tiết còn mới được dùng lại khi chuyển trực tiếp sang trình đọc. Khi quay lại, Web kiểm tra lại dữ liệu. Không thay đổi API.

**S160** · Các trang nhận trước danh sách vai được đối chiếu cùng nhau khi có dữ liệu vai. Chỉ tải tiếp sau khi kiểm tra thành công. Không thay đổi API hoặc giới hạn 4 yêu cầu vị trí đồng thời.

**S159** · Trình đọc kiểm tra dữ liệu vị trí khi từng trang trả về, đối chiếu vai khi có danh sách vai và ghép kết quả theo thứ tự trang. Phản hồi HTTP 200 có dữ liệu sai cũng kích hoạt hủy các yêu cầu còn chờ. Không thay đổi API.

**S158** · Kiểm tra trạng thái vị trí theo CommonStatus. Khi cả storyPageTemplateId và storyPageId có giá trị, chúng phải khớp trang đang đọc. Nếu có giá trị flipHorizontal, Web yêu cầu kiểu boolean. Không thay đổi API.

**S157** · parentCatalogService kiểm tra ID trang đang hoạt động và giữ đúng vị trí của từng trang khi các phản hồi đến không theo thứ tự. Trình đọc tải lại dữ liệu mới khi mở lại. Lượt tải thành công vẫn gọi API vị trí một lần cho mỗi trang.

**S156** · Mô hình đọc đối chiếu mã vai đang hoạt động không phân biệt hoa thường. Web từ chối mã trống hoặc trùng trước khi gắn vị trí vào vai. Khi mở lại trình đọc của phụ huynh, Web tải lại truyện và chờ dữ liệu mới trước khi hiển thị nhánh. Chưa phát hiện lỗi API mới.

**S155** · readerGraph chỉ chấp nhận boolean true cho kỹ năng bắt buộc ở chế độ đọc. Không ép kiểu chuỗi hay số. Kiểm tra cả lối thoát khỏi vòng lặp. Các giá trị sai kiểu được giả lập cục bộ, chưa ghi nhận lỗi hợp đồng mới từ BE.

**S154** · ReaderNavigation dùng ReaderActivityAudio cho choicePromptAudioUrl và choiceAudioUrl. Mỗi lần điều hướng có số thứ tự riêng để đặt lại bộ phát khi đọc lại cùng trang. Không thay đổi API.

**S153** · ReaderActivityAudio dùng chung cho từ vựng và câu hỏi. Chỉ tải khi yêu cầu phát, giữ nguyên URL khi thử lại và gỡ nguồn khi đổi mục. Không thay đổi API.

**S152** · Khi mở câu hỏi, ReaderQuizActivities gửi sự kiện reader-quiz-open trong phạm vi trình đọc hiện tại. ParentReaderStage tạm dừng lời kể và âm thanh trong trang. Mỗi câu hỏi dùng ID riêng để khởi tạo lại bộ phát. Không thay đổi API.

**S150–S151** · Thay đổi cách xử lý lỗi ở S149. Web chỉ giải phóng bộ phát bị lỗi. Khi tua lúc đang tải, áp dụng vị trí mới nhất khi nhận metadata. Kiểm thử cục bộ phân biệt phản hồi HTTP 206 hỗ trợ tua và trường hợp trình duyệt không tua được khi nhận nguyên tệp. Cần xác minh hành vi với CDN thật.

**S149** · Khi extensions.muteNarration là true, trình đọc bỏ qua track trỏ tới page-audio của trang sau khi chuẩn hóa ID. Không sửa compositionJson. Nếu tải tệp lỗi, Web giải phóng các bộ phát trên trang và chờ người dùng thử lại hoặc tiếp tục đọc im lặng.

**S148** · Đọc trường assets và audioTracks trong compositionData để kiểm tra liên kết trước khi sao chép. Chỉ xét ID lưu trong bố cục. Track lời kể do Web tạo lúc đọc không làm khóa sao chép. Khi hiển thị, gắn lại lời kể theo ID trang và ưu tiên URL hiện tại. Dữ liệu bố cục gốc được giữ nguyên khi chỉ sửa lời kể.

**S147** · parentReaderModel.js dùng ID thực của vị trí và ảnh để hiển thị chuyển động. Bản JSON bố cục gốc được giữ khi chỉ sửa lời kể. Không chấp nhận các khóa cấu hình trùng nhau khi bỏ qua hoa thường. familyEditor.js đối chiếu khóa quizExtensions với câu hỏi cùng trang và kiểm tra cả sequence cũ khi chưa có animationClips.

**S146** · Dùng ID gốc của trang và vai để đối chiếu các liên kết khác cách viết hoa. Giữ cách viết ID của từng mục khi tạo đường dẫn PUT. Đọc lại sau khi ghi và khôi phục lựa chọn theo ID không phân biệt hoa thường. Chặn trùng ID cùng loại trên nhiều trang. Kiểm tra cả nhánh nằm trong trang và nhánh tải qua API riêng.

**S145** · Khi xét điều kiện xóa, so sánh ID liên kết trong truyện không phân biệt hoa thường. Với vị trí và câu hỏi, đọc slotExtensions, quizExtensions và đích của animationClips từ bố cục đã phân tích. Nếu không kiểm tra được bố cục, chặn xóa. Vẫn đọc toàn bộ bản nháp trước DELETE để phát hiện thay đổi sau khi hiện hộp thoại.

**S144** · Sau DELETE, đối chiếu ID với tất cả mục cùng loại trong truyện, kể cả khi chuyển trang hoặc khác chữ hoa, chữ thường. Khi xác minh PUT đổi thứ tự, kiểm tra số lượng, danh sách ID và pageNumber từ 1 đến số trang. Chỉ áp dụng điều kiện đánh số liên tiếp khi đối soát thao tác sắp xếp.

**S143** · Khi tạo vai, đối chiếu storyCustomId với truyện hiện tại. Vị trí và từ vựng dùng storyPageCustomId. Web kiểm tra cả mã vai của vị trí nếu phản hồi có trường này. Khi đọc lại, chỉ posX, posY và scale được so sánh theo độ chính xác float 32 bit. Không làm tròn dữ liệu trước khi gửi.

**S142** · Khi tạo trang, nhánh hoặc câu hỏi, Web kiểm tra các trường nội dung có mặt trong phản hồi POST và mã truyện hoặc trang liên quan. Nếu mâu thuẫn, Web không dùng ID đó để xác nhận và lưu dấu responseMismatch trong bản tạm. Khi phản hồi chỉ có ID, vẫn phải kiểm tra đúng mục và nội dung bằng GET. Đã thử các phản hồi này bằng Playwright.

**S141** · Khi nhận ID từ POST, Web so sánh với các ID cùng loại trong bản nháp trước khi gửi, bỏ khoảng trắng ở hai đầu và so sánh không phân biệt hoa thường. Nếu mã đã có, giữ dấu reusedId để tránh xác nhận nhầm sau khi tải lại. Không gửi dấu này lên BE. Khi kiểm tra mục mới thuộc trang, Web vẫn đối chiếu đúng trang.

**S140** · Khi không ghi được ID trả về vào sessionStorage, Web giữ ID trong bộ nhớ của ứng dụng theo tài khoản, truyện và lần tạo. Chỉ dùng ID này khi bản tạm còn đúng mã lần tạo. Sau khi kiểm tra thành công hoặc lưu tạm lại, Web xóa giá trị dự phòng. Không thể khôi phục từ bộ nhớ này sau khi tải lại trang. Với POST thiếu ID, Web giữ trạng thái chờ và không đoán theo nội dung.

**S139** · Mỗi lần tạo mới trong FamilyEditorPage.jsx có mã attempt lưu cục bộ, không đưa vào body API. Nếu trình sửa mở lại trước khi POST trả ID, Kiểm tra lại chỉ dùng ID trong sessionStorage khi mã khớp và dữ liệu đọc lại xác nhận nội dung. Khi lưu tạm thất bại, giữ trạng thái trong bộ nhớ để người dùng thử lưu tạm lại. Đã kiểm tra trường hợp hết chỗ sau POST khi trình sửa vẫn mở.

**S138** · Kiểm tra trình sửa còn mở khi nhận khóa và ngay trước khi ghi. Khi rời trang, lệnh chưa gửi sẽ dừng. Với lệnh đã gửi, không cho phản hồi cũ xóa hay ghi đè bản tạm mới. Chỉ bổ sung ID tạo mới nếu bản ghi chờ trong sessionStorage còn khớp với bản ghi trước khi gửi.

**S137** · Trình sửa giữ khóa chia sẻ family-unsaved theo tài khoản và truyện trong lúc có bản sửa hoặc chờ xác nhận. Ngay trước khi xuất bản, gỡ hoặc xóa, Web cần lấy được khóa độc quyền tương ứng. Khóa mất khi rời trình sửa. Nếu thiếu Web Locks, chỉ kiểm tra bản tạm trong tab hiện tại. BE-24 vẫn mở.

**S136** · Các trường audioFile và picFile của quiz, audioViFile và audioEnFile của từ vựng được gửi trong cùng một PUT cho mỗi mục. Trường hợp một tệp chưa đổi URL, Kiểm tra lại chỉ gửi GET. Không tự phát lại thao tác ghi. Xem [S136](../FRONTEND_AUDIT.md).

**S135** · Lưu khóa trường tệp trong fileFields của bản tạm theo tab. Không ghi tên hay nội dung tệp cục bộ. Khi tải lại, khóa lưu cho đến khi người dùng chọn lại hoặc bỏ từng thay đổi tệp. Nhánh pending chỉ đọc dữ liệu để đối soát. Khi có xung đột, cần giữ lại phần văn bản trước khi bỏ bản tạm. Xem [kiểm thử và phép đo](../FRONTEND_AUDIT.md).

**S134 · 8bfa99d** · Khi tải toàn bộ bản nháp nhiều trang, Web gọi GET /story-custom/{storyCustomId}/quizzes sau các bước đọc theo trang có kiểm tra credit. Chỉ chấp nhận câu hỏi Active có ID duy nhất và storyPageCustomId trong bản nháp. Đối soát một trang vẫn dùng GET /story-pages-custom/{pageId}/quizzes. Xem [phép đo](../FRONTEND_AUDIT.md).

**S133 · 8bfa99d** · GET /story-pages-custom/{pageId}/choices bổ sung lựa chọn khi danh sách trang trả rỗng hoặc thiếu nhánh trên trang có isEndingPage=false. Web kiểm tra sourcePageId và targetPageId trong truyện. Tối đa 4 GET lựa chọn cùng lúc. Xem [kết quả](../FRONTEND_AUDIT.md). Sau khi xác nhận Draft, Web kiểm tra số trang, nội dung và đích nhánh trong bản sao. Chưa xác nhận toàn bộ dữ liệu con.

**S132** · Kiểm tra lại dữ liệu trang và nhánh ngay trước khi sao chép. Xem [S132](../FRONTEND_AUDIT.md) và [BE-27](../api/BACKEND_ISSUES.md) về mã phản hồi khi tạo bản riêng.

## 30/12/2026 · Củng cố Web sau đồng bộ

- **Sao chép và lưu**. Khi ngoại tuyến, Web không xếp hàng lệnh sao chép. Có thể sửa chữ trong tab và bấm lưu khi có mạng. Web kiểm tra lại kết nối ngay trước khi ghi. Nếu không lưu được thông tin đối soát vào sessionStorage, Web dừng trước khi gửi.
- **Tải lại khi đang lưu**. Sau POST tạo mục mới, Web lưu ID trả về trước GET xác nhận. Nếu tải lại cùng tab, chọn **Kiểm tra lại**. Không gửi POST lần hai. Nếu mất phản hồi trước khi nhận ID, kiểm tra danh sách trên máy chủ. File chưa lưu cần chọn lại sau khi tải lại.
- **Hiệu năng**. Dừng lấy thêm slot, quiz, từ vựng sau khi một yêu cầu lỗi. Tối đa bốn yêu cầu hoạt động đồng thời trong nhóm này. Các yêu cầu đã gửi có thể hoàn tất. Không dựng lại bản xem trước nếu trang, slot và dữ liệu truyện không đổi. Rà soát xuất bản dùng chung kết quả kiểm tra mạch truyện và tra số trang theo ID.
- **Kiểm tra đầu vào**. Quiz Parent và CM yêu cầu ít nhất hai đáp án có chữ và một chỉ số đúng hợp lệ. Web so sánh trùng sau chuẩn hóa Unicode, khoảng trắng và hoa thường, vẫn phân biệt dấu. Giới hạn trên form Parent theo quy tắc Web là 5 MiB cho ảnh và 25 MiB cho audio. Giới hạn máy chủ chờ BE-08.
- **Còn mở**. Xem [BE-21, BE-22, BE-24](../api/BACKEND_ISSUES.md). Chưa mở lần phát hành có phí. Khóa cùng trình duyệt không đảm bảo chống ghi đè giữa thiết bị.

### Kiểm tra lại cục bộ

Chạy từ thư mục FE. Các ca được chọn sử dụng dữ liệu giả lập. Ca tải lại giữa POST và GET đã xác nhận ID, cảnh báo thiếu audio và đúng một lần ghi. Hai ca ngoại tuyến kiểm tra không tự gửi sau khi có mạng, và không ghi nếu mất mạng sau GET hoặc không thể lưu thông tin đối soát.

```sh
npm run test:api -- parent-live-profiles -g "Family S[12345] " --workers=2 --timeout=85000
npm run test:node
npm run lint
npm run build
npm run check:routes
```

Các mục sau ghi lại các phiên ban đầu ở dee9623.

28/12/2026 · So sánh bd129b8 → dee9623 với Web hiện tại, gồm thay đổi cục bộ. Chỉ rà source, chưa xác nhận triển khai. [Điểm cần BE xử lý](../api/BACKEND_ISSUES.md) · [Quy ước bố cục](../api/COMPOSITION_V1.md) · [Luồng Parent](../roles/PARENT.md).

**Ưu tiên** bảo toàn dữ liệu đang hiển thị cho Parent trước, sau đó mới thêm tính năng tạo truyện riêng. Sau S5, check:routes thấy 200 thao tác Web đều có route tương ứng. BE tăng từ 199 lên 241 thao tác. 39 thao tác cho truyện tùy chỉnh, 3 cho quiz, từ vựng theo hành trình và tạo nhiều nhân vật. Không cần nối cả 42 vào Web. Chỉ thêm allowlist tại src/lib/api/backendRoutes.js khi có nơi sử dụng.

## Phiên 1 · P0 · Tủ truyện và tiến độ hiện có

- [x] Trong src/features/parent/services/childStoryLibraryService.js chuẩn hóa nguồn từ GeneratedStoryDto. StorySourceType Template = 1, Custom = 2. Giữ riêng storyTemplateId và storyCustomId, dùng generatedStoryId để nối log. Dữ liệu cũ thiếu sourceType chỉ suy ra khi có đúng một ID hợp lệ. Thiếu hoặc mâu thuẫn thì vô hiệu thao tác của dòng đó, giữ các dòng hợp lệ và kiểm tra childId.
- [x] ReadingLogService gán ResolveStoryId vào storyTemplateId kể cả truyện custom. Chỉ đối chiếu ID này sau khi biết nguồn. Tra tiêu đề, bìa theo đúng nguồn. ChildStoryLibraryLive.jsx chỉ mở /parent/library/:storyId/read với template hợp lệ. Hiện nhãn “Truyện gia đình” cho custom, chưa mở nhầm Reader mẫu. Tách cache theo user, child, nguồn và ID. Không GET chi tiết từng thẻ.
- [x] Kiểm tra parentQuizResultService.js, childLearningService.js, LiveChildProgressPage.jsx và useProgressReset.js. ChildQuizAnswerService có thể đặt ID quiz custom vào storyQuizTemplateId khi trả kết quả. ChildVocabularyProgressService cũng dùng vocabularyTemplateId và storyPageTemplateId cho ID custom. Không đoán nguồn từ tên trường, không tra template khi chưa rõ, không cộng lại điểm từ toàn bộ quiz. Giữ ID bản ghi tiến độ riêng cho reset. Kiểm tra phản hồi trống, quiz đã xóa, lỗi từng phần.
- [x] Kiểm thử parentApprovalService.js và ParentCharactersLive.jsx với JWT Parent, 401/403, danh sách trống, nhiều nhân vật cùng tranh. CharacterController đã bổ sung xác thực và CharacterApprovalService kiểm tra liên hệ với bé. Giữ bước phụ huynh duyệt. Không tự động approve hoặc accept.

**Kết quả S1 trên Web** · Tủ truyện đối chiếu log theo generatedStoryId và ID nguồn. Chỉ truyện mẫu có trong danh mục mới mở Reader mẫu. Truyện gia đình chưa có log phù hợp hiển thị nhãn chung đến S2. Dùng chung danh sách mẫu theo tài khoản, tách danh sách và lịch sử theo tài khoản và bé. Không cache chi tiết truyện tùy chỉnh ở S1.

Lịch sử giữ điểm BE khi thiếu nội dung câu hỏi và danh sách đáp án rỗng. Bộ lọc truyện và trang chỉ đếm từ đã có tiến độ trong bản tổng hợp, xem BE-23. ID tiến độ rỗng không cho đặt lại. Giữ nguyên bước Parent duyệt nhân vật.

**Đạt khi** trộn mẫu và tùy chỉnh trong cùng hồ sơ vẫn xem đúng từng truyện, quiz và tiến độ. Đổi bé hoặc đăng xuất không lộ dữ liệu cũ. Mở trang chỉ đọc không phát sinh thao tác ghi.

## Phiên 2 · P1 · Danh sách truyện gia đình

- [x] Thêm service riêng cho Parent và query keys. Tại ParentLibraryPage.jsx thêm tab “Truyện gia đình”, lọc nháp/đã xuất bản, tìm tên, bìa, số trang, nhóm tuổi, trạng thái tải, rỗng và thử lại. Dùng my-stories cho kho của phụ huynh. Dùng danh sách theo bé tại Tủ truyện để bổ sung metadata cho phiên 1. Không dùng API quản trị nội dung.
- [x] Tách danh sách truyện đã phát hành cho gia đình khỏi bản mà bé đã bắt đầu đọc. Source lấy mọi truyện Active của phụ huynh, không thấy chọn riêng từng bé khi publish. Không hiển thị thao tác gán riêng. Lỗi 403/404 ở kho gia đình không làm mất kho mẫu.

**Kết quả S2** · Khi parentCatalog chạy real, /parent/library?shelf=family đọc GET /story-custom/my-stories. Bộ lọc tên bỏ dấu, trạng thái lọc cục bộ. Tủ truyện theo bé đọc thêm GET /story-custom/child-profiles/{childProfileId}/stories, chỉ hiện Active. Dữ liệu dùng createBy của tài khoản Parent, coverImageUrl, totalPageNumbers và ageGroup. Truyện đã bắt đầu chỉ ghép metadata qua storyCustomId khi xác định đúng nguồn. Hai danh sách có cache riêng theo tài khoản và hồ sơ. Chưa mở Reader tùy chỉnh hoặc thao tác ghi.

## Phiên 3 · P1 · Đọc thử và sao chép

- [x] Tạo route riêng /parent/custom-stories/:storyId/preview trong src/app/App.jsx. Adapter custom nối page, role, slot, lựa chọn, quiz và từ vựng theo ID custom. Tái sử dụng renderer hiện có, không gọi generate, choose, restart, submit, listen hoặc ghi log của trẻ. Ưu tiên trang đang xem, giới hạn yêu cầu song song, hủy khi rời trang.
- [x] Thêm “Tạo bản riêng” trên truyện mẫu Active. Kiểm tra credit theo phản hồi BE kể cả khi clone. Khóa nút khi gửi, POST một lần, dùng ID từ 201 để GET xác nhận Draft. Nếu mất phản hồi, đọc lại danh sách, không tự tạo lại. Không sửa template.
- [ ] Trước khi mở clone rộng rãi, kiểm tra BE-21 với truyện có animation, vị trí, âm thanh, quiz và hai nhánh. Nếu tham chiếu cũ còn sót, chặn chỉnh sửa hoặc xuất bản bản bị lỗi và giữ nguyên JSON. Không ghép ID theo thứ tự hay tên.

**Kết quả S3** · Tại Thư viện → Truyện gia đình → Đọc thử, Web xác nhận chủ truyện, tải trang có outgoingChoices và vai, sau đó tải slot, từ vựng và quiz theo trang đang mở. Điều hướng và trả lời quiz chỉ thay đổi trạng thái trên Web.

Trình đọc truyện mẫu có nút Tạo bản riêng. Web kiểm tra lại danh sách trang, chặn bố cục có tham chiếu slot, quiz, chuyển động nhân vật hoặc audio gắn ID trang. Khi nhận 201, Web GET xác nhận bản nháp trước khi mở liên kết. Nếu kết quả chưa rõ, tải lại kho và hướng dẫn kiểm tra thủ công. BE-21 vẫn mở. Chưa kiểm chứng trên staging, chưa hỗ trợ sửa hoặc phát hành. Không suy ra bản sao từ tên.

## Phiên 4 · P1 · Chỉnh sửa bản riêng

- [x] Tách adapter ghi và khóa lưu nháp theo tài khoản, loại nguồn và ID. Dùng lại bố cục Story Editor, codec và kiểm tra graph. Không dùng contentService ghi template, không chia sẻ cache hoặc bản nháp CM. Đề xuất Web chỉ sửa Draft, truyện Active cần gỡ xuất bản có xác nhận trước khi sửa.
- [x] Làm tuần tự metadata → vai → trang và thứ tự → vị trí → nhánh → quiz và từ vựng. Giữ trường chưa chỉnh và ID khi GET lại. Xử lý lỗi 400, 403, 404, mất mạng và ghi đã nhận nhưng GET thất bại. Tệp mới ưu tiên hơn giọng tự tạo. CustomStoryAccessHelper có thể giữ audio cũ nếu TTS thất bại, cần cảnh báo nếu chữ đổi mà audio vẫn cũ.
- [x] Kiểm tra đóng/mở lại, xung đột hai tab, xóa trang có tham chiếu, thay đổi vai, undo/redo, audio và phụ đề trên desktop và màn hình hẹp. Không biến dữ liệu chưa tải thành danh sách trống khi lưu.

**Kết quả S4** · Từ Truyện gia đình → Chỉnh sửa, chỉ mở /parent/custom-stories/:storyId/edit cho Draft của Parent. FamilyEditorPage.jsx và services/familyEditor.js dùng API custom, kiểm tra graph, codec và sân khấu chung. Chọn từng mục và lưu riêng. Chế độ sửa giữ nguyên các chuyển động đã có, chưa có timeline biên tập chuyển động như CM.

Bản tạm trong sessionStorage theo tài khoản và truyện, chỉ khôi phục trong tab, cần chọn lại tệp. Hoàn tác/làm lại áp dụng trường đang sửa trước khi lưu. GET kiểm tra trước và sau từng thao tác. Không tự gửi lại khi chưa xác nhận. Nếu POST mất phản hồi và chưa biết ID, kiểm tra danh sách sau khi tải lại, không tự ghép theo tên. Xem BE-24 về giới hạn xung đột và trạng thái. Playwright S4 đạt 11 ca với API giả lập, gồm tải lại trong cùng tab, hai tab, màn hình 390 px, multipart tệp âm thanh, giữ phụ đề và xử lý lỗi đọc sau ghi. Chưa kiểm thử nhiều thiết bị, TTS, tải tệp thật hoặc giao dịch trên staging.

## Phiên 5 · P0 trước phát hành · Xuất bản và credit

- [x] Xác thực graph và cho Parent rà từng phần. Gửi acceptResponsibility cùng confirmStoryPages, confirmChoices, confirmVocabulary, confirmQuiz theo xác nhận thật. BE yêu cầu nhận trách nhiệm mọi lần và đủ bốn bước nếu phát hiện chỉnh sửa. Không tự đánh dấu. Không thêm bước Admin.
- [ ] Chờ BE-22 trước khi mở thao tác có phí. Hiển thị phí hiệu lực và số dư đã xác minh. Không cố định giá 100. Chống nhấn đúp, timeout chỉ đối soát. Sau publish đọc lại trạng thái, số dư và danh sách theo bé. Kiểm thử gỡ về Draft, xuất bản lại không thu lần hai và xóa mềm sang Inactive. Không hứa xóa lịch sử đọc của bé.

**S5 đã triển khai một phần** · /parent/custom-stories/:storyId/release dùng FamilyReleasePage.jsx và services/familyRelease.js. Phụ huynh rà nội dung đã lưu, kiểm tra mạch truyện và tự đánh dấu năm xác nhận. Web yêu cầu đủ năm vì API danh sách chỉ trả các mục đang hoạt động, chưa thể xác định đầy đủ lịch sử sửa như BE. Phạm vi áp dụng là mọi bé trong gia đình theo source dee9623.

- GET /auth/profile, /credit-costs và /credit-transaction-logs/parent-profile/{id} cho số dư, giá niêm yết và giao dịch trước đây. Không dùng giá dự phòng. Chỉ cho xuất bản lại khi có đúng một giao dịch hợp lệ theo ID truyện, xác nhận lại ngay trước khi POST. Không suy ra đã thanh toán từ trạng thái Draft. Còn chờ BE-22 trước khi nghiệm thu.
- Sau POST kiểm tra trạng thái, thư viện Parent, số dư, giao dịch và danh sách của từng bé. Gỡ xuất bản chuyển Active về Draft. Xóa mềm chỉ thực hiện từ Draft, kiểm tra Inactive và danh sách của Parent. Khi kết quả chưa rõ, chỉ đọc lại, giữ trạng thái chờ trong cùng tab.
- Chưa nghiệm thu staging. Cần BE xác nhận phí trước khi mở lần xuất bản có thể phát sinh chi phí và bảo đảm không trừ trùng trong giao dịch.

## Phân công và hồi quy

- Web Parent xem kết quả từ GET hiện có. Mobile đảm nhiệm phiên đọc, gửi lựa chọn và thời gian quyết định, tạo quiz cuối hành trình, ghi câu trả lời và tạo nhân vật từ tranh. Không ép mẫu quiz ở mỗi trang thành quiz của toàn bộ truyện. CM vẫn soạn câu hỏi theo trang.
- POST /api/child-quiz-answers/reading-logs/{readingLogId}/generate-quiz chỉ Child. POST /api/child-vocabulary-progresses/child-profiles/{childProfileId}/by-visited-pages cho Parent hoặc Child. Cả hai nhận visitedPageIds. Chỉ dùng phần từ vựng trên Web khi biết chính xác các trang đã đi, không suy ra từ trang cuối.
- POST /api/drawings/generate-characters cho Child hoặc Parent. Chưa đưa công cụ vẽ vào Web. Khi đối chiếu Mobile kiểm tra characterIndex, thành công một phần, errors và hạn mức còn lại. Giữ API tạo đơn cũ.
- AdminDashboardService đổi cách truy vấn, chưa thấy thay đổi route dashboard. Kiểm tra lại dashboard Admin và số liệu CM khi có cả hai nguồn, đặc biệt kỳ không có dữ liệu. Không tự cộng custom vào lượt đọc mẫu.

## Bảng API Parent

Đường dẫn dưới đây thêm tiền tố /api. Đối chiếu StoryCustomDtos.cs và từng controller. Mọi thao tác ghi thuộc Parent. Child được đọc danh sách theo bé, chi tiết truyện và danh sách vai theo chính sách BE.

| Nhóm | Đường dẫn và phương thức | Dữ liệu cần lưu ý |
|---|---|---|
| Kho | GET /story-custom/my-stories, GET /story-custom/child-profiles/{childProfileId}/stories, GET /story-custom/{id} | Kho riêng loại Inactive, kho theo bé chỉ Active |
| Bản riêng | POST /story-custom/clone-from-template, PUT hoặc DELETE /story-custom/{id} | JSON clone có storyTemplateId, title và description tùy chọn. PUT có educationThemeId, title, description, coverImageUrl, ageGroup |
| Phát hành | POST /story-custom/{id}/publish và /unpublish | Publish JSON năm cờ ở phiên 5. Unpublish không cần body |
| Trang | GET /storypage-custom/pages/{storyCustomId}, GET /storypage-custom/page/{id}, POST /storypage-custom/{storyCustomId}/page, PUT /storypage-custom/{id}, DELETE /storypage-custom/story-pages/{id}, PUT /storypage-custom/{storyCustomId}/reorder-pages | Multipart backgroundFile, audioFile, choicePromptAudioFile. Đổi thứ tự dùng JSON orderedPageIds |
| Vai | GET /story-custom/{storyCustomId}/roles, POST /story-custom/{storyCustomId}/role, GET PUT DELETE /story-role-custom/{id} | JSON, kiểm tra category, allowCustomCharacter, canFly và canSwim |
| Vị trí | GET /story-pages-custom/{pageId}/slots, POST /story-pages-custom/{pageId}/slot, PUT DELETE /story-slots-custom/{id} | JSON storyRoleCustomId, posX, posY, scale, flipHorizontal |
| Nhánh | GET /story-pages-custom/{pageId}/choices, POST /story-pages-custom/{pageId}/choice, GET PUT DELETE /story-choices-custom/{id} | Multipart audioFile, iconFile |
| Quiz | GET /story-custom/{storyCustomId}/quizzes, GET /story-pages-custom/{pageId}/quizzes, POST /story-pages-custom/{pageId}/quiz, GET PUT DELETE /story-quiz-custom/{id} | Multipart options, correctOptionIndex, audioFile, picFile |
| Từ vựng | GET POST /story-pages-custom/{pageId}/vocabularies, GET PUT DELETE /story-vocabulary-custom/{id} | Multipart wordVi, wordEn, meaning, ipa, audioViFile, audioEnFile. GET audioUrlVi và audioUrlEn |

## Prompt bắt đầu

> Kiểm tra lại BE-21, BE-22, BE-24 trong docs/api/BACKEND_ISSUES.md với source Backend mới nhất. Chỉ sửa Web. Giữ test Family S1–S5 và thay thế cách đối chiếu tạm khi BE có contract chính thức. Không gọi API thật hoặc mở thao tác có phí khi chưa xác minh được phí của bản truyện. Chạy lint, build, check:routes và test Parent chặn mạng ngoài.
