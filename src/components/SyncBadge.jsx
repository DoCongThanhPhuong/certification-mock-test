import { useEffect, useRef, useState } from 'react';
import { formatCode, parseCode } from '../lib/sync.js';

const LABEL = { off: 'Chưa kết nối', busy: 'Đang đồng bộ…', ok: 'Đã đồng bộ', err: 'Đồng bộ lỗi' };

export default function SyncBadge({ sync }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [note, setNote] = useState('');
  const box = useRef(null);
  const bad = input && !parseCode(input);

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
    <div className="small muted sync-wrap" ref={box}>
      <button className="btn sync-btn" data-st={sync.code ? sync.status : 'none'} onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Đồng bộ: ${sync.code ? LABEL[sync.status] : 'chưa bật'}`}><span className="dot" aria-hidden="true" /><span className="sync-l">{sync.code ? LABEL[sync.status] : 'Đồng bộ'}</span></button>
      {note && <span role="status" className="sync-note">{note}</span>}
      {open && (
        <div role="dialog" aria-label="Đồng bộ" className="sync-pop">
          <button className="btn sm ghost" aria-label="Đóng" onClick={() => setOpen(false)}>✕</button>
          {sync.code ? (
            <>
              <div>Mã đồng bộ (giữ bí mật, ai có mã đều xem/ghi được):</div>
              <input readOnly value={formatCode(sync.code)} onFocus={(e) => e.target.select()} />
              <button className="btn primary" onClick={() => navigator.clipboard?.writeText(formatCode(sync.code))}>Sao chép</button>{' '}
              <button className="btn ghost" onClick={sync.disable}>Tắt</button>
              {sync.status === 'off' && <div>Máy chủ chưa cấu hình Redis hoặc đang offline; dữ liệu vẫn lưu trên máy.</div>}
            </>
          ) : (
            <>
              <button className="btn primary" onClick={sync.enable}>Tạo mã đồng bộ mới</button>
              <div className="sync-hint">Hoặc nhập mã đã tạo trên máy khác:</div>
              <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && input && !bad && join()} />
              <button className="btn primary" disabled={!input || bad} onClick={join}>Dùng mã này</button>
              {bad && <div role="alert">Mã không hợp lệ. Hãy nhập đúng mã 6 ký tự (ví dụ K7P-4XM) được tạo trên máy khác, không tự nghĩ ra mã.</div>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
