import { describe, it, expect } from 'vitest';
import { CERTS, DOMAINS, TOTAL, buildExam, isRight, mergeTranslations, pickAnswer, scaled } from '../src/lib/exam.js';
import questions from '../src/data/questions.json';
import istqb from '../src/data/istqb.json';
import istqbVi from '../src/data/istqb-vi.json';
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
    expect(scaled(0, 53)).toBe(100);
    expect(scaled(53, 53)).toBe(1000);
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
