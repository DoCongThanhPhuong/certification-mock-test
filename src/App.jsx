import { useEffect, useMemo, useRef, useState } from 'react';
import Exam from './components/Exam.jsx';
import Study from './components/Study.jsx';
import Flashcards from './components/Flashcards.jsx';
import Mascot from './components/Mascot.jsx';
import SyncBadge from './components/SyncBadge.jsx';
import { useSync } from './lib/useSync.js';
import { CERTS, GROUPS, ISTQB_VIEWS, normalizeBank } from './lib/exam.js';

const TABS = [
  ['exam', 'Thi thử'],
  ['study', 'Ôn thi'],
  ['vocab', 'Từ vựng'],
];
const tabsOf = (c) => TABS.filter(([id]) => id !== 'vocab' || c.vocab); // từ vựng chỉ có cho CCDF

// Mỗi bộ dữ liệu chỉ được nạp khi người dùng mở tới chứng chỉ/tab cần nó, để lần mở trang đầu nhẹ hơn.
const LOADERS = {
  questions: () => import('./data/questions.json').then((m) => normalizeBank(m.default)),
  vocab: () => import('./data/vocab.json').then((m) => m.default),
  istqb: () => Promise.all([import('./data/istqb.json'), import('./data/istqb-vi.json'), import('./data/extra.json'), import('./data/extra-vi.json'), import('./data/mocktest.json'), import('./data/mocktest-vi.json'), import('./data/gdrive.json'), import('./data/gdrive-vi.json')]).then(([q, vi, x, xvi, m, mvi, g, gvi]) => [...normalizeBank(q.default, vi.default), ...normalizeBank(x.default, xvi.default), ...normalizeBank(m.default, mvi.default), ...normalizeBank(g.default, gvi.default)]),
};
const needOf = (cert, tab) => (cert.soon ? null : cert.id === 'istqb' ? 'istqb' : tab === 'vocab' ? 'vocab' : 'questions');

// Chứng chỉ và tab lấy từ #hash để mở thẳng /#vocab hoặc /#istqb/study (CCDF là mặc định, không có tiền tố)
const fromHash = () => {
  const [a, b] = location.hash.slice(1).split('/');
  const [id, t] = b ? [a, b] : ['ccdf', a];
  const c = CERTS[id] ? id : 'ccdf';
  return { cert: c, tab: tabsOf(CERTS[c]).some(([x]) => x === t) ? t : 'exam' };
};

export default function App() {
  const [data, setData] = useState({});
  const [failed, setFailed] = useState(0); // đếm số lần thử lại để chạy lại effect nạp
  const [loadError, setLoadError] = useState(false);
  const [state, setState] = useState(fromHash);
  useEffect(() => {
    const onHash = () => setState(fromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const need = needOf(CERTS[state.cert], state.tab);
  useEffect(() => {
    if (!need || data[need]) return;
    let live = true;
    setLoadError(false);
    LOADERS[need]().then((d) => live && setData((x) => ({ ...x, [need]: d }))).catch(() => live && setLoadError(true));
    return () => { live = false; };
  }, [need, failed]);
  const topRef = useRef(null);
  useEffect(() => {
    const el = topRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--top-h', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [view, setView] = useState(() => { try { const v = localStorage.getItem('prep.istqb.view'); return ISTQB_VIEWS.some(([id]) => id === v) ? v : ISTQB_VIEWS[0][0]; } catch { return ISTQB_VIEWS[0][0]; } });
  const pickView = (v) => { setView(v); try { localStorage.setItem('prep.istqb.view', v); } catch { /* chế độ riêng tư: bỏ qua */ } };
  const istqbBank = useMemo(() => data.istqb?.filter(ISTQB_VIEWS.find(([id]) => id === view)[2]), [data.istqb, view]);
  const [mood, onMood] = useState('study');
  const [epoch, setEpoch] = useState(0); // đổi sau khi kéo dữ liệu từ máy khác để các tab nạp lại localStorage
  const sync = useSync(() => setEpoch((e) => e + 1));
  const cert = CERTS[state.cert], tab = state.tab;
  const go = (c, t) => { setState({ cert: c, tab: t }); onMood('study'); history.replaceState(null, '', c === 'ccdf' ? `#${t}` : `#${c}/${t}`); };
  const setTab = (id) => go(state.cert, id);
  return (
    <>
      <div className="bubu-bg" aria-hidden="true">
        <div className="bubu-bg-glow bubu-bg-glow-1" />
        <div className="bubu-bg-glow bubu-bg-glow-2" />
        <div className="bubu-bg-mist" />
      </div>
      <header className="top" ref={topRef}>
        <div className="top-in">
          <div className="brand">
            <span className="logo" aria-hidden="true">{cert.logo}</span>
            <div><h1 className="brand-t">{cert.short} Prep</h1><span className="muted small sub">{cert.name}</span></div>
          </div>
          <div className="top-r">
            <SyncBadge sync={sync} />
          <div className="certs" role="group" aria-label="Chọn nhóm chứng chỉ">
            {GROUPS.map(([g, label]) => (
              <button key={g} className="btn" aria-pressed={cert.group === g} onClick={() => cert.group !== g && go(Object.values(CERTS).find((c) => c.group === g).id, 'exam')}>{label}</button>
            ))}
          </div>
          </div>
          <div className="subs" role="group" aria-label="Chọn chứng chỉ">
            <span className="subs-l" aria-hidden="true">{GROUPS.find(([g]) => g === cert.group)[1]} ›</span>
            {Object.values(CERTS).filter((c) => c.group === cert.group).map((c) => (
              <button key={c.id} className="btn" aria-pressed={state.cert === c.id} onClick={() => go(c.id, tabsOf(c).some(([id]) => id === tab) ? tab : 'exam')}>{c.sub}</button>
            ))}
          </div>
          {!cert.soon && <nav className="tabs" aria-label="Chế độ học">
            {tabsOf(cert).map(([id, label]) => (
              <button key={id} className="tab" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>{label}</button>
            ))}
          </nav>}
        </div>
      </header>
      <main className="shell" key={epoch}>
        {/* Giữ mọi tab của mọi chứng chỉ mounted để không mất bài đang làm khi chuyển tab */}
        {cert.soon && <div className="panel"><h2>{cert.short}</h2><p className="muted">{cert.name}: ngân hàng câu hỏi đang được chuẩn bị, sắp có.</p></div>}
        {need && !data[need] && !loadError && <p className="muted" role="status">Đang tải ngân hàng câu hỏi…</p>}
        {need && !data[need] && loadError && (
          <div className="panel" role="alert">
            <p>Không tải được dữ liệu. Kiểm tra mạng rồi thử lại.</p>
            <button className="btn primary" onClick={() => setFailed((n) => n + 1)}>Thử lại</button>
          </div>
        )}
        {data.questions && (
          <>
            <section hidden={cert.id !== 'ccdf' || tab !== 'exam'} aria-label="Thi thử"><Exam cert={CERTS.ccdf} bank={data.questions} onMood={onMood} /></section>
            <section hidden={cert.id !== 'ccdf' || tab !== 'study'} aria-label="Ôn thi"><Study cert={CERTS.ccdf} bank={data.questions} onMood={onMood} /></section>
          </>
        )}
        {data.vocab && <section hidden={cert.id !== 'ccdf' || tab !== 'vocab'} aria-label="Từ vựng"><Flashcards vocab={data.vocab} active={cert.id === 'ccdf' && tab === 'vocab'} onMood={onMood} /></section>}
        {data.istqb && cert.id === 'istqb' && tab !== 'vocab' && (
          <label className="check panel opt-panel">Nguồn đề{' '}
            <select value={view} onChange={(e) => pickView(e.target.value)} aria-label="Nguồn đề ISTQB">
              {ISTQB_VIEWS.map(([id, label, f]) => <option key={id} value={id}>{label} ({data.istqb.filter(f).length} câu)</option>)}
            </select>
            {view === 'v31' && <span className="muted small"> Đề của syllabus v3.1, nội dung có thể khác v4.0; không dùng làm đề thi thử v4.0.</span>}
            {view === 'gdrive' && <span className="muted small"> Câu sưu tầm từ ảnh chụp màn hình, không có đáp án gốc: đáp án do AI xác định, chưa kiểm chứng.</span>}
          </label>
        )}
        {istqbBank && (
          <>
            <section hidden={cert.id !== 'istqb' || tab !== 'exam'} aria-label="ISTQB Thi thử"><Exam key={view} cert={CERTS.istqb} bank={istqbBank} onMood={onMood} /></section>
            <section hidden={cert.id !== 'istqb' || tab !== 'study'} aria-label="ISTQB Ôn thi"><Study key={view} cert={CERTS.istqb} bank={istqbBank} onMood={onMood} /></section>
          </>
        )}
      </main>
      <Mascot mood={mood} />
    </>
  );
}
