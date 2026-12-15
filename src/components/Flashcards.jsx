import { useEffect, useMemo, useRef, useState } from 'react';
import { shuffle } from '../lib/exam.js';
import { CATS, makeChoices } from '../lib/vocab.js';

const KEY = 'ccdf.vocab.known.v1';
const load = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
};

// Tô sáng từ khoá trong câu; regex từ dữ liệu chỉ dùng nhóm không bắt nên split cho [text, match, text, ...].
function Highlight({ text, match }) {
  return text.split(new RegExp(`(${match})`, 'gi')).map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p));
}

export default function Flashcards({ vocab, active = true, onMood }) {
  const [known, setKnown] = useState(load);
  const [f, setF] = useState({ cat: '', onlyNew: false, hideKnown: true, rand: true });
  const [seed, setSeed] = useState(0);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null); // null = chưa trả lời; chuỗi = nghĩa đã chọn ('' = bỏ qua)
  const [results, setResults] = useState({}); // id -> đúng/sai trong lượt này
  const [only, setOnly] = useState(null); // danh sách id khi làm lại câu sai; null = theo bộ lọc
  const knownRef = useRef(known);
  knownRef.current = known;

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(known)); } catch { /* chế độ riêng tư: bỏ qua */ }
  }, [known]);

  // Hàng đợi cố định trong một lượt: từ vừa nhớ không biến mất giữa chừng. Đọc known qua ref nên chỉ dựng lại khi đổi bộ lọc/lượt.
  const queue = useMemo(() => {
    if (only) return shuffle(vocab.filter((v) => only.includes(v.id)));
    const l = vocab.filter((v) => (!f.cat || v.category === f.cat) && (!f.onlyNew || v.isNew) && (!f.hideKnown || !knownRef.current[v.id]));
    return f.rand ? shuffle(l) : l;
  }, [vocab, f, seed, only]);
  const v = queue[i];
  const quiz = useMemo(() => (v ? makeChoices(v, vocab) : null), [v, vocab]);
  const nKnown = vocab.filter((x) => known[x.id]).length;
  const nOk = Object.values(results).filter(Boolean).length;

  const wrong = Object.keys(results).filter((id) => !results[id]);
  const reset = (patch) => { setF((x) => ({ ...x, ...patch })); setOnly(null); setI(0); setPicked(null); setResults({}); onMood?.('study'); };
  const retryWrong = () => { setOnly(wrong); setI(0); setPicked(null); setResults({}); onMood?.('study'); };
  const answer = (choice) => {
    if (picked !== null || !v) return;
    const ok = choice === quiz.right;
    setPicked(choice);
    setResults((r) => ({ ...r, [v.id]: ok }));
    setKnown((k) => { const n = { ...k }; if (ok) n[v.id] = true; else delete n[v.id]; return n; });
    onMood?.(ok ? 'correct' : 'wrong');
  };
  const next = () => {
    const nextIdx = i + 1;
    setI(nextIdx);
    setPicked(null);
    if (nextIdx >= queue.length && queue.length > 0) onMood?.('celebrate');
  };

const keyRef = useRef();
keyRef.current = (e) => {
    if (!active || !v || ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (picked === null && /^[1-4]$/.test(e.key)) answer(quiz.options[+e.key - 1]);
      else if (picked !== null && (e.key === 'Enter' || e.key === 'ArrowRight')) next();
  };
  useEffect(() => {
    const h = (e) => keyRef.current(e);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  const done = i >= queue.length;
  return (
    <div className="split">
      <div className="stack">
        <div className="statusbar">
          <span><b>Từ {Math.min(i + 1, queue.length)}</b>/{queue.length}</span>
          <progress max={queue.length || 1} value={Math.min(i, queue.length)} aria-label="Tiến độ lượt học" />
          <span className="num">Đúng {nOk}/{Object.keys(results).length}</span>
        </div>

        {!queue.length && <div className="panel"><p>{f.hideKnown && nKnown ? 'Bạn đã nhớ hết các từ trong bộ lọc này. Bỏ chọn "Ẩn từ đã nhớ" nếu muốn ôn lại.' : 'Không có từ nào trong bộ lọc.'}</p></div>}

        {done && queue.length > 0 && (
          <div className="panel score">
            <h2>Hoàn thành lượt học</h2>
            <p className="big ok">{nOk}<span className="muted">/{queue.length}</span></p>
            <p className="muted">Từ trả lời đúng được đánh dấu là đã nhớ và sẽ ẩn ở lượt sau. Từ trả lời sai vẫn ở lại để bạn ôn tiếp.</p>
            <div className="row">
              {wrong.length > 0 && <button className="btn primary" onClick={retryWrong}>Làm lại {wrong.length} từ sai</button>}
              <button className={`btn${wrong.length ? '' : ' primary'}`} onClick={() => reset({})}>Học lượt mới</button>
            </div>
          </div>
        )}

        {v && !done && (
          <div className={`flip${picked !== null ? ' flipped' : ''}`}>
            <article className="panel face front" aria-hidden={picked !== null} inert={picked !== null ? '' : undefined}>
              <p className="meta"><span className="tag">{CATS[v.category]}{v.isNew ? ' · mới' : ''}</span><span className="muted small">Xuất hiện trong {v.frequency} câu của đề</span></p>
              <p className="word">{v.term}</p>
              <p className="muted"><span className="ipa">{v.ipa}</span> · {v.pos}</p>
              <p className="hint">Từ này nghĩa là gì?</p>
              <div className="opts" role="group" aria-label="Các nghĩa">
                {quiz.options.map((o, n) => (
                  <button key={o} className="opt choice" onClick={() => answer(o)}>
                    <span className="badge" aria-hidden="true">{n + 1}</span>
                    <span className="opt-body">{o}</span>
                  </button>
                ))}
              </div>
              <div className="row"><button className="btn" onClick={() => answer('')}>Chưa biết, cho xem đáp án</button></div>
            </article>

            <article className="panel face back" aria-hidden={picked === null} inert={picked === null ? '' : undefined} aria-live="polite">
              {picked !== null && (
                <div className="back-in">
                  <p className={`verdict ${picked === quiz.right ? 'ok' : 'no'}`}>{picked === quiz.right ? '✓ Đúng, đã đánh dấu là nhớ' : '✗ Chưa đúng, từ này sẽ quay lại để ôn'}</p>
                  {picked && picked !== quiz.right && <p className="small muted">Bạn chọn: {picked}</p>}
                  <p className="meaning"><b>{v.term}</b><span>{v.vi}</span></p>
                  <p className="callout">{v.nuance}</p>
                  {v.ex_en && <p><b>Ví dụ:</b> <Highlight text={v.ex_en} match={v.match} /><br /><span className="muted">{v.ex_vi}</span></p>}
                  {v.tip && <p className="callout tip"><b>Mẹo nhớ:</b> {v.tip}</p>}
                  {v.examples.length > 0 && (
                    <details>
                      <summary>Câu gốc trong đề ({v.frequency} câu)</summary>
                      {v.examples.map((e) => <p key={e.qid} className="small"><Highlight text={e.sentence} match={v.match} /> <span className="muted">({e.qid})</span></p>)}
                    </details>
                  )}
                  <div className="row"><button className="btn primary" onClick={next}>{i + 1 >= queue.length ? 'Xem kết quả' : 'Từ tiếp theo →'}</button></div>
                </div>
              )}
            </article>
          </div>
        )}
      </div>

      <aside className="side fill">
        <div className="panel">
          <h3>Bộ từ vựng</h3>
          <p className="num">Đã nhớ {nKnown}/{vocab.length}</p>
          <progress max={vocab.length} value={nKnown} aria-label="Tổng tiến độ nhớ từ" />
          <div className="form">
            <label>Nhóm
              <select value={f.cat} onChange={(e) => reset({ cat: e.target.value })}>
                <option value="">Tất cả ({vocab.length})</option>
                {Object.entries(CATS).map(([k, n]) => <option key={k} value={k}>{n} ({vocab.filter((x) => x.category === k).length})</option>)}
              </select>
            </label>
            <label className="check"><input type="checkbox" checked={f.onlyNew} onChange={(e) => reset({ onlyNew: e.target.checked })} /> Chỉ từ mới thêm ({vocab.filter((x) => x.isNew).length})</label>
            <label className="check"><input type="checkbox" checked={f.hideKnown} onChange={(e) => reset({ hideKnown: e.target.checked })} /> Ẩn từ đã nhớ</label>
            <label className="check"><input type="checkbox" checked={f.rand} onChange={(e) => { reset({ rand: e.target.checked }); setSeed((s) => s + 1); }} /> Xáo trộn thứ tự</label>
          </div>
          <button className="btn" disabled={!wrong.length} onClick={retryWrong}>Làm lại từ sai ({wrong.length})</button>
          <button className="btn" onClick={() => { if (window.confirm('Xoá hết tiến độ nhớ từ? Không hoàn tác được.')) { setKnown({}); reset({}); setSeed((s) => s + 1); } }}>Đặt lại tiến độ</button>
          <p className="muted small keys"><kbd>1</kbd>–<kbd>4</kbd> chọn nghĩa · <kbd>Enter</kbd> hoặc <kbd>→</kbd> từ tiếp theo</p>
        </div>
      </aside>
    </div>
  );
}
