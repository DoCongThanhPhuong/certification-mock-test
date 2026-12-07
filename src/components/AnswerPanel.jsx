import Md from './Md.jsx';

// Khối dưới đáp án: kết luận, đáp án đúng bằng tiếng Việt, đề tiếng Việt, giải thích.
export default function AnswerPanel({ q, picked, right }) {
  return (
    <div className="answer">
      <p className={`verdict ${right ? 'ok' : 'no'}`}>
        <span aria-hidden="true">{right ? '✓' : '✗'}</span> {right ? 'Đúng' : picked.length ? 'Sai' : 'Bỏ trống'}
        <span className="muted"> · Đáp án đúng: <b>{q.a.join(', ')}</b>{picked.length > 0 && <> · Bạn chọn: {picked.join(', ')}</>}</span>
      </p>
      {q.o && (
        <div className="callout">
          <b>Đáp án đúng (tiếng Việt)</b>
          {q.a.map((k) => <div key={k}>{k}. {q.o[k]}</div>)}
        </div>
      )}
      {q.mn && <p className="callout">{q.t && <><b>{q.t}</b><br /></>}<Md text={q.mn} /></p>}
      {q.o && (
        <details>
          <summary>Xem đề và các đáp án bằng tiếng Việt</summary>
          <p className="stem-vi">{q.s}</p>
          {Object.keys(q.o).map((k) => <div key={k}>{k}. {q.o[k]}</div>)}
        </details>
      )}
      {q.lo && <p className="small muted">Learning objective {q.lo} · {q.k}</p>}
    </div>
  );
}
