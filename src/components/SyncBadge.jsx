import { useEffect, useRef, useState } from 'react';

const LABEL = { off: 'Chưa kết nối', busy: 'Đang đồng bộ…', ok: 'Đã đồng bộ', err: 'Đồng bộ lỗi' };

export default function SyncBadge({ sync }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [note, setNote] = useState('');
  const box = useRef(null);
  const bad = input && !/^[A-Za-z0-9_-]{32,64}$/.test(input);

  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(''), 3000); return () => clearTimeout(t); }, [note]);

  const join = () => { sync.join(input); setInput(''); setOpen(false); setNote('Đã kết nối'); }; // hook tự đồng bộ ngay khi đổi mã
  return (
    <div className="small muted" style={{ position: 'relative' }} ref={box}>
      <button className="btn" onClick={() => setOpen(!open)} aria-expanded={open}>⟳ {sync.code ? LABEL[sync.status] : 'Đồng bộ'}</button>
      {note && <span role="status" style={{ marginLeft: 8 }}>{note}</span>}
      {open && (
        <div role="dialog" aria-label="Đồng bộ" style={{ position: 'absolute', right: 0, zIndex: 20, width: 300, padding: 12, background: 'var(--surface, #fff)', border: '1px solid #8884', borderRadius: 8 }}>
          <button className="btn" style={{ float: 'right' }} aria-label="Đóng" onClick={() => setOpen(false)}>✕</button>
          {sync.code ? (
            <>
              <div>Mã đồng bộ (giữ bí mật, ai có mã đều xem/ghi được):</div>
              <input readOnly value={sync.code} onFocus={(e) => e.target.select()} style={{ width: '100%' }} />
              <button className="btn primary" onClick={() => navigator.clipboard?.writeText(sync.code)}>Sao chép</button>{' '}
              <button className="btn" onClick={sync.disable}>Tắt</button>
              {sync.status === 'off' && <div>Máy chủ chưa cấu hình Redis hoặc đang offline; dữ liệu vẫn lưu trên máy.</div>}
            </>
          ) : (
            <>
              <button className="btn primary" onClick={sync.enable}>Tạo mã đồng bộ mới</button>
              <div style={{ margin: '8px 0 4px' }}>Hoặc nhập mã đã tạo trên máy khác:</div>
              <input value={input} onChange={(e) => setInput(e.target.value.trim())} onKeyDown={(e) => e.key === 'Enter' && input && !bad && join()} style={{ width: '100%' }} />
              <button className="btn primary" disabled={!input || bad} onClick={join}>Dùng mã này</button>
              {bad && <div role="alert">Mã không hợp lệ. Hãy dán mã đồng bộ được tạo trên máy khác (32–64 ký tự chữ, số, - _), không tự nghĩ ra mã.</div>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
