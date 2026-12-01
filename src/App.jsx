import { useEffect, useState } from 'react';
import Exam from './components/Exam.jsx';
import Study from './components/Study.jsx';
import Flashcards from './components/Flashcards.jsx';

const TABS = [
  ['exam', 'Thi thử'],
  ['study', 'Ôn thi'],
  ['vocab', 'Từ vựng'],
];

export default function App() {
  // Dữ liệu nạp sau khi trang hiện ra để gói JS đầu tiên nhẹ hơn.
  const [data, setData] = useState(null);
  useEffect(() => {
    Promise.all([import('./data/questions.json'), import('./data/vocab.json')]).then(([q, v]) => setData({ questions: q.default, vocab: v.default }));
  }, []);
  // Tab lấy từ #hash để có thể mở thẳng /#vocab
  const [tab, setTabState] = useState(() => (TABS.some(([id]) => id === location.hash.slice(1)) ? location.hash.slice(1) : 'exam'));
  const setTab = (id) => { setTabState(id); history.replaceState(null, '', `#${id}`); };
  return (
    <>
      <header className="top">
        <div className="top-in">
          <div className="brand">
            <span className="logo" aria-hidden="true">CC</span>
            <div><b>CCDF Prep</b><span className="muted small sub"> Claude Certified Developer – Foundations</span></div>
          </div>
          <nav className="tabs" aria-label="Chế độ học">
            {TABS.map(([id, label]) => (
              <button key={id} className="tab" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>{label}</button>
            ))}
          </nav>
        </div>
      </header>
      <main className="shell">
        {/* Giữ cả ba tab mounted để không mất bài đang làm khi chuyển tab */}
        {!data && <p className="muted" role="status">Đang tải ngân hàng câu hỏi…</p>}
        {data && (
          <>
            <section hidden={tab !== 'exam'} aria-label="Thi thử"><Exam bank={data.questions} /></section>
            <section hidden={tab !== 'study'} aria-label="Ôn thi"><Study bank={data.questions} /></section>
            <section hidden={tab !== 'vocab'} aria-label="Từ vựng"><Flashcards vocab={data.vocab} active={tab === 'vocab'} /></section>
          </>
        )}
      </main>
    </>
  );
}
