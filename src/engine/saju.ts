import { DAY, LMT_OFFSET_SEC, seoulToUtc, solarTermAt, type Hm, type Ymd } from './calendar'

export type Pillar = { s: number; b: number } // 천간 0~9, 지지 0~11
export type Chart = { sajuYear: number; year: Pillar; month: Pillar; day: Pillar; hour: Pillar | null }

export const STEMS = '갑을병정무기경신임계'
export const BRANCHES = '자축인묘진사오미신유술해'
export const STEMS_HANJA = '甲乙丙丁戊己庚辛壬癸'
export const BRANCHES_HANJA = '子丑寅卯辰巳午未申酉戌亥'

/** 오행: 0 나무, 1 불, 2 흙, 3 쇠, 4 물 */
export const stemElement = (s: number) => s >> 1
const BRANCH_ELEMENT = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4]
export const branchElement = (b: number) => BRANCH_ELEMENT[b]
/** 지지 본기의 음양 (0 양, 1 음). 자·오는 음, 사·해는 양으로 쓴다. */
const BRANCH_YIN = [1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 0]

export const yearPillar = (sajuYear: number): Pillar => ({
  s: (((sajuYear - 4) % 10) + 10) % 10,
  b: (((sajuYear - 4) % 12) + 12) % 12,
})

/** 사주 날짜 번호(1970-01-01 = 0)와 시지로 사주를 세운다. hourBranch가 null이면 세 기둥만 */
export function chartFromSajuDay(dayNo: number, hourBranch: number | null, utcSec: number): Chart {
  const { sajuYear, monthBranch } = solarTermAt(utcSec)
  const year = yearPillar(sajuYear)
  const monthNo = (monthBranch + 10) % 12 // 인월 = 0
  const idx = (((dayNo + 17) % 60) + 60) % 60
  const day = { s: idx % 10, b: idx % 12 }
  return {
    sajuYear,
    year,
    month: { s: ((year.s % 5) * 2 + 2 + monthNo) % 10, b: monthBranch },
    day,
    hour: hourBranch === null ? null : { s: ((day.s % 5) * 2 + hourBranch) % 10, b: hourBranch },
  }
}

export function chartFromBirth(date: Ymd, time: Hm | null): Chart {
  if (!time) {
    return chartFromSajuDay(Date.UTC(date.y, date.m - 1, date.d) / 1000 / DAY, null, seoulToUtc(date, { h: 12, mi: 0 }))
  }
  const utc = seoulToUtc(date, time)
  const shifted = utc + LMT_OFFSET_SEC + 3600 // 자시 시작을 0시로 민다
  const dayNo = Math.floor(shifted / DAY)
  return chartFromSajuDay(dayNo, Math.floor((shifted - dayNo * DAY) / 7200), utc)
}

/** 십성: 0 비견 1 겁재 2 식신 3 상관 4 편재 5 정재 6 편관 7 정관 8 편인 9 정인 */
export function tenGodOfStem(dayStem: number, s: number): number {
  return tenGod(dayStem, stemElement(s), s % 2)
}
export function tenGodOfBranch(dayStem: number, b: number): number {
  return tenGod(dayStem, branchElement(b), BRANCH_YIN[b])
}
function tenGod(dayStem: number, element: number, yin: number): number {
  const group = (element - stemElement(dayStem) + 5) % 5
  return group * 2 + (dayStem % 2 === yin ? 0 : 1)
}

export type Traits = {
  me: number // 일간
  counts: number[] // 오행별 글자 수
  dominant: number
  lacking: number[]
  support: number // 나를 돕는 기운의 비중 0~1
  strong: boolean
}

export const STRONG_LINE = 0.42

export function traitsOf(c: Chart): Traits {
  const counts = [0, 0, 0, 0, 0]
  const weight = [0, 0, 0, 0, 0]
  const add = (el: number, w: number) => {
    counts[el]++
    weight[el] += w
  }
  const mine = stemElement(c.day.s)
  add(stemElement(c.year.s), 1)
  add(branchElement(c.year.b), 1)
  add(stemElement(c.month.s), 1)
  add(branchElement(c.month.b), 3) // 태어난 계절이 가장 세다
  add(branchElement(c.day.b), 1.5)
  if (c.hour) {
    add(stemElement(c.hour.s), 1)
    add(branchElement(c.hour.b), 1)
  }
  const total = weight.reduce((a, b) => a + b, 0)
  const support = (weight[mine] + weight[(mine + 4) % 5]) / total
  add(mine, 1)
  let dominant = 0
  for (let e = 1; e < 5; e++) {
    if (counts[e] > counts[dominant] || (counts[e] === counts[dominant] && weight[e] > weight[dominant])) dominant = e
  }
  // 모자란 기운은 일간을 낳아주는 순서부터 센다
  const lacking = [4, 0, 1, 2, 3].map((k) => (mine + k) % 5).filter((e) => counts[e] === 0)
  return { me: c.day.s, counts, dominant, lacking, support, strong: support >= STRONG_LINE }
}
