# Contract API — nguồn hiện hành

**S144 · BE 8bfa99d** · StoryPageCustomController.ReorderPages trả HTTP 200 kèm thông báo. StoryPageCustomService.ReorderPagesAsync đánh số từ 1 theo orderedPageIds. Web đối chiếu số trang và ID sau khi đọc lại. Xóa thành công trang hoặc từ vựng trả HTTP 204 và cần đọc lại để xác nhận.

**S143 · BE 8bfa99d** · StoryRoleCustomDto dùng storyCustomId. CharacterSlotCustomDto và VocabularyCustomDto dùng storyPageCustomId. API tạo vị trí nhận JSON, trả HTTP 200. API tạo vai nhận JSON, tạo từ vựng nhận multipart, cả hai trả HTTP 201. DTO tạo, cập nhật và đọc vị trí dùng System.Single cho posX, posY và scale.

**S142 · BE 8bfa99d** · Trong StoryCustomDtos.cs, StoryPageCustomDto dùng storyCustomId, StoryPageChoiceCustomDto dùng sourcePageId và StoryQuizCustomDto dùng storyPageCustomId. Web đối chiếu các trường này khi xuất hiện trong phản hồi tạo mới. Với trang đầu tiên, BE có thể tự đặt isStartPage thành true. Các phản hồi chỉ có ID là tình huống thử tương thích trên Web.

**S137** · SESSION_CHANGED là lỗi nội bộ Web có status 409. Nếu phiên đổi sau khi gửi PUT chỉnh sửa hoặc POST gỡ truyện Admin, kết quả ghi chưa xác định. Web giữ trạng thái chờ kiểm tra. Phản hồi xung đột HTTP 409 thực từ API vẫn yêu cầu rà soát lại.

**S136** · Trình sửa truyện gia đình cho phép chọn lại tệp sau khi thao tác ghi trả 413 hoặc 415. Xác minh thay thế tệp dựa trên từng URL được đọc lại, phải khác giá trị cũ và không rỗng sau khi bỏ khoảng trắng. Chưa xác minh được thay đổi nội dung nếu URL không đổi.

**S134 · 8bfa99d** · Khi tải toàn bộ bản nháp nhiều trang, Web gọi GET /story-custom/{storyCustomId}/quizzes sau các bước đọc theo trang có kiểm tra credit. Chỉ chấp nhận câu hỏi Active có ID duy nhất và storyPageCustomId trong bản nháp. Đối soát một trang vẫn dùng GET /story-pages-custom/{pageId}/quizzes. Xem [phép đo](../FRONTEND_AUDIT.md).

**S133 · 8bfa99d** · GET /story-pages-custom/{pageId}/choices bổ sung lựa chọn khi danh sách trang trả rỗng hoặc thiếu nhánh trên trang có isEndingPage=false. Web kiểm tra sourcePageId và targetPageId trong truyện. Tối đa 4 GET lựa chọn cùng lúc. Xem [kết quả](../FRONTEND_AUDIT.md).

**S132 · 30/12/2026** · POST /api/story-custom/clone-from-template khai báo 200 trong Swagger nhưng source 8bfa99d dùng CreatedAtAction (201). Chưa kiểm tra mã thực tế trên staging. Xem [BE-27](BACKEND_ISSUES.md).

**30/12/2026** · [S131](../FRONTEND_AUDIT.md) · Swagger Render có 240 thao tác, khớp cả 200 thao tác Web. Có POST gỡ truyện mẫu và sao chép truyện gia đình. StoryCustomDto chưa cung cấp giá lần phát hành tiếp theo và trạng thái đã thu phí.

**30/12/2026 · 8bfa99d** · POST /api/story-template/{id}/unpublish trả 409 trong fixture S112 để thử xử lý xung đột. Chưa xác nhận mã này ở BE. Web yêu cầu xác nhận mới. Nếu không rõ kết quả ghi, Web chỉ đọc lại. Xem [luồng Admin](../plans/ADMIN_STORY_UNPUBLISH.md).

## 30/12/2026 · Sơ đồ tác giả

Tái sử dụng hợp đồng S1–S3 dưới đây. POST /api/storypage-template/{storyId}/page tạo trang độc lập trước khi POST /api/story-pages/{pageId}/choice. Đối chiếu ID mới với danh sách trước khi tạo. Không gửi tọa độ sơ đồ trong compositionJson. Mô phỏng dùng outgoingChoices và một vai MainCharacter tạm trong bộ nhớ. Không tạo phiên đọc. GET /api/storypage-template/{storyId}/graph áp dụng cho kiểm tra chủ động và kiểm tra mới trước xuất bản.

**30/12/2026 · BE 8bfa99d** · [Admin gỡ xuất bản](../plans/ADMIN_STORY_UNPUBLISH.md) qua POST `/api/story-template/{id}/unpublish` không body. Web kiểm tra Active trước khi gửi và đọc lại GET `/api/story-template/stories/{id}` để xác nhận Draft. Các trang, slot, vai và quiz Active cũng về Draft. Quyền ẩn tạm và xử lý báo cáo là hai nghiệp vụ riêng. Chưa xác minh bản deploy.

**29/12/2026 · BE d5f7bed** · [Kế hoạch audio CM S1–S3](../plans/CM_AUDIO_SYNC.md). Azure giữ nguyên contract, Vbee đã tắt. Kiểm tra source khớp 200/200 thao tác Web trong 240 thao tác BE. Chưa kiểm tra runtime.

**28/12/2026 · BE dee9623** · [Kế hoạch đồng bộ Parent và bảng API](../plans/PARENT_CUSTOM_SYNC.md). Web đã triển khai S1 cho Tủ truyện, quiz và tiến độ từ vựng, giữ bước Parent duyệt nhân vật. S2 đã nối hai danh sách truyện gia đình. S3 đã có đọc thử và sao chép giới hạn theo BE-21. S4 đã nối trình sửa bản nháp Parent. S5 đã có rà soát, xuất bản lại khi xác minh giao dịch cũ, gỡ xuất bản và xóa bản nháp. Lần xuất bản có phí còn khóa theo BE-22.

## 26/12/2026 · bd129b8 · TTS, từ vựng và kiểm duyệt

Thay thế phần S5 và các ghi chú cũ về audio. Đọc source BE local từ d95cf4b đến bd129b8. Chưa xác nhận Swagger hay bản triển khai mới. Đường dẫn bảng đã có /api. [Kế hoạch Web](../plans/CM_AUDIO_SYNC.md) · [Rủi ro BE-04](BACKEND_ISSUES.md).

| Thao tác | Request | Thành công |
|---|---|---|
| POST `/api/audio/azure` | application/json, chuỗi JSON `"Mèo đi học."` | MP3 audio/mpeg, azure-story.mp3 |
| POST `/api/story-pages/{pageId}/vocabularies/with-audio` | CM, multipart/form-data, wordVi, meaning, audioUrl tùy chọn, audioFile tùy chọn | 201 VocabularyTemplateDto |
| PUT `/api/story-vocabulary/{id}/with-audio` | CM, cùng form, id là ID từ vựng | 200 với message, GET lại danh sách theo pageId |

- Đã bỏ POST `/api/audio/gen-from-text`. Azure trả bytes MP3. Không thử nhà cung cấp thật. Web nghe thử bằng Azure. Khi áp dụng, Web gửi audioFile và nội dung phụ đề mới có chữ qua PUT trang hiện có. Sau khi tải file, GET phải trả URL lời kể có giá trị và khác URL trước đó để Web tiếp tục lưu timeline. Nếu kết quả ghi chưa rõ hoặc đọc lại không khớp, Web chặn tải thêm file và áp dụng lời kể cho đến khi đối soát. Web ưu tiên URL lời kể vừa đọc lại khi manifest còn trỏ tới file cũ.
- VocabularyTemplateController nhận cả tên file `audio` dự phòng. Web gửi wordVi, meaning, audioFile và để trình duyệt tạo boundary. Khi không chọn tệp, Web gửi JSON. Giới hạn Web 25 MB, chờ xác minh BE-08. Vẫn dùng được POST/PUT JSON cũ khi không có tệp. GET `/api/story-pages/{pageId}/vocabularies` trả wordVi, meaning, audioUrl, storyPageTemplateId và id. MappingProfile nối AudioUrl với AudioUrlVi trong entity. WordVi mới hoặc đổi phải xuất hiện trong RawText. Xử lý 400/404 có message.
- Phân biệt nghe thử và tự sinh khi lưu. Năm luồng dưới gọi Azure qua TtsAudioHelper trong thao tác ghi. Tạo mới ưu tiên file. Nếu không có nguồn rõ ràng và có chữ, BE thử sinh. Khi sửa, BE có thể sinh lại nếu chữ đổi hoặc thiếu URL cũ. Không có cờ chọn Vbee cho thao tác này.

| Service trong sketch_tale.Application/Services | Chữ → trường đọc lại | Lưu ý |
|---|---|---|
| StoryPageTemplateService | rawText → audioNarrationUrl | audioFile thắng. Bỏ rawText khi PUT giữ chữ cũ. Nếu chữ hiệu lực trống và không có file, URL bị xóa. |
| StoryPageTemplateService | choicePromptText → choicePromptAudioUrl | choicePromptAudioFile thắng. Trang kết thúc xóa prompt và URL, không gửi prompt/file lên trang kết thúc. |
| StoryPageChoiceTemplateService | choiceText → choiceAudioUrl | audioFile rồi đến choiceAudioUrl khác rỗng rồi mới xét sinh. |
| StoryQuizTemplateService | questionText → questionAudioUrl | audioFile thắng. Không sinh cho từng đáp án. |
| VocabularyTemplateService | wordVi → audioUrl | audioFile rồi đến audioUrl khác rỗng. Chỉ sửa nghĩa và còn URL thì giữ giọng cũ. |

**Rủi ro mất bản thu.** Chưa thấy cờ phân biệt file tự tải và giọng tự sinh. Đổi chữ có thể thay cả file thủ công. TtsAudioHelper.TryGenerateAndUploadAsync bắt lỗi tạo hoặc tải lên, trả null, riêng từ vựng lưu chuỗi rỗng. Dữ liệu có thể được ghi thành công dù audio bị mất. Sau ghi kiểm tra GET, không gửi lại tự động. Lưu chỉ vị trí cũng có thể phát sinh TTS khi URL đang trống.

**Kiểm duyệt khi tạo và cập nhật.** ContentSafetyHelper kiểm tra tiêu đề và mô tả truyện, tên và mô tả vai, rawText và choicePromptText, choiceText, questionText và từng đáp án, wordVi và meaning. Dùng keyword Active, chuẩn hóa NFC, trim và so khớp chuỗi con không phân biệt hoa thường. Chưa thấy xử lý MatchType, Action, ProhibitedTheme hay quét trực tiếp compositionJson trong helper. Đây là luồng CM, không đóng BE-20 của pipeline tạo nhân vật. Controller trả 400 với message khi vi phạm. Chưa có mã lỗi riêng theo trường. Web chỉ nhận diện lỗi 400 đúng mẫu ContentSafetyHelper, ánh xạ nhãn sang trường và đổi số đáp án từ 1 sang chỉ số từ 0. Nhãn lạ báo ở cấp biểu mẫu. Khi bị từ chối, Web giữ nháp và chặn tự lưu lại cùng chữ trên trang đó.

## S102–S109 · 25/12/2026

Không thay đổi DTO, phương thức hoặc đường dẫn. Sau PATCH /api/subscription-plans/{id} trả 204, nếu GET danh sách tạm dừng, Web không dùng bộ nhớ đệm để kết luận kết quả. Khi hoạt động lại, GET vẫn phải qua kiểm tra phiên. Khi PATCH /api/char-types/{id} trả 503, chỉ đọc lại để đối chiếu sau khi người dùng yêu cầu. Các tình huống này đã được kiểm tra với phản hồi giả lập.

WF-05 kiểm tra kết nối trước khi đọc chi tiết và trước khi gửi quyết định. Nếu đã gửi PATCH, tiếp tục quy trình xác minh. Trạng thái kết nối trên trình duyệt không đảm bảo máy chủ đang hoạt động. Cấu hình danh mục chủ đề mẫu dùng dữ liệu tại máy riêng với hàng chờ WF-05.

## S95–S101 · 25/12/2026

Không đổi endpoint hay DTO. Với GET /api/char-types/{id}, status 1 (Pending) áp dụng cùng điều kiện chặn sửa như danh sách trên Web. Đây là quy tắc giao diện, chưa có kết luận về việc máy chủ bắt buộc quy tắc này. Khi kiểm tra trước PATCH loại nhân vật hoặc chủ đề cấm gặp Pending, Web giữ nội dung và hiển thị lý do cụ thể. Lỗi mạng vẫn có thông báo riêng.

Các danh mục dùng useCatalogActions kiểm tra kết nối lúc lưu hoặc đổi trạng thái và ngay trước khi gửi yêu cầu ghi. Chế độ dữ liệu mẫu bỏ qua điều kiện kết nối này. Nếu ứng dụng đã nhận sự kiện offline thì không xếp lệnh lưu API vào hàng đợi để tự gửi khi online. GET chi tiết tạm dừng có thể tiếp tục khi kết nối trở lại. Việc xử lý yêu cầu đã gửi nhưng chưa rõ kết quả vẫn dùng đối chiếu danh sách.

## S89–S93 · 25/12/2026

- WF-05 đọc độc lập hai danh sách. Khi cả hai lỗi, giữ quyết định chưa xác minh trong phiên để đọc lại. Chỉ báo thành công với dữ liệu đã đối chiếu. Cấu hình playwright.mixed-rules.config.js dùng danh mục chủ đề cục bộ và chặn HTTP của hàng chờ bằng fixture. Không chuyển sang dữ liệu mẫu khi HTTP lỗi.
- GET và PATCH /api/char-types/{id} theo CharTypeController.Update và UpdateCharTypeDto trên d95cf4b. Trước khi khóa hoặc mở khóa, đối chiếu nameVi, nameEn, category, canFly, canSwim, imageUrl và status. Hai tên phải có nội dung. Category và status là số nguyên 0 đến 4. Hai cờ là boolean, imageUrl có thể null. Giữ nguyên 0 và false. Web kiểm tra trước khi gửi, còn khoảng thời gian ghi đồng thời trong BE-19.

## S81–S88 · 25/12/2026

Admin đọc GET /api/restricted-keywords và /api/prohibited-themes. Hàng chờ và danh mục dùng chung dữ liệu theo người dùng và loại quy tắc nếu cùng gọi API thật. Khi danh mục chủ đề chạy giả lập, hàng chờ WF-05 thật dùng khóa cache riêng. Không đổi cấu hình môi trường.

- Mở thẻ mới vẫn kiểm tra phiên của trang cha. Sau khi đổi tài khoản, màn hình cũ không được dùng phiên mới để lấy dữ liệu. Không dùng token trong khóa cache. AuthProvider đánh số lần khôi phục và đăng nhập trong bộ nhớ để các trang Admin có thể phân biệt hai phiên cùng mã người dùng.
- Quyết định duyệt hoặc trả nháp gồm GET chi tiết để đối chiếu, một PATCH, GET chi tiết sau ghi và làm mới danh sách tương ứng. So sánh mã, nội dung, mô tả, người tạo, hành động và trạng thái mục tiêu. Nếu chi tiết đúng nhưng danh sách chưa khớp, Web giữ cảnh báo và chỉ cho đối chiếu bằng GET.
- Các phản hồi trễ, cũ hoặc 503 được mô phỏng tại máy. Chưa có bằng chứng máy chủ thật trả sai hợp đồng. Kiểm tra ghi đồng thời theo [BE-19](BACKEND_ISSUES.md).

## S75–S80 · 25/12/2026

Sáu danh mục dùng useCatalogQuery và useCatalogActions. Kiểm tra phiên trước khi đọc danh sách, đọc chi tiết hoặc ghi. HTTP client kiểm tra lại phiên khi nhận phản hồi. Admin chuyển trang vẫn dùng chung trạng thái yêu cầu theo tài khoản và loại danh mục. Khóa cache không chứa token. AuthProvider xóa cache khi thay đổi phiên qua sự kiện storage.

- GET trước khi ghi hoàn tất sau khi rời trang không được phép kích hoạt PATCH. Nếu PATCH đã gửi thì theo dõi yêu cầu đó đến khi hoàn tất. Khi quay lại trang đang có yêu cầu ghi, không mở nút ghi thứ hai.
- Khi có kết quả cần đối chiếu và danh sách cũ còn trong bộ nhớ, Web đọc lại dù cache danh sách còn hạn. Với lỗi mạng hoặc 5xx trong lúc ghi, chỉ một lần GET thành công sau lỗi mới cho phép đánh giá dữ liệu mới. Không tự động gửi lại POST hoặc PATCH.
- Trạng thái này chỉ có tác dụng trong thời gian lưu cache của tab. Ghi đồng thời từ thiết bị khác vẫn cần [BE-19](BACKEND_ISSUES.md). Không phát hiện endpoint thiếu mới. Chưa xác nhận thời điểm máy chủ cập nhật dữ liệu đọc sau ghi.

## S68–S74 · 25/12/2026

Đã đối chiếu các controller tại d95cf4b cho /api/subscription-plans, /api/credit-costs, /api/education-themes, /api/char-types, /api/prohibited-themes và /api/restricted-keywords. POST trả CreatedAtAction với bản ghi mới. PATCH theo mã dùng phản hồi không có nội dung. Không cần endpoint mới để thực hiện các bước đọc sau ghi.

- Web so id trả về từ POST hoặc id trên đường dẫn PATCH cùng các trường đã gửi với một hàng trong danh sách. Không suy ra mã từ tên. Chỉ chấp nhận null thay cho chuỗi rỗng ở description và imageUrl. Giá trị 0 và false được so theo đúng kiểu.
- Danh sách có thể là mảng hoặc đối tượng items. Khi có total thì phải bằng số phần tử. Từ chối totalPages lớn hơn 1, hasNextPage bật, mã không phải chuỗi, mã rỗng, khoảng trắng ở hai đầu hoặc mã trùng khi bỏ qua hoa thường. Cùng kiểm tra đó được dùng khi đọc quy tắc WF-05.
- Với thao tác khóa và mở khóa, kiểm tra mã và trạng thái tương ứng. Sau lần đã xác nhận, thay đổi tiếp theo của người khác không làm kẹt danh mục. Nếu cần đối chiếu thêm, nút làm mới chỉ thực hiện GET. Xem [BE-19](BACKEND_ISSUES.md) về khoảng thời gian giữa đọc và ghi.
- Thiếu mã sau POST và danh sách cũ là tình huống giả lập để kiểm tra xử lý lỗi. Chưa có bằng chứng máy chủ đang triển khai trả sai contract.

## S62–S67 · 25/12/2026

Đã đọc ProhibitedThemeController, ProhibitedThemeService và ProhibitedThemeDto tại d95cf4b. GET /api/prohibited-themes trả danh sách, POST trả 201 và đối tượng mới. GET /api/prohibited-themes/{id} trả chi tiết, PATCH thành công trả 204. Web chỉ gửi name, description, action và status. Trường action bằng 0 và status bằng 0 hợp lệ. Tệp .env.development và .env.production tại máy đặt VITE_ADMIN_CATALOG_API_MODE=real. Chưa xác minh cờ trên bản triển khai.

- Danh sách Admin dùng chung kiểm tra tính đầy đủ với WF-05. Từ chối phân trang chưa đủ, mã trống hoặc trùng và chủ đề có tên trống hoặc mô tả sai kiểu.
- Web đọc lại chi tiết trước PATCH. Chủ đề Pending chỉ xử lý qua hàng chờ. Khi khóa hoặc mở khóa, Web kiểm tra lại mã, tên, hành động, trạng thái và giữ mô tả mới nhất. [BE-19](BACKEND_ISSUES.md) vẫn cần kiểm tra phiên bản tại lần ghi.
- Khi gặp lỗi mạng hoặc 5xx lúc đổi trạng thái, thao tác đối chiếu chỉ GET. Nếu PATCH đã trả thành công nhưng danh sách vẫn cũ, cảnh báo được giữ khi đọc lại. Sau lỗi tạo, trùng tên theo chuẩn hóa tiếng Việt chỉ là dấu hiệu để kiểm tra. Web chưa thể chứng minh giao dịch nào đã tạo chủ đề.

## S57–S61 · 25/12/2026

Admin gọi GET và POST /api/restricted-keywords, GET và PATCH /api/restricted-keywords/{id}. Đối chiếu RestrictedKeywordService.AddAsync, Update và DTO tại d95cf4b. Web chỉ gửi keyword, description, action và status. Reject = 0, NeedReview = 1. Lưu nháp gửi 0, áp dụng hoặc mở khóa gửi 2, khóa gửi 3. Pending = 1 thuộc luồng duyệt riêng.

- GET danh sách phải đủ dữ liệu, mã không trống hoặc trùng, từ khóa có nội dung và mô tả là chuỗi hoặc null. Trạng thái thiếu không được tự đổi thành Draft.
- Khi sửa, so các trường định ghi với GET chi tiết. Khi khóa hoặc mở khóa, so mã, trạng thái, từ khóa và hành động rồi dùng mô tả mới nhất. Vẫn còn khoảng thời gian giữa GET và PATCH theo [BE-19](BACKEND_ISSUES.md).
- Sau lỗi mạng hoặc 5xx khi tạo, GET đối chiếu không tự gửi lại POST. So tên theo NFC, khoảng trắng và chữ thường tiếng Việt như CM. Trùng tên không chứng minh ai đã tạo. Cơ chế này chỉ có hiệu lực trong biểu mẫu đang mở với danh sách vừa đọc.

## S51–S56 · 25/12/2026

### WF-05

S56 đối chiếu POST /api/drawings/generate-character. DrawingCharacterService.GenerateAsync kiểm tra từ khóa trên danh sách đọc toàn bộ trước khi lấy bản vẽ, chưa phân biệt trạng thái và action ở bước này. Không kết luận quy tắc đã được áp dụng đúng chỉ từ kết quả duyệt thành công. Xem [BE-20](BACKEND_ISSUES.md).

GET danh sách và chi tiết theo id, POST tạo và PATCH theo id dùng /api/restricted-keywords hoặc /api/prohibited-themes. Payload gồm keyword hoặc name, description, action và status. ModerationAction có Reject (0) và NeedReview (1), là hành động của quy tắc. CommonStatus dùng Draft (0), Pending (1), Active (2). Trả đề xuất về nháp dùng status 0, giữ nguyên action.

Admin đọc chi tiết trước PATCH và xác minh lại bằng GET sau ghi. CM kiểm tra trùng trên danh sách đầy đủ, đối chiếu chủ và bản gốc trước khi sửa. Nếu thiếu mã sau POST, chỉ dùng kết quả khớp duy nhất theo người tạo và nội dung để tìm mã rồi GET chi tiết. Không dùng danh sách phân trang chưa đủ để kết luận không có bản trùng.

Tại máy ngày 25/12, VITE_WF05_MODERATION_API_MODE trong .env.development và .env.production đều là real. Đây là cấu hình nguồn hiện tại, chưa xác minh bản triển khai. Không đổi cờ trong phiên này.

## S46–S50 · 25/12/2026

Các danh mục subscription-plans, credit-costs, education-themes, char-types và prohibited-themes dùng API hiện có. Không thêm route. Web kiểm tra phiên trước khi ghi từ biểu mẫu và sau khi nhận phản hồi. Với thao tác sửa, đọc GET theo id trước PATCH và kiểm tra các trường có trong payload so với bản đã mở. GET lỗi trước khi ghi và lỗi mạng sau khi gửi là hai tình huống khác nhau.

Web giữ giá trị số 0 của cost và action khi gửi PATCH. Thao tác khóa hoặc mở khóa đọc lại id và trạng thái. Gói và chi phí dùng isActive. Với CommonStatus, nút này chỉ chuyển giữa Active (2) và Inactive (3). Sau PATCH đối chiếu mục trong danh sách tải lại. Nếu GET lỗi hoặc chưa thấy kết quả mong đợi, Web cảnh báo và cho làm mới bằng GET. Kiểm tra phiên bản tại DB theo [BE-19](BACKEND_ISSUES.md).

## S42–S45 · 25/12/2026

GET /api/credit-transaction-logs/users/{id} lọc CreateBy. GET /api/credit-transaction-logs/parent-profile/{id} lọc ParentProfileId. Đây là hai tiêu chí khác nhau. Các danh sách chưa có phân trang ở controller. Web chưa dùng các đường dẫn này.

GET /api/audit-logs theo entity-name, entity-id hoặc user-id trả nhật ký thao tác. Web hợp nhất theo id, phân trang cục bộ 10 dòng. Nếu một nguồn lỗi hoặc chỉ có một phần danh sách thì đánh dấu kết quả chưa đầy đủ. Nếu không nguồn nhật ký nào hợp lệ thì báo lỗi. GET chi tiết phải khớp id và người thực hiện của dòng đã chọn. Danh bạ được đọc lúc tìm kiếm.

GET /api/users/{id} phải trả đúng id. Nếu có parentProfile.userId, giá trị phải khớp với id tài khoản. Không cho sửa khi đang đọc lại hoặc lần đọc lại thất bại.

S45 kiểm tra phiên trước và sau POST /api/users, PUT /api/users/{id} và PATCH /api/users/{id}/status. Form gắn với tài khoản Admin khi mở. Khi phiên đổi, không tiếp tục gửi thao tác từ biểu mẫu cũ. Quyền trên server vẫn cần được kiểm tra độc lập.

## S38–S41 · 25/12/2026

GET /api/admin/dashboard/revenue lấy PaymentStatus.Success theo PayDate hoặc CreatedAt. AdminDashboardService.GetRevenueAsync cộng Amount theo kỳ và gói. PlanPrice đọc từ danh mục hiện tại. Web giữ dòng có doanh thu hoặc số giao dịch dương dù giá hiện tại bằng 0. Đối chiếu revenueByTime[].revenue, revenueByPlan[].totalRevenue với totalRevenue và revenueByPlan[].transactionsCount với totalSuccessfulTransactions trong cùng phản hồi. Không cộng số phụ huynh phân biệt giữa các nhóm.

GET /api/admin/dashboard/subscriptions phân loại lần mua mới và gia hạn riêng. Đối chiếu tổng lượt trên biểu đồ với newPurchasesInPeriod + renewalsInPeriod. Không dùng dữ liệu subscription để suy ra thanh toán. Không so cứng hai phản hồi khác thời điểm. GET revenue chưa cung cấp chi tiết từng đơn, xem [BE-15](BACKEND_ISSUES.md).

GET /api/admin/dashboard/ai-credits qua AdminDashboardService.GetAiCreditsAsync cộng ActionType.Spend cho totalCreditsUsed, creditsByFeature[].totalCreditsUsed và aiCreditsByTime[].creditsUsed. Đối chiếu riêng successfulAiGenerations với successfulAiCharacterGenerations. TopUp và Refund có chỉ số riêng, không cộng trừ vào Spend.

Bộ lọc 7 ngày, 30 ngày và 6 tháng dùng ngày Việt Nam. Qua nửa đêm, chỉ đổi khóa truy vấn overview, revenue, users, subscriptions, reading và ai-credits. Truyện, kiểm duyệt và hàng đợi báo cáo có phạm vi độc lập.

## S35–S37 · 24/12/2026

- Admin dùng GET /api/content-reports/{id} trước PATCH cùng đường dẫn. So sánh id, targetType, targetId, reason, createBy, targetOwnerId nếu có, createdAt, updatedAt và status với bản đã xem. Web hỗ trợ Pending → Processing → Resolve hoặc Dismissed. Khi nội dung hoặc phiên thay đổi, không gửi quyết định cũ.
- PATCH theo UpdateContentReportDto chỉ có targetType, targetId, reason và status. Sau khi máy chủ nhận, GET phải trả về đúng nội dung, đối tượng, người gửi và trạng thái dự kiến. updatedAt có thể thay đổi khi cập nhật. GET trước PATCH chưa bảo đảm tính nguyên tử. Xem BE-19.
- Phần xem trước đối chiếu mã truyện và trang theo StoryPageTemplateDto. Dữ liệu vị trí nhân vật và vai được tải với tối đa bốn yêu cầu đồng thời. Khi một yêu cầu lỗi, Web dừng cấp việc mới và không dựng bản đọc thiếu trang. Đọc gộp phía BE vẫn cần thiết cho truyện dài, xem BE-09.

## S33–S34 · 24/12/2026

- GET /api/generated-stories/child-profiles/{id} trả GeneratedStoryDetailsDto. GET /api/reading-logs/child-profiles/{id}/completed trả CompletedReadingLogDto. Mỗi dòng phải thuộc hồ sơ hiện tại, mã dòng không trùng trong cùng nguồn. Một truyện đã tạo có thể có nhiều lượt đọc khác nhau. ReadingLogRepository trả lượt mới trước. Khi ghép thẻ, dùng lượt đầu tiên theo generatedStoryId và chỉ lấy tên, bìa khi khớp storyTemplateId. Truyện tùy chỉnh có thể thiếu mã mẫu. Chỉ dẫn tới mẫu có trong danh mục Active. Truy vấn danh mục không cần education-themes.
- GeneratedStoryRepository loại Hidden. ReadingLogRepository chỉ lọc theo hồ sơ và IsCompleted, không suy ra chính sách xóa lịch sử từ trạng thái Hidden.
- GET /api/characters/pending-approval trả các yêu cầu của Parent, Web lọc theo bé. GET /api/characters/{id} đối chiếu mã bé và nhân vật khi mở và ngay trước khi quyết định. PUT /api/characters/{id}/approve hoặc /reject không có body, không tự thử lại. CharacterApprovalService kiểm tra quan hệ Parent và trạng thái Pending. Chưa có phiên bản ràng buộc ảnh giữa GET và PUT. Thay nội dung tại cùng URL hoặc thay sau GET vẫn cần kiểm tra trên máy chủ.

## S30–S32 · 24/12/2026

- PUT /api/child-daily-usage-logs/child-profiles/{childProfileId}/reset-daily-limits trả ChildDailyUsageLogDto. GET /api/child-daily-usage-logs/child-profiles/{childProfileId}/today cần trả cùng ngày, cùng bé và số phút, số lượt còn lại khớp với hạn mức được khôi phục khi không có hoạt động mới. Nếu lệch, hiển thị số liệu GET và cảnh báo. Không xóa lịch sử. Xem [BE-13](BACKEND_ISSUES.md).
- PUT /api/child-vocabulary-progresses/{id}/reset nhận id của bản ghi tiến độ. Không thay id này bằng vocabularyTemplateId. ChildVocabularyProgressService.ResetVocabularyProgressAsync trả ChildVocabularyProgressDto với isLearned=false, totalListenCount=0. Web đối chiếu mã bé, mã tiến độ, mã từ, trạng thái và lượt nghe với danh sách đọc lại và kiểm tra chi tiết nếu đang mở từ đó. Khi cần xác minh lại, chỉ đọc các truy vấn liên quan đang hoạt động. Các truy vấn còn lại được đánh dấu cần làm mới.
- ChildVocabularySummaryDto tổng hợp từ danh sách đầy đủ. Đối chiếu các tổng được cung cấp với số từ, số đã học, số chưa học và tổng lượt nghe. ChildDailyUsageSummaryDto dùng tổng durationSecond của từng ngày, làm tròn phút đến một chữ số thập phân sau khi cộng. Không cộng trực tiếp durationMinutes đã làm tròn. So sánh thêm tổng lượt đọc và nhân vật nếu được trả về. Chỉ áp dụng cho API không phân trang.
- Giới hạn kiểm tra ở Web là phản hồi và dữ liệu đang xem. Hành vi khi thiết bị khác học tiếp sau khi đặt lại có thể tạo chênh lệch hợp lệ. Web không tự ghi lại để ép các số liệu trùng nhau.

## S29 · 24/12/2026

PUT /api/child-profiles/{id} nhận UpdateChildProfileDto trong ChildProfileDto.cs. NickName, DailyTimeLimit và DailyCharacterLimit có thể bỏ qua. ChildProfileService.cs chỉ cập nhật tên không rỗng và hạn mức có giá trị. Web gửi đúng tập trường đã sửa, kể cả số 0. Không gửi bộ đếm còn lại. GET sau PUT phải khớp giá trị đã gửi và không mất hạn mức đã biết. Thay đổi trên trường không gửi được lấy từ GET. Không áp dụng quy ước này cho PUT thay cả danh sách ở BE-11.

## S21–S28 · 24/12/2026

- ChildVocabularyProgressDtos.cs và ChildDailyUsageLogDtos.cs có childProfileId ở từng dòng. Web kiểm tra cả danh sách và chi tiết. Với nhật ký, logDate là DateOnly dạng YYYY-MM-DD, không trùng trong khoảng, totalActiveDays nếu có phải bằng số dòng. GET by-date phải trả đúng ngày. Với từ vựng, đối chiếu vocabularyTemplateId và phạm vi storyTemplateId hoặc storyPageTemplateId khi lọc.
- GET và PUT /api/child-profiles/{id}/allowed-themes dùng themeIds khi ghi. GET và PUT /api/child-profiles/{id}/story-recommends dùng storyTemplateIds khi ghi. PUT thay cả danh sách. Web đọc lại trước và sau khi ghi, không tiếp tục chuỗi yêu cầu của phiên cũ sau khi đổi tài khoản. Xem [BE-11](BACKEND_ISSUES.md).
- GET /api/child-quiz-answers/child-profiles/{childProfileId} trả từng lượt đọc. Kiểm tra mã lượt, mã câu, số đã trả lời, số đúng, trạng thái hoàn thành và hai tỷ lệ làm tròn một chữ số thập phân. IsCorrect là dữ liệu đã ghi, CorrectOptionIndex có thể lấy từ phiên bản khác. Xem [BE-12](BACKEND_ISSUES.md). Không suy ra nội dung lịch sử từ thứ tự đáp án hiện tại.

## S20 · 24/12/2026

- StoryTemplateService.CreateAsync chấp nhận thiếu cả file và CoverImageUrl khi tạo bản nháp. Web kiểm tra dữ liệu ảnh tải về hoặc chọn từ máy trước khi thay tệp để gửi multipart. Thời hạn chuẩn bị 20 giây và giới hạn ảnh 5 MiB là quy định phía Web. Chưa xác nhận hạn mức CDN hay proxy.
- ChildProfileService chỉ đổi DailyTimeLimit, DailyCharacterLimit nếu thuộc tính có giá trị. Giá trị 0 hợp lệ, null giữ dữ liệu cũ. Web yêu cầu nhập lại số khi xóa giới hạn đang có. Sau PUT /api/child-profiles/{id}, biểu mẫu đối chiếu nickName đã cắt khoảng trắng hai đầu và hai giới hạn với GET cùng id. Mô phỏng GET cũ để kiểm tra phản ứng của FE, chưa có bằng chứng BE triển khai trả dữ liệu cũ.

## S18 · 24/12/2026

GET /api/upload/content-manager-images trả danh sách URL. Web giải mã tên tệp để hiển thị và tìm kiếm, giữ nguyên URL tải ảnh. Lọc và phân trang ở máy khách. S19 giới hạn 24 mục mỗi trang trong bộ chọn, còn màn hình kho giữ 30. Khi đã nhận danh sách từ màn hình cha, bộ chọn không tự tải thêm cùng danh sách. Không truyền từ khóa hoặc tham số phân trang cho BE. Hủy GET đang chờ khi rời kho và không còn nơi theo dõi truy vấn.

GET /api/storypage-template/page/{id} trước PUT /api/storypage-template/{id} được dùng để so audioNarrationUrl hoặc backgroundUrl với dữ liệu gốc khi thay tệp tương ứng. CONTENT_PAGE_MEDIA_CONFLICT (409) do Web tạo trước PUT, không phải phản hồi của BE. Xem [BE-10](BACKEND_ISSUES.md).

## S17 · 24/12/2026

Web so rawText từ bản editor với GET trước khi PUT có ghi văn bản. CONTENT_PAGE_TEXT_CONFLICT là mã lỗi cục bộ. Web chưa gửi If-Match. [BE-10](BACKEND_ISSUES.md) mô tả đề xuất để ngăn ghi đè nguyên tử. Không có API DELETE tài nguyên từ xa mới được tích hợp.

## S16 · 24/12/2026

Đã kiểm tra lại main d95cf4b. Hai API lấy slot và từ vựng là GET theo pageId. Chưa có API đọc gộp được xác minh, xem đề xuất [BE-09](BACKEND_ISSUES.md). Chế độ real giữ PUT nền theo trang và GET kiểm chứng. Public dùng truy vấn chung trong cùng lần tải, không tự gửi lại khi GET subscription-plans thất bại.

## S8–S15 · 24/12/2026

Nguồn đối chiếu là main d95cf4b và GET Swagger Render. Có 153 path với 196 thao tác khớp verb/path chuẩn hóa với source. npm run check:routes -- --inventory so 165 mẫu Web, không lệch, in riêng 31 mẫu ngoài danh sách. Không suy ra phiên bản deploy, quyền, kiểu dữ liệu hay tần suất gọi từ số này.

| Phân loại | Kết quả và cách xử lý |
|---|---|
| Đã nối, có fixture | Đăng nhập/đăng xuất, hồ sơ, subscription, checkout, duyệt, báo cáo, trang truyện, quiz, thống kê. Phạm vi xem [audit](../FRONTEND_AUDIT.md). |
| Có sẵn, ngoài danh sách Web | Gồm luồng GeneratedStory, nhật ký đọc, mapping, ledger, hủy link, webhook và job hệ thống. Không tự nối job hoặc webhook từ trình duyệt. Xem xét GET credit-transaction-logs theo Parent khi quyền và phân trang đã được xác nhận. Ledger không xác nhận trạng thái đơn. |
| Sai route, chỉ có source | Không phát hiện theo mẫu. Chưa so schema runtime của mọi phản hồi. |
| Payload và mapping | restricted-keywords và prohibited-themes ghi action theo enum 0 Reject, 1 NeedReview. Bảo toàn 0, bỏ trường giả matchType/severityLevel khỏi serializer tương ứng. GET trang sau PUT phải khớp cả dữ liệu cần giữ. |
| Thiếu API, field, nghiệp vụ | [Danh sách bàn giao BE](BACKEND_ISSUES.md). Preview báo cáo, ghi chú quyết định và tên loại nhân vật là đề xuất ở [backlog](../BACKLOG.md), cần thống nhất trước khi thêm DTO. |
| Mock, local | Kiểm tra từng cờ module. Dữ liệu cục bộ hoặc URL trả về từ PayOS không chứng minh đã ghi hoặc thanh toán. GET subscription chỉ xác nhận quyền hiện tại. |
| Request thừa | Mở editor N trang có 5 + 2N GET khác nhau trong fixture. Không bỏ bước GET xác minh. Cần xem xét tải gộp slot và từ vựng. |

HTTP dùng hạn 30 giây thông thường, 120 giây cho FormData hoặc blob. Web báo lỗi cho phản hồi HTML hoặc JSON hỏng ở luồng JSON. Nếu server có thể đã ghi, kiểm tra lại trước khi gửi tiếp.

## S7 · 23/12/2026 · main d95cf4b sau khi bỏ thay đổi local

Ưu tiên mục này khi khác các snapshot cũ. Chạy `npm run check:routes` từ FE để so khớp method và mẫu đường dẫn với các controller trong repo BE bên cạnh. Có thể truyền đường dẫn repo khác sau `--`. Kiểm tra tĩnh tìm thấy 165 mẫu FE, 196 mẫu BE, không còn mẫu FE lệch. Số này gồm cả route được phép nhưng chưa dùng, không kiểm tra DTO, quyền và deploy.

- Refresh dùng POST `/api/auth/refresh-token` với Bearer của cùng phiên và JSON chứa refreshToken. BE đặt [Authorize]. FE chủ động refresh khi gần hết hạn, thiết bị ngủ quá hạn vẫn có thể phải đăng nhập lại.
- Báo cáo dùng PATCH `/api/content-reports/{id}` với targetType, targetId, reason gốc và status. Admin nhận 0 → 1, xử lý 1 → 2 hoặc 3 rồi GET xác nhận. Không có decisionNote, reviewedAt, restoreTargetOwner hay hideStory trong DTO. Không có GET target-preview cho nhân vật. GET /characters/{id} dành cho Parent. Cần BE kiểm soát quyền và chuyển trạng thái.
- Admin có GET all-stories nhưng thiếu PUT visibility. Không dùng DELETE hoặc unpublish thay thế. Parent lấy trang qua GET `/api/storypage-template/pages/{storyId}`, lọc Active. Thiếu characterTypeName trong CharacterApprovalDto. Việc duyệt bản vẽ độc lập với RequiresParentApproval khi thay vai.
- Không có POST upload/content-manager-audio. Trang truyện dùng PUT multipart audioFile, từ vựng dùng URL. Lookup gói dùng GET `/api/subscription-plans/plan-code/{code}`. Kết quả quiz theo bé vẫn dùng child-quiz-answers/child-profiles/{id}. Bỏ các mẫu reading-logs/.../quiz-answers, mappings/child và published không có ở main.
- Chưa gọi API thật. [Danh sách cần BE xác nhận](../BACKLOG.md).

## S6 · 23/12/2026 · Kiểm thử trên fixture

BE tham chiếu `d95cf4b`. Kiểm tra GET graph với lỗi 400, 401 sau refresh thất bại, 403, 404 và 503. FE giữ mã lỗi và không gọi publish. Mất mạng khi tạo giọng đọc không thay lời kể cũ. Đã kiểm tra GET → PUT → GET khi lưu phụ đề và tải lại sau áp dụng audio. [Số request](../roles/CONTENT_MANAGER_SAVE_PERF.md) được đo trên máy. Chưa xác nhận staging hay production.

## S5 · Lịch sử lời kể từ phụ đề · d95cf4b · route đã bỏ ở bd129b8

`AudioController.GeneratePreview` nhận `POST /api/audio/azure` với Content-Type application/json và body là chuỗi JSON, ví dụ `"Mèo đi học."`. Thành công trả file audio/mpeg. `AzureTtsService.GenerateAudioAsync` dùng vi-VN-HoaiMyNeural. FE gửi token qua HTTP client và đọc Blob cả sau refresh. Cần BE xác nhận phân quyền, quota, giới hạn văn bản và cấu hình Azure trên môi trường đích. Chưa xác nhận runtime.

Chỉ khi áp dụng mới gửi `audioFile` trong PUT trang, đọc lại URL rồi lưu track với durationMs qua autosave. Giới hạn file 25 MB là kiểm tra FE đang dùng. Nếu PUT có kết quả chưa rõ, cần tải lại để xác minh trước khi ghi tiếp.

## S1–S3 · 23/12/2026 · BE local d95cf4b

Phần này thay cho các mô tả cũ về truyện, trang, slot và quiz. Đã đối chiếu source và fixture, chưa xác nhận deploy. Mọi đường dẫn dưới đây có tiền tố `/api`.

| Thao tác | Contract đã đối chiếu |
| --- | --- |
| Cấu hình nhánh | PUT `/storypage-template/{pageId}` kèm trường đã sửa trong IsStartPage, IsEndingPage, ChoicePromptText, choicePromptAudioFile. Giữ false. Đọc lại theo ID và kiểm tra kết quả, kể cả khi gửi câu dẫn rỗng. Bật kết thúc sẽ xóa cả câu dẫn lẫn audio câu dẫn. |
| Lựa chọn | POST `/story-pages/{pageId}/choice` và PUT `/story-choices/{id}` multipart với targetPageId, choiceText, displayOrder, requiredCanFly, requiredCanSwim, audioFile và iconFile tùy chọn. DELETE `/story-choices/{id}` xóa cứng. Mỗi lần ghi đọc lại GET `/story-pages/{pageId}/choices` theo ID, cập nhật cache trang nguồn. Khi kết quả không rõ, dừng để tải lại. |
| Tạo truyện | POST `/story-template` nhận cả `ageGroup` qua multipart. BE gán Draft. Không cần PUT riêng cho nhóm tuổi. |
| Cập nhật | PUT `/story-template/{id}`, `/story-role/{id}`, `/story-quiz/{id}/with-image` dùng multipart. PUT `/story-slots/{id}` dùng JSON. Bốn DTO có status không nullable. Dùng trạng thái của bản ghi đang sửa, giữ cả 0. Thiếu hoặc không nhận diện được thì dừng. Giữ `requiresParentApproval` khi sửa vai. |
| Sơ đồ CM | GET `/storypage-template/{storyId}/graph` trả `storyTemplateId`, `isGraphValid`, `validationWarnings`, `nodes`. Mỗi node dùng `pageId`, `pageNumber` và `outgoingChoices[].targetPageId`. Chỉ dùng cho CM, không dùng cho Parent. |
| Vòng đời | POST `/story-template/{id}/publish` và `/unpublish` là thao tác riêng. DELETE là xóa mềm. FE kiểm tra bìa và nội dung, lấy graph mới sau khi xác nhận. Lỗi tải, sai ID, thiếu trang, cảnh báo hoặc sơ đồ không hợp lệ đều chặn POST. BE vẫn chạy `StoryGraphValidator.Validate` khi publish. Sau POST, FE đọc lại trạng thái và làm mới danh sách cùng preview. |
| Trang | GET `/storypage-template/all-pages/{storyId}` và `/storypage-template/page/{id}` có `isStartPage`, `isEndingPage`, `choicePromptText`, `choicePromptAudioUrl`, `outgoingChoices`. PUT `/storypage-template/{id}` giữ status từ GET. Khi sửa nội dung thông thường, bỏ qua cờ và câu dẫn, không gửi danh sách lựa chọn. `file` là ảnh nền, `audioFile` là lời kể, `choicePromptAudioFile` dành riêng cho câu dẫn. Reorder chỉ thay số trang. |
| Quiz CM | GET `/story-template/{storyId}/all-quizzes` một lần mỗi lần tải editor, gồm cả Draft. POST `/story-pages/{pageId}/quizz` với `questionText`, nhiều trường `options`, `correctOptionIndex` từ 0, `questionPicUrl` hoặc `file`, `audioFile` nếu có. PUT như trên, không đổi trang. DELETE `/story-quiz/{id}`. Âm thanh đọc từ `questionAudioUrl`. BE tạo quiz, role và slot ở Active ngay cả khi truyện Draft. |
| Liên kết | Quiz và slot dùng `storyPageTemplateId`. Slot cũ dùng `storyPageId` hoặc trang của GET khi ID rỗng. Mỗi vai tối đa một vị trí trên trang. Quiz cũ thiếu ID chỉ ghép khi đúng một trang có `quizExtensions[quizId]`. Không gán theo số trang. Mâu thuẫn được giữ để kiểm tra, không tự di chuyển. |
| Từ vựng | GET/POST `/story-pages/{pageId}/vocabularies`, PUT/DELETE `/story-vocabulary/{id}`. `wordVi` mới hoặc thay đổi phải xuất hiện trong rawText đã lưu, NFC, giữ dấu và không phân biệt hoa thường. `audioUrl` ánh xạ AudioUrlVi, gửi chuỗi rỗng để xóa có chủ đích. Sửa nghĩa giữ audio hiện có. |

Xem [báo cáo S1](../plans/CM_BRANCHING_S1.md) về quyền, migration, tình huống lỗi và kiểm thử. Các snapshot phía dưới là lịch sử.

## Snapshot — 13/12/2026

Backend main đã fast-forward `535099c → 0b3780c` (PR #71, commit `ee7d064`). Giữ nguyên 14 file tracked sửa cục bộ và một migration untracked có sẵn; không tạo migration, deploy hay gọi API mutation. Hash chỉ đại diện committed source, không đại diện toàn bộ working tree hoặc Render.

Delta mới chỉ gồm `ICharacterRepository.cs` và `UserStoryCharacterMappingService.cs`: thêm khai báo `GetByIdIncludeCharType` và chuyển AddAsync sang method này. Repository include `AICharacterGenerate`; CharType vẫn được lấy bằng repository riêng. Lỗi thiếu Include đã được xử lý ở source main; chưa xác minh runtime, quan hệ AI null vẫn chưa có guard riêng.

**Khác biệt nghiệp vụ:** main vẫn đặt Pending nếu role.RequiresParentApproval, ngược lại NotRequired. Sửa đổi cục bộ có sẵn luôn đặt NotRequired và đã được giữ lại sau pull. Không coi việc bỏ duyệt là thay đổi đã merge/deploy. FE hiện tạo/sửa role gửi sensitive=false; hai form không còn lựa chọn duyệt. Cần thống nhất release với BE, nhất là role cũ có RequiresParentApproval=true.

AddAsync vẫn yêu cầu Character Approved, Category bằng nhau, CanFly/CanSwim bằng chính xác cả true lẫn false. Thông báo bay/bơi vẫn đảo; chưa kiểm tra AllowCustomCharacter; Update vẫn map DTO trực tiếp mà không chạy lại điều kiện của AddAsync.

Không có endpoint/DTO mới trong lần pull này. Các route mapping vẫn GET/POST `/api/user-story-character-mappings`, GET/PATCH/DELETE `/{id}`, GET `/character/{charId}`, GET `/generate-story/{generateStoryId}`. POST nhận GeneratedStoryId, StoryRoleTemplateId, CharacterId; không thay GeneratedStoryId bằng StoryTemplateId.

## Delta Backend 05/12/2026 — `main` b9765c7

Source mới hơn snapshot `84df1d6` bên dưới. Đã pull hai commit `efde163` và `b9765c7`; giữ các sửa đổi Backend cục bộ. Swagger runtime 05/12 xác nhận path dashboard và schema đăng ký/Child update mới; chưa thử role bằng token hoặc response nghiệp vụ.

| API/DTO | Contract source mới | FE hiện tại và lưu ý |
| --- | --- | --- |
| GET `/api/admin/dashboard/stories?topLimit=10` | `Admin,admin,ContentManager,content manager`; `DashboardStoriesDto` từ commit `b9765c7` không đổi | Service tổng hợp toàn hệ thống, không lọc `CreateBy` hoặc khoảng ngày. `mostReadStories` là top toàn thời gian, không phải mọi truyện của CM. FE CM chưa nối. |
| GET `/api/admin/dashboard/reading?fromDate&toDate&groupBy=day|month` | Cùng quyền Admin/CM; `DashboardReadingDto` không đổi | Service lọc thời gian theo `ReadingLog.CreatedAt`/quiz nhưng không lọc tác giả truyện. Các số tổng, completion và `readingByTime` là toàn hệ thống. FE CM chưa nối. |
| Sáu GET dashboard còn lại | Chỉ `Admin,admin` | Không dùng token CM cho `overview`, `revenue`, `subscriptions`, `users`, `ai-credits`, `moderation`. |
| POST `/api/auth/register/parent` | `RegisterParentDto.Username?: string`; BE sinh username từ email, thêm hậu tố số nếu trùng | FE register vẫn yêu cầu/gửi username; BE ghi username tự sinh. Không dùng giá trị form làm tên đăng nhập sau đăng ký nếu chưa GET xác nhận. |
| POST `/api/auth/register/child` | Thêm `ageGroup?: "Ag6to7"|"Age8to10"|"Age11to12"`, mặc định `Ag6to7`; `gender?: boolean` | FE hiện chỉ gửi `username`, `password`, `nickName`, nên age mặc định và gender null. Giá trị age khác enum hợp lệ bị từ chối. |
| GET/PUT `/api/child-profiles/{id}` | `ChildProfileDto.gender: bool?` đọc từ `User.Gender`; update nhận `gender?: bool` và cập nhật User liên kết | FE mapper/form chưa gửi/hiển thị trường mới. `null`/bỏ trống không xóa gender cũ vì service chỉ ghi khi `HasValue`. |
| POST Admin tạo user | `AdminCreateUserDto.Username?`; có email thì BE tự sinh username, không email thì bắt buộc username | FE form Admin cần diễn giải đúng nguồn username và kiểm tra response. |

Đường dẫn `/api/admin/dashboard/*` giữ nguyên prefix dù hai action được mở cho CM. Cấp quyền gọi chưa tạo thống kê riêng cho CM; muốn báo cáo “truyện của tôi” cần Backend lọc theo CM và trả hiệu quả đầy đủ theo StoryTemplate, có phạm vi ngày nhất quán. Xem [phân tích hiệu quả nội dung](CONTENT_STATISTICS.md).

**Audio source/runtime:** `UploadController.cs` trong Backend working tree có `POST /api/upload/content-manager-audio`, nhưng Swagger runtime 05/12 **không liệt kê** route này. `PUT /api/storypage-template/{id}` có multipart `audioFile` và lưu audio narration của trang; FE Story Editor dùng route này. Audio từ vựng cần một URL audio độc lập, không được dùng page PUT vì sẽ thay narration. Cần BE deploy endpoint upload độc lập rồi xác minh `audioUrl` trước khi coi upload audio từ vựng hoạt động.

> **Source re-audit 03/12/2026, Backend `84df1d6`:** `StoryPageTemplateController.cs:21` chỉ có `GET /api/storypage-template/pages/{storyId}` cho danh sách trang đọc; không có `/published/{storyId}` hay `/pages/by-story/{storyId}`. Repository lọc `Status != Inactive`, không kiểm tra trạng thái story cha. Parent FE mặc định `pages` và lọc `Active` phía client. Các đoạn phía dưới về `/published` là ghi chép lịch sử, không còn là contract source hiện tại. BE cần route đọc chỉ trả Active của story Active và chặn direct GET trang/role/slot chưa phát hành. Chưa xác minh release trên Render.

## Snapshot hiệu quả nội dung Content Manager — 03/12/2026 (trước khi cấp quyền CM)

Đã đối chiếu source BE `84df1d6` (khớp remote HEAD) và Swagger trực tiếp: chưa có API thống kê dành cho CM. FE chỉ đọc danh mục thật từ `GET /api/story-template/all-stories`, lọc `createBy` theo tài khoản; không gọi dashboard Admin, không dùng fixture hiệu quả. Xem [bảng endpoint/quyền/field, ngữ nghĩa ReadingLog, contract GET đề xuất và phạm vi bị chặn](CONTENT_STATISTICS.md).

## Đối chiếu source 03/12/2026

Backend được đọc tại `main` `84df1d6`; FE Web bắt đầu rà ở `877e28d`, workspace hiện ở `b807c6b` cùng các thay đổi chưa commit. `POST /api/child-vocabulary-progresses/mark-learned` nhận `{vocabularyTemplateId,childProfileId?,isLearned}` và trả `ChildVocabularyProgressDto` với `isLearned`, `totalListenCount`; `/quiz-attempt` không còn. Summary có `totalVocabulariesTracked`, `totalLearnedVocabularies`, `totalUnlearnedVocabularies`, `totalListenCount`, `vocabularies`. Web Parent đọc các field này, Mobile gửi mark-learned khi bé đánh dấu đã hiểu. Chưa xác nhận release Backend.

Danh sách bé Web đang gọi `GET /api/parent-profiles/child?parentId=<User.Id>`; Backend lọc theo query này. `GET /api/child-profiles` trong service hiện lấy tất cả hồ sơ, không phải danh sách theo JWT. `.env.production` hiện đặt `real` cho subscription, content reports và WF-05. Các nhận định khác ở các mốc ngày cũ bên dưới là lịch sử, không mô tả trạng thái hiện tại nếu mâu thuẫn với mục này.

## Hiệu năng lưu trang — FE 02/12/2026

Không đổi endpoint/payload: lưu trang vẫn GET detail trước PUT và GET detail sau PUT để kiểm tra text/status/composition, cùng URL mới khi gửi file. Khi editor đã có cache hợp lệ, GET xác nhận cập nhật đúng trang/extension trong cache, không GET toàn truyện; vẫn refetch nếu overlay cũ che dữ liệu server hoặc thiếu cache. PUT slot theo sau bởi GET slots của đúng trang để xác nhận tọa độ/scale/flip. Chưa có batch save/revision/ETag; số đo intercept development và giới hạn nằm tại [báo cáo hiệu năng lưu](../roles/CONTENT_MANAGER_SAVE_PERF.md), chưa đo latency Backend thực tế.

## FE caller sản phẩm bổ sung — 01/12/2026

- Danh sách bé: FE hiện gọi `GET /parent-profiles/child?parentId=<User.Id>`. `GET /child-profiles` không được dùng làm danh sách theo JWT. `GET /auth/profile` cho Subscription ưu tiên `parentProfile.id`, sau đó field cũ/User ID.
- Kho ảnh CM: `GET /upload/content-manager-images` trả `string[]` URL theo CM. FE real đã nối; khi GET lỗi, các ảnh nguồn truyện/local upload vẫn hiển thị kèm cảnh báo. Không có ID/loại/tên/xóa từ gallery response.
- Cài đặt bé: `GET/PUT /child-profiles/{id}/allowed-themes` với `{themeIds: UUID[]}` và `/story-recommends` với `{storyTemplateIds: UUID[]}`. PUT trả message; FE GET lại mảng DTO để xác nhận ID. Reader Parent dùng cùng route để đề xuất cho nhiều bé, mỗi bé là một PUT riêng.
- Tủ truyện bé: `GET /generated-stories/child-profiles/{id}` trả GeneratedStoryDetailsDto, có template ID/status nhưng không có title/cover; FE ghép từ `GET /story-template/stories` hoặc completed log. `GET /reading-logs/child-profiles/{id}/completed` trả CompletedReadingLogDto gồm title, cover, thời gian hoàn thành. FE chỉ đọc; chưa có reader generated story Web.
- Đã thêm các route trên vào FE allowlist. Ba ca intercept qua; chưa xác nhận runtime/phiên bản deploy. [Kế hoạch còn mở](../plans/PRODUCT_COMPLETION.md).

## FE caller mới — 01/12/2026

`src/features/admin/services/adminDashboardService.js` gọi 8 dashboard GET và map `AdminOverviewPage`; reports queue vẫn đọc `/content-reports`. `src/features/parent/services/childLearningService.js` khai báo tất cả route usage/vocab mới; `LiveChildProgressPage` dùng các GET và PUT reset với refetch, không tự gửi POST event Child. FE kiểm tra `childProfileId` trong response để tránh hiển thị nhầm bé; điều đó không thay owner gate BE. Build/lint source FE qua, chưa xác nhận request/runtime trên Render. Các rủi ro BE trong bảng dưới vẫn mở.

## Delta source Backend — 01/12/2026, `587eba1`

| Nhóm | Contract trong source | Giới hạn / việc cần xác nhận |
| --- | --- | --- |
| Admin dashboard | 8 GET `/api/admin/dashboard/{overview,revenue,subscriptions,users,stories,reading,ai-credits,moderation}`; class `[Authorize(Roles="Admin,admin")]`. Overview trả 7 metric `{currentPeriod,previousPeriod,totalAllTime,growthPercentage}`; revenue từ payment `Success`; các GET theo kỳ nhận `fromDate,toDate`, revenue/users/reading/ai-credits thêm `groupBy=day|month`; stories có `topLimit` mặc định 10. | FE hiện có caller `adminDashboardService.get(section)` và `getReports()`. `moderation.pendingRestrictedKeywordsCount`/`pendingProhibitedThemesCount` tính **Draft + Pending**, không phải riêng hàng chờ Admin. Date filter mặc định 30 ngày, giá trị đảo chiều được tự đổi; BE cần xác nhận timezone và nguồn dữ liệu trên release. |
| Child daily usage | `POST /api/child-daily-usage-logs` (Child/Parent) nhận `{childProfileId?,logDate?,addedDurationSeconds,addedCharacterCreatedCount,addedStoryReadCount}` và cộng dồn; GET `/child-profiles/{id}/today`, `/by-date/{logDate}`, `/child-profiles/{id}?fromDate&toDate`; `PUT /child-profiles/{id}/reset-daily-limits` Parent. Ngày là `yyyy-MM-dd` theo UTC+7 trong service. | FE Parent đã nối GET/PUT reset, POST có adapter nhưng chưa tự phát sự kiện. POST chấp nhận ngày client chọn, chỉ từ chối số âm; không có event ID/idempotency. Tạo nhân vật đã tự tăng `CharacterCreatedCount`; client POST cùng lượt có thể tăng đôi. Reset hạn mức không reset nhật ký hôm nay, lần POST sau có thể trừ lại. Owner check không fail closed nếu JWT ID/profile không nhận diện được. |
| Child vocabulary progress | `POST /api/child-vocabulary-progresses/listen` nhận `{vocabularyTemplateId,childProfileId?,listenIncrement}`; POST `/quiz-attempt` nhận `{vocabularyTemplateId,childProfileId?,isCorrect}` (Child). GET `/child-profiles/{id}` tổng quan, `/vocabularies/{vocabularyId}`, `/stories/{storyId}`, `/story-pages/{pageId}` (Parent/Child); `PUT /{id}/reset` (Parent/Child). DTO có số lượt nghe, attempts, đúng/sai, accuracy, mastered và metadata từ vựng/truyện. | FE Parent đã nối GET/PUT reset, POST Child có adapter nhưng chưa có màn gửi event. POST quiz nhận `isCorrect` do client tự khai, không liên kết câu trả lời/scoring server. Mỗi lần POST cộng dồn; chưa thấy idempotency. Owner check có nhánh fail open khi không nhận diện JWT ID/profile. Story/page GET cần xác minh status/quan hệ story khi đọc trực tiếp. |
| StoryTemplate | `GET /api/story-template/all-stories` thêm role Admin bên cạnh ContentManager. | Chỉ role trên action thay đổi; không đóng các vấn đề detail/published và quyền ở delta 27/11. |

Ba nhóm mới đã có FE caller như delta ở đầu file; Swagger/Render và runtime chưa được kiểm chứng. Controller/service mới đọc từ working tree có thêm local changes ở các file khác; không đồng nhất local với commit deploy. Các delta cũ bên dưới là lịch sử khi có khác biệt.

## WF-05 — danh mục áp dụng cho Content Manager — 01/12/2026

- Local source `RestrictedKeywordController.GetAll` và `ProhibitedThemeController.GetAll` trả HTTP 200 với `List<RestrictedKeywordDto>` / `List<ProhibitedThemeDto>`; route là GET `/api/restricted-keywords` và GET `/api/prohibited-themes`. `RestrictedKeywordService.GetAllAsync` / `ProhibitedThemeService.GetAllAsync` map kết quả `GetAllAsync()`; generic repository thực thi `_dbSet.ToListAsync()` không lọc. DTO kế thừa `{id,createdAt,createBy,updatedAt,updateBy}` và trả các field quy tắc `{keyword|name,description,matchType,severityLevel,action,status}`. Enum `CommonStatus`: Draft=0, Pending=1, Active=2, Inactive=3, Archived=4.
- **Authorization/data exposure gap:** hai controller không khai báo `[Authorize]`; `Program.cs` không khai báo fallback policy. Source GET vì vậy không buộc xác thực theo các action này, đồng thời response chứa bản ghi mọi owner và mọi status, kể cả Draft/Pending của CM khác. Đây là kết luận từ source local, chưa thay cho kiểm tra release/runtime. FE chỉ lọc danh mục thành Active và đề xuất cá nhân theo `CreateBy`; lọc FE không phải security boundary. Cần BE enforce auth/role và owner/status policy, thiết kế response phù hợp với cả shared active catalog và personal proposals.
- FE Content Manager dùng lại `moderationRuleService.list({kind})` cho hai mục đích; danh mục áp dụng chỉ lọc `status === 2`, có search trên field hiển thị, count, loading/empty/error/retry và chỉ đọc. `Đề xuất của tôi` tiếp tục lọc `CreateBy` theo user; chỉ Draft của user có action sửa. Duplicate preflight vẫn đọc list hiện tại. Sau POST/PATCH + GET detail read-back, query list được invalidated/refetch; kết quả write chưa rõ tiếp tục dùng GET-only reconcile.
- `.env.production` đặt `VITE_WF05_MODERATION_API_MODE=disabled`; flag mechanism không đổi. Không gọi POST/PATCH/DELETE lên môi trường thật và không sửa Backend/migration trong delta này. UI tests dùng local Vite + API interception, không gửi yêu cầu tới Render.

## Delta Backend vừa pull — 27/11/2026, `main` `f0e1ffb`

| API/luồng | Source hiện tại | Giới hạn cần nghiệm thu hoặc BE xử lý |
| --- | --- | --- |
| `GET /api/story-template/stories` | Repository chỉ trả `Status=Active`. Với JWT Child có ID parse được và profile tồn tại, service lọc theo **AllowedThemes hoặc StoryTemplateRecommends** nếu một trong hai có phần tử. | Hai collection cùng rỗng = không lọc, không phải chặn tất cả. Child ID thiếu/sai hoặc profile không tìm thấy cũng không lọc. Không suy diễn đây là entitlement server hoàn chỉnh. |
| `GET /api/story-template/stories/education-theme/{id}` | `[FromRoute(Name="id")]` sửa binding `EduThemeId`; repository chỉ trả Active. Child có AllowedThemes khác rỗng mà không chứa theme sẽ nhận `[]`. | Route này chỉ xét AllowedThemes, không xét StoryTemplateRecommends; truyện được gợi ý ngoài theme có thể xuất hiện ở list tổng/detail nhưng vắng ở list theo theme. Cần BE chốt policy. |
| `GET /api/story-template/stories/{id}` | Child bị lọc theo hợp AllowedThemes/recommendations khi có cấu hình. | Service vẫn chỉ loại `Inactive`, nên Parent/role khác có thể GET trực tiếp story Draft/Pending/Archived. Child không có cấu hình cũng có thể GET các trạng thái này. Cần BE gate Active cho reader và test deep link. |
| Job hết hạn subscription | `GetActiveSubscription()` đã bỏ `AsNoTracking()`, entity trả về được EF theo dõi; service đổi `Status=Expired` rồi `CompleteAsync()`. | Lý do `AsNoTracking` cũ đã được sửa ở source, chưa có kiểm thử DB. Count chỉ tăng nếu tìm thấy FREEPLAN; plan thiếu vẫn có thể đổi status mà không trả Parent về Free. |
| Host API | `Program.cs` dùng `app.Run()` thay cho `app.Run("http://0.0.0.0:{PORT}")`. | BE xác nhận `ASPNETCORE_URLS`/cấu hình host và healthcheck trên Render trước khi kết luận deploy chạy được. |

Đối chiếu quyền đọc và đường dẫn hiện tại ở mục S7.

Các bảng 24/11 và snapshot 18/11 bên dưới giữ vai trò lịch sử; khi có khác biệt, dùng delta 27/11 ở trên.

## Delta WF-05 / F-07 — FE source 26/11/2026

- CM `/content/moderation` và Admin `/admin/moderation` dùng API sẵn có: `GET/POST/PATCH /restricted-keywords[/{id}]` và `GET/POST/PATCH /prohibited-themes[/{id}]`. GET list phải trả array hoặc `{items}` đầy đủ; create/update nhận DTO hiện hữu gồm value/name, description, matchType, severityLevel, action, status; PATCH trả 204 nên FE GET lại detail.
- FE lifecycle: CM tạo Draft(0), cập nhật Draft của mình hoặc gửi Pending(1); Admin chỉ xử lý Pending thành Active(2) hoặc trả Draft(0). Admin quản lý Active/Inactive/Archived qua màn catalog. Payload lấy các field mới nhất từ GET detail và chỉ thay status khi duyệt.
- DTO kế thừa `CreateBy`; FE so sánh field camelCase/PascalCase với ID user hiện tại. CM chỉ thấy/sửa record có owner khớp. API list chưa owner-scoped; FE filter không phải biện pháp bảo mật. Nếu owner thiếu hoặc sai, UI ẩn record và khóa sửa.
- Duplicate check FE chuẩn hóa NFC, trim, không phân biệt hoa thường, trong cùng loại resource ở Draft/Pending/Active. Đây là preflight trên kết quả list, không thay unique constraint hoặc chống race trong BE.
- Với keyword, FE chỉ cho cấu hình Contains(1) + Reject(0). Consumer local `DrawingCharacterService` kiểm tra ý tưởng nhân vật bằng substring nhưng hiện tải toàn bộ keywords và không lọc `Status == Active`; vì vậy Draft/Pending cũng có thể ảnh hưởng nếu kết nối bản BE này. ProhibitedTheme chưa có consumer local được xác minh, nên Active chỉ xác nhận trạng thái record. Không có endpoint lưu quyết định/reviewer/note/version; UI không tạo các field đó.
- Write được kiểm tra bằng GET detail và so khớp trạng thái/nội dung. Nếu POST/PATCH đã được nhận nhưng read-back timeout hoặc không khớp, FE giữ thao tác ở trạng thái cần đối chiếu và không tự gửi lại. Runtime, auth/owner scope, duplicate race, audit và hiệu lực theme còn yêu cầu BE.
- `VITE_WF05_MODERATION_API_MODE` mặc định `disabled`; `.env.development` được bật `real` ngày 27/11 để thử flow cơ bản theo yêu cầu, `.env.production` vẫn khóa. Development trỏ Render nên mutation từ UI ghi vào host đó. Cờ này chỉ khóa hai màn WF-05, không khóa API BE hoặc các màn catalog Admin cũ. Quyền/owner, lifecycle và keyword consumer vẫn chưa được BE sửa/xác minh.

## Sửa kết nối reader — 26/11/2026

Reader hiện dùng cố định pages theo S7.


## Delta source Backend — 24/11/2026, `main` 3c1e02f

### Frontend hiện đang gọi gì — kiểm tra source 24/11

- `src/features/parent/services/parentProfileService.js`: list dùng `GET /parent-profiles/child?parentId=<user.id>`, không dùng `GET /child-profiles` mới scope theo JWT; detail/update dùng `GET/PUT /child-profiles/{id}`, PUT chỉ gửi nickname/age/reading level/daily caps và đọc lại detail. Mapper giữ hai collection mới qua spread nhưng không chuẩn hóa/hiển thị chúng.
- Không có caller hoặc route trong `src/lib/api/backendRoutes.js` cho `/child-profiles/{id}/allowed-themes` và `/story-recommends`; FE chưa thực hiện GET/PUT hai collection. Không diễn giải source BE mới là tính năng Parent/Mobile đã nối.
- `parentSubscriptionService.js` vẫn lấy `parentProfile.parentProfileId` rồi fallback `profileUserId`, chưa ưu tiên `parentProfile.id` của DTO mới. Chỉ `.env.development` bật subscription real; `.env.production` disabled. `ParentPlanPage` đọc `subscriptionPlanId`/`currentPlan` từ Auth profile.
- `parentPaymentService.js` gọi `POST /payments/create-checkout`; `ParentPaymentReturnPage.jsx` chỉ refresh auth profile, không kiểm tra order status. Webhook mới có thể làm read-back plan/credit thay đổi, nhưng FE chưa có bước xác minh giao dịch theo order.

FE audit là kiểm tra source, chưa chạy request runtime trong lượt này. Cần giữ riêng việc FE cần nối với blocker owner/auth BE ở bảng dưới.

Phần dưới mốc 18/11 là lịch sử/snapshot. Source local mới có 12 commit từ `de3209f`; Swagger snapshot 18/11 **không chứng minh** release hiện tại. Các thay đổi local trước pull được giữ; `StoryTemplateRepository.cs` dùng upstream và phiên bản local cũ nằm trong stash `codex-preserve-local-before-backend-pull-2026-11-24`.

| Nhóm | Contract xác nhận trong source mới | Giới hạn cần BE trả lời/xử lý |
| --- | --- | --- |
| Child profile GET | `GET /api/child-profiles` trả toàn bộ cho Admin, theo Parent JWT cho Parent, chính bé cho Child. Detail và 4 GET field lẻ dùng owner lookup | Chưa runtime A/B/Child; Parent list repository không include themes/recommends, cần xác minh nested DTO có đủ dữ liệu hay không |
| Allowed themes | `GET/PUT /api/child-profiles/{id}/allowed-themes`; GET `EducationThemeDto[]`, PUT `{ "themeIds": ["uuid"] }` | PUT xóa collection rồi thêm ID khác nhau; `null`/`[]` xóa hết; Guid rỗng 400, ID không tồn tại 404. GET/PUT không owner-check `{id}` dù có role gate Parent/Child/Admin; P0 IDOR |
| Story recommendations | `GET/PUT /api/child-profiles/{id}/story-recommends`; GET `StoryTemplateDto[]`, PUT `{ "storyTemplateIds": ["uuid"] }` | Cùng replace/clear và owner gap; chưa lọc story Active khi ghi/đọc; không suy ra enforcement lên catalog/Mobile |
| Daily limits | `POST /api/system-jobs/reset-daily-limits`, `X-Cron-Secret`, 200 `{message,updatedProfiles,executedAtUtc}`; reset remaining time/character về daily tương ứng | Chỉ job nội bộ, không gọi từ FE/Mobile; source không chứng minh lịch chạy, timezone hay reset atomic với usage |
| Expired subscription | `POST /api/system-jobs/check-expire-subscriptions`, cùng secret, 200 `{message,expiredSubscriptions,executedAtUtc}` | **Tại mốc 24/11**, `GetActiveSubscription()` dùng `AsNoTracking()` nên chưa thể coi trạng thái Expired đã lưu. Delta 27/11 đã bỏ `AsNoTracking()`; vẫn cần DB test và xử lý count/thiếu FREEPLAN. |
| PayOS webhook | Thành công sau verify: transaction Success, subscription Active, ngày hiệu lực, hủy subscription Active cũ, cập nhật ParentProfile plan/credit, thêm credit log; transaction Success lặp trả true | Đây là sửa source so với 18/11, chưa runtime nghiệm thu. Chưa thấy kiểm tra amount/plan/owner của order trong nhánh webhook; parent/plan không tìm thấy vẫn có thể ghi transaction Success. Cần status Parent-owned và test callback lặp/cạnh tranh |

`ChildProfileDto` nay chứa `allowedThemes: EducationThemeDto[]` và `storyTemplateRecommends: StoryTemplateDto[]`; migration quan hệ đã được thêm. `PUT /api/child-profiles/{id}` Parent vẫn chỉ cho sửa nickname/age/reading level/daily caps, không nhận hai collection này. New GET/PUT collections cần owner gate riêng. Backend source chỉ đọc trong lượt tài liệu.

## Snapshot lịch sử — 18/11/2026

**Ghi nhận cuối lượt:** sau lần rà ban đầu, BE có thêm 2 file unstaged ngoài 24 file staged: `StoryManagementDtos.cs` và `CharacterSlotTemplateService.cs`. Đây là thay đổi từ ngoài lượt cập nhật docs, không do agent sửa. CreateStoryPageTemplateDto thêm DisplayFormat(ConvertEmptyStringToNull=false), BackgroundUrl/CompositionJson thành string mặc định rỗng; update DTO không đổi. Slot service bỏ kiểm tra trùng role trên một page, cho phép nhiều slot cùng role; vẫn kiểm tra page/role cùng story. Chưa xác minh model binding, migration/test hoặc deploy; không đồng nhất các thay đổi local này với schema Swagger đã tải. Khi tích hợp phải định danh animation/extension bằng slot ID, không giả định mỗi role có một slot/page.

BE local HEAD `de3209f645aa4191dba394e15be2295cd38d3c6d` + 24 file staged có sẵn; FE HEAD `ef76104851bcfd7ea39941ed74d24d58b0a313b8` là baseline trước các delta VOC-18 bên dưới. Đợt ghi nhận Swagger 18/11 trước đó chỉ sửa docs; các kết quả runtime/intercept 14–17/11 vẫn là bằng chứng lịch sử, không chứng minh source mới đã deploy.

[Swagger tải 18/11](../../artifacts/swagger-docs-2026-11-18.json): **120 paths / 161 operations**. So với snapshot Admin 16/11: thêm 11 operations, bỏ 0, đổi định nghĩa 6 operations authoring; schema cũng thay đổi, không chỉ route. Không chứng minh local và deploy cùng commit. [Danh mục source + chênh lệch live](ENDPOINTS.md).

## PUB-01 — FE re-audit 18/11/2026

FE hiện gate publish bằng read mới từ server sau xác nhận; yêu cầu cover, ít nhất một page không Inactive, CompositionJson/references hợp lệ, không còn local-only changes, quiz hợp lệ và trạng thái entity có thể được cascade. Theo lựa chọn người dùng 18/11, FE cho phép story Draft/Active/Pending/Archived vì BE chuyển mọi status khác Inactive lên Active, nhưng chỉ khi tất cả child cần đọc là Draft/Active. Child Pending/Archived/unknown và story Inactive/unknown bị chặn trước POST, kèm resource/status để Content Manager xử lý; FE không PUT Active hàng loạt. Sau POST, FE đọc lại story/pages/roles/slots/quizzes; không coi message/count là bằng chứng. Không tự retry POST khi timeout, 5xx, accepted/read-back lỗi hoặc trạng thái con chưa Active. Count bằng 0 vẫn hợp lệ nếu read-back đủ.

BE local `StoryTemplateService.PublishStoryAsync` (source hiện có) chỉ chuyển Draft → Active cho pages/slots/roles/quizzes, nhưng với story thì chỉ từ chối Inactive rồi **đặt mọi trạng thái còn lại thành Active**, gồm Pending/Archived. `validPages` loại Inactive nhưng giữ Pending/Archived; các trạng thái đó không được chuyển Active. Theo lựa chọn người dùng, FE cho phép story Pending/Archived vào POST chỉ khi child cần đọc đều Draft/Active; child Pending/Archived/unknown vẫn bị chặn vì BE không cascade chúng. Read-back sau POST vẫn là điều kiện báo thành công.

Route đọc trang còn lệch: Swagger 18/11 có `GET /storypage-template/pages/{storyId}` (route FE Parent giữ theo snapshot); BE local `StoryPageTemplateController` có `GET /storypage-template/published/{storyId}` cho Parent/Child, `GET /pages/by-story/{storyId}` cho CM/Admin và `/all-pages/{storyId}` cho CM. FE không fallback sang authoring. Gọi Swagger live GET từ API host cấu hình `https://sketch-tale-be.onrender.com` đã timeout trong lượt này; snapshot local là contract mới nhất đọc được, không xác nhận deploy. Runtime publish/read-back không chạy.

BE source reader hierarchy cũng chưa đủ đồng nhất: `StoryRoleTemplateController.GetRolesByStory` không có `[Authorize]`, repository trả status khác Inactive; `CharacterSlotTemplateController.GetSlotsByPage` không có endpoint-level `[Authorize]`, repository trả status khác Inactive; quiz GET được xác thực JWT nhưng repository cũng trả status khác Inactive. Role/slot/page filters trong FE chỉ bảo vệ cách hiển thị, không chặn truy cập trực tiếp. Cần BE gate theo story/page Active và role/slot/quiz Active trên từng endpoint.

**Yêu cầu BE và tiêu chí đóng:** công bố source/version deploy và thống nhất method/path/role cho Parent/Child pages; ghi contract cùng policy đã chốt FE: story Pending/Archived có thể được publish khi child cần đọc Draft/Active; child Pending/Archived không cascade nên phải reject hoặc có xử lý server rõ, không trả Active nếu required content chưa Active. GET reader chỉ trả resource Active thuộc story Active, deep-link Draft/Pending/Archived bị 403/404. Test CM publish hai trang Draft cùng role/slot/quiz, read-back counts (kể cả 0), Parent/Child catalog/detail/reader sạch, Draft direct URL bị chặn, unpublish role đúng, cùng invalid/missing media/refs. Chốt riêng cách sửa published story; source chưa có immutable snapshot/version.

Kiểm tra FE 18/11: suite `content-integration.spec.js` 37/37 passed; lint exit 0 với 21 warnings repo; build thành công, còn cảnh báo chunk JS >500 kB. Đây là test/intercept/build, không phải runtime publish/read-back.

| Thay đổi | Contract xác nhận | Ảnh hưởng / phần còn mở |
| --- | --- | --- |
| Publish/unpublish | Local publish chuyển Draft → Active cho pages/slots/roles/quizzes; cần cover và ít nhất một page != Inactive. Story bị từ chối chỉ khi Inactive, sau đó source đặt Active kể cả story Pending/Archived. Unpublish trả story + con Active về Draft | FE cho phép story Pending/Archived nếu child cần đọc Draft/Active; child Pending/Archived/unknown bị chặn vì không cascade. Runtime/deploy chưa xác minh. `totalPages` đếm mọi page != Inactive. Không có immutable version |
| Publish response | storyTemplateId/title/status/message + totalPages/publishedPagesCount/publishedRolesCount/publishedSlotsCount/publishedQuizzesCount | Counts là số entity được chuyển từ Draft, không phải tổng Active. Unpublish dùng cùng DTO, counts không được gán nên mặc định 0 |
| CM upload | POST background-image, POST content-manager-image và GET content-manager-images | Audio lời kể lưu qua PUT trang. |
| Remove background | POST `/upload/remove-background?folder=...&saveToContentManager=false`, multipart file; JWT, trả `{success,imageUrl}` hoặc 502 nếu dịch vụ không xử lý | jpg/jpeg/png/webp; action không có kiểm tra 10 MiB như upload thường. Cần rõ role/quota/size/folder policy và gallery save khi CM profile chưa tồn tại |
| URL reuse | Create/update story thêm CoverImageUrl; page thêm BackgroundUrl; quiz thêm QuestionPicUrl. Role vẫn có DefaultAssetUrl | File ưu tiên hơn URL. Update giữ URL cũ khi URL rỗng/omitted và không file. Page giữ narration cũ khi không audioFile; không suy CompositionJson được giữ tương tự |
| Vocabulary | POST/PUT body và GET DTO dùng `wordVi`, `meaning`, `audioUrl`; DTO gắn `storyPageTemplateId`. Create yêu cầu từ/nghĩa; create và đổi từ ở update kiểm tra RawText theo FormC + case-insensitive `Contains` | FE map `wordVi`, `audioUrl`; Backend mapping `AudioUrl` ↔ `AudioUrlVi` đã có trong source, chưa runtime-verified |
| Profile IDs | ParentProfileDto/ChildProfileDto kế thừa BaseFieldDto, trả **id**, bỏ field riêng parentProfileId/childProfileId cho định danh chính | Child vẫn có parentProfileId quan hệ. Không còn yêu cầu BE map ParentProfileDto.ParentProfileId cũ. FE child mapper nhận id; subscription vẫn tìm field cũ rồi fallback User.Id, cần ưu tiên profile.id |
| Generated stories | POST `/generated-stories/generate` `{storyTemplateId,childProfileId?}`; GET `/{id}`; GET `/child-profiles/{childProfileId}`; role Parent/Child | Service/repository **chưa owner gate**. Generate chỉ loại template Inactive, vẫn nhận Draft/Pending/Archived. Không nối như library an toàn; không có favorite/hide mutation hoặc snapshot từ ba API này |
| Allowed themes — snapshot 18/11 | GET/PUT `/child-profiles/{id}/allowed-themes`; PUT `{themeIds: UUID[] hoặc null}` | Đã có trong source 24/11; xem delta trên. Chưa owner-check và chưa runtime xác minh |
| Story recommendations — snapshot 18/11 | GET/PUT `/child-profiles/{id}/story-recommends`; PUT `{storyTemplateIds: UUID[] hoặc null}` | Đã có trong source 24/11; xem delta trên. Chưa owner-check và chưa runtime xác minh |

### Vấn đề cần báo Backend/người dùng

1. **VOC-18 / audio:** Mapping tường minh `AudioUrl` ↔ `AudioUrlVi` và endpoint upload đã được thêm vào Backend source; cần build/deploy và xác minh runtime Cloudinary/read-back.
2. **RELEASE-18 (đã cập nhật 24/11):** themes/recommends nay có trong source local; reader snapshot vẫn `/pages/{storyId}` trong khi source `/published/{storyId}`. Cần commit/branch thực tế deploy, response mẫu.
3. **LOCAL-18 (đã cập nhật 24/11):** source mới có `ParentProfile.UserId`; báo cáo thiếu field 18/11 đã hết hiệu lực.
4. **PUB-01 / DOC-API-01:** xem re-audit 18/11 phía trên và delta route 26/11. `StoryTemplateService.PublishStoryAsync` đặt story Pending/Archived Active; child Pending/Archived không cascade; Parent FE source đã chuyển sang `GET /storypage-template/published/{storyId}` theo BE local, nhưng Swagger/deploy vẫn chưa xác nhận; role/slot repositories không gate Active hierarchy. BE cần công bố đúng policy/trạng thái, xác nhận release route và bảo vệ direct reads. FE hide hiện DELETE (Inactive), không tự thay bằng unpublish (Draft) vì khác nghiệp vụ.
5. **PAY-01** Cần xác minh hủy đơn và xử lý webhook trên bản triển khai.

Reading/quiz source hiện đã có controller mới: Child viết POST `/child-quiz-answers`, POST `/reading-logs`, PUT `/{id}/progress`, PUT `/{id}/complete`; Parent/Child đọc quiz history và GET `/reading-logs/child-profiles/{id}/completed`. Start nhận generatedStoryId; progress nhận currentPage/readDurationSeconds, **seconds là lượng cộng thêm**, retry có thể cộng lặp. Kiểm tra quiz thuộc đúng truyện và chỉ số đáp án nằm trong phạm vi.


## Baseline 16/11 và contract kế thừa

Phần này giữ chứng cứ cũ; thay đổi 18/11 ở trên được ưu tiên.

Cập nhật 16/11/2026. BE local HEAD `7849600` + staged modifications; FE HEAD `59d1efb` + working tree. [Snapshot Swagger baseline 14/11](../../artifacts/swagger-parent-2026-11-14.json) có 109 paths/148 operations; ngày 16/11 đã xác minh route Parent child collection trên Swagger live. Không đồng nhất deploy với local. [Ma trận Parent + bằng chứng](../roles/PARENT.md) tách source/intercept/runtime.

Delta deploy: bỏ ba quiz routes cũ dưới `/reading-logs`; thêm POST `/child-quiz-answers`, GET `/child-quiz-answers/reading-logs/{readingLogId}`, GET `/child-quiz-answers/child-profiles/{childProfileId}`; thêm POST `/reading-logs`, PUT `/{id}/progress`, PUT `/{id}/complete`, GET `/reading-logs/child-profiles/{childProfileId}/completed`. FE quiz history đã đổi caller, production disabled vì **GET mới trả 403 với bé thuộc Parent mẫu**. Source local mới đã có các controller này nhưng chưa xác nhận trùng deploy; không nối reading-log mutation bằng Parent hoặc token Child thay thế.

## Cách tra

Prefix runtime `/api`; service FE dùng path không prefix vì base URL đã có. [ENDPOINTS](ENDPOINTS.md) liệt kê method/path/action/quyền khai báo trong controller local. DTO/service/repository quyết định schema, owner/filter và lifecycle. Swagger mô tả 200 không có schema thì đọc DTO/mapping; không tự bịa envelope `{items,total}`.

Quyền ở attribute là một lớp kiểm tra, không phải đầy đủ policy. Kiểm tra cả service/repository và middleware. Các route không có attribute cần rà server policy; không dùng allowlist FE để kết luận an toàn.

## Sai khác cần xử lý trước luồng reader

Audit CM 14–15/11: Swagger live GET vẫn `/storypage-template/pages/{storyId}`. Truyện test “Tôn giáo” Active nhưng response Parent chứa 3 trang Draft, chưa có CompositionJson; reader FE giữ filter Active nên không có trang đọc. Người dùng đang cung cấp lifecycle BE; chưa tự chuyển trang Active hoặc nới filter. Bằng chứng và ma trận action: [Content Manager](../roles/CONTENT_MANAGER.md#runtime-và-yêu-cầu-backend). Đã bỏ tùy chọn upload ảnh phụ qua avatar trong FE; không dùng endpoint đó để né quyền CM.

| Hạng mục | FE / snapshot 12/11 | BE local 13/11 | Kết luận |
| --- | --- | --- | --- |
| Page list reader | FE source 26/11 `/storypage-template/published/{storyId}` | Local `/published/{storyId}` cho Parent/Child, `/pages/by-story/{storyId}` cho CM/Admin; Swagger/runtime release cần xác minh | Source FE/BE đã khớp; giữ production chờ release route + published hierarchy được nghiệm thu |
| Page detail | `/storypage-template/page/{id}` | `/page/{pageId:guid}`, CM/Admin | ID param khác tên không đổi URL; Parent không dùng token CM để đọc |
| Mapping inbox | Không có trong snapshot; allowlist FE còn route local | `/user-story-character-mappings/child/{childProfileId}` có owner/pagination local | Local-only so với snapshot; Character adapter hiện không dùng |
| Plan code lookup | Allowlist `/subscription-plans/code/:plan-code` | Controller `/subscription-plans/plan-code/{code}` | Sửa khi dùng lookup; list catalog hiện đã có ID |
| Composition | Snapshot có nullable string; FE v1 đã wired | DTO + entity + migration + mapping có CompositionJson | Không còn ghi “BE checkout không có field”; runtime round-trip vẫn pending |

## Story/page authoring: request và response

Source BE `sketch_tale.Application/DTOs/StoryManagementDtos.cs`; controller/service cùng tên resource. Multipart không tự đặt Content-Type boundary bằng tay.

| Operation | Request contract local | Response / lưu ý |
| --- | --- | --- |
| POST `/story-template` | multipart EducationThemeId, Title, Description?, CoverImageUrl?, file? | Create DTO **không AgeGroup**, không audit fields; create + update age là hai mutation |
| PUT `/story-template/{id}` | multipart EducationThemeId, Title, Description?, CoverImageUrl?, AgeGroup, Status, file? | Map DTO vào entity; không mặc định partial PATCH |
| POST `/storypage-template/{storyId}/page` | multipart RawText, BackgroundUrl?, CompositionJson?, file?, audioFile? | Page DTO; server gán ID/pageNumber, Draft |
| PUT `/storypage-template/{id}` | multipart RawText, BackgroundUrl?, CompositionJson?, Status, file?, audioFile? | `{message}`; FE GET detail để xác nhận |
| PUT `/storypage-template/{storyId}/reorder-pages` | JSON `{orderedPageIds:[UUID,...]}` | Không trùng, đủ danh sách từ GetPagesByStoryIdAsync; sai → 400 |
| DELETE `/storypage-template/story-pages/{id}` | Không body | 204; **soft delete Inactive**, giảm tổng và đánh lại số trang sau |
| POST `/story-template/{id}/publish` | Không tự thêm version payload | PublishStoryResultDto; source mới cascade Draft → Active; xem mục 18/11 |

Page DTO gồm inherited BaseFieldDto + storyTemplateId/pageNumber/rawText/backgroundUrl/audioNarrationUrl/compositionJson/status. Create/update controller nhận alias imageFile cho file và audio cho audioFile; ưu tiên field chuẩn file/audioFile.

`UpdatePageAsync` gọi `_mapper.Map(dto,page)`; MappingProfile chỉ CreateMap mặc định cho page. **Không có logic preserve-if-omitted rõ ràng cho CompositionJson**. FE phải giữ raw composition khi chỉ đổi text/status, xác minh omitted/null/empty bằng test BE; không giả định bỏ field luôn giữ dữ liệu. BE chưa validate schema v1 hay limit 1 MB: đó là giới hạn FE.

`GetPagesByStoryIdAsync` lọc **Status != Inactive**, gồm Draft/Pending/Active/Archived, dù comment service nói chỉ Active. `GetPublishedPagesByStoryAsync` kiểm tra story Active và lọc pages Active. Reorder dùng tập != Inactive, vì vậy Archived có ảnh hưởng; FE gửi orderedPageIds đầy đủ kể cả Archived theo ma trận CM 14–15/11; cần kiểm thử cùng tập server.

PublishStoryAsync mới cascade Draft → Active cho page/role/slot/quiz; không tạo snapshot/version. Không PUT hàng loạt để thay publish. Xem điều kiện/counts/unpublish tại mục 18/11.

## VOC-18 — Vocabulary API contract và FE delta (18/11/2026)

- Swagger 18/11 và DTO local xác nhận POST `/story-pages/{pageId}/vocabularies` nhận `{wordVi,meaning,audioUrl}`; PUT `/story-vocabulary/{id}` nhận cùng ba field; GET theo page trả array DTO gồm `id`, `storyPageTemplateId`, `wordVi`, `meaning`, `audioUrl`. Prefix runtime là `/api`. Create trả DTO; update trả `{message}` nên FE refetches editor data.
- `VocabularyTemplateService.CreateVocabAsync`: từ và nghĩa bắt buộc; page `RawText` phải không rỗng; `Trim` rồi Unicode FormC; kiểm tra substring `Contains(..., OrdinalIgnoreCase)`; trùng từ cùng page bị từ chối. Không bỏ dấu và không yêu cầu whole-word match.
- `UpdateVocabAsync`: kiểm tra RawText/duplicate chỉ khi `WordVi` khác rỗng và khác từ hiện tại theo `OrdinalIgnoreCase`; cùng quy tắc FormC + `Contains`. Blank `WordVi`/`Meaning` không xóa field mà giữ nguyên; audio `null` giữ nguyên, còn chuỗi rỗng được gán. FE form yêu cầu từ/nghĩa, giữ liên kết page và không đổi hành vi này thành auto-save.
- FE đọc RawText qua GET page trực tiếp từ server trước create/đổi từ; không lấy `page.text` đang có thể chứa draft local. UI yêu cầu lưu trang trước, không tự lưu. API vẫn kiểm tra cuối cùng; lỗi validation hiển thị ở field từ/nghĩa và giữ nguyên form.
- API boundary ưu tiên `wordVi`; chỉ fallback `word` nếu response không có field mới. Theo schema Swagger nullable, `wordVi: null`/`meaning: null` hiển thị thành chuỗi rỗng nhưng không fallback; giá trị sai kiểu như number/object bị từ chối. Domain/UI và fixture demo tiếp tục dùng `word`; không gửi field đó lên API thật. POST/PUT được kiểm tra bằng GET read-back theo ID, từ, nghĩa, audioUrl và page. Nếu GET lỗi hoặc sai giá trị sau mutation thì FE giữ form, đánh dấu mutation đã nhận và không gửi POST lại.
- **Audio cần runtime verification:** Backend source đã map `AudioUrl` ↔ `AudioUrlVi` và cung cấp endpoint upload; cần xác minh trên backend đang chạy cùng Cloudinary credentials.
- Chưa có kiểm chứng runtime thật hoặc mutation dữ liệu BE. Bằng chứng lượt này là source và FE intercept tests; xem test results VOC-18 ở [CONTENT_MANAGER](../roles/CONTENT_MANAGER.md).

## Role, slot, quiz, vocabulary, media

- Role DTO: storyRoleType, roleName, description, allowCustomCharacter, requiresParentApproval, defaultAssetUrl; update thêm status. Create/update multipart + file. GET roles là route khác all-roles (CM). `GET /role/{id}` hiện action tham số `roleId` không khai báo `[FromRoute(Name="id")]`: cần sửa/test binding, không khẳng định detail đọc đúng ID.
- Slot JSON: create storyRoleTemplateId, posX, posY, scale, flipHorizontal; update posX/posY/scale/flip/status. DTO không có rotation/layer/asset riêng; các field đó thuộc [Composition v1](COMPOSITION_V1.md). X/Y quy ước % 0–100 của FE; kiểm tra validation BE trước coi server enforce.
- Quiz: questionText, options[], correctOptionIndex; update thêm status; media theo controller. GET `/story-template/{storyId}/quizzes` dành đọc dưới JWT; `/all-quizzes` chỉ CM. Không yêu cầu Parent gọi all-quizzes. DTO có correctOptionIndex: ẩn đáp án trên UI không phải bảo mật scoring.
- Vocabulary mới: wordVi, meaning, audioUrl, liên kết page; FE real API đã map/gửi `wordVi`, còn model UI/demo giữ `word`. Compatibility fallback và RawText validation được giới hạn tại API boundary; audio read-back đang chờ mapping BE. API authoring không đồng nghĩa learning progress.
- Upload background-image: multipart file, role **`content manager, ContentManager`** ở source 18/11; .jpg/.jpeg/.png/.webp/.gif, tối đa 10 MiB theo controller; trả `{success,imageUrl}`. Upload avatar yêu cầu JWT. Không chuyển sang avatar khi background trả 403 để né quyền.
- Page audioFile là một narration; audio nhiều track nằm ngoài phạm vi hiện tại. JSON manifest không lưu bytes cloud thay cho upload.

## Parent, thanh toán và authorization

Contract Character chi tiết ở [Parent](../roles/PARENT.md), Auth ở [Auth](AUTH.md).

- Daily caps nullable: `ChildProfileService.ApplyUpdateAsync` chỉ ghi khi HasValue; null/omitted giữ nguyên, không xóa giới hạn. FE sửa mô tả và chỉ gửi nickname khi đổi tên nhanh. PUT accepted/GET fail có GET-only recovery. Runtime chỉ GET own child, chưa mutation/A-B.
- Reader giữ CompositionJson, hydrate codec chung và gọi GET roles/slots theo Swagger. Role/slot repositories local lọc `!= Inactive`, controller GET không auth và không kiểm tra trạng thái truyện cha: BE cần published hierarchy gate. FE filter Active không thay bảo mật server. Runtime Parent đọc role/slot của truyện Active; chưa chứng minh draft bị chặn.
- Quiz local `GetQuizAnswersByReadingLogIdAsync` thiếu owner check Parent; collection có check nhưng dựa ParentProfileId == JWT UserId. Submit fallback DTO khi không tìm được Child JWT, chưa check quiz thuộc generated story và upper bound options. Đây là local; deploy quiz controller đã đổi, cần source release đối chiếu 403.

- ChildProfileController/Repository local có staged attempt thêm scope Parent/Child; repo hiện tham chiếu `ParentProfile.UserId` dù entity chỉ có `ParentProfile.Id` liên kết User, nên chưa build-verified và không được coi là owner gate hoàn chỉnh. Parent update trong staged service chỉ nickname/targetAgeGroup/readingLevel/daily caps, không ghi remaining counters.
- CreditTransactionLogController, SubscriptionController, ParentProfileController không khai báo Authorize; các service đã đọc không có owner gate tương ứng. SEC-01: sửa quyền server, không đọc list rồi lọc client. Theo yêu cầu người dùng, FE chỉ bật subscription GET trong `.env.development`, ưu tiên ParentProfileId từ `/auth/profile`; nếu field thiếu/Guid.Empty thì dùng User.Id sau khi xác minh `/auth/profile`, vì entity/repository local xác nhận `ParentProfile.Id == User.Id`. DTO 18/11 đã chuyển định danh sang `id`; yêu cầu mapping field ParentProfileId cũ đã hết hiệu lực. FE cần đọc profile.id; auth/owner scope vẫn mở. FE từ chối response sai owner/session nhưng đây không phải kiểm soát bảo mật. Production vẫn disabled.
- Parent child collection theo Swagger live là `GET /parent-profiles/child?parentId={uuid}`; response source là `ChildProfileDto[]`. FE source đã chuyển caller sang route này, lấy ID từ `/auth/profile`, và đổi query key để bỏ cache của route sai. Runtime GET trước sửa xác nhận Parent mẫu nhận `kietlac` qua `GET /child-profiles`, còn route đúng trả danh sách riêng; UI sau sửa chưa runtime recheck. BE source collection đúng vẫn chỉ lọc query `parentId`, không ràng buộc ID đó với JWT; yêu cầu BE role/owner gate vẫn mở. Swagger global Bearer không chứng minh action đã kiểm tra ownership.
- POST payments/create-checkout: Parent JWT, CreatePaymentDto, response `{checkoutUrl}`. FE return giữ trạng thái chờ và GET `/auth/profile` để làm mới profile; return URL không chứng minh payment thành công. GET status theo order chưa expose trong PaymentController, dù service có GetByOrderCodeAsync. FE không được tự gọi method service như URL đã có.
- PATCH payments/cancel-paymentlink: Authorize nhưng service chỉ tra orderCode, không kiểm tra Parent. Body `{orderCode,code}`; Pending + code==0 → Failed, xóa subscription. Chưa thấy gọi hủy PayOS trong method này. Giữ orderCode int64 dạng chuỗi nội bộ; chỉ serialize số khi an toàn theo contract.
- POST payments/webhook là BE/PayOS; FE không gọi. Source local `PayOsService.ProcessWebhookAsync` xác minh PayOS rồi set PaymentTransaction Success và Subscription Active, nhưng không cập nhật `ParentProfile.SubscriptionPlanId`; `SubscriptionService.UpdateSubscriptionForSuccessPayment` có logic cập nhật plan nhưng không được gọi từ webhook. Vì `ParentPlanPage` hiển thị plan từ auth profile và Subscription API đang disabled, Parent vẫn có thể thấy Free sau payment. Cần cập nhật nguyên tử/idempotent entitlement ở webhook và GET status Parent-owned; return URL không chứng minh đã trả tiền. Bản deploy và callback lần giao dịch trong ảnh chưa được xác minh.
- Character accept/cancel-preview không có Authorize action/controller; service so sánh child ID do client truyền. SEC-02 cần JWT/owner enforcement, đặc biệt hoàn quota.

## Enum và yêu cầu mở

Source `sketch_tale.Domain/Enums/DomainEnums.cs`: CommonStatus 0 Draft/1 Pending/2 Active/3 Inactive/4 Archived; CharacterStatus 0 Preview/1 Pending/2 Approved/3 Rejected/4 Hidden; ParentApprovalStatus 0 NotRequired/1 Pending/2 Approved/3 Rejected. TargetAgeGroup 0 Ag6to7/1 Age8to10/2 Age11to12; ReadingLevel 0 Beginner/1 Intermediate/2 Advanced. DTO ChildProfile dùng một số giá trị **string**, không gửi enum số đồng loạt.

Đề xuất capability không phải endpoint hiện có: entitlement/usage, revision/reject reason/sensitive permission, library/progress đầy đủ/export/report (allowed themes/recommendations và generated-stories đã có endpoint nhưng còn thiếu xác minh/quyền), Admin aggregates, registry/media và published versions. Mỗi gap có ưu tiên/điều kiện ở [BACKLOG](../BACKLOG.md); không thêm route phỏng đoán vào allowlist.

## Delta Admin 16/11/2026

[Swagger](../../artifacts/swagger-admin-2026-11-16.json) 111 paths; BE đọc tại `7849600` + staged changes. User GET envelope data được HTTP boundary unwrap, field khóa là `isLockedOut`, không phoneNumber; PUT null giữ nguyên, FE gửi changed-only không role. CharType DTO là nameEn/nameVi/category/canFly/canSwim/imageUrl/status. Plan Code do BE sinh, không field create/update. Report PATCH giữ reason gốc, không note/target effect. Audit chỉ có endpoint list theo user/entity/target; chưa có query ngày hoặc paging nên FE không gọi list all, ngày chỉ lọc trong scope đã tải. Actor Guid.Empty không chứng minh System; timestamp Z không tự đổi timezone. Runtime anonymous GET audit/reports/ParentProfile 200. [Chi tiết source, action matrix, tiêu chí BE](../roles/ADMIN.md).
