"""Dựng src/data/istqb.json từ 4 đề mẫu CTFL v4.0 của ISTQB (PDF -> text bằng pdftotext -layout).
Dùng: python3 scripts/build-istqb.py <thư mục chứa {a..d}-questions*.txt và {a..d}-answers*.txt>"""
import glob, json, re, sys

src = sys.argv[1]
JUNK = re.compile(r'^\s*(Version \d|© International|Certified Tester, Foundation|Sample Exam set|Sample Exam – (Questions|Answers))')
CH = {1: 'fundamentals', 2: 'lifecycle', 3: 'static', 4: 'techniques', 5: 'management', 6: 'tools'}

def lines(path):
    return [l.rstrip() for l in open(path, encoding='utf-8') if not JUNK.match(l)]

def split_q(ls, pat):
    parts, cur = {}, None
    for l in ls:
        m = re.match(pat, l)
        if m: cur = int(m.group(1)); parts[cur] = []
        elif cur is not None: parts[cur].append(l)
    return parts

def stem_text(t):
    # giữ xuống dòng cho danh sách/bảng/log, nhưng nối lại các dòng bị PDF ngắt giữa câu
    out = []
    for l in (x.strip() for x in t.split('\n')):
        if not l: out.append(''); continue
        if out and out[-1] and not re.match(r'^(i{1,3}|iv|v|\d+|[A-Z])[.)]\s|^[•o\-]\s', l) and not re.search(r'\S {3,}\S', l) and not re.search(r'\S {3,}\S', out[-1]):
            out[-1] += ' ' + l
        else: out.append(l)
    return re.sub(r'\n{2,}', '\n\n', '\n'.join(
        re.sub(r'^(\s*(?:i{1,3}|iv|v|vi|\d+|[A-Z])[.)])\s{2,}', r'\1 ',
               re.sub(r'^(\s*[•o\-\*])\s{2,}', r'\1 ', x))
        for x in out
    )).strip()

def clean(t): return re.sub(r'\s+', ' ', t).strip()

out = []
for s in 'abcd':
    qf = glob.glob(f'{src}/{s}-questions*.txt')[0]; af = glob.glob(f'{src}/{s}-answers*.txt')[0]
    ql = lines(qf)
    ql = ql[next(i for i, l in enumerate(ql) if l == 'Questions' and i > 50):]  # bỏ mục lục
    Q = split_q(ql, r'^Question #(\d+) \(')
    al = lines(af)
    # bảng đáp án: "  số   đáp án   FL-x.y.z   Kn   điểm" (2 cột mỗi dòng)
    key = {}
    for l in al:
        for m in re.finditer(r'(\d+)\s+([a-e](?:, [a-e])*)\s+(FL-\d\.\d\.\d)\s+(K\d)\s+\d', l):
            key.setdefault(int(m.group(1)), (m.group(2).split(', '), m.group(3), m.group(4)))
    assert len(key) == 40, (s, len(key))
    # giải thích: sau tiêu đề "Answers", mỗi câu bắt đầu bằng "  số   đáp-án   a) Is ..." hoặc "  số   đáp-án   ..."
    start = next(i for i, l in enumerate(al) if l.strip().startswith('Question Correct'))
    A, cur = {}, None
    HDR = re.compile(r'^(Question Correct|Number Answer|\s*\(#\))')
    for l in al[start:]:
        if HDR.match(l): continue
        if cur == 40 and l.strip().startswith('Additional'): break
        m = re.match(r'^\s{0,14}(\d{1,2})\s+([a-e](?:, [a-e])*)\s{2,}(.*)', l)
        if m and int(m.group(1)) == (cur or 0) + 1:
            cur = int(m.group(1)); A[cur] = ['      ' + m.group(3)]
        elif cur: A[cur].append(l)
    for n in range(1, 41):
        body = '\n'.join(Q[n]); body = re.split(r'\n\s*Select (ONE|TWO) option', body)[0]
        m = re.search(r'Select (ONE|TWO) option', '\n'.join(Q[n]))
        mm = 2 if m and m.group(1) == 'TWO' else 1
        stem, *_ = re.split(r'\n\s+a\)\s', body, maxsplit=1)
        opts = {}
        for k, t in re.findall(r'\n\s+([a-e])\)\s+(.*?)(?=\n\s+[a-e]\)\s|\Z)', body, flags=re.S):
            opts[k.upper()] = clean(t)
        ans, lo, kl = key[n]
        ans = [x.upper() for x in ans]
        ex = '\n'.join(A.get(n, []))
        why = {}
        ex = re.split(r'\n\s*A\d+\s+[a-e]\s', ex)[0]  # đề A có thêm bộ đáp án phụ phía sau câu 40
        for k, t in re.findall(r'\b([a-e])\)\s+(?:Is|Are) (?:not )?correct\.?(.*?)(?=\b[a-e]\)\s+(?:Is|Are) (?:not )?correct|\Z)', ex, flags=re.S):
            why[k.upper()] = clean(re.sub(r'FL-\d\.\d\.\d\s+K\d\s+\d\b|Appendix:.*', '', t, flags=re.S))
        # câu có lời giải kiểu "i. Is true..." thì không có giải thích riêng từng đáp án: giữ nguyên cả đoạn làm giải thích chung
        general = clean(re.sub(r'FL-\d\.\d\.\d\s+K\d\s+\d\b|Appendix:.*', '', ex, flags=re.S)) if all(len(v) < 20 for v in why.values()) else ''
        full = {k: ('Correct. ' if k in ans else 'Not correct. ') + why[k] for k in why if why[k]}  # nguồn có chỗ chỉ ghi "Is not correct" không kèm lý do
        out.append({'id': f'i{s}{n:02d}', 'set': s.upper(), 'n': n, 'd': CH[int(lo[3])], 'lo': lo, 'k': kl, 'm': mm,
                    'so': stem_text(stem), 'oo': opts, 'a': ans, 'wc': {} if general else {k: v for k, v in full.items() if k in ans}, 'ww': {} if general else {k: v for k, v in full.items() if k not in ans}, 'raw': '\n'.join(Q[n])} | ({'mn': general} if general else {}))

# Bỏ câu cần hình vẽ/bảng quyết định mà pdftotext không lấy được (sơ đồ chuyển trạng thái, control flow graph, biểu đồ, decision table).
NEEDS_FIGURE = {'ia22', 'ia23', 'ib22', 'ib23', 'ic22', 'ic23', 'ic24', 'ic31', 'ic32', 'id22'}
out = [{k: v for k, v in q.items() if k != 'raw'} for q in out if q['id'] not in NEEDS_FIGURE]
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out))
