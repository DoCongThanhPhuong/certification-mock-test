// Đồng bộ tiến độ qua Upstash Redis (REST). Key = mã đồng bộ do web sinh ngẫu nhiên.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
// Mã 6 ký tự (bảng chữ không dễ nhầm, phải khớp src/lib/sync.js) hoặc mã dài cũ 32–64 ký tự.
const CODE = /^([A-HJ-KM-NP-Z2-9]{6}|[A-Za-z0-9_-]{32,64})$/;
const LIMIT = 30; // lần gọi/phút/IP, chặn đoán mã
const MAX = 512 * 1024;

const redis = (cmd) => fetch(URL_, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}` }, body: JSON.stringify(cmd) }).then((r) => r.json());

const limited = async (req) => {
  const ip = String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || 'unknown').split(',')[0].trim();
  const k = `rl:${ip}:${Math.floor(Date.now() / 60000)}`;
  const r = await fetch(`${URL_}/pipeline`, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}` }, body: JSON.stringify([['INCR', k], ['EXPIRE', k, 120]]) }).then((x) => x.json());
  return r[0].result > LIMIT;
};

export default async function handler(req, res) {
  if (!URL_ || !TOKEN) return res.status(501).json({ error: 'chưa cấu hình Redis' });
  try { if (await limited(req)) return res.status(429).json({ error: 'quá nhiều lần thử, đợi một phút' }); } catch { return res.status(502).json({ error: 'Redis lỗi' }); }
  const code = String(req.query.code || '');
  if (!CODE.test(code)) return res.status(400).json({ error: 'mã đồng bộ không hợp lệ (cần mã 6 ký tự)' });
  const key = `sync:${code}`;
  try {
    if (req.method === 'GET') {
      const { result } = await redis(['GET', key]);
      return res.status(200).json(result ? JSON.parse(result) : { items: {} });
    }
    if (req.method === 'PUT') {
      const body = JSON.stringify(req.body);
      if (!req.body || typeof req.body.items !== 'object' || body.length > MAX) return res.status(400).json({ error: 'dữ liệu không hợp lệ hoặc quá lớn' });
      await redis(['SET', key, body]);
      return res.status(200).json({ ok: true });
    }
    return res.status(405).json({ error: 'method' });
  } catch {
    return res.status(502).json({ error: 'Redis lỗi' });
  }
}
