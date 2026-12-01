// Hiển thị **đậm** và `code` trong chuỗi giải thích bằng phần tử React (không dùng innerHTML).
export default function Md({ text }) {
  const parts = String(text ?? '').split(/(\*\*.+?\*\*|`.+?`)/g);
  return parts.map((p, i) =>
    p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : p.startsWith('`') ? <code key={i}>{p.slice(1, -1)}</code> : p,
  );
}
