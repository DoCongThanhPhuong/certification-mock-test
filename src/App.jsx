import { useEffect, useState } from 'react';
import Exam from './components/Exam.jsx';
import Study from './components/Study.jsx';
import Flashcards from './components/Flashcards.jsx';
import Mascot from './components/Mascot.jsx';
import { CERTS, normalizeBank } from './lib/exam.js';

const TABS = [
  ['exam', 'Thi thử'],
  ['study', 'Ôn thi'],
  ['vocab', 'Từ vựng'],
];
const tabsOf = (c) => TABS.filter(([id]) => id !== 'vocab' || c.vocab); // từ vựng chỉ có cho CCDF

export default function App() {
  // Dữ liệu nạp sau khi trang hiện ra để gói JS đầu tiên nhẹ hơn.
  const [data, setData] = useState(null);
  useEffect(() => {
    Promise.all([
      import('./data/questions.json'),
      import('./data/vocab.json'),
      import('./data/istqb.json'),
      import('./data/istqb-vi.json'),
    ]).then(([q, v, i, ivi]) => setData({ questions: normalizeBank(q.default), vocab: v.default, istqb: normalizeBank(i.default, ivi.default) }));
  }, []);
  // Chứng chỉ và tab lấy từ #hash để mở thẳng /#vocab hoặc /#istqb/study (CCDF là mặc định, không có tiền tố)
  const [certId, tab0] = (() => { const [a, b] = location.hash.slice(1).split('/'); return b ? [a, b] : ['ccdf', a]; })();
  const [state, setState] = useState(() => {
    const c = CERTS[certId] ? certId : 'ccdf';
    return { cert: c, tab: tabsOf(CERTS[c]).some(([id]) => id === tab0) ? tab0 : 'exam' };
  });
  const [mascot, setMascot] = useState({ mood: 'study', seq: 0 });
  const onMood = (mood) => setMascot((m) => ({ mood, seq: m.seq + 1 }));
  const cert = CERTS[state.cert], tab = state.tab;
  const go = (c, t) => { setState({ cert: c, tab: t }); onMood('study'); history.replaceState(null, '', c === 'ccdf' ? `#${t}` : `#${c}/${t}`); };
  const setTab = (id) => go(state.cert, id);
  useEffect(() => { document.title = `Ôn thi ${cert.short}`; }, [cert]);
  const base = import.meta.env.BASE_URL;
  return (
    <>
      <div className="bubu-bg" aria-hidden="true">
        <div className="bubu-bg-glow bubu-bg-glow-1" />
        <div className="bubu-bg-glow bubu-bg-glow-2" />
        <img className="bubu-bg-art bubu-bg-art-tl" src={`${base}mascot/study.webp`} alt="" decoding="async" loading="lazy" />
        <img className="bubu-bg-art bubu-bg-art-tr" src={`${base}mascot/correct.webp`} alt="" decoding="async" loading="lazy" />
        <img className="bubu-bg-art bubu-bg-art-bl" src={`${base}mascot/celebrate.webp`} alt="" decoding="async" loading="lazy" />
        <div className="bubu-bg-mist" />
      </div>
      <header className="top">
        <div className="top-in">
          <div className="brand">
            <span className="logo" aria-hidden="true">{cert.id === 'ccdf' ? 'CC' : 'IQ'}</span>
            <div><h1 className="brand-t">{cert.short} Prep</h1><span className="muted small sub">{cert.name}</span></div>
          </div>
          <div className="certs" role="group" aria-label="Chọn chứng chỉ">
            {Object.values(CERTS).map((c) => (
              <button key={c.id} className="btn" aria-pressed={state.cert === c.id} onClick={() => go(c.id, tabsOf(c).some(([id]) => id === tab) ? tab : 'exam')}>{c.short}</button>
            ))}
          </div>
          <nav className="tabs" aria-label="Chế độ học">
            {tabsOf(cert).map(([id, label]) => (
              <button key={id} className="tab" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>{label}</button>
            ))}
          </nav>
        </div>
      </header>
      <main className="shell">
        {/* Giữ mọi tab của mọi chứng chỉ mounted để không mất bài đang làm khi chuyển tab */}
        {!data && <p className="muted" role="status">Đang tải ngân hàng câu hỏi…</p>}
        {data && (
          <>
            <section hidden={cert.id !== 'ccdf' || tab !== 'exam'} aria-label="Thi thử"><Exam cert={CERTS.ccdf} bank={data.questions} onMood={onMood} /></section>
            <section hidden={cert.id !== 'ccdf' || tab !== 'study'} aria-label="Ôn thi"><Study cert={CERTS.ccdf} bank={data.questions} onMood={onMood} /></section>
            <section hidden={cert.id !== 'ccdf' || tab !== 'vocab'} aria-label="Từ vựng"><Flashcards vocab={data.vocab} active={cert.id === 'ccdf' && tab === 'vocab'} onMood={onMood} /></section>
            <section hidden={cert.id !== 'istqb' || tab !== 'exam'} aria-label="ISTQB Thi thử"><Exam cert={CERTS.istqb} bank={data.istqb} onMood={onMood} /></section>
            <section hidden={cert.id !== 'istqb' || tab !== 'study'} aria-label="ISTQB Ôn thi"><Study cert={CERTS.istqb} bank={data.istqb} onMood={onMood} /></section>
          </>
        )}
      </main>
      <Mascot mood={mascot.mood} seq={mascot.seq} />
    </>
  );
}
