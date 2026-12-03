import Md from './Md.jsx';

// Danh sách đáp án dùng chung. locked=false: chọn; locked=true: đánh dấu đúng/sai (kèm biểu tượng và chữ, không chỉ màu).
export default function Options({ q, picked, locked, vi, onToggle }) {
  const O = q.oo; // luôn hiện tiếng Anh; bản dịch (nếu bật) nằm ngay dưới
  const why = (k) => (q.a.includes(k) ? (typeof q.wc === 'object' ? q.wc?.[k] : q.wc) : q.ww?.[k]);
  const state = (k) => (locked ? (q.a.includes(k) ? 'ok' : picked.includes(k) ? 'no' : '') : picked.includes(k) ? 'on' : '');
  const multi = q.m > 1;
  return (
    <div className="opts" role={multi ? 'group' : 'radiogroup'} aria-label="Đáp án">
      {Object.keys(O).map((k) => (
        <label key={k} className={`opt ${state(k)} ${locked ? 'lock' : ''}`}>
          <input type={multi ? 'checkbox' : 'radio'} name={q.id} checked={picked.includes(k)} disabled={locked} onChange={() => onToggle?.(k)} />
          <span className="badge" aria-hidden="true">{k}</span>
          <span className="opt-body">
            {O[k]}
            {vi && !locked && q.o && <span className="why">{q.o[k]}</span>}
            {locked && state(k) === 'ok' && <span className="sr"> (đáp án đúng)</span>}
            {locked && state(k) === 'no' && <span className="sr"> (bạn chọn, sai)</span>}
            {locked && why(k) && <span className="why"><Md text={why(k)} /></span>}
          </span>
          {locked && state(k) === 'ok' && <span className="mark ok" aria-hidden="true">✓</span>}
          {locked && state(k) === 'no' && <span className="mark no" aria-hidden="true">✗</span>}
        </label>
      ))}
    </div>
  );
}
