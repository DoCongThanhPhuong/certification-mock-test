import { useEffect, useState } from 'react';

const KEY = 'prep.mascot.hidden.v1';

const MOODS = {
  study: {
    label: 'Bubu và Dudu đang học bài',
    file: 'study.webp',
  },
  correct: {
    label: 'Bubu và Dudu vui mừng',
    file: 'correct.webp',
  },
  wrong: {
    label: 'Bubu và Dudu ôm an ủi',
    file: 'wrong.webp',
  },
  celebrate: {
    label: 'Bubu và Dudu nhảy múa ăn mừng',
    file: 'celebrate.webp',
  },
};

function readHidden() {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}

export default function Mascot({ mood = 'study' }) {
  const [hidden, setHidden] = useState(readHidden);

  useEffect(() => {
    try { localStorage.setItem(KEY, hidden ? '1' : '0'); } catch { /* chế độ riêng tư: bỏ qua */ }
  }, [hidden]);

  const current = MOODS[mood] || MOODS.study;

  const src = `${import.meta.env.BASE_URL}mascot/${current.file}`;

  if (hidden) {
    return (
      <div className="mascot-dock" data-mood={mood}>
        <button
          type="button"
          className="mascot-pill"
          onClick={() => setHidden(false)}
          aria-label="Hiện Bubu & Dudu"
        >
          <img src={src} alt="" width="36" height="36" aria-hidden="true" />
          <span>Bubu &amp; Dudu</span>
        </button>
      </div>
    );
  }

  return (
    <aside className={`mascot-dock mascot-${mood}`} data-mood={mood} aria-label="Bubu & Dudu cổ vũ học tập">
      <button
        type="button"
        className="mascot-avatar"
        onClick={() => setHidden(true)}
        aria-label="Thu gọn Bubu & Dudu"
        title="Bấm để thu gọn"
      >
        <img src={src} alt={current.label} width="144" height="144" />
      </button>
    </aside>
  );
}
