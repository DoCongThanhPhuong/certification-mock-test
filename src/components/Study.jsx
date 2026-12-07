import { useState } from 'react';
import { isRight, pickAnswer, shuffle } from '../lib/exam.js';
import { useVi } from '../lib/useVi.js';
import Options from './Options.jsx';
import AnswerPanel from './AnswerPanel.jsx';
import QuestionNav from './QuestionNav.jsx';

export default function Study({ cert, bank }) {
  const DOMAIN_NAME = cert.domainName;
  const [cfg, setCfg] = useState({ dom: '', multi: false, shuffle: true });
  const [vi, setVi] = useVi(`prep.${cert.id}.study.vi`);
  const [run, setRun] = useState(null); // {qs, i, pick, done}

  if (!run)
    return (
      <div className="stack">
        <div className="panel">
          <h2>Ôn thi, có đáp án ngay</h2>
          <p className="muted">{bank.length} câu. Câu một đáp án: chọn xong là thấy ngay đáp án đúng và lời giải thích. Câu nhiều đáp án: chọn đủ số đáp án rồi bấm "Kiểm tra đáp án".</p>
          <div className="form">
            <label>{cert.unit === 'domain' ? 'Domain' : 'Chương'}
              <select value={cfg.dom} onChange={(e) => setCfg({ ...cfg, dom: e.target.value })}>
                <option value="">Tất cả ({bank.length})</option>
                {Object.entries(DOMAIN_NAME).map(([k, v]) => <option key={k} value={k}>{v} ({bank.filter((q) => q.d === k).length})</option>)}
              </select>
            </label>
            <label className="check"><input type="checkbox" checked={cfg.multi} onChange={(e) => setCfg({ ...cfg, multi: e.target.checked })} /> Chỉ câu nhiều đáp án ({bank.filter((q) => q.m > 1).length})</label>
            <label className="check"><input type="checkbox" checked={cfg.shuffle} onChange={(e) => setCfg({ ...cfg, shuffle: e.target.checked })} /> Xáo trộn thứ tự câu</label>
            <label className="check"><input type="checkbox" checked={vi} onChange={(e) => setVi(e.target.checked)} /> Hiện đề bằng tiếng Việt khi làm <span className="muted small">Đáp án và giải thích luôn có tiếng Việt.</span></label>
          </div>
          <button className="btn primary lg" onClick={() => {
            const qs = bank.filter((q) => (!cfg.dom || q.d === cfg.dom) && (!cfg.multi || q.m > 1));
            setRun({ qs: cfg.shuffle ? shuffle(qs) : qs, i: 0, pick: {}, done: {} });
          }}>Bắt đầu ôn</button>
        </div>
      </div>
    );

  const { qs, i, pick, done } = run;
  const q = qs[i], picked = pick[q.id] || [], locked = !!done[q.id];
  const set = (patch) => setRun({ ...run, ...patch });
  const toggle = (k) => {
    if (locked) return;
    set({ pick: { ...pick, [q.id]: pickAnswer(q, picked, k) }, ...(q.m === 1 && { done: { ...done, [q.id]: true } }) }); // câu 1 đáp án: chấm ngay
  };
  const nDone = qs.filter((x) => done[x.id]).length;
  const nOk = qs.filter((x) => done[x.id] && isRight(x, pick[x.id])).length;
  return (
    <div className="split">
      <div className="stack">
        <div className="statusbar">
          <span><b>Câu {i + 1}</b>/{qs.length}</span>
          <progress max={qs.length} value={nDone} aria-label={`Đã làm ${nDone} trên ${qs.length} câu`} />
          <span className="num">Đúng {nOk}/{nDone}</span>
        </div>
        <article className="panel">
          <p className="meta">
            <span className="tag">{DOMAIN_NAME[q.d]}</span>
            <span className="hint">{q.m > 1 ? `Chọn ${q.m} đáp án` : 'Chọn 1 đáp án'}</span>
            {!locked && (
              <button type="button" className="btn lang-toggle" aria-pressed={vi} onClick={() => setVi((v) => !v)}>
                {vi ? 'Tiếng Việt: Bật' : 'Tiếng Việt: Tắt'}
              </button>
            )}
          </p>
          <p className="stem">{q.so}</p>
          {vi && !locked && q.s && <p className="muted stem-vi">{q.s}</p>}
          <Options q={q} picked={picked} locked={locked} vi={vi} onToggle={toggle} />
          {q.m > 1 && !locked && (
            <div className="row"><button className="btn primary" disabled={picked.length !== q.m} onClick={() => set({ done: { ...done, [q.id]: true } })}>Kiểm tra đáp án</button></div>
          )}
          {locked && <AnswerPanel q={q} picked={picked} right={isRight(q, picked)} />}
        </article>
        <div className="row">
          <button className="btn" disabled={!i} onClick={() => set({ i: i - 1 })}>← Câu trước</button>
          <button className="btn primary" disabled={i >= qs.length - 1} onClick={() => set({ i: i + 1 })}>Câu sau →</button>
          <span className="grow" />
          <button className="btn" onClick={() => setRun(null)}>Đổi bộ câu</button>
        </div>
      </div>
      <aside className="side">
        <div className="panel">
          <h3>Danh sách câu</h3>
          <QuestionNav items={qs.map((x) => (done[x.id] ? (isRight(x, pick[x.id]) ? 'ok' : 'no') : ''))} cur={i} onGo={(n) => set({ i: n })} legend="Xanh: đúng. Đỏ: sai." />
        </div>
      </aside>
    </div>
  );
}
