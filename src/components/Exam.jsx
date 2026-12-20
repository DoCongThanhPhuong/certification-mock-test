import { useEffect, useRef, useState } from 'react';
import { HIST_KEY, addRun, buildExam, fmtTime, isRight, loadRuns, pickAnswer } from '../lib/exam.js';
import { useVi } from '../lib/useVi.js';
import QuestionCard from './QuestionCard.jsx';
import QuestionNav from './QuestionNav.jsx';

const secsLeft = (deadline) => Math.max(0, Math.ceil((deadline - Date.now()) / 1000));

// Đồng hồ tự giữ state: mỗi giây chỉ nó render lại, không kéo theo cả đề. Tính theo mốc thời gian thật vì tab nền bị trình duyệt làm chậm setInterval.
function Timer({ deadline, onExpire }) {
  const [left, setLeft] = useState(() => secsLeft(deadline));
  useEffect(() => {
    const tick = () => {
      const s = secsLeft(deadline);
      setLeft(s);
      if (s === 0) onExpire();
    };
    const id = setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, [deadline]);
  return <span className={`timer ${left < 600 ? 'low' : ''}`} role="timer" aria-label="Thời gian còn lại">{fmtTime(left)}</span>;
}

function History({ cert, runs, onReview }) {
  const list = Object.entries(runs).sort((a, b) => b[1].t - a[1].t);
  if (!list.length) return null;
  const best = Math.max(...list.map(([, r]) => r.score));
  return (
    <div className="panel">
      <h3>Lịch sử thi thử <span className="muted small">· {list.length} lượt · điểm cao nhất {best}/{cert.max}</span></h3>
      <ul className="runs">
        {list.slice(0, 5).map(([id, r]) => (
          <li key={id}>
            <span>{new Date(r.t).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</span>
            <b className={r.pass ? 'ok' : 'no'}>{r.score}/{cert.max} {r.pass ? '✓ Đạt' : '✗ Chưa đạt'}</b>
            <span className="muted small">{r.ok}/{r.n} câu · {fmtTime(r.secs)}</span>
            <button className="btn sm" disabled={!Object.keys(r.w || {}).length} onClick={() => onReview(r)}>Xem câu sai ({Object.keys(r.w || {}).length})</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function WrongReview({ cert, bank, run, vi, setVi, onBack }) {
  const qs = bank.filter((q) => run.w[q.id]);
  return (
    <div className="stack">
      <div className="row"><button className="btn" onClick={onBack}>← Quay lại</button><span className="muted small">Lượt {new Date(run.t).toLocaleString('vi-VN')}: {qs.length} câu sai</span></div>
      {qs.map((q, n) => <QuestionCard key={q.id} q={q} number={n + 1} domainName={cert.domainName[q.d]} picked={run.w[q.id]} locked vi={vi} onToggleVi={() => setVi((v) => !v)} showAnswer right={false} />)}
    </div>
  );
}

function Setup({ cert, bank, vi, setVi, onStart, runs, onReview }) {
  const { total, minutes, pass, max, domains } = cert;
  return (
    <div className="stack">
      <div className="panel">
        <h2>Thi thử như đề thật</h2>
        <p className="muted">Mỗi lần thi, đề được bốc ngẫu nhiên từ {bank.length} câu trong ngân hàng và chia theo tỉ trọng từng {cert.unit} như đề thật.</p>
        <dl className="facts">
          <div><dt>Số câu</dt><dd>{total}</dd></div>
          <div><dt>Thời gian</dt><dd>{minutes} phút</dd></div>
          <div><dt>Điểm đạt</dt><dd>{pass}/{max}</dd></div>
        </dl>
        <p className="small muted">Câu hỏi có thể có một hoặc nhiều đáp án và luôn ghi rõ cần chọn mấy. Nộp bài xong, bạn sẽ thấy điểm và tỉ lệ đúng của từng {cert.unit}.</p>
      </div>
      <div className="panel">
        <h3>Phân bổ câu hỏi theo {cert.unit}</h3>
        <ul className="bars">
          {domains.map(([id, name, w, n]) => (
            <li key={id}>
              <span>{name}</span>
              <span className="bar-track" aria-hidden="true"><span className="bar-fill" style={{ width: `${w * 2.5}%` }} /></span>
              <span className="num">{n} câu · {w}%</span>
            </li>
          ))}
        </ul>
      </div>
      <label className="check panel opt-panel"><input type="checkbox" checked={vi} onChange={(e) => setVi(e.target.checked)} /> Hiện bản dịch tiếng Việt khi làm bài <span className="muted small">Đề thật chỉ có tiếng Anh. Bản dịch nằm ngay dưới câu hỏi và từng đáp án, cả khi xem lại.</span></label>
      {cert.id === 'istqb' && (
        <p className="panel small muted">Nguồn: đề mẫu chính thức A–D của ISTQB (© ISTQB®, dùng phi thương mại), đề mẫu ASTQB #3–#4 (© ASTQB) và đề mẫu ISTQB syllabus v3.1 (bộ riêng). Mỗi câu ghi rõ nguồn ở thẻ câu hỏi. Giữ nguyên bản gốc tiếng Anh kèm bản dịch tiếng Việt sát nghĩa. Đã bỏ các câu cần hình vẽ hoặc bảng mà PDF không trích được. Chỉ dùng cho học tập cá nhân.</p>
      )}
      <History cert={cert} runs={runs} onReview={onReview} />
      <div className="cta"><button className="btn primary lg" onClick={onStart}>Bắt đầu làm bài</button></div>
    </div>
  );
}

function Result({ cert, qs, ans, left, onRestart, vi, setVi }) {
  const { pass: PASS, max, domains, domainName } = cert;
  const [onlyWrong, setOnlyWrong] = useState(false);
  const ok = qs.filter((q) => isRight(q, ans[q.id])).length;
  const score = cert.score(ok, qs.length), pass = score >= PASS;
  const shown = qs.map((q, n) => [q, n]).filter(([q]) => !onlyWrong || !isRight(q, ans[q.id]));
  return (
    <div className="stack">
      <div className="panel score">
        <p className={`big ${pass ? 'ok' : 'no'}`}>{score}<span className="muted">/{max}</span></p>
        <p className={`verdict ${pass ? 'ok' : 'no'}`}>{pass ? '✓ Đạt' : '✗ Chưa đạt'} <span className="muted">· cần {PASS} điểm để đạt</span></p>
        <p className="muted small">Đúng {ok}/{qs.length} câu ({Math.round((ok / qs.length) * 100)}%), còn dư {fmtTime(left)}.{cert.max === 1000 && ' Điểm này quy đổi tuyến tính nên chỉ để tham khảo; đề thật dùng thang điểm riêng.'}</p>
      </div>
      <div className="panel">
        <h3>Kết quả theo {cert.unit}</h3>
        <ul className="bars">
          {domains.map(([id, name]) => {
            const g = qs.filter((q) => q.d === id), c = g.filter((q) => isRight(q, ans[q.id])).length, pct = g.length ? Math.round((c / g.length) * 100) : 0;
            return (
              <li key={id}>
                <span>{name}</span>
                <span className="bar-track" aria-hidden="true"><span className={`bar-fill ${pct >= 70 ? '' : 'low'}`} style={{ width: `${pct}%` }} /></span>
                <span className="num">{c}/{g.length} · {pct}%</span>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="row">
        <button className="btn primary" onClick={onRestart}>Làm đề mới</button>
        <button className="btn" aria-pressed={onlyWrong} onClick={() => setOnlyWrong((v) => !v)}>{onlyWrong ? 'Hiện tất cả câu' : 'Chỉ hiện câu sai'}</button>
      </div>
      {shown.length === 0 && <p className="panel">Bạn không sai câu nào.</p>}
      {shown.map(([q, n]) => (
        <QuestionCard
          key={q.id}
          q={q}
          number={n + 1}
          domainName={domainName[q.d]}
          picked={ans[q.id] || []}
          locked
          vi={vi}
          onToggleVi={() => setVi((v) => !v)}
          showAnswer
          right={isRight(q, ans[q.id])}
        />
      ))}
    </div>
  );
}

export default function Exam({ cert, bank, onMood }) {
  const { minutes, domainName } = cert;
  const [phase, setPhase] = useState('setup'); // setup | run | result
  const [vi, setVi] = useVi(`prep.${cert.id}.exam.vi`);
  const [qs, setQs] = useState([]);
  const [i, setI] = useState(0);
  const [ans, setAns] = useState({});
  const [flag, setFlag] = useState(() => new Set());
  const [left, setLeft] = useState(minutes * 60);
  const deadline = useRef(0);
  const [runs, setRuns] = useState(() => loadRuns(cert.id));
  const [review, setReview] = useState(null);

  useEffect(() => {
    if (phase !== 'run') return;
    const warn = (e) => e.preventDefault(); // tải lại trang giữa chừng sẽ mất cả bài
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [phase]);
  const finish = () => { setLeft(secsLeft(deadline.current)); setPhase('result'); };

  useEffect(() => {
    if (phase !== 'result' || !qs.length) return;
    const ok = qs.filter((q) => isRight(q, ans[q.id])).length;
    const score = cert.score(ok, qs.length);
    onMood?.(score >= cert.pass ? 'celebrate' : 'wrong');
    const w = Object.fromEntries(qs.filter((q) => !isRight(q, ans[q.id])).map((q) => [q.id, ans[q.id] || []]));
    const next = addRun(loadRuns(cert.id), { t: Date.now(), score, ok, n: qs.length, pass: score >= cert.pass, secs: minutes * 60 - left, w });
    setRuns(next);
    try { localStorage.setItem(HIST_KEY(cert.id), JSON.stringify(next)); } catch { /* chế độ riêng tư: bỏ qua */ }
  }, [phase]);

  const start = () => { deadline.current = Date.now() + minutes * 60000; setQs(buildExam(bank, cert.domains)); setI(0); setAns({}); setFlag(new Set()); setLeft(minutes * 60); setPhase('run'); onMood?.('study'); };
  if (phase === 'setup' && review) return <WrongReview cert={cert} bank={bank} run={review} vi={vi} setVi={setVi} onBack={() => setReview(null)} />;
  if (phase === 'setup') return <Setup cert={cert} bank={bank} vi={vi} setVi={setVi} onStart={start} runs={runs} onReview={setReview} />;
  if (phase === 'result') return <Result cert={cert} qs={qs} ans={ans} left={left} vi={vi} setVi={setVi} onRestart={() => { setPhase('setup'); onMood?.('study'); }} />;

  const q = qs[i], picked = ans[q.id] || [];
  const answered = qs.filter((x) => ans[x.id]?.length).length;
  const toggle = (k) => setAns((a) => ({ ...a, [q.id]: pickAnswer(q, a[q.id] || [], k) }));
  const submit = () => {
    const un = qs.length - answered;
    if (window.confirm(un ? `Còn ${un} câu chưa trả lời. Vẫn nộp bài?` : 'Nộp bài và xem kết quả?')) finish();
  };
  const flagged = new Set(qs.flatMap((x, n) => (flag.has(x.id) ? [n] : [])));
  return (
    <div className="split">
      <div className="stack">
        <div className="statusbar">
          <span><b>Câu {i + 1}</b>/{qs.length}</span>
          <progress max={qs.length} value={answered} aria-label={`Đã trả lời ${answered} trên ${qs.length} câu`} />
          <Timer deadline={deadline.current} onExpire={finish} />
        </div>
        <QuestionCard
          q={q}
          domainName={domainName[q.d]}
          picked={picked}
          vi={vi}
          onToggleVi={() => setVi((v) => !v)}
          onToggleOption={toggle}
        />
        <div className="row">
          <button className="btn ghost" aria-pressed={flag.has(q.id)} onClick={() => setFlag((f) => { const n = new Set(f); n.has(q.id) ? n.delete(q.id) : n.add(q.id); return n; })}>{flag.has(q.id) ? '⚑ Bỏ đánh dấu' : '⚐ Đánh dấu xem lại'}</button>
        </div>
        <div className="row navbar">
          <button className="btn" disabled={!i} onClick={() => setI(i - 1)}>← Câu trước</button>
          <button className={`btn${i < qs.length - 1 ? ' primary' : ''}`} disabled={i >= qs.length - 1} onClick={() => setI(i + 1)}>Câu sau →</button>
          <button className={`btn${i >= qs.length - 1 ? ' primary' : ' accent'}`} onClick={submit}>Nộp bài</button>
        </div>
      </div>
      <aside className="side">
        <div className="panel">
          <h3>Danh sách câu</h3>
          <QuestionNav items={qs.map((x) => (ans[x.id]?.length ? 'done' : ''))} cur={i} onGo={setI} flags={flagged} legend="Ô xanh: đã trả lời. Gạch vàng: đã đánh dấu." />
        </div>
      </aside>
    </div>
  );
}
