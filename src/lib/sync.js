// Gộp tiến độ giữa các thiết bị. Mỗi mục: "<khoá localStorage>\u0001<id>" -> {v, t}; v=null là đã xoá. Giữ bản có t mới nhất.
const SEP = '\u0001';
const CODE_KEY = 'prep.sync.code.v1', META_KEY = 'prep.sync.meta.v1';
export const isSynced = (k) => /^prep\..+\.(study\.(seen|result)|exam\.history)\.v1$/.test(k) || k === 'ccdf.vocab.known.v1';

export const newCode = () => { // 24 byte ngẫu nhiên -> 32 ký tự base64url
  const b = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_');
};

export function merge(a = {}, b = {}) {
  const out = { ...a };
  for (const [k, y] of Object.entries(b)) {
    const x = out[k];
    if (!x || y.t > x.t) out[k] = y;
  }
  return out;
}

// Lịch sử thi thử là map id lượt -> bản ghi, gộp như result. Đọc localStorage -> {mục: giá trị}. seen là mảng id (giá trị true), result/known là map id -> giá trị.
export function flatten(ls) {
  const cur = {};
  for (let i = 0; i < ls.length; i++) {
    const k = ls.key(i);
    if (!isSynced(k)) continue;
    let d; try { d = JSON.parse(ls.getItem(k)); } catch { continue; }
    if (Array.isArray(d)) d.forEach((id) => { if (typeof id === 'string') cur[k + SEP + id] = true; });
    else if (d && typeof d === 'object') for (const [id, v] of Object.entries(d)) cur[k + SEP + id] = v;
  }
  return cur;
}

// So localStorage hiện tại với meta: mục đổi -> t=now, mục mới -> t=newT, mục biến mất -> bia mộ. Lần quét đầu (chưa có meta) gọi với newT=1 để bản thật của máy khác thắng.
export function scan(ls, meta, now = Date.now(), newT = now) {
  const cur = flatten(ls), items = { ...meta };
  let changed = false;
  for (const [k, v] of Object.entries(cur)) {
    const m = items[k];
    if (!m) items[k] = { v, t: newT }, changed = true;
    else if (JSON.stringify(m.v) !== JSON.stringify(v)) items[k] = { v, t: now }, changed = true;
  }
  for (const [k, m] of Object.entries(items)) if (m.v !== null && !(k in cur)) items[k] = { v: null, t: now }, changed = true;
  return { items, changed };
}

// Ghi bản gộp vào localStorage; trả về true nếu có khoá thay đổi.
export function apply(ls, items) {
  const byKey = {};
  for (const [ik, { v }] of Object.entries(items)) {
    if (v === null) continue;
    const [k, id] = ik.split(SEP);
    if (!isSynced(k)) continue;
    (byKey[k] ||= {})[id] = v;
  }
  for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (isSynced(k) && !byKey[k]) byKey[k] = {}; }
  let changed = false;
  for (const [k, m] of Object.entries(byKey)) {
    const next = JSON.stringify(/\.seen\./.test(k) ? Object.keys(m) : m);
    if (ls.getItem(k) !== next) { ls.setItem(k, next); changed = true; }
  }
  return changed;
}

export const store = {
  code: () => localStorage.getItem(CODE_KEY),
  setCode: (c) => { localStorage.setItem(CODE_KEY, c); localStorage.removeItem(META_KEY); },
  hasMeta: () => localStorage.getItem(META_KEY) !== null,
  clearCode: () => localStorage.removeItem(CODE_KEY),
  meta: () => { try { return JSON.parse(localStorage.getItem(META_KEY)) || {}; } catch { return {}; } },
  setMeta: (m) => localStorage.setItem(META_KEY, JSON.stringify(m)),
};
