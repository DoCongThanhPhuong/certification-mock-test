// Đồng bộ tiến độ qua Upstash Redis (REST). Key = mã đồng bộ do web sinh ngẫu nhiên.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const CODE = /^[A-Za-z0-9_-]{32,64}$/;
const MAX = 512 * 1024;

const redis = (cmd) => fetch(URL_, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}` }, body: JSON.stringify(cmd) }).then((r) => r.json());

export default async function handler(req, res) {
  if (!URL_ || !TOKEN) return res.status(501).json({ error: 'chưa cấu hình Redis' });
  const code = String(req.query.code || '');
  if (!CODE.test(code)) return res.status(400).json({ error: 'mã đồng bộ không hợp lệ' });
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
