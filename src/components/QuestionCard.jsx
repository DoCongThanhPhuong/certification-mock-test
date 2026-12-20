import RichText from './RichText.jsx';
import Options from './Options.jsx';
import AnswerPanel from './AnswerPanel.jsx';
import { SOURCES } from '../lib/exam.js';

// Thẻ câu hỏi dùng chung cho Thi thử (Exam), Ôn thi (Study) và Xem lại bài (Exam Review).
export default function QuestionCard({
  q,
  domainName,
  number,
  picked = [],
  locked = false,
  vi = false,
  onToggleVi,
  onToggleOption,
  right,
  showAnswer = false,
  actions,
}) {
  const showViStem = vi && Boolean(q.s);
  const subMeta = [q.k, q.sk ? SOURCES[q.sk]?.name : '', q.set ? `Đề ${q.set}` : ''].filter(Boolean).join(' · ');
  return (
    <article className="panel q-card">
      <div className="meta">
        {number != null && <span className="tag tag-num">Câu {number}</span>}
        <span className="tag">{domainName}</span>
        {subMeta && <span className="tag tag-sub">{subMeta}</span>}
        <span className="hint">{q.m > 1 ? `Chọn ${q.m} đáp án` : 'Chọn 1 đáp án'}</span>
        {onToggleVi && (
          <button
            type="button"
            className="btn lang-toggle"
            aria-pressed={vi}
            onClick={onToggleVi}
          >
            {vi ? 'Tiếng Việt: Bật' : 'Tiếng Việt: Tắt'}
          </button>
        )}
      </div>

      <RichText text={q.so} className="stem" />
      {showViStem && (
        <div className="stem-vi-box">
          <RichText text={q.s} className="muted stem-vi" />
        </div>
      )}

      <Options q={q} picked={picked} locked={locked} vi={vi} onToggle={onToggleOption} />

      {actions}
      {showAnswer && <AnswerPanel q={q} picked={picked} right={right} />}
    </article>
  );
}
