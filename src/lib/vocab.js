import { shuffle } from './exam.js';

export const CATS = { trap: 'Bẫy đề thi', arch: 'Kỹ thuật / kiến trúc', academic: 'Từ học thuật', prompt: 'Prompt / model' };

// Nghĩa ngắn để làm đáp án: bỏ phần chú thích trong ngoặc ở cuối (nghĩa đầy đủ vẫn hiện sau khi trả lời).
export const shortMeaning = (vi) => vi.replace(/\s*\([^)]*\)\s*$/, '').trim() || vi;

// 1 đáp án đúng + 3 đáp án nhiễu: ưu tiên cùng nhóm và cùng dạng (có/không có dấu " / ") để không đoán được nhờ hình thức,
// khác nghĩa ngắn, đủ 4 lựa chọn đã xáo trộn.
export function makeChoices(v, vocab) {
  const right = shortMeaning(v.vi);
  const seen = new Set([right]);
  const pool = shuffle(vocab.filter((x) => x.id !== v.id));
  const slash = (t) => t.includes(' / ');
  const alike = pool.filter((x) => slash(shortMeaning(x.vi)) === slash(right));
  const sameCat = (l) => l.filter((x) => x.category === v.category);
  const wrong = [];
  for (const x of [...sameCat(alike), ...alike, ...sameCat(pool), ...pool]) {
    const t = shortMeaning(x.vi);
    if (!seen.has(t)) { seen.add(t); wrong.push(t); }
    if (wrong.length === 3) break;
  }
  return { right, options: shuffle([right, ...wrong]) };
}
