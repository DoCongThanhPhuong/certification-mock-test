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
