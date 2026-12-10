import type { Tone } from '../../data/types';
import { CONTOURS } from '../../ui/ToneCurve';

const W = 28;
const H = 20;

/** Tonsymbol als kleine Kurve, dieselben Konturen wie in der Tonkurve. */
export function ToneGlyph({ tone }: { tone: Tone }) {
  const ys = CONTOURS[tone];
  const pts = ys.map((y, k) => [3 + ((W - 6) * k) / (ys.length - 1), 2 + (y / 60) * (H - 4)] as const);
  const d =
    pts.length === 2
      ? `M${pts[0][0]} ${pts[0][1]}L${pts[1][0]} ${pts[1][1]}`
      : `M${pts[0][0]} ${pts[0][1]}Q${(pts[0][0] + pts[1][0]) / 2} ${pts[1][1]} ${pts[1][0]} ${pts[1][1]}T${pts[2][0]} ${pts[2][1]}`;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
