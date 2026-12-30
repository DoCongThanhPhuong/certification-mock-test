import { useEffect, useState } from 'react';
import { isRight, pickAnswer, shuffle } from '../lib/exam.js';
import { useVi } from '../lib/useVi.js';
import QuestionCard from './QuestionCard.jsx';
import QuestionNav, { HIST, HistLegend } from './QuestionNav.jsx';
import Review from './Review.jsx';

export default function Study({ cert, bank, onMood }) {
  const DOMAIN_NAME = cert.domainName;
  const [cfg, setCfg] = useState({ dom: '', multi: false, shuffle: true, n: '' });
  const [vi, setVi] = useVi(`prep.${cert.id}.study.vi`);
  const KEY = `prep.${cert.id}.study.run.v1`;
  // Khôi phục bài đang làm; dữ liệu hỏng/cũ (id không còn trong bộ đề) thì bỏ qua.
  const [run, setRun] = useState(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      const byId = new Map(bank.map((q) => [q.id, q]));
      const qs = s.ids.map((id) => byId.get(id));
      if (!qs.length || qs.some((q) => !q) || !(s.i >= 0 && s.i < qs.length) || !s.pick || !s.done) return null;
      return { qs, i: s.i, pick: s.pick, done: s.done };
    } catch { return null; }
  }); // {qs, i, pick, done}
  // Lịch sử theo id câu, theo chứng chỉ; sống lâu hơn lượt ôn, "Đổi bộ câu" không xóa.
  // PICK: id -> đáp án đã chọn lần gần nhất, để màn Xem lại so với đáp án đúng (câu làm trước khi có khóa này thì không có).
  // SEEN: id đã làm (định dạng cũ, giữ nguyên). RES: id -> đúng/sai lần gần nhất. Có trong SEEN mà thiếu trong RES = đã làm, chưa rõ đúng/sai.
  const SEEN = `prep.${cert.id}.study.seen.v1`, RES = `prep.${cert.id}.study.result.v1`, PICK = `prep.${cert.id}.study.pick.v1`;
  const load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const [seen, setSeen] = useState(() => { const a = load(SEEN); return new Set(Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []); });
  const [res, setRes] = useState(() => { const o = load(RES); return o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === 'boolean')) : {}; });
  const [picks, setPicks] = useState(() => { const o = load(PICK); return o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).filter(([, v]) => Array.isArray(v))) : {}; });
  useEffect(() => { // câu đã trả lời trong lượt (gồm lượt lưu từ bản cũ) vào lịch sử; chỉ điền câu còn thiếu vì lượt dở có thể cũ hơn kết quả đồng bộ từ máy khác
    if (!run) return;
    const got = run.qs.filter((q) => run.done[q.id]);
    if (!got.length) return;
    setSeen((s) => (got.every((q) => s.has(q.id)) ? s : new Set([...s, ...got.map((q) => q.id)])));
    setRes((r) => ({ ...Object.fromEntries(got.map((q) => [q.id, isRight(q, run.pick[q.id])])), ...r }));
    setPicks((p) => ({ ...Object.fromEntries(got.filter((q) => run.pick[q.id]).map((q) => [q.id, run.pick[q.id]])), ...p }));
  }, [run]);
  const record = (q, p) => { setRes((r) => ({ ...r, [q.id]: isRight(q, p) })); setPicks((o) => ({ ...o, [q.id]: p })); };
  useEffect(() => {
    try { localStorage.setItem(SEEN, JSON.stringify([...seen])); localStorage.setItem(RES, JSON.stringify(res)); localStorage.setItem(PICK, JSON.stringify(picks)); } catch { /* chế độ riêng tư: bỏ qua */ }
  }, [SEEN, RES, PICK, seen, res, picks]);
  const hist = (q) => (res[q.id] === true ? 'ok' : res[q.id] === false ? 'no' : seen.has(q.id) || q.id in res ? 'done' : '');
  const [rev, setRev] = useState(null); // {kind: 'wrong'|'done', qs}
  useEffect(() => {
    try {
      if (run) localStorage.setItem(KEY, JSON.stringify({ ids: run.qs.map((q) => q.id), i: run.i, pick: run.pick, done: run.done }));
      else localStorage.removeItem(KEY);
    } catch { /* chế độ riêng tư: bỏ qua */ }
  }, [KEY, run]);

  const pool = bank.filter((q) => (!cfg.dom || q.d === cfg.dom) && (!cfg.multi || q.m > 1));
  const nSeen = bank.filter(hist).length, nWrong = bank.filter((q) => res[q.id] === false).length;
  const sizes = [10, 20, 50, 100].filter((n) => n < pool.length);
  const fresh = pool.filter((q) => !hist(q)); // chưa làm trong bộ lọc
  const want = sizes.includes(+cfg.n) ? +cfg.n : 0; // 0 = Tất cả
  const redo = (qs) => { setRun({ qs: shuffle(qs), i: 0, pick: {}, done: {} }); onMood?.('study'); };
  if (rev) return <Review {...rev} hist={hist} picks={picks} onResult={record} vi={vi} setVi={setVi} domainName={DOMAIN_NAME} onBack={() => setRev(null)} onMood={onMood} />;
  if (!run)
    return (
      <div className="stack">
        <div className="panel">
          <h2>Ôn thi, có đáp án ngay</h2>
          <p className="muted">{bank.length} câu, đã ôn {nSeen}/{bank.length}. Câu một đáp án: chọn xong là thấy ngay đáp án đúng và lời giải thích. Câu nhiều đáp án: chọn đủ số đáp án rồi bấm "Kiểm tra đáp án".</p>
          <div className="form">
            <label>{cert.unit === 'domain' ? 'Domain' : 'Chương'}
              <select value={cfg.dom} onChange={(e) => setCfg({ ...cfg, dom: e.target.value })}>
                <option value="">Tất cả ({bank.length})</option>
                {Object.entries(DOMAIN_NAME).map(([k, v]) => <option key={k} value={k}>{v} ({bank.filter((q) => q.d === k).length})</option>)}
              </select>
            </label>
            <label>Số câu ôn
              <select value={sizes.includes(+cfg.n) ? cfg.n : ''} onChange={(e) => setCfg({ ...cfg, n: e.target.value })}>
                <option value="">Tất cả ({pool.length})</option>
                {sizes.map((n) => <option key={n} value={n}>{n} câu</option>)}
              </select>
            </label>
            <label className="check"><input type="checkbox" checked={cfg.multi} onChange={(e) => setCfg({ ...cfg, multi: e.target.checked })} /> Chỉ câu nhiều đáp án ({bank.filter((q) => q.m > 1).length})</label>
            <label className="check"><input type="checkbox" checked={cfg.shuffle} onChange={(e) => setCfg({ ...cfg, shuffle: e.target.checked })} /> Xáo trộn thứ tự câu</label>
            <label className="check"><input type="checkbox" checked={vi} onChange={(e) => setVi(e.target.checked)} /> Hiện đề bằng tiếng Việt khi làm <span className="muted small">Bản dịch nằm ngay dưới câu hỏi và từng đáp án.</span></label>
          </div>
          {want > 0 && (
            <p className="muted small" role="status">
              {!fresh.length ? 'Bạn đã làm hết các câu trong bộ lọc này. Chọn "Tất cả" để làm lại, hoặc dùng mục Xem lại bên dưới.'
                : fresh.length < want ? `Chỉ còn ${fresh.length} câu chưa làm trong bộ lọc, sẽ lấy hết ${fresh.length} câu.`
                : `Lấy ${want} trong ${fresh.length} câu chưa làm.`}
            </p>
          )}
          <button className="btn primary lg" disabled={want > 0 && !fresh.length} onClick={() => {
            // số câu cụ thể: chỉ câu chưa làm, không bù bằng câu đã làm; Tất cả: mọi câu trong bộ lọc
            const pick = new Set(want ? shuffle(fresh).slice(0, want) : pool);
            const qs = pool.filter((q) => pick.has(q));
            setRun({ qs: cfg.shuffle ? shuffle(qs) : qs, i: 0, pick: {}, done: {} });
            onMood?.('study');
          }}>Bắt đầu ôn</button>
        </div>
        <div className="panel">
          <h3>Xem lại</h3>
          <p className="muted small">Làm lại: đáp án ẩn đến khi bạn chọn, kết quả mới thay kết quả cũ. Xem lại: hiện đáp án đúng, đáp án bạn đã chọn và giải thích; chỉ xem thì không đổi kết quả đã lưu.</p>
          <div className="row">
            <button className="btn primary" disabled={!nWrong} onClick={() => redo(bank.filter((q) => res[q.id] === false))}>Làm lại câu sai ({nWrong})</button>
            <button className="btn" disabled={!nSeen} onClick={() => redo(bank.filter(hist))}>Làm lại câu đã làm ({nSeen})</button>
            <button className="btn" onClick={() => setRev({ kind: 'wrong', qs: bank.filter((q) => res[q.id] === false) })}>Xem lại câu sai ({nWrong})</button>
            <button className="btn" onClick={() => setRev({ kind: 'done', qs: bank.filter(hist) })}>Xem lại câu đã làm ({nSeen})</button>
          </div>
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
    if (autoLock) { record(q, nextPicked); onMood?.(isRight(q, nextPicked) ? 'correct' : 'wrong'); }
  };
  const nDone = qs.filter((x) => done[x.id]).length;
  const nOk = qs.filter((x) => done[x.id] && isRight(x, pick[x.id])).length;
  return (
    <div className="split">
      <div className="stack">
        <div className="statusbar nav">
          <button className="btn" aria-label="Quay lại chọn bộ câu" title="Quay lại chọn bộ câu" onClick={() => { setRun(null); onMood?.('study'); }}>←</button>
          <span><b>Câu {i + 1}</b>/{qs.length}</span>
          <progress max={qs.length} value={nDone} aria-label={`Đã làm ${nDone} trên ${qs.length} câu`} />
          <span className="num">Đúng {nOk}/{nDone}</span>
        </div>
        {!locked && hist(q) && <div><span className="hint" role="status">{HIST[hist(q)]}</span></div>}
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
                    record(q, picked);
                    onMood?.(isRight(q, picked) ? 'correct' : 'wrong');
                  }}
                >
                  Kiểm tra đáp án
                </button>
              </div>
            ) : null
          }
        />
        <div className="row navbar">
          <button className="btn" disabled={!i} onClick={() => set({ i: i - 1 })}>← Câu trước</button>
          <button className="btn primary" disabled={i >= qs.length - 1} onClick={() => set({ i: i + 1 })}>Câu sau →</button>
        </div>
      </div>
      <aside className="side">
        <div className="panel">
          <h3>Danh sách câu</h3>
          <QuestionNav items={qs.map((x) => (done[x.id] ? (isRight(x, pick[x.id]) ? 'ok' : 'no') : ''))} hist={qs.map((x) => (done[x.id] ? '' : hist(x)))} cur={i} onGo={(n) => set({ i: n })} legend={<HistLegend run />} />
        </div>
      </aside>
    </div>
  );
}
