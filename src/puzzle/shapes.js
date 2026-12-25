// Jigsaw outlines. The board is 1.6 wide x 1 high, centred on 0,0; every piece is centred on its own cell.
import * as THREE from 'three';
import { rng } from '../kit.js';

export const GRIDS = { 12: [4, 3], 24: [6, 4], 40: [8, 5] };
export const BW = 1.6;

/** One interlocking edge from (0,0) to (1,0) as [along, across] points; three cubic Beziers make the knob. */
function knob(r) {
  const t = 0.1, j = () => r.range(-0.035, 0.035), a = j(), b = j(), c = j(), d = j(), e = j();
  const k = [[0, 0], [0.2, a], [0.5 + b + d, -t + c], [0.5 - t + b, t + c], [0.5 - 2 * t + b - d, 3 * t + c], [0.5 + 2 * t + b - d, 3 * t + c], [0.5 + t + b, t + c], [0.5 + b + d, -t + c], [0.8, e], [1, 0]];
  const out = [], n = 11;
  for (let s = 0; s < 3; s++) for (let i = 0; i < n; i++) {
    const u = i / n, v = 1 - u, [p, q, w, z] = k.slice(s * 3, s * 3 + 4);
    out.push([0, 1].map((x) => v * v * v * p[x] + 3 * v * v * u * q[x] + 3 * v * u * u * w[x] + u * u * u * z[x]));
  }
  out.push([1, 0]); return out;
}

/** -> [{id, col, row, cx, cy, outline:[[x,y]..], geometry}] */
export function cutPieces(count, seed) {
  const [cols, rows] = GRIDS[count], r = rng(seed), cw = BW / cols, ch = 1 / rows, m = Math.min(cw, ch);
  const H = [], V = []; // H[row][col]: edge between row and row+1, running +x. V[row][col]: between col and col+1, running +y
  for (let y = 0; y < rows - 1; y++) { H.push([]); for (let x = 0; x < cols; x++) { const s = r() < 0.5 ? 1 : -1; H[y].push(knob(r).map(([a, b]) => [a * cw, b * m * s])); } }
  for (let y = 0; y < rows; y++) { V.push([]); for (let x = 0; x < cols - 1; x++) { const s = r() < 0.5 ? 1 : -1; V[y].push(knob(r).map(([a, b]) => [b * m * s, a * ch])); } }
  const out = [];
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const x0 = -cw / 2, y0 = -ch / 2, pts = [], add = (list) => { for (const p of list.slice(0, -1)) pts.push(p); };
    add((row > 0 ? H[row - 1][col] : [[0, 0], [cw, 0]]).map(([a, b]) => [x0 + a, y0 + b])); // bottom, +x
    add((col < cols - 1 ? V[row][col] : [[0, 0], [0, ch]]).map(([a, b]) => [x0 + cw + a, y0 + b])); // right, +y
    add((row < rows - 1 ? H[row][col] : [[0, 0], [cw, 0]]).map(([a, b]) => [x0 + a, y0 + ch + b]).reverse()); // top, -x
    add((col > 0 ? V[row][col - 1] : [[0, 0], [0, ch]]).map(([a, b]) => [x0 + a, y0 + b]).reverse()); // left, -y
    const cx = -BW / 2 + (col + 0.5) * cw, cy = -0.5 + (row + 0.5) * ch, bev = m * 0.028;
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: m * 0.05, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 3, steps: 1 });
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + cx) / BW + 0.5, p.getY(i) + cy + 0.5);
    out.push({ id: row * cols + col, col, row, cx, cy, outline: pts, geometry: g });
  }
  return { pieces: out, cols, rows, cw, ch, m };
}
export function inside(outline, x, y) {
  let c = false; for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const [xi, yi] = outline[i], [xj, yj] = outline[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c;
}
