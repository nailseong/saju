import { ELEMENTS } from '../content'

const COLORS = ['#4c9f4f', '#ee5a3d', '#d08c1d', '#7f8fa6', '#3f86d1']
const at = (i: number, r: number): [number, number] => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5
  return [150 + r * Math.cos(a), 128 + r * Math.sin(a)]
}
const ring = (r: number) => ELEMENTS.map((_, i) => at(i, r).map((n) => n.toFixed(1)).join()).join(' ')

/** 다섯 기운 레이더. 눈금 하나가 사주 글자 하나다. */
export function Radar({ counts }: { counts: number[] }) {
  const max = Math.max(4, ...counts)
  const radius = (n: number) => 8 + (n / max) * 82
  const label = ELEMENTS.map((e, i) => `${e.name} ${counts[i]}개`).join(', ')
  return (
    <svg className="radar" viewBox="0 0 300 250" role="img" aria-label={`다섯 기운: ${label}`}>
      {Array.from({ length: max }, (_, k) => <polygon key={k} points={ring(radius(k + 1))} className="grid" />)}
      {ELEMENTS.map((e, i) => { const [x, y] = at(i, radius(max)); return <line key={e.key} x1="150" y1="128" x2={x} y2={y} className="grid" /> })}
      <polygon className="area" points={counts.map((n, i) => at(i, radius(n)).map((v) => v.toFixed(1)).join()).join(' ')} />
      {ELEMENTS.map((e, i) => {
        const [x, y] = at(i, radius(counts[i]))
        const [lx, ly] = at(i, 113)
        return (
          <g key={e.key}>
            <circle cx={x} cy={y} r="6" fill={COLORS[i]} stroke="#fffdf5" strokeWidth="2" />
            <text x={lx} y={ly + 5} textAnchor="middle" opacity={counts[i] ? 1 : 0.65}>{e.name} <tspan>{counts[i]}</tspan></text>
          </g>
        )
      })}
    </svg>
  )
}
