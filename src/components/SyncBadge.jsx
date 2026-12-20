import { useState } from 'react';

const LABEL = { off: 'Chưa kết nối', busy: 'Đang đồng bộ…', ok: 'Đã đồng bộ', err: 'Đồng bộ lỗi' };

export default function SyncBadge({ sync }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const bad = input && !/^[A-Za-z0-9_-]{32,64}$/.test(input);
  return (
    <div className="small muted" style={{ position: 'relative' }}>
      <button className="tab" onClick={() => setOpen(!open)} aria-expanded={open}>⟳ {sync.code ? LABEL[sync.status] : 'Đồng bộ'}</button>
      {open && (
        <div role="dialog" aria-label="Đồng bộ" style={{ position: 'absolute', right: 0, zIndex: 20, width: 300, padding: 12, background: 'var(--surface, #fff)', border: '1px solid #8884', borderRadius: 8 }}>
          {sync.code ? (
            <>
              <div>Mã đồng bộ (giữ bí mật, ai có mã đều xem/ghi được):</div>
              <input readOnly value={sync.code} onFocus={(e) => e.target.select()} style={{ width: '100%' }} />
              <button className="tab" onClick={() => navigator.clipboard?.writeText(sync.code)}>Sao chép</button>
              <button className="tab" onClick={sync.disable}>Tắt</button>
              {sync.status === 'off' && <div>Máy chủ chưa cấu hình Redis hoặc đang offline; dữ liệu vẫn lưu trên máy.</div>}
            </>
          ) : (
            <>
              <button className="tab" onClick={sync.enable}>Tạo mã đồng bộ mới</button>
              <div style={{ marginTop: 8 }}>Hoặc nhập mã từ máy khác:</div>
              <input value={input} onChange={(e) => setInput(e.target.value.trim())} style={{ width: '100%' }} />
              <button className="tab" disabled={!input || bad} onClick={() => sync.join(input)}>Dùng mã này</button>
              {bad && <div>Mã không hợp lệ (32–64 ký tự chữ, số, - _).</div>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
