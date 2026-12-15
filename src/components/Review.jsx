import { useState } from 'react';
import { isRight, pickAnswer } from '../lib/exam.js';
import QuestionCard from './QuestionCard.jsx';
import QuestionNav, { HIST } from './QuestionNav.jsx';
import AnswerPanel from './AnswerPanel.jsx';

// Xem lại câu đã làm / câu sai của Ôn thi. qs: danh sách chốt lúc mở (làm lại đúng không làm câu biến mất ngay khi đang xem).
// hist(q): '' | 'ok' | 'no' | 'done' đọc từ kết quả đã lưu; chỉ onResult (làm lại câu sai) mới ghi.
export default function Review({ qs, kind, hist, onResult, vi, setVi, domainName, onBack, onMood }) {
  const [i, setI] = useState(0);
  const [re, setRe] = useState(null); // lượt làm lại câu sai: {id, picked, locked}
  const back = <button className="btn" onClick={onBack}>← Quay lại chọn bộ câu</button>;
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
  const picked = retry?.picked || [], locked = retry ? retry.locked : true;
  const toggle = (k) => {
    if (!retry || retry.locked) return;
    const p = pickAnswer(q, picked, k);
    if (q.m > 1) return setRe({ ...retry, picked: p });
    setRe({ id: q.id, picked: p, locked: true }); // câu 1 đáp án: chấm ngay
    onResult(q.id, isRight(q, p));
    onMood?.(isRight(q, p) ? 'correct' : 'wrong');
  };
  const go = (n) => { setI(n); setRe(null); };
  const nWrong = qs.filter((x) => hist(x) === 'no').length;
  return (
    <div className="split">
      <div className="stack">
        <div className="statusbar">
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
          actions={!retry ? <AnswerPanel q={q} picked={[]} right={h === 'ok'} past={h} /> : q.m > 1 && !locked ? (
            <div className="row">
              <button className="btn primary" disabled={picked.length !== q.m} onClick={() => { setRe({ ...retry, locked: true }); onResult(q.id, isRight(q, picked)); onMood?.(isRight(q, picked) ? 'correct' : 'wrong'); }}>Kiểm tra đáp án</button>
            </div>
          ) : retry.locked && h === 'ok' && kind === 'wrong' ? <p className="muted" role="status">Đã làm lại đúng: câu này ra khỏi danh sách câu sai.</p> : null}
        />
        <div className="row">
          <button className="btn" disabled={!i} onClick={() => go(i - 1)}>← Câu trước</button>
          <button className="btn primary" disabled={i >= qs.length - 1} onClick={() => go(i + 1)}>Câu sau →</button>
          {h === 'no' && (!retry || retry.locked) && <button className="btn" onClick={() => setRe({ id: q.id, picked: [], locked: false })}>Làm lại câu này</button>}
          <span className="grow" />
          {back}
        </div>
      </div>
      <aside className="side">
        <div className="panel">
          <h3>Danh sách câu</h3>
          <QuestionNav items={qs.map(() => '')} hist={qs.map(hist)} cur={i} onGo={go} legend={`Ký hiệu góc ô: ✓ ${HIST.ok.toLowerCase()}, ✗ ${HIST.no.toLowerCase()}, • ${HIST.done.toLowerCase()} (chưa rõ đúng/sai).`} />
        </div>
      </aside>
    </div>
  );
}
