"""Dựng src/data/istqb.json từ 4 đề mẫu CTFL v4.0 của ISTQB (PDF -> text bằng pdftotext -layout).
Dùng: python3 scripts/build-istqb.py <thư mục chứa {a..d}-questions*.txt và {a..d}-answers*.txt>"""
import glob, json, sys
from istqb_common import parse_set

src = sys.argv[1]
out = []
for s in 'abcd':
    out += parse_set(glob.glob(f'{src}/{s}-questions*.txt')[0], glob.glob(f'{src}/{s}-answers*.txt')[0], s)

# Bỏ câu cần hình vẽ/bảng quyết định mà pdftotext không lấy được (sơ đồ chuyển trạng thái, control flow graph, biểu đồ, decision table).
NEEDS_FIGURE = {'ia22', 'ia23', 'ib22', 'ib23', 'ic22', 'ic23', 'ic24', 'ic31', 'ic32', 'id22'}
out = [{k: v for k, v in q.items() if k != 'raw'} for q in out if q['id'] not in NEEDS_FIGURE]
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out))
