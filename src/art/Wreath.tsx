// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Biblelm                             ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝

// The Advent wreath, drawn in ink like an engraving: a ring of evergreen,
// four candles (the third, Gaudete's, rose: hatched here, since the page has
// one accent and art never takes it) lit one more each Sunday, and the
// Christ candle in the middle lit from Christmas. `adventWreath` in
// src/lib/liturgy.ts says how many.

import { cn } from "@nexis/design";
import { useId } from "react";

const CX = 110, CY = 112, RX = 88, RY = 28;
/** Around the ring in the order they are lit: front left, back left, back right (rose), front right. */
const CANDLES = [250, 160, 70, 340].map((deg, i) => {
  const a = (deg * Math.PI) / 180;
  return { i, x: CX + RX * 0.78 * Math.cos(a), y: CY - RY * 0.78 * Math.sin(a), rose: i === 2 };
});

function Flame({ x, top }: { x: number; top: number }) {
  return (
    <g>
      <path d={`M${x},${top - 19} C${x + 6},${top - 10} ${x + 5},${top - 3} ${x},${top - 2} C${x - 5},${top - 3} ${x - 6},${top - 10} ${x},${top - 19} Z`} fill="currentColor" />
      <path d={`M${x},${top - 11} C${x + 2},${top - 7} ${x + 2},${top - 4} ${x},${top - 4} C${x - 2},${top - 4} ${x - 2},${top - 7} ${x},${top - 11} Z`} className="fill-background" />
      {[-55, -25, 0, 25, 55].map((d) => {
        const a = ((d - 90) * Math.PI) / 180;
        return <line key={d} x1={x + 11 * Math.cos(a)} y1={top - 10 + 11 * Math.sin(a)} x2={x + 16 * Math.cos(a)} y2={top - 10 + 16 * Math.sin(a)} stroke="currentColor" strokeWidth={0.8} opacity={0.6} />;
      })}
    </g>
  );
}

function Candle({ x, base, height, lit, rose, christ, hatch }: { x: number; base: number; height: number; lit: boolean; rose?: boolean; christ?: boolean; hatch: string }) {
  const w = christ ? 14 : 11;
  const top = base - height;
  return (
    <g>
      <rect x={x - w / 2} y={top} width={w} height={height} rx={1.5} className="fill-background" stroke="currentColor" strokeWidth={1.2} />
      {!christ && <rect x={x - w / 2} y={top} width={w} height={height} rx={1.5} fill={rose ? `url(#${hatch})` : "currentColor"} opacity={rose ? 1 : 0.82} />}
      {christ && <line x1={x - 3} y1={top + 8} x2={x - 3} y2={base - 4} stroke="currentColor" strokeWidth={0.7} opacity={0.5} />}
      <line x1={x} y1={top} x2={x} y2={top - 4} stroke="currentColor" strokeWidth={1.1} />
      {lit && <Flame x={x} top={top} />}
    </g>
  );
}

export function AdventWreath({ lit, christ, className }: { lit: number; christ: boolean; className?: string }) {
  const hatch = `rose-${useId().replace(/:/g, "")}`;
  // Leaves round the ring, each along the ring's tangent, a berry now and then.
  const leaves = Array.from({ length: 44 }, (_, k) => {
    const a = (k / 44) * Math.PI * 2;
    const x = CX + RX * Math.cos(a) + (k % 2 ? 4 : -4) * Math.cos(a);
    const y = CY - RY * Math.sin(a) + (k % 2 ? 2 : -2) * Math.sin(a);
    const tangent = (Math.atan2(-RY * Math.cos(a), -RX * Math.sin(a)) * 180) / Math.PI + (k % 2 ? 28 : -28);
    return { k, x, y, tangent, berry: k % 7 === 3 };
  });
  const order = [...CANDLES].sort((a, b) => a.y - b.y);
  const label = christ
    ? "The Advent wreath with all its candles lit, and the Christ candle in the middle"
    : `The Advent wreath with ${lit} of its four candles lit${lit >= 3 ? ", the rose one among them" : ""}`;
  return (
    <svg viewBox="0 0 220 150" role="img" aria-label={label} className={cn("text-foreground", className)}>
      <defs>
        <pattern id={hatch} width={3} height={3} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1={0} y1={0} x2={0} y2={3} stroke="currentColor" strokeWidth={0.9} />
        </pattern>
      </defs>
      <ellipse cx={CX} cy={CY} rx={RX} ry={RY} fill="none" stroke="currentColor" strokeWidth={0.6} opacity={0.5} />
      {leaves.map((l) => (
        <g key={l.k} transform={`translate(${l.x} ${l.y}) rotate(${l.tangent})`} opacity={l.y > CY ? 0.95 : 0.7}>
          <path d="M-9,0 Q0,-4.5 9,0 Q0,4.5 -9,0 Z" className="fill-background" stroke="currentColor" strokeWidth={0.9} />
          <line x1={-8} y1={0} x2={8} y2={0} stroke="currentColor" strokeWidth={0.5} />
        </g>
      ))}
      {leaves.filter((l) => l.berry).map((l) => (
        <circle key={`b${l.k}`} cx={l.x + 3} cy={l.y - 2} r={2.2} fill="currentColor" />
      ))}
      {order.filter((c) => c.y < CY).map((c) => (
        <Candle key={c.i} x={c.x} base={c.y + 3} height={42} lit={christ || c.i < lit} rose={c.rose} hatch={hatch} />
      ))}
      <Candle x={CX} base={CY + 2} height={64} lit={christ} christ hatch={hatch} />
      {order.filter((c) => c.y >= CY).map((c) => (
        <Candle key={c.i} x={c.x} base={c.y + 3} height={46} lit={christ || c.i < lit} rose={c.rose} hatch={hatch} />
      ))}
    </svg>
  );
}
