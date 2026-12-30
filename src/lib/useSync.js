import { useEffect, useRef, useState } from 'react';
import { apply, merge, newCode, parseCode, scan, store } from './sync.js';

// Trạng thái: off (chưa bật/không có Redis/offline), busy, ok, err. Web luôn chạy được bằng localStorage.
export function useSync(onPulled) {
  const [code, setCodeState] = useState(() => { try { return store.code(); } catch { return null; } });
  const [status, setStatus] = useState('off');
  const cb = useRef(onPulled); cb.current = onPulled;

  useEffect(() => {
    if (!code) { setStatus('off'); return; }
    const url = `/api/sync?code=${encodeURIComponent(code)}`;
    let timer, dead = false;
    const track = (newT) => { const { items, changed } = scan(localStorage, store.meta(), Date.now(), newT); if (changed) store.setMeta(items); };
    const sync = async (pull) => {
      setStatus('busy');
      try {
        const r = await fetch(url);
        if (!r.ok) throw new Error(r.status);
        const remote = (await r.json()).items || {};
        const merged = merge(store.meta(), remote);
        // meta chỉ được chứa mục đã ghi vào localStorage, nếu không lần quét sau tưởng mục của máy khác đã bị xoá
        if (pull) { store.setMeta(merged); if (apply(localStorage, merged)) cb.current?.(); }
        if (JSON.stringify(merged) !== JSON.stringify(remote)) {
          const w = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: merged }) });
          if (!w.ok) throw new Error(w.status);
        }
        if (!dead) setStatus('ok');
      } catch (e) { if (!dead) setStatus(e.message === '501' || e.message === '404' ? 'off' : 'err'); }
    };
    track(store.hasMeta() ? undefined : 1);
    store.setMeta(store.meta());
    sync(true);
    let last = JSON.stringify(store.meta());
    const poll = setInterval(() => { // component tự ghi localStorage nên quét định kỳ; đổi thì chờ 3s rồi đẩy lên
      track();
      const now = JSON.stringify(store.meta());
      if (now !== last) { last = now; clearTimeout(timer); timer = setTimeout(() => sync(false), 3000); }
    }, 2000);
    return () => { dead = true; clearInterval(poll); clearTimeout(timer); };
  }, [code]);

  const setCode = (c) => { store.setCode(c); setCodeState(c); };
  return { code, status, enable: () => setCode(newCode()), join: (c) => { const k = parseCode(c); if (k) setCode(k); }, disable: () => { store.clearCode(); setCodeState(null); } };
}
