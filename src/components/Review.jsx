import { useState } from 'react';
import { isRight, pickAnswer } from '../lib/exam.js';
import QuestionCard from './QuestionCard.jsx';
import QuestionNav, { HistLegend } from './QuestionNav.jsx';
import AnswerPanel from './AnswerPanel.jsx';

// Xem lại câu đã làm / câu sai của Ôn thi. qs: danh sách chốt lúc mở (làm lại đúng không làm câu biến mất ngay khi đang xem).
// hist(q): '' | 'ok' | 'no' | 'done' đọc từ kết quả đã lưu; chỉ onResult (làm lại) mới ghi. picks: id -> đáp án đã chọn lần gần nhất.
export default function Review({ qs, kind, hist, picks, onResult, vi, setVi, domainName, onBack, onMood }) {
  const [i, setI] = useState(0);
  const [re, setRe] = useState(null); // lượt làm lại câu đang xem: {id, picked, locked}
  const back = <button className="btn" aria-label="Quay lại chọn bộ câu" title="Quay lại chọn bộ câu" onClick={onBack}>←</button>;
  if (!qs.length)
    return (
      <div className="panel stack">
        <h2>{kind === 'wrong' ? 'Câu sai' : 'Câu đã làm'}</h2>
        <p className="muted">{kind === 'wrong' ? 'Chưa có câu sai nào. Câu trả lời sai trong Ôn thi sẽ hiện ở đây để xem lại và làm lại.' : 'Chưa làm câu nào. Câu đã trả lời trong Ôn thi sẽ hiện ở đây.'}</p>
        <div className="row">{back}</div>
      </div>
    );
  const q = qs[i], h = hist(q);
  const retry = re?.id === q.id ? re : null;
  // Lựa chọn đã lưu không khớp kết quả đã lưu (máy khác chạy bản cũ chỉ ghi kết quả) thì coi như không có.
  const last = picks[q.id] && isRight(q, picks[q.id]) === (h === 'ok') ? picks[q.id] : [];
  const picked = retry ? retry.picked : last, locked = retry ? retry.locked : true;
  const toggle = (k) => {
    if (!retry || retry.locked) return;
    const p = pickAnswer(q, picked, k);
    if (q.m > 1) return setRe({ ...retry, picked: p });
    setRe({ id: q.id, picked: p, locked: true }); // câu 1 đáp án: chấm ngay
    onResult(q, p);
    onMood?.(isRight(q, p) ? 'correct' : 'wrong');
  };
  const go = (n) => { setI(n); setRe(null); };
  const nWrong = qs.filter((x) => hist(x) === 'no').length;
  return (
    <div className="split">
      <div className="stack">
        <div className="statusbar nav">
          {back}
          <span><b>{kind === 'wrong' ? 'Câu sai' : 'Câu đã làm'}</b> · Câu {i + 1}/{qs.length}</span>
          <span />
          <span className="num">{kind === 'wrong' ? `Còn ${nWrong} câu sai` : `${qs.length} câu`}</span>
        </div>
        <QuestionCard
          q={q}
          domainName={domainName[q.d]}
          picked={picked}
          locked={locked}
          vi={vi}
          onToggleVi={() => setVi((v) => !v)}
          onToggleOption={toggle}
          showAnswer={!!retry && locked}
          right={isRight(q, picked)}
          actions={!retry ? <AnswerPanel q={q} picked={picked} right={h === 'ok'} past={h} /> : q.m > 1 && !locked ? (
            <div className="row">
              <button className="btn primary" disabled={picked.length !== q.m} onClick={() => { setRe({ ...retry, locked: true }); onResult(q, picked); onMood?.(isRight(q, picked) ? 'correct' : 'wrong'); }}>Kiểm tra đáp án</button>
            </div>
          ) : retry.locked && h === 'ok' && kind === 'wrong' ? <p className="muted" role="status">Đã làm lại đúng: câu này ra khỏi danh sách câu sai.</p> : null}
        />
        <div className="row navbar">
          <button className="btn" disabled={!i} onClick={() => go(i - 1)}>← Câu trước</button>
          <button className="btn primary" disabled={i >= qs.length - 1} onClick={() => go(i + 1)}>Câu sau →</button>
          {(!retry || retry.locked) && <button className="btn ghost" onClick={() => setRe({ id: q.id, picked: [], locked: false })}>Làm lại câu này</button>}
          {back}
        </div>
      </div>
      <aside className="side">
        <div className="panel">
          <h3>Danh sách câu</h3>
          <QuestionNav items={qs.map(() => '')} hist={qs.map(hist)} cur={i} onGo={go} legend={<HistLegend />} />
        </div>
      </aside>
    </div>
  );
}
