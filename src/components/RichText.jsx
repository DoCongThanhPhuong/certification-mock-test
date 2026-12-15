import { Fragment, memo } from 'react';
import Md from './Md.jsx';

const BULLET_RE = /^(\s*)([•\-\*]|\bo)\s+(.*)$/;
const LABELED_RE = /^((?:i{1,3}|iv|v|vi|\d+|[A-Z])[.)]|\(\d+\)|AC\d+:)\s+(.*)$/;
const SEP_ROW_RE = /^\|?[\s:|-]+\|?$/;

const isPipeRow = (line) => line.includes('|') && parsePipeRow(line).length >= 2;

function parsePipeRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  return s.split('|').map((c) => c.trim());
}

const isBullet = (line) => {
  const m = line.match(BULLET_RE);
  if (!m) return false;
  // Chỉ coi 'o ' là sub-bullet khi có thụt lề (tránh chữ 'o' thường ở đầu dòng)
  return m[2] !== 'o' || m[1].length > 0;
};

const isLabeled = (line) => LABELED_RE.test(line.trim());

// Tách chuỗi văn bản có cấu trúc thành các khối: code, bảng, danh sách gạch đầu dòng, danh sách đánh nhãn, đoạn văn.
export function parseBlocks(text) {
  const raw = String(text ?? '').replace(/\r\n?/g, '\n').trim();
  if (!raw) return [];
  const lines = raw.split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    // 1. Khối code ```
    if (line.trim().startsWith('```')) {
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'code', text: codeLines.join('\n') });
      continue;
    }

    // 2. Bảng dạng pipe (ít nhất 2 dòng liên tiếp có '|')
    if (isPipeRow(line) && i + 1 < lines.length && isPipeRow(lines[i + 1])) {
      const rows = [];
      while (i < lines.length && isPipeRow(lines[i])) {
        rows.push(lines[i]);
        i++;
      }
      const header = parsePipeRow(rows[0]);
      const bodyStart = rows.length > 1 && SEP_ROW_RE.test(rows[1].trim()) ? 2 : 1;
      const body = rows.slice(bodyStart).map(parsePipeRow);
      blocks.push({ type: 'table', header, body });
      continue;
    }

    // 3. Danh sách gạch đầu dòng (•, -, *, và mục con thụt lề o)
    if (isBullet(line)) {
      const items = [];
      while (i < lines.length && isBullet(lines[i])) {
        const m = lines[i].match(BULLET_RE);
        items.push({ sub: m[1].length >= 2 || m[2] === 'o', text: m[3] });
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // 4. Danh sách đánh số / La Mã / chữ cái / ACx: (ít nhất 2 mục liên tiếp)
    if (isLabeled(line) && i + 1 < lines.length && isLabeled(lines[i + 1])) {
      const items = [];
      while (i < lines.length && isLabeled(lines[i])) {
        const m = lines[i].trim().match(LABELED_RE);
        items.push({ marker: m[1], text: m[2] });
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // 5. Đoạn văn thường (dừng khi gặp dòng trống hoặc khối đặc biệt)
    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('```') &&
      !isBullet(lines[i]) &&
      !(isPipeRow(lines[i]) && i + 1 < lines.length && isPipeRow(lines[i + 1])) &&
      !(isLabeled(lines[i]) && i + 1 < lines.length && isLabeled(lines[i + 1]))
    ) {
      para.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: 'p', lines: para });
  }

  return blocks;
}

export default memo(function RichText({ text, className = '' }) {
  const blocks = parseBlocks(text);
  if (!blocks.length) return null;
  const cls = className ? `rt ${className}` : 'rt';
  return (
    <div className={cls}>
      {blocks.map((b, idx) => {
        if (b.type === 'code') {
          return (
            <pre key={idx} className="rt-code">
              <code>{b.text}</code>
            </pre>
          );
        }
        if (b.type === 'table') {
          return (
            <div key={idx} className="rt-table-wrap">
              <table className="rt-table">
                <thead>
                  <tr>
                    {b.header.map((cell, ci) => (
                      <th key={ci}><Md text={cell} /></th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {b.body.map((row, ri) => (
                    <tr key={ri}>
                      {b.header.map((_, ci) => (
                        <td key={ci}><Md text={row[ci] ?? ''} /></td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (b.type === 'ul') {
          return (
            <ul key={idx} className="rt-list">
              {b.items.map((it, ii) => (
                <li key={ii} className={it.sub ? 'rt-sub' : undefined}>
                  <Md text={it.text} />
                </li>
              ))}
            </ul>
          );
        }
        if (b.type === 'ol') {
          return (
            <ol key={idx} className="rt-list rt-labeled">
              {b.items.map((it, ii) => (
                <li key={ii}>
                  <span className="rt-marker">{it.marker}</span>
                  <span className="rt-item"><Md text={it.text} /></span>
                </li>
              ))}
            </ol>
          );
        }
        return (
          <p key={idx} className="rt-p">
            {b.lines.map((l, li) => (
              <Fragment key={li}>
                {li > 0 && <br />}
                <Md text={l} />
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
});
