// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup, within, act, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Study from '../src/components/Study.jsx';
import Exam from '../src/components/Exam.jsx';
import Flashcards from '../src/components/Flashcards.jsx';
import App from '../src/App.jsx';
import questions from '../src/data/questions.json';
import istqb from '../src/data/istqb.json';
import istqbVi from '../src/data/istqb-vi.json';
import vocab from '../src/data/vocab.json';
import { CERTS, mergeTranslations } from '../src/lib/exam.js';
import { shortMeaning } from '../src/lib/vocab.js';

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
  });
});

describe('ISTQB', () => {
  it('chuyển sang ISTQB: có 40 câu, ẩn tab Từ vựng, nộp bài ra kết quả', async () => {
    const u = userEvent.setup();
    window.confirm = () => true;
    render(<App />);
    await screen.findByLabelText('Thi thử', { selector: 'section' });
    await u.click(screen.getByRole('button', { name: 'ISTQB CTFL' }));
    expect(screen.queryByRole('button', { name: 'Từ vựng' })).toBeNull();
    const exam = screen.getByLabelText('ISTQB Thi thử', { selector: 'section' });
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
    expect(screen.getByText('Đáp án đúng (tiếng Việt)')).toBeTruthy();
    expect(screen.getAllByText(`${q.a[0]}. ${q.o[q.a[0]]}`).length).toBeGreaterThanOrEqual(1);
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
    expect(screen.queryByRole('button', { name: /Tiếng Việt:/ })).toBeNull();
    expect(screen.getByText('Đúng')).toBeTruthy();
    expect(screen.getByText('Đáp án đúng (tiếng Việt)')).toBeTruthy();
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
    expect(JSON.parse(localStorage.getItem('ccdf.vocab.known.v1'))).toEqual({});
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
