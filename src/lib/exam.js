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

// ISTQB CTFL v4.0: 40 câu, 60 phút, đậu khi đúng từ 65% (26/40); số câu mỗi chương theo đề mẫu chính thức.
const ISTQB_DOMAINS = [
  ['fundamentals', 'Chương 1: Nguyên lý cơ bản của kiểm thử (Fundamentals of Testing)', 20, 8],
  ['lifecycle', 'Chương 2: Kiểm thử trong suốt SDLC (Testing Throughout the SDLC)', 15, 6],
  ['static', 'Chương 3: Kiểm thử tĩnh (Static Testing)', 10, 4],
  ['techniques', 'Chương 4: Phân tích và thiết kế kiểm thử (Test Analysis and Design)', 27.5, 11],
  ['management', 'Chương 5: Quản lý hoạt động kiểm thử (Managing the Test Activities)', 22.5, 9],
  ['tools', 'Chương 6: Công cụ kiểm thử (Test Tools)', 5, 2],
];

// score: điểm hiển thị trên thang max. CCDF quy đổi tuyến tính 100–1000; ISTQB chấm theo % số câu đúng.
export const CERTS = {
  ccdf: { id: 'ccdf', short: 'CCDF', name: 'Claude Certified Developer – Foundations', domains: DOMAINS, total: TOTAL, minutes: MINUTES, pass: PASS, max: 1000, score: (r, t) => Math.round(100 + 900 * (r / t)), unit: 'domain', vocab: true },
  istqb: { id: 'istqb', short: 'ISTQB CTFL', name: 'ISTQB Certified Tester Foundation Level v4.0', domains: ISTQB_DOMAINS, total: 40, minutes: 60, pass: 65, max: 100, score: (r, t) => Math.round((100 * r) / t), unit: 'chương', vocab: false },
};
for (const c of Object.values(CERTS)) c.domainName = Object.fromEntries(c.domains.map(([id, name]) => [id, name]));

// Gộp bản dịch tiếng Việt (tách file riêng để chạy lại build-istqb.py không làm mất bản dịch) vào bộ câu hỏi gốc.
export const mergeTranslations = (bank, viMap) =>
  bank.map((q) => {
    const t = viMap?.[q.id];
    if (!t) return q;
    return {
      ...q,
      ...(t.s ? { s: t.s } : {}),
      ...(t.o && Object.keys(t.o).length ? { o: { ...q.o, ...t.o } } : {}),
      ...(t.wc && Object.keys(t.wc).length ? { wc: { ...q.wc, ...t.wc } } : {}),
      ...(t.ww && Object.keys(t.ww).length ? { ww: { ...q.ww, ...t.ww } } : {}),
      ...(t.mn ? { mn: t.mn } : {}),
    };
  });

export const shuffle = (a) => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const buildExam = (bank, domains = DOMAINS) =>
  shuffle(domains.flatMap(([id, , , n]) => shuffle(bank.filter((q) => q.d === id)).slice(0, n)));

// Chọn đáp án k: câu 1 đáp án thì thay; nhiều đáp án thì bật/tắt, không vượt quá số đề yêu cầu.
export const pickAnswer = (q, cur, k) =>
  q.m === 1 ? [k] : cur.includes(k) ? cur.filter((x) => x !== k) : cur.length >= q.m ? cur : [...cur, k];

// Đúng khi chọn trùng khít tập đáp án (không có điểm từng phần).
export const isRight = (q, picked = []) =>
  picked.length === q.a.length && [...picked].sort().join() === [...q.a].sort().join();

// shortcut: quy đổi tuyến tính 100–1000, đề thật dùng thang chuẩn hoá riêng.
export const scaled = (right, total) => Math.round(100 + 900 * (right / total));

export const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
