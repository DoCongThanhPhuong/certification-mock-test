import { describe, it, expect } from 'vitest';
import { CERTS, DOMAINS, ISTQB_VIEWS, SOURCES, TOTAL, buildExam, isRight, mergeTranslations, normalizeBank, normalizeQuestion, pickAnswer } from '../src/lib/exam.js';
import { parseBlocks } from '../src/components/RichText.jsx';
import questions from '../src/data/questions.json';
import istqb from '../src/data/istqb.json';
import istqbVi from '../src/data/istqb-vi.json';
import extra from '../src/data/extra.json';
import extraVi from '../src/data/extra-vi.json';
import gdrive from '../src/data/gdrive.json';
import gdriveVi from '../src/data/gdrive-vi.json';
import mocktest from '../src/data/mocktest.json';
import mocktestVi from '../src/data/mocktest-vi.json';
import vocab from '../src/data/vocab.json';
import { makeChoices, shortMeaning } from '../src/lib/vocab.js';

describe('blueprint', () => {
  it('có đúng 53 câu và mỗi domain đủ câu trong bank', () => {
    expect(DOMAINS.reduce((s, d) => s + d[3], 0)).toBe(TOTAL);
    for (const [id, , , n] of DOMAINS) expect(questions.filter((q) => q.d === id).length).toBeGreaterThanOrEqual(n);
    const exam = buildExam(questions);
    expect(exam).toHaveLength(TOTAL);
    expect(new Set(exam.map((q) => q.id)).size).toBe(TOTAL);
  });
});

describe('ISTQB CTFL', () => {
  const c = CERTS.istqb;
  it('đủ 40 câu, mỗi chương đủ câu trong bank, đề dựng ra không trùng câu', () => {
    expect(c.domains.reduce((s, d) => s + d[3], 0)).toBe(c.total);
    for (const [id, , , n] of c.domains) expect(istqb.filter((q) => q.d === id).length).toBeGreaterThanOrEqual(n);
    const exam = buildExam(istqb, c.domains);
    expect(exam).toHaveLength(40);
    expect(new Set(exam.map((q) => q.id)).size).toBe(40);
  });
  it('mọi câu hợp lệ: số đáp án đúng khớp m và nằm trong các lựa chọn', () => {
    for (const q of istqb) {
      expect(q.a, q.id).toHaveLength(q.m);
      expect(Object.keys(q.oo).length, q.id).toBeGreaterThanOrEqual(4);
      for (const k of q.a) expect(q.oo[k], q.id).toBeTruthy();
    }
  });
  it('chấm theo % và đậu từ 65%', () => {
    expect(c.score(26, 40)).toBeGreaterThanOrEqual(c.pass);
    expect(c.score(25, 40)).toBeLessThan(c.pass);
  });
  it('bản dịch tiếng Việt phủ 100% câu hỏi ISTQB với đủ đề, phương án và giải thích', () => {
    expect(c.unit).toBe('chương');
    expect(Object.keys(istqbVi)).toHaveLength(istqb.length);
    const merged = mergeTranslations(istqb, istqbVi);
    for (let idx = 0; idx < istqb.length; idx++) {
      const raw = istqb[idx], q = merged[idx];
      expect(q.s, q.id).toBeTruthy();
      expect(q.s, q.id).not.toBe(q.so);
      expect(Object.keys(q.o).sort(), q.id).toEqual(Object.keys(q.oo).sort());
      for (const k of Object.keys(q.oo)) expect(q.o[k], `${q.id}.${k}`).toBeTruthy();
      for (const k of Object.keys(raw.wc || {})) expect(q.wc[k], `${q.id}.wc.${k}`).toBeTruthy();
      for (const k of Object.keys(raw.ww || {})) expect(q.ww[k], `${q.id}.ww.${k}`).toBeTruthy();
      if (raw.mn) expect(q.mn, `${q.id}.mn`).toBeTruthy();
    }
  });
  it('mergeTranslations giữ nguyên câu thiếu ID, không để object rỗng ghi đè và gộp từng key', () => {
    const raw = [
      { id: 'q1', so: 'EN1', o: { A: 'A0', B: 'B0' }, wc: { A: 'WC A' }, ww: { B: 'WW B', C: 'WW C' } },
      { id: 'q2', so: 'EN2', wc: { A: 'WC2' }, ww: { B: 'WW2' } },
    ];
    const [m1, m2] = mergeTranslations(raw, {
      q1: { s: 'VI1', o: { A: 'A1' }, wc: {}, ww: { B: 'WW B vi' } },
    });
    expect(m1.s).toBe('VI1');
    expect(m1.o).toEqual({ A: 'A1', B: 'B0' });
    expect(m1.wc).toEqual({ A: 'WC A' });
    expect(m1.ww).toEqual({ B: 'WW B vi', C: 'WW C' });
    expect(m2).toEqual(raw[1]);
    const [mEmpty] = mergeTranslations([raw[0]], { q1: { ww: {} } });
    expect(mEmpty.ww).toEqual({ B: 'WW B', C: 'WW C' });
  });
});

describe('chấm điểm', () => {
  it('đúng khi chọn trùng khít, không có điểm từng phần', () => {
    const q = { a: ['B', 'D'] };
    expect(isRight(q, ['D', 'B'])).toBe(true);
    expect(isRight(q, ['B'])).toBe(false);
    expect(isRight(q, ['B', 'C'])).toBe(false);
    expect(isRight(q, [])).toBe(false);
  });
  it('quy đổi 100–1000', () => {
    expect(CERTS.ccdf.score(0, 53)).toBe(100);
    expect(CERTS.ccdf.score(53, 53)).toBe(1000);
  });
});

describe('dữ liệu', () => {
  it('mỗi câu có đáp án tồn tại trong lựa chọn, id không trùng', () => {
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
    for (const q of questions) {
      expect(q.m).toBe(q.a.length);
      for (const k of q.a) expect(q.oo[k] && q.o[k]).toBeTruthy();
    }
  });
  it('từ vựng: id duy nhất, regex hợp lệ và không có nhóm bắt', () => {
    expect(new Set(vocab.map((v) => v.id)).size).toBe(vocab.length);
    for (const v of vocab) expect(new RegExp(`${v.match}|`).exec('').length).toBe(1);
  });
  it('mỗi từ có câu ví dụ chứa từ đó, bản dịch và mẹo', () => {
    for (const v of vocab) {
      expect(new RegExp(v.match, 'i').test(v.ex_en), v.id).toBe(true);
      expect(v.ex_vi && v.tip, v.id).toBeTruthy();
    }
  });
});

describe('flashcard chọn nghĩa', () => {
  it('luôn có 4 nghĩa khác nhau và chứa nghĩa đúng', () => {
    for (const v of vocab) {
      const { right, options } = makeChoices(v, vocab);
      expect(options).toHaveLength(4);
      expect(new Set(options).size).toBe(4);
      expect(options).toContain(right);
      expect(right).toBe(shortMeaning(v.vi));
    }
  });
});

describe('pickAnswer', () => {
  it('câu 1 đáp án thì thay; nhiều đáp án thì bật/tắt và không vượt quá số yêu cầu', () => {
    expect(pickAnswer({ m: 1 }, ['A'], 'B')).toEqual(['B']);
    expect(pickAnswer({ m: 2 }, ['A'], 'B')).toEqual(['A', 'B']);
    expect(pickAnswer({ m: 2 }, ['A', 'B'], 'C')).toEqual(['A', 'B']);
    expect(pickAnswer({ m: 2 }, ['A', 'B'], 'A')).toEqual(['B']);
  });
});

describe('chuẩn hóa 100% câu hỏi (CCDF + ISTQB)', () => {
  const ccdfNorm = normalizeBank(questions);
  const istqbNorm = normalizeBank(istqb, istqbVi);

  it('mọi câu CCDF (353) và ISTQB (150) có cùng cấu trúc chuẩn, wc/ww luôn là object', () => {
    expect(ccdfNorm).toHaveLength(questions.length);
    expect(istqbNorm).toHaveLength(istqb.length);
    for (const q of [...ccdfNorm, ...istqbNorm]) {
      expect(typeof q.id, q.id).toBe('string');
      expect(typeof q.d, q.id).toBe('string');
      expect(q.a, q.id).toHaveLength(q.m);
      expect(q.so.length, `${q.id}.so`).toBeGreaterThan(0);
      expect(q.s.length, `${q.id}.s`).toBeGreaterThan(0);
      expect(Object.keys(q.o).sort(), q.id).toEqual(Object.keys(q.oo).sort());
      expect(typeof q.wc, `${q.id}.wc`).toBe('object');
      expect(Array.isArray(q.wc), `${q.id}.wc`).toBe(false);
      expect(typeof q.ww, `${q.id}.ww`).toBe('object');
      expect(typeof q.t, `${q.id}.t`).toBe('string');
      expect(typeof q.mn, `${q.id}.mn`).toBe('string');
      for (const k of q.a) expect(q.oo[k] && q.o[k], `${q.id}.${k}`).toBeTruthy();
    }
  });

  it('normalizeQuestion quy đổi wc dạng string sang map theo đáp án đúng', () => {
    const q = normalizeQuestion({
      id: 'x1', d: 'tools-and-mcp', m: 1, a: ['b'],
      so: '  Hello  \r\n\n\nWorld  ', s: 'Xin chào',
      oo: { a: 'Opt A', b: 'Opt B' }, o: { a: 'PA', b: 'PB' },
      wc: '  Giải thích đúng  ', ww: { a: 'Sai', c: '   ' },
    });
    expect(q.a).toEqual(['B']);
    expect(q.so).toBe('Hello\n\nWorld');
    expect(q.wc).toEqual({ B: 'Giải thích đúng' });
    expect(q.ww).toEqual({ A: 'Sai' });
  });

  it('100% câu ISTQB không còn bảng vỡ cột bằng khoảng trắng, không còn code fence hở và mọi bảng pipe đều đủ cột', () => {
    const stripCode = (t) => t.replace(/```[\s\S]*?```/g, '');
    for (const q of [...istqbNorm, ...normalizeBank(mocktest, mocktestVi)]) {
      for (const [lang, text] of [['EN', q.so], ['VI', q.s]]) {
        expect((text.match(/```/g) || []).length % 2, `${q.id} ${lang} fence`).toBe(0);
        expect(/\S {3,}\S/.test(stripCode(text)), `${q.id} ${lang} multi-space`).toBe(false);
        const blocks = parseBlocks(text);
        for (const b of blocks.filter((x) => x.type === 'table')) {
          expect(b.header.length, `${q.id} ${lang} table header`).toBeGreaterThanOrEqual(2);
          for (const row of b.body) {
            expect(row.length, `${q.id} ${lang} table row`).toBe(b.header.length);
          }
        }
      }
    }
  });

  it('parseBlocks nhận diện đúng đoạn văn, gạch đầu dòng (kèm mục con), danh sách đánh nhãn, bảng pipe và khối code', () => {
    const sample = [
      'Đoạn mở đầu',
      '',
      '• Mục 1',
      '  o Mục con 1a',
      '',
      'i. Ý một',
      'ii. Ý hai',
      '',
      '| Cột A | Cột B |',
      '| --- | --- |',
      '| 1 | 2 |',
      '',
      '```',
      'IF (x > 0) THEN ok',
      '```',
    ].join('\n');
    const blocks = parseBlocks(sample);
    expect(blocks.map((b) => b.type)).toEqual(['p', 'ul', 'ol', 'table', 'code']);
    expect(blocks[1].items[1].sub).toBe(true);
    expect(blocks[2].items.map((x) => x.marker)).toEqual(['i.', 'ii.']);
    expect(blocks[3].header).toEqual(['Cột A', 'Cột B']);
    expect(blocks[3].body).toEqual([['1', '2']]);
    expect(blocks[4].text).toBe('IF (x > 0) THEN ok');
  });
});

describe('nguồn đề ISTQB bổ sung (ASTQB, syllabus v3.1)', () => {
  const all = [...istqb, ...extra];
  it('id không trùng, mỗi câu có nguồn hợp lệ, đáp án nằm trong các lựa chọn và có đủ bản dịch', () => {
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length);
    expect(Object.keys(extraVi).sort()).toEqual(extra.map((q) => q.id).sort());
    for (const q of extra) {
      expect(SOURCES[q.sk], q.id).toBeTruthy();
      expect(CERTS.istqb.domainName[q.d], q.id).toBeTruthy();
      expect(q.a.length && q.a.every((k) => k in q.oo), q.id).toBe(true);
      expect(Object.keys(extraVi[q.id].o).sort(), q.id).toEqual(Object.keys(q.oo).sort());
    }
  });
  it('không có hai câu cùng đề và cùng bộ lựa chọn; bộ v3.1 tách riêng khỏi thi thử v4.0 mặc định', () => {
    const key = (q) => q.so.replace(/\W+/g, ' ').toLowerCase() + Object.values(q.oo).sort().join('|').toLowerCase();
    expect(new Set(all.map(key)).size).toBe(all.length);
    const bank = normalizeBank(extra, extraVi);
    expect(bank.filter(ISTQB_VIEWS[0][2]).every((q) => q.sk !== 'v31')).toBe(true);
    expect(ISTQB_VIEWS[0][0]).toBe('v4');
    expect(extra.filter((q) => q.sk === 'v31')).toHaveLength(115);
    expect(extra.filter((q) => q.sk === 'astqb')).toHaveLength(75);
  });
});

describe('bộ ảnh Drive (sưu tầm)', () => {
  const all = [...istqb, ...extra, ...gdrive];
  it('id không trùng, mọi câu gắn cờ AI, đủ bản dịch, không lọt vào bộ v4.0 mặc định', () => {
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length);
    expect(Object.keys(gdriveVi).sort()).toEqual(gdrive.map((q) => q.id).sort());
    const bank = normalizeBank(gdrive, gdriveVi);
    expect(bank.every((q) => q.ai && q.sk === 'gdrive' && q.s && Object.keys(q.o).length === 4)).toBe(true);
    // giải thích (Anh + Việt) phải mở đầu bằng đúng chữ cái đáp án, tránh lệch khi sửa đáp án mà quên sửa giải thích
    for (const q of gdrive) expect(q.mn.startsWith(`${q.a[0]} is correct`) && gdriveVi[q.id].mn.startsWith(`${q.a[0]} đúng`), q.id).toBe(true);
    for (const q of gdrive) expect(q.a.length === 1 && q.a[0] in q.oo && CERTS.istqb.domainName[q.d], q.id).toBeTruthy();
    expect(bank.some(ISTQB_VIEWS[0][2])).toBe(false);
    expect(bank.every(ISTQB_VIEWS.find(([id]) => id === 'gdrive')[2])).toBe(true);
  });
});

describe('bộ Mocktest PDF (CTFL v4.0)', () => {
  const all = [...istqb, ...extra, ...gdrive, ...mocktest];
  it('id không trùng, đủ bản dịch, giải thích khớp đáp án, dựng được đề 40 câu và nằm trong bộ v4.0', () => {
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length);
    expect(Object.keys(mocktestVi).sort()).toEqual(mocktest.map((q) => q.id).sort());
    const bank = normalizeBank(mocktest, mocktestVi);
    expect(bank.every((q) => !q.ai && q.sk === 'mocktest' && q.s && Object.keys(q.o).length === 4)).toBe(true);
    for (const q of mocktest) {
      expect(q.a.length === q.m && q.a.every((k) => k in q.oo) && CERTS.istqb.domainName[q.d], q.id).toBeTruthy();
      expect(q.mn.startsWith(`${q.a[0]} is correct`) && mocktestVi[q.id].mn.startsWith(`${q.a[0]} đúng`), q.id).toBe(true);
      expect(Object.keys(mocktestVi[q.id].o).sort(), q.id).toEqual(Object.keys(q.oo).sort());
    }
    expect(buildExam(bank, CERTS.istqb.domains)).toHaveLength(40);
    expect(bank.every(ISTQB_VIEWS[0][2])).toBe(true);
    expect(bank.every(ISTQB_VIEWS.find(([id]) => id === 'mocktest')[2])).toBe(true);
  });
});
