"""Đọc ASTQB Sample Exam #3/#4 (CTFL v4.0.1): file Answers chứa cả câu hỏi (a./b./c./d.), đáp án, giải thích và mã FL-x.y.z (K)."""
import re
from istqb_common import CH, clean, stem_text

LO = re.compile(r'FL[- ]?\s*(\d)\.(\d)\.(\d)\s*\((K\d)\)')

def parse_astqb(path, n_set):
    t = open(path, encoding='utf-8').read()
    # bỏ chân/đầu trang lặp lại
    t = re.sub(r'\n\s*Copyright ASTQB,\s*\n\s*All Rights Reserved\s*\n\s*-\s*\d+\s*-\s*\n\s*ISTQB Foundation Level.*\n', '\n', t)
    t = t[t.rindex('\n', 0, t.index('1.         ')):]
    parts = re.split(r'\n\s{8,12}#?(\d{1,2})\.\s+(?=\S)', '\n' + t)
    out = []
    for i in range(1, len(parts), 2):
        n, body = int(parts[i]), parts[i + 1]
        assert n == len(out) + 1, (n_set, n)
        sm = re.search(r'\n\s+a\.\s', body)
        m = re.compile(r'\n\s+([A-Ea-e](?:(?:,| and|,? and) [A-Ea-e])*) (?:is|are) ').search(body, sm.end())
        assert m, (n_set, n)
        head, ex = body[:m.start()], body[m.start():]
        stem = stem_text(head[:sm.start()])
        opts = {k.upper(): clean(v) for k, v in re.findall(r'\n\s+([a-e])\.\s+(.*?)(?=\n\s+[a-e]\.\s|\Z)', head[sm.start():], flags=re.S)}
        ans = [x.upper() for x in re.findall(r'\b[A-Ea-e]\b', m.group(1))]
        ex = clean(ex)
        lo = LO.search(ex)
        assert lo, (n_set, n, ex[-120:])
        why = clean(ex[:lo.start()].replace('FL-', ''))
        out.append({'id': f'as{n_set}{n:02d}', 'set': f'ASTQB #{n_set}', 'n': n, 'd': CH[int(lo.group(1))],
                    'lo': f'FL-{lo.group(1)}.{lo.group(2)}.{lo.group(3)}', 'k': lo.group(4), 'm': len(ans),
                    'so': stem, 'oo': opts, 'a': ans, 'wc': {}, 'ww': {}, 'mn': why})
    return out
