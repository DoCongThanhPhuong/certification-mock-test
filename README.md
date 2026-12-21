# CCDF Prep

Ứng dụng ôn thi: thi thử, ôn thi có đáp án ngay, flashcard từ vựng.
Hỗ trợ hai chứng chỉ: **CCDF** (Claude Certified Developer – Foundations) và **ISTQB CTFL v4.0**.

```
npm install
npm run dev      # chạy thử
npm test         # chạy test
npm run build
```

## Nguồn dữ liệu ISTQB CTFL

Ngân hàng câu hỏi ISTQB (`src/data/istqb.json`, 150 câu) lấy từ 4 đề mẫu chính thức
**ISTQB® Certified Tester Foundation Level v4.0 – Sample Exam set A, B, C, D** do ISTQB phát hành miễn phí:

- Trang tìm kiếm: https://istqb.org/?s=ctfl+sample+exam
- Set A: [questions](https://istqb.org/sdm_downloads/istqb_ctfl_v4-0_sample-exam-a-questions_v1-6/) · [answers](https://istqb.org/sdm_downloads/istqb_ctfl_v4-0_sample-exam-a-answers_v1-6/)
- Set B: [questions](https://istqb.org/sdm_downloads/istqb_ctfl_v4-0_sample-exam-b-questions_v1-6/) · [answers](https://istqb.org/sdm_downloads/istqb_ctfl_v4-0_sample-exam-b-answers_v1-6/)
- Set C: [questions](https://istqb.org/sdm_downloads/istqb_ctfl_v4-0_sample-exam-c-questions_v1-5/) · [answers](https://istqb.org/sdm_downloads/istqb_ctfl_v4-0_sample-exam-c-answers_v1-5/)
- Set D: [questions](https://istqb.org/sdm_downloads/istqb_ctfl_v4-0_sample-exam-d-questions_v1-4/) · [answers](https://istqb.org/sdm_downloads/istqb_ctfl_v4-0_sample-exam-d-answers_v1-4/)

Bản quyền © International Software Testing Qualifications Board (ISTQB®). Theo giấy phép ghi trong
các PDF, được trích dùng phi thương mại nếu ghi rõ nguồn; mọi cách dùng khác cần ISTQB đồng ý bằng văn bản.

Dựng lại dữ liệu: tải 8 PDF, đổi sang text bằng `pdftotext -layout`, đặt chung một thư mục rồi chạy

```
python3 scripts/build-istqb.py <thư-mục-chứa-txt> src/data/istqb.json
```

Script bỏ 10 câu cần hình vẽ/bảng quyết định mà PDF không trích được.

## Nguồn đề bổ sung (`src/data/extra.json`, 190 câu)

Web cho chọn nguồn đề ở tab ISTQB (mặc định: tất cả v4.0 = ISTQB chính thức + ASTQB). Mỗi câu ghi nguồn ở thẻ câu hỏi (field `sk`).

- **ASTQB Sample Exam #3, #4** (syllabus v4.0.1, 75 câu): https://astqb.org/sample-exams/ — file `CTFL-4.0.1_Sample-Answers-3.pdf`, `-4.pdf` (chứa cả câu hỏi). © ASTQB, All Rights Reserved; không có giấy phép tái sử dụng, **chỉ dùng cá nhân**, không đăng công khai.
- **ISTQB Sample Exam A, B, C của syllabus v3.1** (115 câu, bộ riêng nhãn "Syllabus v3.1", không trộn vào thi thử v4.0): https://istqb.org/?s=ctfl+sample+exam (© ISTQB, giấy phép như đề v4.0).

Dựng lại: `pdftotext -layout` các PDF, rồi `python3 scripts/build-extra.py <thư-mục-ASTQB> <thư-mục-v3.1> src/data/extra.json`. Bản dịch nằm riêng ở `src/data/extra-vi.json`. Các câu bị bỏ (cần hình/bảng ảnh, hoặc trùng) và lý do nằm trong `DROP` của script.
Không lấy được: file "CTFL4" trên issues.redhat.com (404, và là tài liệu exam-dump của bên thứ ba); các khóa Udemy (403, nội dung sau đăng nhập/mua).

## Bộ "Ảnh Drive (sưu tầm)" (`src/data/gdrive.json`, 312 câu)

Câu hỏi lấy từ ảnh chụp màn hình bài làm thử CTFL (thư mục Google Drive riêng do chủ sở hữu cung cấp, 971 ảnh: Chương 1 = 312, 2 = 127, 3 = 124, 4 = 205, 5 = 145, 6 = 58). Ảnh **không hiển thị đáp án** nên **mọi câu đều có đáp án do AI xác định** theo syllabus v4.0 (cờ `ai`, hiện cảnh báo ở khung đáp án), chưa kiểm chứng. Chương gắn theo thư mục. Là bộ riêng trong ô chọn nguồn, không nằm trong thi thử v4.0 mặc định. Văn bản trích bằng OCR rồi sửa tay; bản dịch ở `src/data/gdrive-vi.json`. Ảnh không được đưa vào repo. Đã bỏ 9 câu mà AI không chắc về đáp án (g151, g157, g159, g232, g316, g335, g353, g4k15, g4k19). Mỗi câu có giải thích đáp án (`mn`, tiếng Anh trong `gdrive.json`, tiếng Việt trong `gdrive-vi.json`) do AI viết. Chỉ dùng cá nhân.
