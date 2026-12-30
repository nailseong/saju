import { anglesOf, signOf } from './rise'
import { DAY, DEFAULT_PLACE, KOREAN_PLACES, birthToUtc, localOffsetSec, placeOf, solarTermAt, type Hm, type Ymd } from './calendar'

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

/** midnight: 날이 자시 시작이 아니라 자정에 바뀐다고 본다(야자시) */
export type Rule = { place: string; midnight: boolean }
const DEFAULT_RULE: Rule = { place: DEFAULT_PLACE, midnight: false }

export function sajuSlot(utc: number, place: string) {
  const shifted = utc + localOffsetSec(place) + 3600 // 자시 시작을 0시로 민다
  const dayNo = Math.floor(shifted / DAY)
  const sec = shifted - dayNo * DAY
  return { dayNo, branch: Math.floor(sec / 7200), beforeMidnight: sec < 3600 }
}

export function chartFromBirth(date: Ymd, time: Hm | null, rule: Rule = DEFAULT_RULE): Chart {
  if (!time) {
    return chartFromSajuDay(Date.UTC(date.y, date.m - 1, date.d) / 1000 / DAY, null, birthToUtc(date, { h: 12, mi: 0 }, rule.place))
  }
  const utc = birthToUtc(date, time, rule.place)
  const { dayNo, branch, beforeMidnight } = sajuSlot(utc, rule.place)
  const chart = chartFromSajuDay(dayNo, branch, utc)
  // 야자시: 일주는 그날 것을 쓰고, 시주의 천간은 다음 날 자시를 따른다
  return rule.midnight && beforeMidnight ? { ...chart, day: chartFromSajuDay(dayNo - 1, null, utc).day } : chart
}

export const isKorea = (place: string) => placeOf(place).id.startsWith('KR/')

/** 기준에 따라 결과가 갈리는 시각인지. 이때만 사용자에게 더 물어본다. */
export function ambiguityOf(date: Ymd, time: Hm, place: string): { place: boolean; midnight: boolean } {
  const utc = birthToUtc(date, time, place)
  // 외국은 고른 도시를 그대로 쓰고, 한국은 지역에 따라 시주나 상승궁이 갈릴 때만 묻는다
  const slots = new Set(isKorea(place) ? KOREAN_PLACES.map((p) => { const x = sajuSlot(utc, p.id); return (x.dayNo * 12 + x.branch) * 12 + signOf(anglesOf(utc, p.lng, p.lat)[0]) }) : [])
  return { place: slots.size > 1, midnight: sajuSlot(utc, place).beforeMidnight }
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
  power: number[] // 나를 뺀 오행별 세기의 비중. 태어난 계절과 지지 속 기운까지 센다. 친구가 보여준 결과에는 없다
  dominant: number
  lacking: number[]
  support: number // 나를 돕는 기운의 비중 0~1
  strong: boolean
}

/** 지장간 비율: 지지 속에 든 오행 [나무, 불, 흙, 쇠, 물]. 월률분야 30일 배분을 따른다. */
const HIDDEN: number[][] = [
  [0, 0, 0, 0, 1], [0, 0, 0.6, 0.1, 0.3], [0.53, 0.23, 0.24, 0, 0], [1, 0, 0, 0, 0], [0.3, 0, 0.6, 0, 0.1], [0, 0.53, 0.24, 0.23, 0],
  [0, 0.7, 0.3, 0, 0], [0.1, 0.3, 0.6, 0, 0], [0, 0, 0.23, 0.54, 0.23], [0, 0, 0, 1, 0], [0, 0.1, 0.6, 0.3, 0], [0.23, 0, 0.23, 0, 0.54],
]

export const STRONG_LINE = 0.42

export function traitsOf(c: Chart): Traits {
  const counts = [0, 0, 0, 0, 0]
  const weight = [0, 0, 0, 0, 0]
  const add = (el: number, w: number) => {
    counts[el]++
    weight[el] += w
  }
  const addBranch = (b: number, w: number) => {
    counts[branchElement(b)]++
    HIDDEN[b].forEach((part, el) => (weight[el] += part * w))
  }
  const mine = stemElement(c.day.s)
  add(stemElement(c.year.s), 1)
  addBranch(c.year.b, 1)
  add(stemElement(c.month.s), 1)
  addBranch(c.month.b, 3) // 태어난 계절이 가장 세다
  addBranch(c.day.b, 1.5)
  if (c.hour) {
    add(stemElement(c.hour.s), 1)
    addBranch(c.hour.b, 1)
  }
  const total = weight.reduce((a, b) => a + b, 0)
  const support = (weight[mine] + weight[(mine + 4) % 5]) / total
  const power = weight.map((w) => w / total)
  add(mine, 1)
  let dominant = 0
  for (let e = 1; e < 5; e++) {
    if (counts[e] > counts[dominant] || (counts[e] === counts[dominant] && weight[e] > weight[dominant])) dominant = e
  }
  // 모자란 기운은 일간을 낳아주는 순서부터 센다
  const lacking = [4, 0, 1, 2, 3].map((k) => (mine + k) % 5).filter((e) => counts[e] === 0)
  return { me: c.day.s, counts, power, dominant, lacking, support, strong: support >= STRONG_LINE }
}
