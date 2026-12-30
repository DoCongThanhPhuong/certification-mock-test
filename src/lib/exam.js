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

// Nguồn câu hỏi ISTQB. Câu không có field sk là đề mẫu chính thức A–D (v4.0). Câu syllabus v3.1 (sk 'v31') luôn là bộ riêng, không nằm trong bộ v4.0.
export const SOURCES = {
  official: { name: 'ISTQB chính thức', note: 'Sample Exam A–D, syllabus v4.0 (istqb.org)' },
  astqb: { name: 'ASTQB', note: 'Sample Exam #3–#4, syllabus v4.0.1 (astqb.org)' },
  mocktest: { name: 'Mocktest PDF', note: 'Đề luyện CTFL v4.0 trích từ mocktest1.pdf & mocktest2.pdf (đã rà soát đáp án theo syllabus v4.0)' },
  v31: { name: 'ISTQB Syllabus v3.1', note: 'Sample Exam A–C, syllabus v3.1 (istqb.org), không phải v4.0' },
  gdrive: { name: 'Ảnh Drive (sưu tầm)', note: 'Câu hỏi sưu tầm từ ảnh chụp màn hình, đáp án do AI xác định, chưa kiểm chứng' },
};
export const srcOf = (q) => q.sk || 'official';
// [id, nhãn, hàm lọc]; bộ đầu tiên là mặc định.
export const ISTQB_VIEWS = [
  ['v4', 'Tất cả v4.0 (Chính thức + ASTQB + Mocktest PDF)', (q) => !['v31', 'gdrive'].includes(srcOf(q))],
  ['official', 'ISTQB chính thức A–D (v4.0)', (q) => srcOf(q) === 'official'],
  ['astqb', 'ASTQB Sample #3–#4 (v4.0.1)', (q) => srcOf(q) === 'astqb'],
  ['mocktest', 'Mocktest PDF (CTFL v4.0)', (q) => srcOf(q) === 'mocktest'],
  ['v31', 'ISTQB đề mẫu A–C — Syllabus v3.1 (bộ riêng)', (q) => srcOf(q) === 'v31'],
  ['gdrive', 'Ảnh Drive (sưu tầm) — đáp án do AI xác định (bộ riêng)', (q) => srcOf(q) === 'gdrive'],
];

// score: điểm hiển thị trên thang max. CCDF quy đổi tuyến tính 100–1000; ISTQB chấm theo % số câu đúng.
export const GROUPS = [['claude', 'Claude'], ['istqb', 'ISTQB'], ['aws', 'AWS']];
export const CERTS = {
  ccdf: { id: 'ccdf', logo: 'CC', group: 'claude', sub: 'CCDV-F', short: 'CCDF', name: 'Claude Certified Developer – Foundations', domains: DOMAINS, total: TOTAL, minutes: MINUTES, pass: PASS, max: 1000, score: (r, t) => Math.round(100 + 900 * (r / t)), unit: 'domain', vocab: true },
  istqb: { id: 'istqb', logo: 'IQ', group: 'istqb', sub: 'CTFL v4.0', short: 'ISTQB CTFL', name: 'ISTQB Certified Tester Foundation Level v4.0', domains: ISTQB_DOMAINS, total: 40, minutes: 60, pass: 65, max: 100, score: (r, t) => Math.round((100 * r) / t), unit: 'chương', vocab: false },
  // soon: chưa có ngân hàng câu hỏi, chỉ hiện thông báo; bỏ cờ này khi đã nhập đề.
  ccdp: { id: 'ccdp', group: 'claude', logo: 'CC', sub: 'CCDV-P', short: 'CCDP', name: 'Claude Certified Developer – Professional', domains: [], unit: 'domain', vocab: false, soon: true },
  aws: { id: 'aws', logo: 'AW', group: 'aws', sub: 'CLF-C02', short: 'AWS CLF-C02', name: 'AWS Certified Cloud Practitioner (CLF-C02)', domains: [], unit: 'domain', vocab: false, soon: true },
};
for (const c of Object.values(CERTS)) c.domainName = Object.fromEntries(c.domains.map(([id, name]) => [id, name]));

// Làm sạch chuỗi hiển thị: chuẩn hóa xuống dòng, bỏ khoảng trắng thừa cuối dòng (giữ nguyên khối code ```).
export const cleanText = (value) => {
  if (value == null) return '';
  let inCode = false;
  const lines = String(value).replace(/\r\n?/g, '\n').split('\n').map((line) => {
    if (line.trim().startsWith('```')) {
      inCode = !inCode;
      return line.trim();
    }
    return inCode ? line.replace(/\s+$/, '') : line.replace(/[ \t]+$/, '');
  });
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
};

const normalizeMap = (obj) => {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    const cleaned = cleanText(v);
    if (cleaned) out[String(k).toUpperCase()] = cleaned;
  }
  return out;
};

// Chuẩn hóa mọi câu hỏi (CCDF, ISTQB, ...) về cùng một cấu trúc thống nhất.
export const normalizeQuestion = (raw) => {
  const a = (raw.a || []).map((k) => String(k).toUpperCase());
  const m = Number(raw.m) || a.length || 1;
  let wc = {};
  if (typeof raw.wc === 'string') {
    const cleaned = cleanText(raw.wc);
    if (cleaned) {
      for (const k of a) wc[k] = cleaned;
    }
  } else {
    wc = normalizeMap(raw.wc);
  }
  return {
    id: String(raw.id),
    d: String(raw.d),
    m,
    a,
    so: cleanText(raw.so),
    s: cleanText(raw.s),
    oo: normalizeMap(raw.oo),
    o: normalizeMap(raw.o),
    wc,
    ww: normalizeMap(raw.ww),
    t: cleanText(raw.t),
    mn: cleanText(raw.mn),
    ...(raw.set ? { set: String(raw.set) } : {}),
    ...(raw.n != null ? { n: Number(raw.n) } : {}),
    ...(raw.lo ? { lo: String(raw.lo) } : {}),
    ...(raw.k ? { k: String(raw.k) } : {}),
    ...(raw.sk ? { sk: String(raw.sk) } : {}),
    ...(raw.ai ? { ai: true } : {}),
  };
};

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

export const normalizeBank = (bank, viMap) => (viMap ? mergeTranslations(bank, viMap) : bank).map(normalizeQuestion);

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

export const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

// Lịch sử Thi thử: map id lượt -> {t, score, ok, n, pass, secs, w:{idCâuSai:đáp án đã chọn}}. Giữ MAX_RUNS lượt mới nhất để không vượt giới hạn đồng bộ.
export const MAX_RUNS = 50;
export const HIST_KEY = (certId) => `prep.${certId}.exam.history.v1`;
export const loadRuns = (certId) => { try { const o = JSON.parse(localStorage.getItem(HIST_KEY(certId))); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } };
export const addRun = (runs, entry, id = `${entry.t.toString(36)}${Math.random().toString(36).slice(2, 6)}`) =>
  Object.fromEntries(Object.entries({ ...runs, [id]: entry }).sort((a, b) => b[1].t - a[1].t).slice(0, MAX_RUNS));
