import { useEffect, useState } from 'react';

// Lưu tùy chọn hiện tiếng Việt theo từng chứng chỉ/chế độ; bọc try/catch để không lỗi ở chế độ riêng tư.
export function useVi(key) {
  const [vi, setVi] = useState(() => {
    try { return localStorage.getItem(key) === '1'; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, vi ? '1' : '0'); } catch { /* chế độ riêng tư: bỏ qua */ }
  }, [key, vi]);
  return [vi, setVi];
}
