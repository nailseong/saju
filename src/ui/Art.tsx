import type { ReactNode } from 'react'
import { Cup } from './Cup'

// 별자리, 자미두수 별, 타로 카드 그림. 컵 위 토핑은 가운데 x=100, 국물 높이 y≈78에 맞춘다
const INK = '#33201a'
const L = { stroke: INK, strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const no = { fill: 'none' } as const
const star = (x: number, y: number, r: number, fill = '#ffd95a') =>
  <path d={`M${x} ${y - r}l${r * 0.3} ${r * 0.65} ${r * 0.7} ${r * 0.1}-${r * 0.5} ${r * 0.5} ${r * 0.12} ${r * 0.7}-${r * 0.62}-${r * 0.35}-${r * 0.62} ${r * 0.35} ${r * 0.12}-${r * 0.7}-${r * 0.5}-${r * 0.5} ${r * 0.7}-${r * 0.1}z`} fill={fill} />

const ZODIAC: { band: string; top: ReactNode }[] = [
  { band: '#ee5a3d', top: <><path d="M66 78c-4-34 12-48 34-48s38 14 34 48z" fill="#fffdf5" /><path d="M78 40q8-14 22-12t22 12q-10 8-22 4-12 4-22-4z" fill="#fff3d0" /><path d="M88 54v4M112 54v4" {...no} /><path d="M66 60C36 62 34 24 60 26c16 2 14 24 0 20M134 60c30 2 32-36 6-34-16 2-14 24 0 20" {...no} strokeWidth="11" /><path d="M66 60C36 62 34 24 60 26c16 2 14 24 0 20M134 60c30 2 32-36 6-34-16 2-14 24 0 20" {...no} stroke="#d9a45c" strokeWidth="5" /></> },
  { band: '#8a6a45', top: <><path d="M64 44Q40 44 42 16q20 4 32 22M136 44q24 0 22-28-20 4-32 22" fill="#fff3d0" /><path d="M62 80c-6-34 10-48 38-48s44 14 38 48z" fill="#a9683c" /><path d="M86 34q4 12 14 12t14-12" fill="#6f4224" /><path d="M82 54v4M118 54v4" {...no} /></> },
  { band: '#e3a02f', top: <><circle cx="78" cy="52" r="25" fill="#ffd95a" /><circle cx="122" cy="52" r="25" fill="#8fd16f" /><path d="M70 50v4M86 50v4M114 50v4M130 50v4M74 62q4 4 8 0M118 62q4 4 8 0" {...no} /><path d="M78 27q0-14 10-16M122 27q0-14-10-16" {...no} /></> },
  { band: '#7aa7c7', top: <><path d="M62 78c-4-24 14-36 38-36s42 12 38 36z" fill="#ff8a6b" /><path d="M64 60Q44 52 46 32M136 60q20-8 18-28" {...no} /><path d="M46 34q-16-4-12-20l10 8 8-12q12 14-6 24zM154 34q16-4 12-20l-10 8-8-12q-12 14 6 24z" fill="#ff8a6b" /><circle cx="88" cy="38" r="5" fill="#fff" /><circle cx="112" cy="38" r="5" fill="#fff" /></> },
  { band: '#f0892e', top: <><path d="M100 6l12 12 17-4 2 17 16 8-8 15 8 15-14 11H67L53 69l8-15-8-15 16-8 2-17 17 4z" fill="#e58a2c" /><path d="M72 80c-4-28 6-42 28-42s32 14 28 42z" fill="#ffd95a" /><path d="M90 56v4M110 56v4M94 68q6 6 12 0" {...no} /></> },
  { band: '#7fb24a', top: <><path d="M100 82V22" {...no} /><path d="M100 26q-10-8 0-20 10 12 0 20zM98 42Q80 42 78 26q18 0 20 16zM102 42q18 0 20-16-18 0-20 16zM98 60Q78 60 76 44q20 0 22 16zM102 60q20 0 22-16-20 0-22 16z" fill="#ffc93c" /></> },
  { band: '#d58fb4', top: <><path d="M100 80V18M56 30h88" {...no} strokeWidth="5" /><path d="M56 30 42 58h28zM144 30l-14 28h28z" fill="#fff3d0" /><path d="M40 58h32q-4 12-16 12T40 58zM128 58h32q-4 12-16 12t-16-12z" fill="#ffd95a" /><circle cx="100" cy="16" r="7" fill="#ee5a3d" /></> },
  { band: '#7a3550', top: <><path d="M70 82C60 60 78 52 92 58s28-2 22-18-28-8-24-22" {...no} strokeWidth="17" /><path d="M70 82C60 60 78 52 92 58s28-2 22-18-28-8-24-22" {...no} stroke="#b4476a" strokeWidth="9" /><path d="M78 20 92 2l10 20q-12 6-24-2z" fill="#ffd95a" /></> },
  { band: '#6b5bd0', top: <><path d="M88 6V84" {...no} strokeWidth="3" /><path d="M88 6q54 38 0 78" {...no} strokeWidth="11" /><path d="M88 6q54 38 0 78" {...no} stroke="#c9b5ff" strokeWidth="4" /><path d="M54 42h84" {...no} strokeWidth="5" /><path d="M136 30l20 12-20 12zM62 42l-10-10H40l10 10-10 10h12z" fill="#ee5a3d" /></> },
  { band: '#4b5a6b', top: <><path d="M80 40Q54 34 60 4q24 8 32 32M120 40q26-6 20-36-24 8-32 32" fill="#94a3b8" /><path d="M68 80c-2-30 8-46 32-46s34 16 32 46z" fill="#e8e2d6" /><path d="M94 66q6 16 12 0" fill="#fff" /><path d="M86 54v3M114 54v3" {...no} /></> },
  { band: '#3f86d1', top: <><path d="M66 26h48l-6 14q24 22 2 42H70q-22-20 2-42z" fill="#8cc8f0" transform="rotate(16 100 60)" /><path d="M120 34q16 0 14 16t14 16M134 26q16 0 16 14" {...no} stroke="#3f86d1" strokeWidth="6" /></> },
  { band: '#5aa7a0', top: <><path d="M52 44q20-24 46 0-26 24-46 0zM52 44 38 32v24z" fill="#8fd6cf" /><path d="M148 64q-20-24-46 0 26 24 46 0zM148 64l14-12v24z" fill="#f2a0b5" /><circle cx="84" cy="42" r="3" fill={INK} /><circle cx="116" cy="62" r="3" fill={INK} /></> },
]
const STARS: { band: string; top: ReactNode }[] = [
  { band: '#8d5bc0', top: <><path d="M56 76 48 26l28 20 24-34 24 34 28-20-8 50z" fill="#ffd95a" /><circle cx="100" cy="58" r="7" fill="#ee3f2b" /><circle cx="74" cy="62" r="4" fill="#3f86d1" /><circle cx="126" cy="62" r="4" fill="#3f86d1" /></> },
  { band: '#4c9f8a', top: <><path d="M100 80 44 40q56-52 112 0z" fill="#bfe6d4" /><path d="M100 80 66 24M100 80V14M100 80l34-56" {...no} /></> },
  { band: '#f0892e', top: <><path d="M100 4v12M58 20l9 9M142 20l-9 9M42 56h13M145 56h13" {...no} strokeWidth="6" /><circle cx="100" cy="54" r="32" fill="#ffb52e" /><path d="M88 50v4M112 50v4M92 62q8 8 16 0" {...no} /></> },
  { band: '#7f8fa6', top: <><rect x="56" y="26" width="88" height="56" rx="8" fill="#cbd5e1" /><circle cx="100" cy="54" r="15" fill="#ffd95a" /><path d="M100 54V44M100 54l8 5M132 40v8M132 60v8" {...no} /></> },
  { band: '#f2a65a', top: <><path d="M70 80 78 38h44l8 42z" fill="#ffe7a3" /><path d="M76 48q2-14 24-14t24 14q-8 12-14 2-8 14-16 0-8 10-18-2z" fill="#a9683c" /><circle cx="100" cy="22" r="10" fill="#ee3f2b" /><path d="M102 12q4-8 12-8" {...no} /></> },
  { band: '#c8385a', top: <><path d="M100 82V54M100 72q-18 2-20-12 16-2 20 12z" fill="#5fb35f" /><circle cx="100" cy="36" r="27" fill="#e8476a" /><path d="M100 36q-8-10 4-12t12 12-14 16-20-14 16-22" {...no} /></> },
  { band: '#a77b3b', top: <><path d="M52 80V44l48-30 48 30v36z" fill="#d9a45c" /><path d="M44 48l56-36 56 36" {...no} strokeWidth="7" /><path d="M82 80V56h36v24z" fill="#fff3d0" /><path d="M100 56v24" {...no} /></> },
  { band: '#5b6bb8', top: <><path d="M116 10a36 36 0 1 0 20 54 30 30 0 0 1-20-54z" fill="#ffe7a3" />{star(142, 26, 11)}<path d="M84 50q4 4 8 0" {...no} /></> },
  { band: '#e0588f', top: <><path d="M100 82C58 74 56 36 84 30q10-2 16 8 6-10 16-8c28 6 26 44-16 52z" fill="#ffb3a7" /><path d="M100 38q-6 20 0 42" {...no} /><path d="M100 34q-2-22 22-24 2 20-22 24z" fill="#5fb35f" /></> },
  { band: '#3b4a5a', top: <><path d="M50 18h78q12 0 12 12v24q0 12-12 12H96L78 82V66H50q-12 0-12-12V30q0-12 12-12z" fill="#fffdf5" /><path d="M66 34v8M88 34v8M110 34v8M66 52h.1M88 52h.1M110 52h.1" {...no} strokeWidth="6" /></> },
  { band: '#2f7d6b', top: <><path d="M84 44q-10-34 16-36 26 2 16 36z" fill="#d93722" /><path d="M62 48h76v18H62z" fill="#d93722" /><path d="M58 66h84v16H58z" fill="#fff3d0" /></> },
  { band: '#6d8f4e', top: <><path d="M100 82V40" {...no} strokeWidth="6" /><path d="M42 48q10-38 58-38t58 38q-14-10-29 0-14-10-29 0-15-10-29 0-15-10-29 0z" fill="#8fd16f" /></> },
  { band: '#b0342c', top: <><path d="m100 80-8-50 8-26 8 26z" fill="#cbd5e1" /><path d="M76 78 58 30l2-18 14 14 16 48zM124 78l18-48-2-18-14 14-16 48z" fill="#94a3b8" /></> },
  { band: '#d9622b', top: <><path d="M44 62h112l-16 22H60z" fill="#a9683c" /><path d="M100 60C74 52 80 30 94 24c0 8 6 8 6 0 0-8-4-12 2-20 4 18 26 24 22 42-2 10-12 14-24 14z" fill="#ff8a3d" /><path d="M100 60q-12-8 0-22 12 14 0 22z" fill="#ffe07a" /></> },
]
type Kind = { sign: number } | { mind: number }
/** 별자리(sign) 또는 자미두수 별(mind)을 얹은 컵 */
export function StarCup({ size = 150, steam = false, label, ...k }: Kind & { size?: number; steam?: boolean; label?: string }) {
  const a = 'sign' in k ? ZODIAC[k.sign] : STARS[k.mind]
  return <Cup top={<g {...L} transform="translate(0 9)">{a.top}</g>} band={a.band} size={size} steam={steam} label={label} />
}

/** 타로 그림. 100x120 안에 그린다 */
const CARD: { bg: string; art: ReactNode }[] = [
  { bg: '#ffe9a8', art: <><path d="M0 100 58 92 70 120H0z" fill="#d9a45c" /><circle cx="40" cy="52" r="11" fill="#fff3d0" /><path d="M32 92 36 64h10l6 28zM46 66l18-12M30 60 18 44" fill="#5fb35f" /><circle cx="15" cy="40" r="8" fill="#ee5a3d" /><circle cx="82" cy="24" r="11" fill="#ffb52e" /></> },
  { bg: '#ffd0c4', art: <><path d="M16 84h68v10H16z" fill="#a9683c" /><path d="M22 94v18M78 94v18" /><path d="M24 84V68h12v16zM62 66l8 18M50 84V62" fill="#8cc8f0" /><circle cx="50" cy="56" r="6" fill="#ffd95a" /><path d="M34 26c0-14 14-14 16 0s16 14 16 0-14-14-16 0-16 14-16 0z" fill="none" /></> },
  { bg: '#cfe0f7', art: <><path d="M16 20h12v92H16z" fill="#fffdf5" /><path d="M72 20h12v92H72z" fill="#4b5a6b" /><path d="M62 38a19 19 0 1 0 0 32 22 22 0 0 1 0-32z" fill="#ffe7a3" /><path d="M36 84h28v16H36zM50 84v16" fill="#fffdf5" /></> },
  { bg: '#d9efc2', art: <><path d="M50 108C16 92 18 60 38 58q8 0 12 8 4-8 12-8c20 2 22 34-12 50z" fill="#f07f98" /><path d="M28 44 26 24l14 10 10-16 10 16 14-10-2 20z" fill="#ffd95a" /></> },
  { bg: '#ffc9b3', art: <><path d="M26 108V48h48v60zM18 74h64v12H18z" fill="#b0342c" /><path d="M32 38 30 16l12 10 8-14 8 14 12-10-2 22z" fill="#ffd95a" /><path d="M50 52v18" /></> },
  { bg: '#ece3ff', art: <><path d="M50 14v94M32 34h36M26 52h48" fill="none" strokeWidth="7" /><path d="M20 112q0-22 14-22t14 22M52 112q0-22 14-22t14 22" fill="#c9b5ff" /></> },
  { bg: '#ffdbe2', art: <><circle cx="50" cy="24" r="12" fill="#ffb52e" /><circle cx="30" cy="66" r="11" fill="#fff3d0" /><circle cx="70" cy="66" r="11" fill="#fff3d0" /><path d="M16 110q0-30 14-30t14 30M56 110q0-30 14-30t14 30" fill="#8fd16f" /><path d="M50 58q-10-8-5-14 4-2 5 3 1-5 5-3 5 6-5 14z" fill="#ee3f2b" /></> },
  { bg: '#cdeaf0', art: <><path d="M20 54h60v36H20z" fill="#3f86d1" /><path d="M20 54 28 22h44l8 32" fill="#ffd95a" /><circle cx="30" cy="96" r="12" fill="#fffdf5" /><circle cx="70" cy="96" r="12" fill="#fffdf5" />{star(50, 72, 13)}</> },
  { bg: '#ffe0ad', art: <><circle cx="50" cy="66" r="34" fill="#e58a2c" /><circle cx="50" cy="68" r="22" fill="#ffd95a" /><path d="M42 64v4M58 64v4M44 78q6 6 12 0" fill="none" /><path d="M36 20c0-12 12-12 14 0s14 12 14 0-12-12-14 0-14 12-14 0z" fill="none" /></> },
  { bg: '#c9cfe0', art: <><path d="M28 112q-2-62 22-76 24 14 22 76z" fill="#7f8fa6" /><circle cx="50" cy="52" r="10" fill="#fff3d0" /><path d="M78 40v72" /><path d="M10 58h18v24H10zM19 58V46" fill="#ffd95a" /></> },
  { bg: '#ffe6b8', art: <><circle cx="50" cy="62" r="38" fill="#e3a02f" /><circle cx="50" cy="62" r="24" fill="#fffdf5" /><circle cx="50" cy="62" r="6" fill="#ee5a3d" /><path d="M50 24v76M12 62h76M23 35l54 54M77 35 23 89" fill="none" strokeWidth="3" /></> },
  { bg: '#dfe8ef', art: <><path d="M50 16v88M20 32h60" fill="none" strokeWidth="5" /><path d="M8 66 20 32l12 34q-12 12-24 0zM68 66l12-34 12 34q-12 12-24 0z" fill="#ffd95a" /><path d="M32 106h36" strokeWidth="7" /></> },
  { bg: '#d3ead9', art: <><path d="M14 18h72" strokeWidth="8" /><path d="M50 20v20" /><path d="M42 40h16v34H42zM58 44l16 10-14 10" fill="#5fb35f" /><circle cx="50" cy="86" r="12" fill="#fff3d0" /><circle cx="50" cy="86" r="22" fill="none" stroke="#ffb52e" /></> },
  { bg: '#e5dcd2', art: <><path d="M10 104h80" /><path d="M50 104V60" /><path d="M50 78q-18 0-18-16 18 0 18 16zM50 70q18 0 18-16-18 0-18 16z" fill="#8fd16f" /><path d="M50 50q-14-6-10-20 8-2 10 6 2-8 10-6 4 14-10 20z" fill="#fffdf5" /><path d="M18 40a16 16 0 0 1 26-22M82 40a16 16 0 0 0-26-22" fill="none" stroke="#94a3b8" /></> },
  { bg: '#d6ecf5', art: <><path d="M12 28h28l-6 26H18z" fill="#ee5a3d" /><path d="M60 72h28l-6 32H66z" fill="#3f86d1" /><path d="M36 44q30-8 36 28" fill="none" stroke="#3f86d1" strokeWidth="7" /></> },
  { bg: '#e9c3c7', art: <><path d="M24 40Q12 34 18 12q14 4 18 18M76 40q12-6 6-28-14 4-18 18" fill="#94a3b8" /><path d="M22 70c-2-28 10-42 28-42s30 14 28 42q-8 26-28 26T22 70z" fill="#c8385a" /><path d="M36 56l8 5M64 56l-8 5M38 74q12 12 24 0z" fill="#fffdf5" /></> },
  { bg: '#c8c6dd', art: <><path d="M32 112V38h36v74z" fill="#94a3b8" /><path d="M28 38v-14h10v8h8v-8h8v8h8v-8h10v14z" fill="#7f8fa6" /><path d="M78 4 58 44h16L56 78" fill="none" stroke="#ffb52e" strokeWidth="8" /><path d="M44 58h10v14H44z" fill="#ffd95a" /></> },
  { bg: '#bcd9f2', art: <>{star(50, 38, 28)}{star(18, 20, 9, '#fffdf5')}{star(84, 18, 9, '#fffdf5')}{star(16, 58, 8, '#fffdf5')}{star(86, 56, 8, '#fffdf5')}<path d="M10 96q10-10 20 0t20 0 20 0 20 0" fill="none" stroke="#3f86d1" strokeWidth="7" /></> },
  { bg: '#b9c1ea', art: <><circle cx="50" cy="36" r="24" fill="#ffe7a3" /><path d="M56 14a24 24 0 0 0 0 44" fill="none" /><path d="M10 112 24 80l10 32zM90 112 76 80l-10 32z" fill="#4b5a6b" /><path d="M50 112q-14-14 0-24t0-22" fill="none" stroke="#fffdf5" strokeWidth="6" /></> },
  { bg: '#fff0b0', art: <><path d="M50 8v12M50 88v12M8 54h12M80 54h12M20 24l9 9M80 24l-9 9M20 84l9-9M80 84l-9-9" strokeWidth="6" /><circle cx="50" cy="54" r="26" fill="#ffb52e" /><path d="M42 50v4M58 50v4M42 62q8 8 16 0" fill="none" /></> },
  { bg: '#f7d9c8', art: <><path d="M20 24 62 40l-8 14z" fill="#ffd95a" /><path d="M62 34l18 4-10 26-20-8z" fill="#ffd95a" /><path d="M22 112q0-24 12-24t12 24M54 112q0-24 12-24t12 24" fill="#8cc8f0" /><circle cx="34" cy="80" r="8" fill="#fff3d0" /><circle cx="66" cy="80" r="8" fill="#fff3d0" /></> },
  { bg: '#d5efd6', art: <><ellipse cx="50" cy="62" rx="36" ry="46" fill="none" stroke="#33201a" strokeWidth="12" /><ellipse cx="50" cy="62" rx="36" ry="46" fill="none" stroke="#5fb35f" strokeWidth="6" /><circle cx="50" cy="62" r="20" fill="#8cc8f0" /><path d="M36 56q10-8 16 0t14 2M40 74q8-6 16-2" fill="none" stroke="#5fb35f" strokeWidth="6" /></> },
]
const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI']
export function TarotCard({ n, name, width = 128 }: { n: number; name: string; width?: number }) {
  return (
    <svg className="tarot" width={width} height={width * 1.6} viewBox="0 0 120 192" role="img" aria-label={`타로 카드 ${name}`}>
      <rect x="2" y="2" width="116" height="188" rx="12" fill="#fffdf5" stroke={INK} strokeWidth="4" />
      <rect x="10" y="26" width="100" height="132" rx="6" fill={CARD[n].bg} />
      <g transform="translate(10 32)" {...L} strokeWidth="3.500">{CARD[n].art}</g>
      <rect x="10" y="26" width="100" height="132" rx="6" fill="none" stroke={INK} strokeWidth="2.500" />
      <text x="60" y="20" textAnchor="middle" fontSize="13" fontWeight="700" fill={INK}>{ROMAN[n]}</text>
      <text x="60" y="179" textAnchor="middle" fontSize={name.length > 6 ? 12 : 16} fill={INK} className="jua">{name}</text>
    </svg>
  )
}
