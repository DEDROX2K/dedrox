// The shape behind wrapped text (text-tag.js). No page needed, so it can be tested.
/**
 * The outline of stacked lines [{ x0, x1, y0, y1 }], each starting where the one above ends. A step too small to round
 * both its corners is evened out to the wider line.
 */
export function tagPath(lines, r = 4) {
  const l = lines.map(x => ({ ...x }));
  for (let moved = true; moved;) {
    moved = false;
    for (let i = 0; i < l.length - 1; i++) {
      for (const [side, wider] of [['x0', Math.min], ['x1', Math.max]]) {
        const a = l[i][side], b = l[i + 1][side];
        if (a !== b && Math.abs(a - b) < 2 * r) { l[i][side] = l[i + 1][side] = wider(a, b); moved = true; }
      }
    }
  }
  if (!l.length) return '';
  const last = l.length - 1, pts = [[l[0].x0, l[0].y0], [l[0].x1, l[0].y0]];
  for (let i = 0; i < last; i++) if (l[i].x1 !== l[i + 1].x1) pts.push([l[i].x1, l[i].y1], [l[i + 1].x1, l[i].y1]);
  pts.push([l[last].x1, l[last].y1], [l[last].x0, l[last].y1]);
  for (let i = last - 1; i >= 0; i--) if (l[i].x0 !== l[i + 1].x0) pts.push([l[i + 1].x0, l[i].y1], [l[i].x0, l[i].y1]);
  const unit = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
  return pts.map((p, i) => {
    const u = unit(pts[(i + pts.length - 1) % pts.length], p), v = unit(p, pts[(i + 1) % pts.length]);
    const turn = u[0] * v[1] - u[1] * v[0] > 0 ? 1 : 0; // clockwise is an outside corner, the other way an inside one
    return `${i ? 'L' : 'M'}${p[0] - u[0] * r} ${p[1] - u[1] * r}A${r} ${r} 0 0 ${turn} ${p[0] + v[0] * r} ${p[1] + v[1] * r}`;
  }).join('') + 'Z';
}
