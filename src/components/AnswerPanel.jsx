import Md from './Md.jsx';
import RichText from './RichText.jsx';

// Khối dưới đáp án: kết luận, đáp án đúng bằng tiếng Việt, đề tiếng Việt, giải thích.
export default function AnswerPanel({ q, picked, right }) {
  const hasViOpts = q.o && Object.keys(q.o).length > 0;
  return (
    <div className="answer">
      <p className={`verdict ${right ? 'ok' : 'no'}`}>
        <span aria-hidden="true">{right ? '✓' : '✗'}</span> {right ? 'Đúng' : picked.length ? 'Sai' : 'Bỏ trống'}
        <span className="muted"> · Đáp án đúng: <b>{q.a.join(', ')}</b>{picked.length > 0 && <> · Bạn chọn: {picked.join(', ')}</>}</span>
      </p>
      {hasViOpts && (
        <div className="callout">
          <b>Đáp án đúng (tiếng Việt)</b>
          <div className="callout-opts">
            {q.a.map((k) => <div key={k}>{k}. <Md text={q.o[k]} /></div>)}
          </div>
        </div>
      )}
      {q.mn && (
        <div className="callout">
          {q.t && <div className="callout-title"><b>{q.t}</b></div>}
          <RichText text={q.mn} />
        </div>
      )}
      {(q.s || hasViOpts) && (
        <details className="vi-details">
          <summary>Xem đề và các đáp án bằng tiếng Việt</summary>
          {q.s && <RichText text={q.s} className="stem-vi" />}
          {hasViOpts && (
            <div className="vi-opt-list">
              {Object.keys(q.o).map((k) => <div key={k} className="vi-opt-item"><b>{k}.</b> <Md text={q.o[k]} /></div>)}
            </div>
          )}
        </details>
      )}
      {q.lo && <p className="small muted lo-meta">Learning objective {q.lo}{q.k ? ` · ${q.k}` : ''}</p>}
    </div>
  );
}
