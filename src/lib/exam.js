// Blueprint đề thật (bài "Tổng quan" CloudExam): 53 câu, 120 phút, đậu 720/1000.
export const TOTAL = 53;
export const MINUTES = 120;
export const PASS = 720;

// [id, tên, tỉ trọng %, số câu] — 53 × tỉ trọng, làm tròn theo phần dư lớn nhất
export const DOMAINS = [
  ['agentic-systems', 'Domain 1: Agents and Workflows', 14.7, 8],
  ['application-development', 'Domain 2: Applications and Integration', 33.1, 17],
  ['claude-code', 'Domain 3: Claude Code', 3.1, 2],
  ['debugging', 'Domain 4: Eval, Testing, and Debugging', 2.6, 1],
  ['models-and-cost', 'Domain 5: Model Selection and Optimization', 16.8, 9],
  ['context-and-prompting', 'Domain 6: Prompt and Context Engineering', 11.0, 6],
  ['security-and-safety', 'Domain 7: Security and Safety', 8.1, 4],
  ['tools-and-mcp', 'Domain 8: Tools and MCPs', 10.6, 6],
];
export const DOMAIN_NAME = Object.fromEntries(DOMAINS.map(([id, name]) => [id, name]));

export const shuffle = (a) => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const buildExam = (bank) =>
  shuffle(DOMAINS.flatMap(([id, , , n]) => shuffle(bank.filter((q) => q.d === id)).slice(0, n)));

// Chọn đáp án k: câu 1 đáp án thì thay; nhiều đáp án thì bật/tắt, không vượt quá số đề yêu cầu.
export const pickAnswer = (q, cur, k) =>
  q.m === 1 ? [k] : cur.includes(k) ? cur.filter((x) => x !== k) : cur.length >= q.m ? cur : [...cur, k];

// Đúng khi chọn trùng khít tập đáp án (không có điểm từng phần).
export const isRight = (q, picked = []) =>
  picked.length === q.a.length && [...picked].sort().join() === [...q.a].sort().join();

// shortcut: quy đổi tuyến tính 100–1000, đề thật dùng thang chuẩn hoá riêng.
export const scaled = (right, total) => Math.round(100 + 900 * (right / total));

export const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
