import { useEffect, useRef } from 'react';

// Lịch sử các lượt trước (khác trạng thái lượt hiện tại): ok đúng, no sai, done đã làm nhưng chưa rõ đúng/sai.
export const HIST = { ok: 'Lần trước: đúng', no: 'Lần trước: sai', done: 'Đã làm trước đó' };
// Lưới điều hướng câu hỏi. items: mảng trạng thái, mỗi phần tử ∈ '', 'done', 'ok', 'no'; flags: Set chỉ số được đánh dấu; hist: mảng '' | khóa của HIST (viền nét đứt + ký hiệu trong ô). legend: chuỗi hoặc node.
// Chú thích ô lịch sử (mẫu ô thật, aria-hidden vì mỗi ô đã có aria-label).
export const HistLegend = ({ run }) => (
  <>
    {run && <p>Lượt này: ô xanh đúng, ô đỏ sai (viền liền).</p>}
    <p>Lượt trước (viền nét đứt): {[['no', 'sai'], ['ok', 'đúng'], ['done', 'đã làm']].map(([k, t]) => <span key={k}><span className={`qn h-${k}`} aria-hidden="true" /> {t} </span>)}</p>
  </>
);

export default function QuestionNav({ items, cur, onGo, flags, hist, legend }) {
  const grid = useRef(null);
  useEffect(() => { // chỉ cuộn vùng danh sách tới câu hiện tại, không cuộn cả trang
    const g = grid.current, b = g?.children[cur];
    if (b && g.scrollHeight > g.clientHeight && (b.offsetTop < g.scrollTop || b.offsetTop + b.offsetHeight > g.scrollTop + g.clientHeight)) g.scrollTop = b.offsetTop - g.clientHeight / 2;
  }, [cur]);
  return (
    <nav className="qnav" aria-label="Điều hướng câu hỏi">
      <div className="qnav-grid" ref={grid}>
        {items.map((st, n) => (
          <button key={n} className={`qn ${st} ${flags?.has(n) ? 'flag' : ''} ${hist?.[n] ? `h-${hist[n]}` : ''}`} aria-current={n === cur ? 'step' : undefined} aria-label={`Câu ${n + 1}${st === 'ok' ? ', đúng' : st === 'no' ? ', sai' : st === 'done' ? ', đã trả lời' : ''}${flags?.has(n) ? ', đã đánh dấu' : ''}${hist?.[n] ? `, ${HIST[hist[n]].toLowerCase()}` : ''}`} onClick={() => onGo(n)}>
            {n + 1}
          </button>
        ))}
      </div>
      {legend && <div className="muted small qleg">{legend}</div>}
    </nav>
  );
}
