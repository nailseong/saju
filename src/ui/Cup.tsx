import type { ReactNode } from 'react'

const INK = '#33201a'
const line = { stroke: INK, strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const BAND = ['#5fb35f', '#ee5a3d', '#e3a02f', '#94a3b8', '#3f86d1']

/** 일간 10종의 토핑. 컵 위(가운데 x=100, 국물 높이 y≈78)에 꽂힌다. */
const TOPPINGS: ReactNode[] = [
  <g key="0" {...line}>{/* 대파 */}
    <path d="M92 80 84 26q14-6 20 6l4 48z" fill="#fffdf5" />
    <path d="M85 42 78 8l14 14 6-18 6 22 16-10-13 28z" fill="#5fb35f" />
  </g>,
  <g key="1" {...line}>{/* 새싹 */}
    <path d="M100 80V42" fill="none" />
    <path d="M100 46Q70 48 66 20q30-2 34 26z" fill="#8fd16f" />
    <path d="M100 46q30 2 34-26-30-2-34 26z" fill="#5fb35f" />
  </g>,
  <g key="2" {...line}>{/* 반숙란 */}
    <path d="M62 78c-4-34 16-60 38-60s42 26 38 60z" fill="#fffdf5" />
    <circle cx="100" cy="56" r="19" fill="#ff9a2e" />
    <path d="M91 50q4-6 10-6" fill="none" stroke="#fff3d0" />
  </g>,
  <g key="3" {...line}>{/* 홍고추 */}
    <path d="M84 80C78 50 96 40 128 14c6 34-6 60-20 66z" fill="#ee3f2b" />
    <path d="M118 22q8-16 20-14-2 12-10 14z" fill="#5fb35f" />
  </g>,
  <g key="4" {...line}>{/* 쌀떡 */}
    <rect x="58" y="36" width="34" height="50" rx="15" transform="rotate(-10 75 60)" fill="#fffdf5" />
    <rect x="104" y="30" width="34" height="54" rx="15" transform="rotate(12 121 57)" fill="#fff3d0" />
    <rect x="82" y="20" width="35" height="62" rx="16" fill="#fffdf5" />
  </g>,
  <g key="5" {...line}>{/* 표고버섯 */}
    <path d="M88 82V52h24v30z" fill="#fff3d0" />
    <path d="M58 54c0-26 20-38 42-38s42 12 42 38q-42 10-84 0z" fill="#a9683c" />
    <path d="M90 30l20 16M110 30 90 46" fill="none" stroke="#fff3d0" />
  </g>,
  <g key="6" {...line}>{/* 쇠젓가락 */}
    <path d="M92 80 112 2l9 3-19 77z" fill="#cbd5e1" />
    <path d="M74 80 136 14l7 7-58 63z" fill="#94a3b8" />
  </g>,
  <g key="7" {...line}>{/* 별어묵 */}
    <path d="m100 10 12 14 18-4-3 18 15 11-16 10v17H74V59L58 49l15-11-3-18 18 4z" fill="#fffdf5" />
    <path d="M100 58c-12 0-14-17-1-18 10 0 12 11 3 12" fill="none" stroke="#f2849b" strokeWidth="5" />
  </g>,
  <g key="8" {...line}>{/* 미역 */}
    <path d="M70 82C54 60 78 52 68 30q18-6 22 16 0-22 14-34 14 12 6 34 8-16 26-10-14 18-2 46z" fill="#2f7d6b" />
    <path d="M86 78q4-14 0-24M104 78q-4-24 2-42M120 78q0-12 6-22" fill="none" stroke="#7cc4a8" strokeWidth="3" />
  </g>,
  <g key="9" {...line}>{/* 조개 */}
    <path d="M56 58c0-28 22-42 44-42s44 14 44 42q-8 24-44 24T56 58z" fill="#bcd9f2" />
    <path d="M100 80V20M84 78 72 28M116 78l12-50M70 72 59 48M130 72l11-24" fill="none" stroke="#3f86d1" strokeWidth="3" />
  </g>,
]

/** 컵 캐릭터. stem이 null이면 뚜껑 덮인 새 컵 */
export function Cup({ stem, size = 160, steam = false, open = false, label }: { stem: number | null; open?: boolean; size?: number; steam?: boolean; label?: string }) {
  const band = stem === null ? '#d93722' : BAND[stem >> 1]
  const sleepy = stem !== null && stem % 2 === 1
  return (
    <svg className="cup" width={size} height={size * 1.1} viewBox="0 0 200 220" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <ellipse cx="100" cy="209" rx="58" ry="7" fill={INK} opacity=".13" />
      {steam && (
        <g className="steam" fill="none" stroke="#fffdf5" strokeWidth="7" strokeLinecap="round">
          <path d="M40 52q-10-12 0-24t0-22" /><path d="M162 54q10-12 0-24t0-20" />
        </g>
      )}
      {(stem !== null || open) && (
        <>
          <ellipse cx="100" cy="80" rx="66" ry="16" fill="#f6b04a" {...line} />
          <path d="M42 80q8-14 18 0t18 0 18 0 18 0 18 0 24 0" fill="none" stroke="#ffe7a3" strokeWidth="7" strokeLinecap="round" />
          {stem !== null && <g className="topping">{TOPPINGS[stem]}</g>}
        </>
      )}
      <path d="M34 80q66 22 132 0l-17 116q-1 9-10 10-39 5-78 0-9-1-10-10z" fill="#fffdf5" {...line} />
      <path d="M38.500 108q61.500 20 123 0l-9 62q-52 16-105 0z" fill={band} />
      <path d="M38.500 108q61.500 20 123 0M47.500 170q52 16 105 0" fill="none" {...line} strokeWidth="3" />
      {stem === null && !open && (
        <>
          <path d="M28 76q0-12 72-12t72 12-72 14-72-14z" fill="#fffdf5" {...line} />
          <path d="M28 76q-1 12 8 13 64 12 128 0 9-1 8-13-20 14-72 14T28 76z" fill="#ffe7a3" {...line} />
          <path d="M166 74q18-4 18 8-6 8-16 4" fill="#ffe7a3" {...line} />
        </>
      )}
      <g fill={INK}>
        {sleepy ? (
          <path d="M70 140q7 7 14 0M116 140q7 7 14 0" fill="none" {...line} strokeWidth="5" />
        ) : (
          <g className="eyes"><circle cx="77" cy="139" r="6.500" /><circle cx="123" cy="139" r="6.500" /><circle cx="79.500" cy="136.500" r="2" fill="#fff" /><circle cx="125.500" cy="136.500" r="2" fill="#fff" /></g>
        )}
        <path d="M92 146q8 9 16 0" fill="none" {...line} />
      </g>
      <ellipse cx="63" cy="151" rx="7" ry="4.500" fill="#fff" opacity=".45" /><ellipse cx="137" cy="151" rx="7" ry="4.500" fill="#fff" opacity=".45" />
    </svg>
  )
}

export function Kettle() {
  return (
    <svg width="150" height="120" viewBox="0 0 150 120" aria-hidden="true">
      <path d="M58 36Q90-14 122 36" fill="none" {...line} strokeWidth="8" />
      <path d="M52 62 14 44q-8 2-6 12l36 40z" fill="#ffd95a" {...line} />
      <path d="M44 42q46-16 92 0 14 44-6 66-40 10-80 0-20-22-6-66z" fill="#ffd95a" {...line} />
      <circle cx="90" cy="30" r="7" fill="#d93722" {...line} />
      <path d="M58 58q-4 18 2 34" fill="none" stroke="#fff3d0" strokeWidth="6" strokeLinecap="round" />
    </svg>
  )
}
