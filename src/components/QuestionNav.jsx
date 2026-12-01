// Lưới điều hướng câu hỏi. items: mảng trạng thái, mỗi phần tử ∈ '', 'done', 'ok', 'no'; flags: Set chỉ số được đánh dấu.
export default function QuestionNav({ items, cur, onGo, flags, legend }) {
  return (
    <nav className="qnav" aria-label="Điều hướng câu hỏi">
      <div className="qnav-grid">
        {items.map((st, n) => (
          <button key={n} className={`qn ${st} ${flags?.has(n) ? 'flag' : ''}`} aria-current={n === cur ? 'step' : undefined} aria-label={`Câu ${n + 1}${st === 'ok' ? ', đúng' : st === 'no' ? ', sai' : st === 'done' ? ', đã trả lời' : ''}${flags?.has(n) ? ', đã đánh dấu' : ''}`} onClick={() => onGo(n)}>
            {n + 1}
          </button>
        ))}
      </div>
      {legend && <p className="muted small">{legend}</p>}
    </nav>
  );
}
