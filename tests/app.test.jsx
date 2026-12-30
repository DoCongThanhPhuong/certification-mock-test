// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, renderHook, screen, cleanup, within, act, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Study from '../src/components/Study.jsx';
import Exam from '../src/components/Exam.jsx';
import Flashcards from '../src/components/Flashcards.jsx';
import App from '../src/App.jsx';
import questions from '../src/data/questions.json';
import istqb from '../src/data/istqb.json';
import istqbVi from '../src/data/istqb-vi.json';
import vocab from '../src/data/vocab.json';
import { CERTS, mergeTranslations, normalizeBank } from '../src/lib/exam.js';
import { shortMeaning } from '../src/lib/vocab.js';
import { store } from '../src/lib/sync.js';
import { useSync } from '../src/lib/useSync.js';

beforeEach(() => { localStorage.clear(); history.replaceState(null, '', '#'); });
afterEach(cleanup);

describe('Ôn thi', () => {
  it('câu một đáp án: bấm chọn là hiện ngay đáp án đúng và giải thích', async () => {
    const bank = questions.filter((q) => q.m === 1).slice(0, 1);
    const q = bank[0];
    const u = userEvent.setup();
    render(<Study cert={CERTS.ccdf} bank={bank} />);
    await u.click(screen.getByText('Bắt đầu ôn'));
    expect(screen.queryByText(/Đáp án đúng:/)).toBeNull();
    await u.click(screen.getByText(q.oo[q.a[0]], { exact: false }));
    expect(screen.getByText(/Đáp án đúng:/)).toBeTruthy();
    expect(screen.getByText('Đúng')).toBeTruthy();
  });

  it('câu nhiều đáp án: phải bấm Kiểm tra đáp án mới hiện kết quả', async () => {
    const bank = questions.filter((q) => q.m > 1).slice(0, 1);
    const q = bank[0];
    const u = userEvent.setup();
    render(<Study cert={CERTS.ccdf} bank={bank} />);
    await u.click(screen.getByText('Bắt đầu ôn'));
    const check = screen.getByText('Kiểm tra đáp án');
    expect(check.disabled).toBe(true);
    for (const k of q.a) await u.click(screen.getByText(q.oo[k], { exact: false }));
    expect(screen.queryByText(/Đáp án đúng:/)).toBeNull(); // chọn đủ vẫn chưa lộ đáp án
    expect(check.disabled).toBe(false);
    await u.click(check);
    expect(screen.getByText(/Đáp án đúng:/)).toBeTruthy();
    expect(screen.getByText('Đúng')).toBeTruthy();
  });
});

describe('Flashcard', () => {
  const setup = () => {
    // một từ cố định, bỏ xáo trộn để biết thẻ đầu tiên
    const u = userEvent.setup();
    const r = render(<Flashcards vocab={vocab} />);
    return { u, r };
  };

  it('hiện 4 nghĩa, chọn đúng nghĩa thì báo đúng, hiện ví dụ, mẹo và lưu đã nhớ', async () => {
    const { u } = setup();
    await u.click(screen.getByLabelText('Xáo trộn thứ tự')); // tắt xáo trộn: thẻ đầu = từ tần suất cao nhất
    const v = vocab[0];
    expect(screen.getByText(v.term)).toBeTruthy();
    const opts = screen.getAllByRole('button').filter((b) => b.className.includes('choice'));
    expect(opts).toHaveLength(4);
    await u.click(screen.getByText(shortMeaning(v.vi)));
    expect(screen.getByText(/Đúng, đã đánh dấu là nhớ/)).toBeTruthy();
    expect(screen.getByText(v.ex_vi)).toBeTruthy();
    expect(screen.getByText(v.tip, { exact: false })).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('ccdf.vocab.known.v1'))[v.id]).toBe(true);
  });

  it('chọn sai nghĩa thì báo sai và không đánh dấu đã nhớ', async () => {
    const { u } = setup();
    await u.click(screen.getByLabelText('Xáo trộn thứ tự'));
    const v = vocab[0];
    const wrong = screen.getAllByRole('button').find((b) => b.className.includes('choice') && !b.textContent.includes(shortMeaning(v.vi)));
    await u.click(wrong);
    expect(screen.getByText(/Chưa đúng/)).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('ccdf.vocab.known.v1') || '{}')[v.id]).toBeUndefined();
  });
});

describe('Flashcard làm lại từ sai', () => {
  it('trả lời sai rồi làm lại chỉ còn đúng từ đó', async () => {
    const u = userEvent.setup();
    render(<Flashcards vocab={vocab} />);
    await u.click(screen.getByLabelText('Xáo trộn thứ tự'));
    await u.click(screen.getByText('Chưa biết, cho xem đáp án'));
    await u.click(screen.getByRole('button', { name: /Làm lại từ sai \(1\)/ }));
    expect(screen.getByText('Từ 1').parentElement.textContent).toContain('/1');
    expect(screen.getByText(vocab[0].term)).toBeTruthy();
  });
});

describe('Thi thử', () => {
  it('làm đề: có 53 câu, nộp bài ra kết quả và xem lại bằng tiếng Việt', async () => {
    const u = userEvent.setup();
    window.confirm = () => true;
    const { container } = render(<App />);
    const exam = (await screen.findByLabelText('Thi thử', { selector: 'section' }));
    await u.click(within(exam).getByText('Bắt đầu làm bài'));
    expect(within(exam).getByText('Câu 1')).toBeTruthy();
    expect(within(exam).getByLabelText(/Đã trả lời 0 trên 53 câu/)).toBeTruthy();
    await u.click(within(exam).getByText('Nộp bài'));
    expect(within(exam).getByText(/Chưa đạt/)).toBeTruthy();
    expect(within(exam).getAllByText(/Đáp án đúng:/).length).toBe(53);
    const runs = Object.values(JSON.parse(localStorage.getItem('prep.ccdf.exam.history.v1')));
    expect(runs).toHaveLength(1);
    expect(Object.keys(runs[0].w)).toHaveLength(53);
    await u.click(within(exam).getByText('Làm đề mới'));
    expect(within(exam).getByText(/Lịch sử thi thử/)).toBeTruthy();
    await u.click(within(exam).getByText(/Xem câu sai \(53\)/));
    expect(within(exam).getAllByText(/Đáp án đúng:/).length).toBe(53);
  });
});

describe('ISTQB', () => {
  it('chuyển sang ISTQB: có 40 câu, ẩn tab Từ vựng, nộp bài ra kết quả', async () => {
    const u = userEvent.setup();
    window.confirm = () => true;
    render(<App />);
    await screen.findByLabelText('Thi thử', { selector: 'section' });
    await u.click(screen.getByRole('button', { name: 'ISTQB' }));
    expect(screen.getByRole('button', { name: 'CTFL v4.0' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByRole('button', { name: 'Từ vựng' })).toBeNull();
    const exam = await screen.findByLabelText('ISTQB Thi thử', { selector: 'section' });
    await u.click(within(exam).getByText('Bắt đầu làm bài'));
    expect(within(exam).getByLabelText(/Đã trả lời 0 trên 40 câu/)).toBeTruthy();
    expect(within(exam).getByRole('timer').textContent).toBe('60:00');
    await u.click(within(exam).getByText('Nộp bài'));
    expect(within(exam).getByText(/Chưa đạt/)).toBeTruthy();
    expect(within(exam).getAllByText(/Đáp án đúng:/).length).toBe(40);
  });

  it('ISTQB Thi thử: bật tiếng Việt hiện đề/phương án tiếng Việt, bật tắt khi đang làm và chấm điểm đúng', async () => {
    const u = userEvent.setup();
    window.confirm = () => true;
    const bank = mergeTranslations(istqb, istqbVi);
    const certOne = { ...CERTS.istqb, total: 1, domains: [['fundamentals', CERTS.istqb.domainName.fundamentals, 100, 1]] };
    const singleBank = [bank.find((q) => q.d === 'fundamentals' && q.m === 1)];
    const q = singleBank[0];
    render(<Exam cert={certOne} bank={singleBank} />);
    await u.click(screen.getByLabelText(/Hiện bản dịch tiếng Việt khi làm bài/));
    await u.click(screen.getByText('Bắt đầu làm bài'));
    expect(screen.getByText(q.s)).toBeTruthy();
    expect(screen.getByText(q.o[q.a[0]])).toBeTruthy();
    // tắt rồi bật lại ngay trong lúc làm bài
    await u.click(screen.getByRole('button', { name: 'Tiếng Việt: Bật' }));
    expect(screen.queryByText(q.s)).toBeNull();
    await u.click(screen.getByRole('button', { name: 'Tiếng Việt: Tắt' }));
    expect(screen.getByText(q.s)).toBeTruthy();
    // chọn đúng đáp án và nộp bài
    await u.click(screen.getByText(q.oo[q.a[0]], { exact: false }));
    await u.click(screen.getByText('Nộp bài'));
    expect(screen.getByText(/✓ Đạt/)).toBeTruthy();
    expect(screen.queryByText('Đáp án đúng (tiếng Việt)')).toBeNull(); // không còn khối gom ở cuối
    expect(screen.getAllByText(q.o[q.a[0]]).length).toBe(1); // chỉ còn bản dịch ngay dưới đáp án
    expect(screen.getByText(q.wc[q.a[0]])).toBeTruthy();
  });

  it('ISTQB Ôn thi: bật tiếng Việt hiện đề/đáp án tiếng Việt và giải thích tiếng Việt sau khi chọn', async () => {
    const u = userEvent.setup();
    const bank = mergeTranslations(istqb, istqbVi);
    const q = bank.find((x) => x.m === 1 && Object.keys(x.wc || {}).length > 0);
    render(<Study cert={CERTS.istqb} bank={[q]} />);
    await u.click(screen.getByLabelText(/Hiện đề bằng tiếng Việt khi làm/));
    await u.click(screen.getByText('Bắt đầu ôn'));
    expect(screen.getByText(q.s)).toBeTruthy();
    expect(screen.getByText(q.o[q.a[0]])).toBeTruthy();
    await u.click(screen.getByText(q.oo[q.a[0]], { exact: false }));
    expect(screen.getByText('Đúng')).toBeTruthy();
    expect(screen.queryByText('Đáp án đúng (tiếng Việt)')).toBeNull();
    expect(screen.getByText(q.o[q.a[0]])).toBeTruthy(); // bản dịch vẫn ở ngay dưới đáp án sau khi chọn
    expect(screen.getByText(q.s)).toBeTruthy();
    expect(screen.getByText(q.wc[q.a[0]])).toBeTruthy();
  });

  it('tùy chọn tiếng Việt được lưu qua remount và tách biệt giữa chứng chỉ / chế độ', async () => {
    const u = userEvent.setup();
    const bank = mergeTranslations(istqb, istqbVi);
    const q = bank[0];
    const r1 = render(<Exam cert={CERTS.istqb} bank={[q]} />);
    await u.click(screen.getByLabelText(/Hiện bản dịch tiếng Việt khi làm bài/));
    expect(screen.getByLabelText(/Hiện bản dịch tiếng Việt khi làm bài/).checked).toBe(true);
    r1.unmount();

    const r2 = render(<Exam cert={CERTS.istqb} bank={[q]} />);
    expect(screen.getByLabelText(/Hiện bản dịch tiếng Việt khi làm bài/).checked).toBe(true);
    r2.unmount();

    // khác chứng chỉ (CCDF) và khác chế độ (ISTQB Ôn thi) vẫn mặc định tắt
    const r3 = render(<Exam cert={CERTS.ccdf} bank={[questions[0]]} />);
    expect(screen.getByLabelText(/Hiện bản dịch tiếng Việt khi làm bài/).checked).toBe(false);
    r3.unmount();

    render(<Study cert={CERTS.istqb} bank={[q]} />);
    expect(screen.getByLabelText(/Hiện đề bằng tiếng Việt khi làm/).checked).toBe(false);
  });

  it('không crash khi localStorage bị chặn hoặc ném lỗi', async () => {
    const u = userEvent.setup();
    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('SecurityError'); });
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
    try {
      const bank = mergeTranslations(istqb, istqbVi);
      const q = bank.find((x) => x.m === 1);
      render(<App />);
      await screen.findByLabelText('Thi thử', { selector: 'section' });
      const { unmount } = render(<Study cert={CERTS.istqb} bank={[q]} />);
      const cb = screen.getAllByLabelText(/Hiện đề bằng tiếng Việt khi làm/).at(-1);
      await u.click(cb);
      expect(cb.checked).toBe(true);
      unmount();
    } finally {
      getSpy.mockRestore();
      setSpy.mockRestore();
    }
  });
});

describe('Lỗi đã sửa sau khi rà soát', () => {
  it('phím 1/Enter ở tab Thi thử không làm đổi tiến độ từ vựng', async () => {
    const u = userEvent.setup();
    render(<App />);
    await screen.findByLabelText('Thi thử', { selector: 'section' });
    for (let i = 0; i < 40; i++) await u.keyboard('1{Enter}');
    expect(JSON.parse(localStorage.getItem('ccdf.vocab.known.v1') ?? '{}')).toEqual({}); // từ vựng nạp lười: chưa mở tab thì chưa có khóa
  });

  it('hết giờ thì tự nộp bài, đếm theo mốc thời gian thật', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      render(<App />);
      const exam = await screen.findByLabelText('Thi thử', { selector: 'section' });
      fireEvent.click(within(exam).getByText('Bắt đầu làm bài'));
      expect(within(exam).getByRole('timer').textContent).toBe('120:00');
      // nhảy cả đồng hồ hệ thống 121 phút nhưng chỉ cho timer chạy một lần (như tab nền bị làm chậm)
      vi.setSystemTime(Date.now() + 121 * 60000);
      await act(async () => { vi.advanceTimersByTime(1000); });
      expect(within(exam).getByText(/Chưa đạt/)).toBeTruthy();
    } finally { vi.useRealTimers(); }
  });
});

describe('Mascot Bubu & Dudu', () => {
  it('hiển thị mascot, ẩn/hiện và lưu trạng thái', async () => {
    const u = userEvent.setup();
    const { unmount } = render(<App />);
    const aside = await screen.findByLabelText('Bubu & Dudu cổ vũ học tập');
    expect(aside.getAttribute('data-mood')).toBe('study');

    await u.click(screen.getByRole('button', { name: 'Thu gọn Bubu & Dudu' }));
    expect(screen.queryByLabelText('Bubu & Dudu cổ vũ học tập')).toBeNull();
    expect(screen.getByRole('button', { name: 'Hiện Bubu & Dudu' })).toBeTruthy();
    expect(localStorage.getItem('prep.mascot.hidden.v1')).toBe('1');
    unmount();

    // remount vẫn giữ trạng thái đang thu gọn và mở lại được
    render(<App />);
    await screen.findByLabelText('Thi thử', { selector: 'section' });
    await u.click(screen.getByRole('button', { name: 'Hiện Bubu & Dudu' }));
    expect(screen.getByLabelText('Bubu & Dudu cổ vũ học tập')).toBeTruthy();
    expect(localStorage.getItem('prep.mascot.hidden.v1')).toBe('0');
  });

  it('ẩn/hiện mascot không crash khi localStorage ném lỗi', async () => {
    const u = userEvent.setup();
    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('SecurityError'); });
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
    try {
      render(<App />);
      await screen.findByLabelText('Bubu & Dudu cổ vũ học tập');
      await u.click(screen.getByRole('button', { name: 'Thu gọn Bubu & Dudu' }));
      expect(screen.getByRole('button', { name: 'Hiện Bubu & Dudu' })).toBeTruthy();
      await u.click(screen.getByRole('button', { name: 'Hiện Bubu & Dudu' }));
      expect(screen.getByLabelText('Bubu & Dudu cổ vũ học tập')).toBeTruthy();
    } finally {
      getSpy.mockRestore();
      setSpy.mockRestore();
    }
  });

  it('đổi trạng thái mascot khi trả lời đúng và sai trong Ôn thi', async () => {
    const u = userEvent.setup();
    render(<App />);
    await screen.findByLabelText('Thi thử', { selector: 'section' });
    await u.click(screen.getByRole('button', { name: 'Ôn thi' }));

    const study = screen.getByLabelText('Ôn thi', { selector: 'section' });
    await u.click(within(study).getByLabelText('Xáo trộn thứ tự câu')); // tắt xáo trộn để biết chắc câu đầu
    await u.click(within(study).getByText('Bắt đầu ôn'));

    const q1 = questions[0];
    const rightKey = q1.a[0];
    await u.click(within(study).getByText(q1.oo[rightKey], { exact: false }));
    const aside = screen.getByLabelText('Bubu & Dudu cổ vũ học tập');
    expect(aside.getAttribute('data-mood')).toBe('correct');
    expect(within(aside).getByRole('img').getAttribute('src')).toContain('mascot/correct.webp');

    // chuyển sang câu tiếp theo (1 đáp án) và chọn sai
    const q2Idx = questions.findIndex((x, idx) => idx > 0 && x.m === 1);
    for (let step = 0; step < q2Idx; step++) {
      await u.click(within(study).getByRole('button', { name: 'Câu sau →' }));
    }
    const q2 = questions[q2Idx];
    const wrongKey = Object.keys(q2.oo).find((k) => !q2.a.includes(k));
    await u.click(within(study).getByText(q2.oo[wrongKey], { exact: false }));
    expect(aside.getAttribute('data-mood')).toBe('wrong');
    expect(within(aside).getByRole('img').getAttribute('src')).toContain('mascot/wrong.webp');
  });

  it('lớp nền trang trí (aria-hidden) chỉ là CSS nhẹ, không có ảnh động', async () => {
    const { container } = render(<App />);
    await screen.findByLabelText('Thi thử', { selector: 'section' });
    const bg = container.querySelector('.bubu-bg');
    expect(bg).toBeTruthy();
    expect(bg.getAttribute('aria-hidden')).toBe('true');
    expect(bg.querySelector('img')).toBeNull(); // ảnh webp động làm nền từng gây giật lag
  });
});

describe('Ôn thi: lưu kết quả', () => {
  it('khôi phục bài đang làm sau khi remount, tách theo chứng chỉ, và bỏ qua dữ liệu hỏng', async () => {
    const u = userEvent.setup();
    const bank = normalizeBank(questions).filter((x) => x.m === 1).slice(0, 5);
    const q = bank[0];
    const r = render(<Study cert={CERTS.ccdf} bank={bank} />);
    await u.click(screen.getByLabelText(/Xáo trộn/));
    await u.click(screen.getByText('Bắt đầu ôn'));
    await u.click(screen.getByText(q.oo[q.a[0]], { exact: false }));
    r.unmount();
    expect(localStorage.getItem('prep.istqb.study.run.v1')).toBeNull();
    render(<Study cert={CERTS.ccdf} bank={bank} />);
    expect(screen.getByText('Câu 1')).toBeTruthy();
    expect(screen.getByText('Đúng 1/1')).toBeTruthy();
    cleanup();
    localStorage.setItem('prep.ccdf.study.run.v1', '{"ids":["nope"],"i":3}');
    render(<Study cert={CERTS.ccdf} bank={bank} />);
    expect(screen.getByText('Bắt đầu ôn')).toBeTruthy();
  });
});

describe('Hiển thị đồng bộ & định dạng nội dung (RichText + QuestionCard)', () => {
  it('CCDF: render inline code trong đề và phương án (kể cả glob `~/.aws/**`), không lộ dấu backtick thô', async () => {
    const u = userEvent.setup();
    const bank = normalizeBank(questions);
    const q = bank.find((x) => x.id === 'p0033');
    const { container } = render(<Study cert={CERTS.ccdf} bank={[q]} />);
    await u.click(screen.getByLabelText(/Hiện đề bằng tiếng Việt khi làm/));
    await u.click(screen.getByText('Bắt đầu ôn'));

    const codes = Array.from(container.querySelectorAll('code')).map((el) => el.textContent);
    expect(codes).toContain('~/.aws/**');
    expect(codes).toContain('.env');
    expect(container.querySelector('.stem').textContent).not.toContain('`');
    expect(container.querySelector('.stem-vi').textContent).not.toContain('`');
  });

  it('ISTQB: render bảng thật (table), danh sách và khối code đồng bộ ở cả Exam, Exam Review và Study', async () => {
    const u = userEvent.setup();
    window.confirm = () => true;
    const bank = normalizeBank(istqb, istqbVi);
    const qTable = bank.find((x) => x.id === 'id23'); // bảng chuyển trạng thái
    const qCode = bank.find((x) => x.id === 'ib38');  // khối log thực thi
    const certOne = { ...CERTS.istqb, total: 1, domains: [[qTable.d, CERTS.istqb.domainName[qTable.d], 100, 1]] };

    // 1. Exam (đang làm) + Exam Review (sau khi nộp)
    const { container, unmount } = render(<Exam cert={certOne} bank={[qTable]} />);
    await u.click(screen.getByLabelText(/Hiện bản dịch tiếng Việt khi làm bài/));
    await u.click(screen.getByText('Bắt đầu làm bài'));
    expect(container.querySelectorAll('table.rt-table').length).toBe(2); // cả EN và VI đều render bảng
    expect(screen.getByText('K3 · Đề D')).toBeTruthy();
    expect(screen.getByText('Chọn 1 đáp án')).toBeTruthy();
    expect(container.querySelector('.badge.single')).toBeTruthy();

    await u.click(screen.getByText('Nộp bài'));
    expect(container.querySelector('article.q-card')).toBeTruthy();
    expect(container.querySelector('table.rt-table')).toBeTruthy();
    expect(screen.getByText('Câu 1')).toBeTruthy();
    expect(screen.getByText('K3 · Đề D')).toBeTruthy();
    expect(screen.getByText('Chọn 1 đáp án')).toBeTruthy();
    unmount();

    // 2. Study với câu có khối code/log
    const r2 = render(<Study cert={CERTS.istqb} bank={[qCode]} />);
    await u.click(screen.getByText('Bắt đầu ôn'));
    expect(r2.container.querySelector('pre.rt-code code').textContent).toContain('Execution of TC1');
    expect(screen.getByText('K3 · Đề B')).toBeTruthy();
  });

  it('phân biệt trực quan badge câu 1 đáp án (single) và nhiều đáp án (multi)', async () => {
    const u = userEvent.setup();
    const bank = normalizeBank(questions);
    const qMulti = bank.find((x) => x.m > 1);
    const { container } = render(<Study cert={CERTS.ccdf} bank={[qMulti]} />);
    await u.click(screen.getByText('Bắt đầu ôn'));
    expect(container.querySelector('.badge.multi')).toBeTruthy();
    expect(screen.getByText(`Chọn ${qMulti.m} đáp án`)).toBeTruthy();
  });
});

describe('Ôn thi: chọn số câu và câu đã ôn', () => {
  const bank = () => normalizeBank(questions).filter((x) => x.m === 1 && !/[`*_\\]/.test(x.oo[x.a[0]])).slice(0, 12); // chữ thuần: getByText khớp đúng
  it('chọn số câu, lưu câu đã ôn qua nút quay lại chọn bộ câu/remount, lượt mới ưu tiên câu chưa ôn', async () => {
    const u = userEvent.setup();
    const b = bank();
    const r = render(<Study cert={CERTS.ccdf} bank={b} />);
    await u.selectOptions(screen.getByLabelText('Số câu ôn'), '10');
    expect(screen.getAllByRole('option', { name: /câu$/ }).length).toBe(1); // không có lựa chọn vượt số câu
    await u.click(screen.getByLabelText(/Xáo trộn/));
    await u.click(screen.getByText('Bắt đầu ôn'));
    expect(screen.getByText('/10')).toBeTruthy();
    for (let k = 0; k < 3; k++) { // trả lời 3 câu đầu
      const q = b.find((x) => x.id === JSON.parse(localStorage.getItem('prep.ccdf.study.run.v1')).ids[k]);
      await u.click(screen.getByText(q.oo[q.a[0]], { exact: false }));
      await u.click(screen.getByRole('button', { name: 'Câu sau →' }));
    }
    await u.click(screen.getByRole('button', { name: 'Quay lại chọn bộ câu' }));
    expect(screen.getByText(/đã ôn 3\/12/)).toBeTruthy();
    const ids = JSON.parse(localStorage.getItem('prep.ccdf.study.seen.v1'));
    expect(ids.length).toBe(3);
    r.unmount();
    expect(localStorage.getItem('prep.istqb.study.seen.v1')).toBeNull();
    render(<Study cert={CERTS.ccdf} bank={b} />);
    expect(screen.getByText(/đã ôn 3\/12/)).toBeTruthy();
    await u.selectOptions(screen.getByLabelText('Số câu ôn'), '10');
    expect(screen.getByText(/Chỉ còn 9 câu chưa làm/)).toBeTruthy();
    await u.click(screen.getByText('Bắt đầu ôn'));
    const run = JSON.parse(localStorage.getItem('prep.ccdf.study.run.v1')).ids;
    expect(run.length).toBe(9); // chỉ câu chưa làm, không bù bằng câu đã làm
    expect(run.filter((id) => ids.includes(id)).length).toBe(0);
  });
  it('lượt lưu từ bản cũ tính là đã ôn; dữ liệu seen hỏng không làm vỡ', () => {
    const b = bank();
    localStorage.setItem('prep.ccdf.study.run.v1', JSON.stringify({ ids: [b[0].id, b[1].id], i: 0, pick: {}, done: { [b[1].id]: true } }));
    localStorage.setItem('prep.ccdf.study.seen.v1', '{bad');
    render(<Study cert={CERTS.ccdf} bank={b} />);
    expect(screen.getByText('Câu 1')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('prep.ccdf.study.seen.v1'))).toEqual([b[1].id]);
  });
});

describe('Ôn thi: xem lại, câu chưa làm, đánh dấu', () => {
  const bank = () => normalizeBank(questions).filter((x) => x.m === 1 && !/[`*_\\]/.test(x.oo[x.a[0]])).slice(0, 12);
  const wrongKey = (q) => Object.keys(q.oo).find((k) => !q.a.includes(k));
  const SEEN = 'prep.ccdf.study.seen.v1', RES = 'prep.ccdf.study.result.v1', PICK = 'prep.ccdf.study.pick.v1';
  it('dữ liệu cũ: seen.v1 giữ nguyên, câu không rõ đúng/sai là "đã làm", lượt cũ cho đúng/sai; result hỏng không vỡ', () => {
    const b = bank();
    localStorage.setItem(SEEN, JSON.stringify([b[0].id, b[1].id]));
    localStorage.setItem('prep.ccdf.study.run.v1', JSON.stringify({ ids: [b[1].id, b[2].id], i: 0, pick: { [b[1].id]: [wrongKey(b[1])], [b[2].id]: b[2].a }, done: { [b[1].id]: true, [b[2].id]: true } }));
    localStorage.setItem(RES, '[1,2]');
    render(<Study cert={CERTS.ccdf} bank={b} />);
    expect(screen.getByText('Câu 1')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(SEEN)).sort()).toEqual([b[0].id, b[1].id, b[2].id].sort());
    expect(JSON.parse(localStorage.getItem(RES))).toEqual({ [b[1].id]: false, [b[2].id]: true }); // b[0]: đã làm, không đoán
  });
  it('chỉ lấy câu chưa làm: còn ít hơn số chọn thì lấy hết; hết câu thì báo và không bắt đầu', async () => {
    const u = userEvent.setup(), b = bank();
    localStorage.setItem(SEEN, JSON.stringify(b.slice(0, 5).map((x) => x.id)));
    const r = render(<Study cert={CERTS.ccdf} bank={b} />);
    await u.selectOptions(screen.getByLabelText('Số câu ôn'), '10');
    expect(screen.getByText(/Chỉ còn 7 câu chưa làm/)).toBeTruthy();
    await u.click(screen.getByText('Bắt đầu ôn'));
    expect(screen.getByText('/7')).toBeTruthy();
    r.unmount(); localStorage.removeItem('prep.ccdf.study.run.v1');
    localStorage.setItem(SEEN, JSON.stringify(b.map((x) => x.id)));
    render(<Study cert={CERTS.ccdf} bank={b} />);
    await u.selectOptions(screen.getByLabelText('Số câu ôn'), '10');
    expect(screen.getByText(/đã làm hết/)).toBeTruthy();
    expect(screen.getByText('Bắt đầu ôn').disabled).toBe(true);
    expect(localStorage.getItem('prep.ccdf.study.run.v1')).toBeNull();
  });
  it('chọn Tất cả: đủ mọi câu, đánh dấu câu sai/đã làm trước đó bằng nhãn; không lộ đáp án', async () => {
    const u = userEvent.setup(), b = bank();
    localStorage.setItem(SEEN, JSON.stringify([b[0].id, b[1].id]));
    localStorage.setItem(RES, JSON.stringify({ [b[0].id]: false }));
    render(<Study cert={CERTS.ccdf} bank={b} />);
    await u.click(screen.getByLabelText(/Xáo trộn/));
    await u.click(screen.getByText('Bắt đầu ôn'));
    expect(screen.getByText('/12')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Câu 1, lần trước: sai' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Câu 2, đã làm trước đó' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Câu 3' })).toBeTruthy();
    expect(screen.getAllByText('Lần trước: sai').length).toBe(1); // trong câu đang mở
    expect(screen.queryByText(/Đáp án đúng:/)).toBeNull();
  });
  it('xem lại: đếm, xem không đổi kết quả, làm lại đúng thì ra khỏi câu sai, làm lại sai thì còn', async () => {
    const u = userEvent.setup(), b = bank();
    localStorage.setItem(SEEN, JSON.stringify([b[0].id, b[1].id, b[2].id]));
    const res = { [b[0].id]: false, [b[1].id]: false, [b[2].id]: true };
    localStorage.setItem(RES, JSON.stringify(res));
    render(<Study cert={CERTS.ccdf} bank={b} />);
    await u.click(screen.getByRole('button', { name: 'Xem lại câu đã làm (3)' }));
    expect(screen.getByText(/Đáp án đúng:/)).toBeTruthy(); // xem câu đã làm kèm đáp án
    await u.click((await screen.findAllByRole('button', { name: 'Quay lại chọn bộ câu' }))[0]);
    expect(JSON.parse(localStorage.getItem(RES))).toEqual(res);
    await u.click(screen.getByRole('button', { name: 'Xem lại câu sai (2)' }));
    await u.click(screen.getByText('Làm lại câu này'));
    await u.click(screen.getByText(b[0].oo[wrongKey(b[0])], { exact: false })); // làm lại sai: vẫn sai
    expect(JSON.parse(localStorage.getItem(RES))[b[0].id]).toBe(false);
    await u.click(screen.getByRole('button', { name: 'Câu sau →' }));
    await u.click(screen.getByText('Làm lại câu này'));
    await u.click(screen.getByText(b[1].oo[b[1].a[0]], { exact: false })); // làm lại đúng
    expect(screen.getByText(/ra khỏi danh sách câu sai/)).toBeTruthy();
    await u.click((await screen.findAllByRole('button', { name: 'Quay lại chọn bộ câu' }))[0]);
    expect(screen.getByRole('button', { name: 'Xem lại câu sai (1)' })).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(RES))[b[1].id]).toBe(true);
  });
  it('làm lại câu đã làm: ẩn đáp án đến khi chọn; xem lại hiện cả đáp án đã chọn, kể cả sau remount', async () => {
    const u = userEvent.setup(), b = bank(), bad = wrongKey(b[0]);
    localStorage.setItem(SEEN, JSON.stringify([b[0].id]));
    localStorage.setItem(RES, JSON.stringify({ [b[0].id]: true }));
    const r = render(<Study cert={CERTS.ccdf} bank={b} />);
    await u.click(screen.getByRole('button', { name: 'Làm lại câu đã làm (1)' }));
    expect(screen.queryByText(/Đáp án đúng:/)).toBeNull();
    await u.click(screen.getByText(b[0].oo[bad], { exact: false }));
    expect(screen.getByText(/Bạn chọn:/).textContent).toContain(`Bạn chọn: ${bad}`);
    expect(JSON.parse(localStorage.getItem(PICK))).toEqual({ [b[0].id]: [bad] });
    await u.click(screen.getByRole('button', { name: 'Quay lại chọn bộ câu' }));
    r.unmount();
    render(<Study cert={CERTS.ccdf} bank={b} />);
    await u.click(screen.getByRole('button', { name: 'Xem lại câu sai (1)' }));
    expect(screen.getByText(/Bạn chọn:/).textContent).toContain(`Đáp án đúng: ${b[0].a[0]} · Bạn chọn: ${bad}`);
    expect(screen.getByText('(bạn chọn, sai)')).toBeTruthy();
    await u.click(screen.getByText('Làm lại câu này'));
    expect(screen.queryByText(/Đáp án đúng:/)).toBeNull();
    await u.click(screen.getByText(b[0].oo[b[0].a[0]], { exact: false }));
    expect(JSON.parse(localStorage.getItem(PICK))).toEqual({ [b[0].id]: b[0].a });
    await u.click(screen.getByText('Làm lại câu này')); // câu đã đúng vẫn làm lại được
    expect(screen.queryByText(/Đáp án đúng:/)).toBeNull();
  });
  it('xem lại câu chưa có hoặc lệch lựa chọn đã lưu: nói rõ, không hiện lựa chọn sai lệch', async () => {
    const u = userEvent.setup(), b = bank();
    localStorage.setItem(RES, JSON.stringify({ [b[0].id]: false, [b[1].id]: false }));
    localStorage.setItem(PICK, JSON.stringify({ [b[1].id]: b[1].a }));
    render(<Study cert={CERTS.ccdf} bank={b} />);
    await u.click(screen.getByRole('button', { name: 'Xem lại câu sai (2)' }));
    expect(screen.getByText(/Chưa lưu đáp án bạn chọn/)).toBeTruthy();
    await u.click(screen.getByRole('button', { name: 'Câu sau →' }));
    expect(screen.getByText(/Chưa lưu đáp án bạn chọn/)).toBeTruthy();
    expect(screen.queryByText(/Bạn chọn:/)).toBeNull();
  });
  it('tải lại trang khi còn lượt dở: không ghi đè kết quả mới hơn', () => {
    const b = bank(), id = b[0].id;
    localStorage.setItem('prep.ccdf.study.run.v1', JSON.stringify({ ids: [id], i: 0, pick: { [id]: [wrongKey(b[0])] }, done: { [id]: true } }));
    localStorage.setItem(RES, JSON.stringify({ [id]: true }));
    localStorage.setItem(PICK, JSON.stringify({ [id]: b[0].a }));
    render(<Study cert={CERTS.ccdf} bank={b} />);
    expect(JSON.parse(localStorage.getItem(RES))).toEqual({ [id]: true });
    expect(JSON.parse(localStorage.getItem(PICK))).toEqual({ [id]: b[0].a });
  });
  it('câu nhiều đáp án: làm lại ở màn xem lại và trong lượt mới đều lưu kết quả và lựa chọn', async () => {
    const u = userEvent.setup(), q = normalizeBank(questions).find((x) => x.m > 1);
    localStorage.setItem(RES, JSON.stringify({ [q.id]: false }));
    const { container } = render(<Study cert={CERTS.ccdf} bank={[q]} />);
    const answer = async (ks) => {
      for (const k of ks) await u.click(container.querySelectorAll('.opts input')[Object.keys(q.oo).indexOf(k)]);
      await u.click(screen.getByText('Kiểm tra đáp án'));
      return [JSON.parse(localStorage.getItem(RES)), JSON.parse(localStorage.getItem(PICK))];
    };
    await u.click(screen.getByRole('button', { name: 'Xem lại câu sai (1)' }));
    await u.click(screen.getByText('Làm lại câu này'));
    expect(await answer(q.a)).toEqual([{ [q.id]: true }, { [q.id]: q.a }]);
    await u.click(screen.getAllByRole('button', { name: 'Quay lại chọn bộ câu' })[0]);
    await u.click(screen.getByRole('button', { name: 'Làm lại câu đã làm (1)' }));
    const bad = [...q.a.slice(1), wrongKey(q)];
    expect(await answer(bad)).toEqual([{ [q.id]: false }, { [q.id]: bad }]);
  });
  it('xem lại trống: báo rõ; kết quả riêng từng chứng chỉ', async () => {
    const u = userEvent.setup(), b = bank();
    localStorage.setItem('prep.istqb.study.result.v1', JSON.stringify({ [b[0].id]: false }));
    render(<Study cert={CERTS.ccdf} bank={b} />);
    await u.click(screen.getByRole('button', { name: 'Xem lại câu sai (0)' }));
    expect(screen.getByText(/Chưa có câu sai nào/)).toBeTruthy();
  });
});

describe('Đồng bộ hai máy cùng mở', () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  it('máy này đẩy lên không xóa hay ghi đè kết quả máy kia vừa lưu', async () => {
    vi.useFakeTimers();
    const RES = 'prep.ccdf.study.result.v1', item = (id) => `${RES}\u0001${id}`;
    let server = { items: {} };
    vi.stubGlobal('fetch', async (_, o) => {
      if (o?.method === 'PUT') server = JSON.parse(o.body);
      return { ok: true, json: async () => structuredClone(server) };
    });
    localStorage.setItem(RES, '{"q1":false}');
    store.setCode('ABCDEF');
    const h = renderHook(() => useSync());
    await act(() => vi.advanceTimersByTimeAsync(500));
    const t = Date.now(); // máy kia: làm lại đúng q1, làm thêm q5
    Object.assign(server.items, { [item('q1')]: { v: true, t }, [item('q5')]: { v: true, t } });
    localStorage.setItem(RES, '{"q1":false,"q2":true}'); // máy này: làm q2
    await act(() => vi.advanceTimersByTimeAsync(20000));
    expect(['q1', 'q2', 'q5'].map((id) => server.items[item(id)]?.v)).toEqual([true, true, true]);
    h.unmount();
    renderHook(() => useSync()); // tải lại trang: kéo đủ về
    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(JSON.parse(localStorage.getItem(RES))).toEqual({ q1: true, q2: true, q5: true });
  });
});

describe('Chứng chỉ chưa có đề và nạp dữ liệu', () => {
  it('AWS: hiện "sắp có", ẩn các tab học, không crash; mở thẳng bằng #aws/exam', async () => {
    const u = userEvent.setup();
    history.replaceState(null, '', '#aws/exam');
    render(<App />);
    expect(await screen.findByText(/sắp có/)).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: 'Chế độ học' })).toBeNull();
    await u.click(screen.getByRole('button', { name: 'Claude' }));
    expect(await screen.findByLabelText('Thi thử', { selector: 'section' })).toBeTruthy();
  });

  it('đổi #hash thì tự chuyển chứng chỉ (nút Back, link nội bộ)', async () => {
    render(<App />);
    await screen.findByLabelText('Thi thử', { selector: 'section' });
    act(() => { history.replaceState(null, '', '#istqb/study'); window.dispatchEvent(new HashChangeEvent('hashchange')); });
    expect(await screen.findByLabelText('ISTQB Ôn thi', { selector: 'section' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Từ vựng' })).toBeNull();
  });
});

describe('chọn nguồn đề ISTQB', () => {
  it('mặc định là bộ v4.0 (375 câu), chọn bộ v3.1 thì chỉ có câu v3.1 và thẻ câu hỏi ghi nguồn', async () => {
    const u = userEvent.setup();
    render(<App />);
    await screen.findByLabelText('Thi thử', { selector: 'section' });
    await u.click(screen.getByRole('button', { name: 'ISTQB' }));
    const sel = await screen.findByLabelText('Nguồn đề ISTQB');
    expect(sel.value).toBe('v4');
    expect(within(sel).getByText(/Tất cả v4.0.*375 câu/)).toBeTruthy();
    expect(within(sel).getByText(/Mocktest PDF.*\(150 câu\)/)).toBeTruthy();
    expect(within(sel).getByText(/Ảnh Drive.*\(\d+ câu\)/)).toBeTruthy();
    await u.selectOptions(sel, 'v31');
    const study = screen.getByLabelText('ISTQB Ôn thi', { selector: 'section' });
    const exam = screen.getByLabelText('ISTQB Thi thử', { selector: 'section' });
    await u.click(within(exam).getByText('Bắt đầu làm bài'));
    expect(within(exam).getAllByText(/ISTQB Syllabus v3.1/).length).toBeGreaterThan(0);
    expect(within(study).queryByText(/Đề ASTQB/)).toBeNull();
  });
});
