import { useEffect, useState } from 'react';
import { isRight, pickAnswer, shuffle } from '../lib/exam.js';
import { useVi } from '../lib/useVi.js';
import QuestionCard from './QuestionCard.jsx';
import QuestionNav from './QuestionNav.jsx';

export default function Study({ cert, bank, onMood }) {
  const DOMAIN_NAME = cert.domainName;
  const [cfg, setCfg] = useState({ dom: '', multi: false, shuffle: true });
  const [vi, setVi] = useVi(`prep.${cert.id}.study.vi`);
  const KEY = `prep.${cert.id}.study.run.v1`;
  // Khôi phục bài đang làm; dữ liệu hỏng/cũ (id không còn trong bộ đề) thì bỏ qua.
  const [run, setRun] = useState(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      const byId = new Map(bank.map((q) => [q.id, q]));
      const qs = s.ids.map((id) => byId.get(id));
      if (!qs.length || qs.some((q) => !q) || !(s.i >= 0 && s.i < qs.length) || typeof s.pick !== 'object' || typeof s.done !== 'object') return null;
      return { qs, i: s.i, pick: s.pick, done: s.done };
    } catch { return null; }
  }); // {qs, i, pick, done}
  useEffect(() => {
    try {
      if (run) localStorage.setItem(KEY, JSON.stringify({ ids: run.qs.map((q) => q.id), i: run.i, pick: run.pick, done: run.done }));
      else localStorage.removeItem(KEY);
    } catch { /* chế độ riêng tư: bỏ qua */ }
  }, [KEY, run]);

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
            <label className="check"><input type="checkbox" checked={vi} onChange={(e) => setVi(e.target.checked)} /> Hiện đề bằng tiếng Việt khi làm <span className="muted small">Bản dịch nằm ngay dưới câu hỏi và từng đáp án.</span></label>
          </div>
          <button className="btn primary lg" onClick={() => {
            const qs = bank.filter((q) => (!cfg.dom || q.d === cfg.dom) && (!cfg.multi || q.m > 1));
            setRun({ qs: cfg.shuffle ? shuffle(qs) : qs, i: 0, pick: {}, done: {} });
            onMood?.('study');
          }}>Bắt đầu ôn</button>
        </div>
      </div>
    );

  const { qs, i, pick, done } = run;
  const q = qs[i], picked = pick[q.id] || [], locked = !!done[q.id];
  const set = (patch) => setRun({ ...run, ...patch });
  const toggle = (k) => {
    if (locked) return;
    const nextPicked = pickAnswer(q, picked, k);
    const autoLock = q.m === 1;
    set({ pick: { ...pick, [q.id]: nextPicked }, ...(autoLock && { done: { ...done, [q.id]: true } }) }); // câu 1 đáp án: chấm ngay
    if (autoLock) onMood?.(isRight(q, nextPicked) ? 'correct' : 'wrong');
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
        <QuestionCard
          q={q}
          domainName={DOMAIN_NAME[q.d]}
          picked={picked}
          locked={locked}
          vi={vi}
          onToggleVi={() => setVi((v) => !v)}
          onToggleOption={toggle}
          showAnswer={locked}
          right={isRight(q, picked)}
          actions={
            q.m > 1 && !locked ? (
              <div className="row">
                <button
                  className="btn primary"
                  disabled={picked.length !== q.m}
                  onClick={() => {
                    set({ done: { ...done, [q.id]: true } });
                    onMood?.(isRight(q, picked) ? 'correct' : 'wrong');
                  }}
                >
                  Kiểm tra đáp án
                </button>
              </div>
            ) : null
          }
        />
        <div className="row">
          <button className="btn" disabled={!i} onClick={() => set({ i: i - 1 })}>← Câu trước</button>
          <button className="btn primary" disabled={i >= qs.length - 1} onClick={() => set({ i: i + 1 })}>Câu sau →</button>
          <span className="grow" />
          <button className="btn" onClick={() => { setRun(null); onMood?.('study'); }}>Đổi bộ câu</button>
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
