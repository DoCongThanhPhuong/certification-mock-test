// Lịch sử các lượt trước (khác trạng thái lượt hiện tại): ok đúng, no sai, done đã làm nhưng chưa rõ đúng/sai.
export const HIST = { ok: 'Lần trước: đúng', no: 'Lần trước: sai', done: 'Đã làm trước đó' };
// Lưới điều hướng câu hỏi. items: mảng trạng thái, mỗi phần tử ∈ '', 'done', 'ok', 'no'; flags: Set chỉ số được đánh dấu; hist: mảng '' | khóa của HIST (hiện ký hiệu ở góc ô).
export default function QuestionNav({ items, cur, onGo, flags, hist, legend }) {
  return (
    <nav className="qnav" aria-label="Điều hướng câu hỏi">
      <div className="qnav-grid">
        {items.map((st, n) => (
          <button key={n} className={`qn ${st} ${flags?.has(n) ? 'flag' : ''} ${hist?.[n] ? `h-${hist[n]}` : ''}`} aria-current={n === cur ? 'step' : undefined} aria-label={`Câu ${n + 1}${st === 'ok' ? ', đúng' : st === 'no' ? ', sai' : st === 'done' ? ', đã trả lời' : ''}${flags?.has(n) ? ', đã đánh dấu' : ''}${hist?.[n] ? `, ${HIST[hist[n]].toLowerCase()}` : ''}`} onClick={() => onGo(n)}>
            {n + 1}
          </button>
        ))}
      </div>
      {legend && <p className="muted small">{legend}</p>}
    </nav>
  );
}
