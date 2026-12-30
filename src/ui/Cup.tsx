import type { ReactNode } from 'react'
import { flavorOf, type Tab } from '../menu'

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

/** 맛별 메뉴 컵의 토핑 */
const FLAVOR_TOPPINGS: Record<Tab, ReactNode> = {
  me: TOPPINGS[2],
  year: TOPPINGS[4],
  match: <g {...line}>{/* 대파와 홍고추 */}
    <g transform="translate(-26 4) scale(.95)">{TOPPINGS[0]}</g>
    <g transform="translate(36 8) scale(.9)">{TOPPINGS[3]}</g>
  </g>,
  love: <g {...line}>{/* 하트어묵 */}
    <path d="M100 82C60 60 56 40 66 27c10-12 27-9 34 5 7-14 24-17 34-5 10 13 6 33-34 55z" fill="#ff9db0" />
    <path d="M77 38q3-5 9-5" fill="none" stroke="#fffdf5" />
  </g>,
  work: <g {...line}>{/* 삼각김밥 */}
    <path d="M100 14q8 0 13 8l28 46q6 14-8 14H67q-14 0-8-14l28-46q5-8 13-8z" fill="#fffdf5" />
    <path d="M80 82V56h40v26z" fill="#2c3b35" />
  </g>,
  gloom: <g {...line}>{/* 물음표 콩나물 */}
    <path d="M100 82V64c0-14 22-14 22-31 0-13-10-20-22-20-11 0-19 6-21 15" fill="none" strokeWidth="15" />
    <path d="M100 82V64c0-14 22-14 22-31 0-13-10-20-22-20-11 0-19 6-21 15" fill="none" stroke="#fff7dc" strokeWidth="7" />
    <circle cx="78" cy="32" r="12" fill="#ffd95a" />
  </g>,
  lover: <g {...line}>{/* 하트어묵 둘 */}
    <g transform="translate(-22 14) rotate(-10 100 60) scale(.82)"><path d="M100 82C60 60 56 40 66 27c10-12 27-9 34 5 7-14 24-17 34-5 10 13 6 33-34 55z" fill="#ff9db0" /></g>
    <g transform="translate(56 12) rotate(9 100 60) scale(.82)"><path d="M100 82C60 60 56 40 66 27c10-12 27-9 34 5 7-14 24-17 34-5 10 13 6 33-34 55z" fill="#ee3f2b" /></g>
  </g>,
  idol: <g {...line}>{/* 응원봉 */}
    <g transform="rotate(10 100 80)"><path d="M91 84V54h18v30z" fill="#fffdf5" /><circle cx="100" cy="34" r="25" fill="#c9b5ff" /><path d="m100 19 5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1z" fill="#ffd95a" strokeWidth="3" /></g>
    <path d="M56 30l-8-6M54 46H44M142 20l7-7M150 40h10" fill="none" />
  </g>,
  room: <g {...line}>{/* 여럿이 한 컵 */}
    <g transform="translate(-22 22) scale(.7)">{TOPPINGS[0]}</g>
    <g transform="translate(82 22) scale(.7)">{TOPPINGS[3]}</g>
    <g transform="translate(29 20) scale(.72)">{TOPPINGS[2]}</g>
  </g>,
  stars: <g {...line}>{/* 별과 고리 행성 */}
    <circle cx="90" cy="52" r="26" fill="#ffc93c" /><path d="M58 66q-14 14 4 12 40-6 66-36 10-14-8-10" fill="none" strokeWidth="6" />
    <path d="m138 10 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#fffdf5" strokeWidth="3" />
  </g>,
  ziwei: <g {...line}>{/* 왕관 */}
    <path d="M56 78 48 28l28 20 24-34 24 34 28-20-8 50z" fill="#ffd95a" /><circle cx="100" cy="60" r="7" fill="#ee3f2b" />
  </g>,
  name: <g {...line}>{/* 이름표 */}
    <rect x="52" y="24" width="96" height="58" rx="8" fill="#fffdf5" /><path d="M52 32q0-8 8-8h80q8 0 8 8v10H52z" fill="#5aa7a0" /><path d="M70 60q8-8 14 0t14 0 14 0 14 0" fill="none" />
  </g>,
  confess: TOPPINGS[3],
  money: <g {...line}>{/* 동전 하나 */}
    <circle cx="100" cy="50" r="33" fill="#ffc93c" />
    <circle cx="100" cy="50" r="23" fill="none" stroke="#c98a12" strokeWidth="3" />
    <path d="m86 41 7 19 7-17 7 17 7-19M84 50h32" fill="none" />
  </g>,
  people: TOPPINGS[6],
  study: <g {...line}>{/* 연필 */}
    <g transform="rotate(14 100 80)"><path d="M86 82V32l14-24 14 24v50z" fill="#ffc93c" /><path d="M86 32l14-24 14 24q-7 6-14 0-7 6-14 0z" fill="#fff3d0" /><path d="M96 15l4-7 4 7z" fill="#33201a" /><path d="M100 34v48" fill="none" stroke="#c98a12" strokeWidth="3" /></g>
  </g>,
}

/** 컵 캐릭터. stem, flavor, pair(토핑 둘) 중 하나가 있으면 토핑이 올라가고, 없으면 뚜껑 덮인 새 컵 */
export function Cup({ stem = null, flavor, pair, top, band: color, size = 160, steam = false, open = false, label }: { stem?: number | null; top?: ReactNode; band?: string; flavor?: Tab; pair?: [number, number]; open?: boolean; size?: number; steam?: boolean; label?: string }) {
  const band = color ? color : pair ? BAND[pair[0] >> 1] : flavor ? flavorOf(flavor).band : stem === null ? '#d93722' : BAND[stem >> 1]
  const band2 = pair ? BAND[pair[1] >> 1] : flavor && flavorOf(flavor).band2
  const topping = top ? top : pair ? <><g transform="translate(-10 15) scale(.82)">{TOPPINGS[pair[0]]}</g><g transform="translate(46 15) scale(.82)">{TOPPINGS[pair[1]]}</g></> : flavor && !open ? FLAVOR_TOPPINGS[flavor] : stem !== null ? TOPPINGS[stem] : null
  const sleepy = stem !== null && stem % 2 === 1
  return (
    <svg className="cup" width={size} height={size * 1.1} viewBox="0 0 200 220" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <ellipse cx="100" cy="209" rx="58" ry="7" fill={INK} opacity=".13" />
      {steam && (
        <g className="steam" fill="none" stroke="#fffdf5" strokeWidth="7" strokeLinecap="round">
          <path d="M40 52q-10-12 0-24t0-22" /><path d="M162 54q10-12 0-24t0-20" />
        </g>
      )}
      {(topping || open) && (
        <>
          <ellipse cx="100" cy="80" rx="66" ry="16" fill="#f6b04a" {...line} />
          <path d="M42 80q8-14 18 0t18 0 18 0 18 0 18 0 24 0" fill="none" stroke="#ffe7a3" strokeWidth="7" strokeLinecap="round" />
          {topping && <g className="topping">{topping}</g>}
        </>
      )}
      <path d="M34 80q66 22 132 0l-17 116q-1 9-10 10-39 5-78 0-9-1-10-10z" fill="#fffdf5" {...line} />
      <path d="M38.500 108q61.500 20 123 0l-9 62q-52 16-105 0z" fill={band} />
      {band2 && <path d="M100 118q31 0 61.500-10l-9 62q-26 8-52.500 8z" fill={band2} />}
      <path d="M38.500 108q61.500 20 123 0M47.500 170q52 16 105 0" fill="none" {...line} strokeWidth="3" />
      {!topping && !open && (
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

/** 단톡방 냄비. 들어온 사람의 토핑이 하나씩 꽂힌다(최대 12) */
export function Pot({ stems, width = 300 }: { stems: number[]; width?: number }) {
  const back = stems.slice(0, stems.length < 5 ? stems.length : Math.ceil(stems.length / 2)), front = stems.slice(back.length)
  const row = (list: number[], y: number, spread: number) => list.map((s, i) => {
    const x = 160 + (i - (list.length - 1) / 2) * Math.min(52, spread / Math.max(1, list.length))
    return <g key={`${y}-${i}`} transform={`translate(${x - 52} ${y}) scale(.52)`}>{TOPPINGS[s]}</g>
  })
  return (
    <svg className="cup pot" width={width} height={width * 0.72} viewBox="0 0 320 230" aria-hidden="true">
      <ellipse cx="160" cy="220" rx="104" ry="8" fill={INK} opacity=".13" />
      <g className="steam" fill="none" stroke="#fffdf5" strokeWidth="8" strokeLinecap="round"><path d="M46 52q-11-13 0-26t0-22" /><path d="M276 54q11-13 0-26t0-22" /></g>
      <path d="M34 122q-24-2-22 16t26 16M286 122q24-2 22 16t-26 16" fill="none" {...line} strokeWidth="9" />
      <ellipse cx="160" cy="92" rx="128" ry="26" fill="#f6b04a" {...line} />
      <path d="M46 92q14-13 29 0t29 0 29 0 29 0 29 0 29 0 29 0 22 0" fill="none" stroke="#ffe7a3" strokeWidth="8" strokeLinecap="round" />
      <g className="topping">{row(back, 40, 226)}{row(front, 56, 214)}</g>
      <path d="M32 92q128 44 256 0l-10 92q-3 24-28 27-90 9-180 0-25-3-28-27z" fill="#ffd95a" {...line} />
      <path d="M36 122q124 40 248 0" fill="none" stroke="#fff3d0" strokeWidth="7" strokeLinecap="round" />
      <g fill={INK}><circle cx="132" cy="166" r="8" /><circle cx="188" cy="166" r="8" /><circle cx="135" cy="163" r="2.500" fill="#fff" /><circle cx="191" cy="163" r="2.500" fill="#fff" /><path d="M150 173q10 11 20 0" fill="none" {...line} /></g>
      <ellipse cx="112" cy="180" rx="9" ry="5.500" fill="#f07f98" opacity=".6" /><ellipse cx="208" cy="180" rx="9" ry="5.500" fill="#f07f98" opacity=".6" />
    </svg>
  )
}


export function ShareIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 15V3M7.500 7 12 2.800 16.500 7M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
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
