import { describe, it, expect } from 'vitest';
import { apply, flatten, formatCode, merge, newCode, parseCode, scan } from '../src/lib/sync.js';

const fakeLS = (o = {}) => ({
  d: { ...o },
  get length() { return Object.keys(this.d).length; },
  key(i) { return Object.keys(this.d)[i]; },
  getItem(k) { return k in this.d ? this.d[k] : null; },
  setItem(k, v) { this.d[k] = String(v); },
});
const SEEN = 'prep.ccdf.study.seen.v1', RES = 'prep.ccdf.study.result.v1', KNOWN = 'ccdf.vocab.known.v1';

describe('đồng bộ', () => {
  it('merge giữ bản mới nhất theo từng mục, không mất mục của bên kia', () => {
    const a = { x: { v: true, t: 5 }, y: { v: false, t: 1 } };
    const b = { x: { v: false, t: 3 }, y: { v: true, t: 9 }, z: { v: true, t: 2 } };
    expect(merge(a, b)).toEqual({ x: a.x, y: b.y, z: b.z });
    expect(merge(a, b)).toEqual(merge(b, a));
  });
  it('scan: dữ liệu cũ t=1, đổi giá trị và xoá được ghi nhận (bia mộ)', () => {
    const ls = fakeLS({ [SEEN]: '["q1"]', [RES]: '{"q1":false}', other: 'x' });
    let { items } = scan(ls, {}, 100, 1);
    expect(Object.keys(items)).toHaveLength(2);
    expect(Object.values(items).every((m) => m.t === 1)).toBe(true);
    ls.setItem(RES, '{"q1":true}'); ls.setItem(SEEN, '[]');
    ({ items } = scan(ls, items, 200));
    expect(items[`${RES}\u0001q1`]).toEqual({ v: true, t: 200 });
    expect(items[`${SEEN}\u0001q1`]).toEqual({ v: null, t: 200 });
  });
  it('apply ghi lại đúng định dạng, bỏ bia mộ, gộp từ hai máy', () => {
    const A = fakeLS({ [SEEN]: '["q1"]', [KNOWN]: '{"v1":true}' });
    const B = fakeLS({ [SEEN]: '["q2"]', [RES]: '{"q2":false}' });
    const ma = scan(A, {}, 10).items, mb = scan(B, {}, 20).items;
    const all = merge(ma, mb);
    expect(apply(A, all)).toBe(true);
    expect(JSON.parse(A.d[SEEN]).sort()).toEqual(['q1', 'q2']);
    expect(JSON.parse(A.d[RES])).toEqual({ q2: false });
    expect(JSON.parse(A.d[KNOWN])).toEqual({ v1: true });
    expect(apply(A, all)).toBe(false);
    expect(flatten(A)).toEqual(flatten((apply(B, all), B)));
  });
  it('đáp án đã chọn (study.pick) đồng bộ sang máy khác', () => {
    const PICK = 'prep.ccdf.study.pick.v1', B = fakeLS();
    apply(B, scan(fakeLS({ [PICK]: '{"q1":["A","C"]}' }), {}, 10).items);
    expect(JSON.parse(B.d[PICK])).toEqual({ q1: ['A', 'C'] });
  });
  it('mã đồng bộ 6 ký tự không dễ nhầm, hiển thị K7P-4XM, nhập không phân biệt hoa thường', () => {
    const c = newCode();
    expect(c).toMatch(/^[A-HJ-KM-NP-Z2-9]{6}$/);
    expect(parseCode(formatCode('K7P4XM'))).toBe('K7P4XM');
    expect(formatCode('K7P4XM')).toBe('K7P-4XM');
    expect(parseCode(' k7p 4xm ')).toBe('K7P4XM');
    expect(parseCode('K7P-4X0')).toBeNull(); // 0 dễ nhầm với O
    expect(parseCode('12345')).toBeNull();
    const legacy = 'aB3_-'.repeat(7);
    expect(parseCode(legacy)).toBe(legacy);
    expect(newCode()).not.toBe(c);
  });
});

describe('lịch sử thi thử', () => {
  const H = 'prep.ccdf.exam.history.v1';
  it('gộp theo từng lượt giữa hai máy, không mất lượt nào', () => {
    const A = fakeLS({ [H]: '{"a":{"t":1,"score":700}}' }), B = fakeLS({ [H]: '{"b":{"t":2,"score":800}}' });
    const all = merge(scan(A, {}, 10).items, scan(B, {}, 20).items);
    apply(A, all);
    expect(Object.keys(JSON.parse(A.d[H])).sort()).toEqual(['a', 'b']);
  });
  it('addRun chỉ giữ MAX_RUNS lượt mới nhất', async () => {
    const { addRun, MAX_RUNS } = await import('../src/lib/exam.js');
    let r = {};
    for (let t = 1; t <= MAX_RUNS + 5; t++) r = addRun(r, { t }, `r${t}`);
    expect(Object.keys(r)).toHaveLength(MAX_RUNS);
    expect(r[`r${MAX_RUNS + 5}`]).toBeTruthy();
    expect(r.r1).toBeUndefined();
  });
});
