// Hiển thị `code` và **đậm** trong chuỗi bằng phần tử React (không dùng innerHTML).
// Ưu tiên tách `code` trước để các mẫu glob như `~/.aws/**` không bị hiểu nhầm là **đậm**.
export default function Md({ text }) {
  const parts = String(text ?? '').split(/(`[^`\n]+`|\*\*[^*\n]+?\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith('`') && p.endsWith('`') && p.length > 2
      ? <code key={i}>{p.slice(1, -1)}</code>
      : p.startsWith('**') && p.endsWith('**') && p.length > 4
        ? <b key={i}>{p.slice(2, -2)}</b>
        : p,
  );
}
