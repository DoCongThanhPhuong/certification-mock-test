import { useEffect, useState } from 'react';

const KEY = 'prep.mascot.hidden.v1';

const MOODS = {
  study: {
    label: 'Bubu và Dudu đang học bài',
    file: 'study.webp',
    lines: [
      'Cố lên nhé! Bubu & Dudu học cùng bạn nè!',
      'Đọc kỹ đề từng chút một nha, tụi mình tin bạn!',
      'Mỗi câu hôm nay là một bước gần hơn tới chứng chỉ!',
      'Uống ngụm nước rồi chiến tiếp với Bubu & Dudu nhé!',
    ],
  },
  correct: {
    label: 'Bubu và Dudu vui mừng',
    file: 'correct.webp',
    lines: [
      'Chuẩn luôn! Giỏi quá đi à!',
      'Đúng rồi nè! Bubu & Dudu vỗ tay rào rào!',
      'Quá đỉnh! Giữ vững phong độ này nhé!',
    ],
  },
  wrong: {
    label: 'Bubu và Dudu ôm an ủi',
    file: 'wrong.webp',
    lines: [
      'Không sao đâu, ôm một cái rồi đọc giải thích nha!',
      'Sai lúc ôn để thi thật không sai nữa nè!',
      'Bubu & Dudu thương, xem kỹ đáp án đúng rồi đi tiếp nhé!',
    ],
  },
  celebrate: {
    label: 'Bubu và Dudu nhảy múa ăn mừng',
    file: 'celebrate.webp',
    lines: [
      'Tuyệt vời! Bubu & Dudu mở tiệc ăn mừng thôi!',
      'Xuất sắc quá! Nỗ lực của bạn đã có kết quả rồi!',
      'Đỉnh cao luôn! Chúc mừng bạn nha!',
    ],
  },
};

function readHidden() {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}

export default function Mascot({ mood = 'study', seq = 0 }) {
  const [hidden, setHidden] = useState(readHidden);
  const [lineIdx, setLineIdx] = useState(0);

  useEffect(() => {
    try { localStorage.setItem(KEY, hidden ? '1' : '0'); } catch { /* chế độ riêng tư: bỏ qua */ }
  }, [hidden]);

  const current = MOODS[mood] || MOODS.study;
  useEffect(() => {
    setLineIdx(seq % current.lines.length);
  }, [mood, seq, current.lines.length]);

  const src = `${import.meta.env.BASE_URL}mascot/${current.file}`;
  const text = current.lines[lineIdx % current.lines.length];
  const nextLine = () => setLineIdx((n) => (n + 1) % current.lines.length);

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
      <div className="mascot-bubble" role="status" aria-live="polite">
        <p>{text}</p>
        <button
          type="button"
          className="mascot-close"
          onClick={() => setHidden(true)}
          aria-label="Thu gọn Bubu & Dudu"
          title="Thu gọn Bubu & Dudu"
        >
          ×
        </button>
      </div>
      <button
        type="button"
        className="mascot-avatar"
        onClick={nextLine}
        aria-label="Đổi lời cổ vũ của Bubu & Dudu"
        title="Bấm để đổi lời cổ vũ"
      >
        <img src={src} alt={current.label} width="144" height="144" />
      </button>
    </aside>
  );
}
