import RichText from './RichText.jsx';
import { HIST } from './QuestionNav.jsx';

// Khối dưới đáp án: kết luận, giải thích. past ('ok'|'no'|'done'): xem lại câu đã làm; picked rỗng = lần đó chưa lưu lựa chọn.
export default function AnswerPanel({ q, picked, right, past }) {
  return (
    <div className="answer">
      <p className={`verdict ${right ? 'ok' : past === 'done' ? '' : 'no'}`}>
        <span aria-hidden="true">{right ? '✓' : past === 'done' ? '•' : '✗'}</span> {past ? HIST[past] : right ? 'Đúng' : picked.length ? 'Sai' : 'Bỏ trống'}
        <span className="muted"> · Đáp án đúng: <b>{q.a.join(', ')}</b>{picked.length > 0 && <> · Bạn chọn: <b>{picked.join(', ')}</b></>}{past && !picked.length && ' · Chưa lưu đáp án bạn chọn lần đó'}</span>
      </p>
      {q.ai && <p className="small muted" role="note">⚠ Đáp án do AI xác định theo syllabus CTFL v4.0, nguồn ảnh không có đáp án; chưa được kiểm chứng.</p>}
      {q.mn && (
        <div className="callout">
          {q.t && <div className="callout-title"><b>{q.t}</b></div>}
          <RichText text={q.mn} />
        </div>
      )}
      {q.lo && <p className="small muted lo-meta">Learning objective {q.lo}{q.k ? ` · ${q.k}` : ''}</p>}
    </div>
  );
}
