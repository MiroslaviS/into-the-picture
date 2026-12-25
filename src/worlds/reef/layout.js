// The lie of the land: beach, lagoon shelf, coral garden, drop-off. y = 0 is the sea surface.
import { smooth, lerp, fbm2, noise2 } from '../../kit.js';

/** centre line of the camera path, used to keep a clear valley through the reef */
const CX = [[30, 0], [17, 0], [4, -0.5], [-10, 1.5], [-24, 2], [-38, 0], [-52, -4], [-66, -2.5], [-80, 1.5], [-98, 0], [-114, -2], [-128, 0], [-142, 3], [-200, 3]];
export function cx(z) { for (let i = 0; i < CX.length - 1; i++) if (z <= CX[i][0] && z >= CX[i + 1][0]) return lerp(CX[i][1], CX[i + 1][1], smooth(CX[i][0], CX[i + 1][0], z)); return z > 0 ? 0 : 3; }
export const shoreZ = (x) => 1.2 + 1.3 * Math.sin(x * 0.17 + 0.6) - 17 * smooth(13, 30, -x) - 5 * smooth(17, 34, x);

export function height(x, z) {
  const d = z - shoreZ(x);
  if (d > 0) return Math.min(d * 0.13, 1.1) + 1.5 * smooth(9, 26, d) + 2.6 * smooth(15, 34, Math.abs(x)) * smooth(2, 12, d) + 0.16 * noise2(x * 0.45, z * 0.45) * smooth(0.5, 3, d);
  const D = -d, side = Math.abs(x - cx(z)), n = fbm2(x * 0.075 + 3, z * 0.075, 3);
  let y = -0.115 * Math.min(D, 14) - 10.6 * smooth(12, 34, D);
  const reef = smooth(16, 34, D);
  y += reef * (smooth(5, 19, side) * (4.2 + 2.6 * n) + 0.9 * n + 0.12 * noise2(x * 0.7, z * 0.7));
  const drop = smooth(-100, -118, z);
  y = lerp(y, -25 + 1.8 * n + smooth(16, 46, side) * (9 + 5 * n), drop);
  return y;
}
export const zone = (z) => (z > -34 ? 0 : z > -70 ? 1 : z > -104 ? 2 : 3);
