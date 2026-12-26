import { DAY, DEFAULT_PLACE, localOffsetSec } from './calendar'
import { fortuneOf } from './fortune'
import { chartFromSajuDay, traitsOf, type Chart, type Traits } from './saju'

/**
 * 비교 집단. 실제 이용자가 아니라, 조건에 맞는 "모든 생년월일시 조합"을 하나씩 계산한 분포다.
 * 날짜와 시간대가 모두 같은 비율로 태어난다고 가정한다.
 */
export type Lens = 'age' | 'animal' | 'hour' | 'nature'

export type Group = { key: number; share: number; avg: number; good: number; strong: boolean }
export type Cohort = {
  lens: Lens
  size: number
  avg: number
  histogram: number[] // 35점부터 5점 단위 13칸
  higherThan: number // 나보다 점수가 낮은 비율(%), 동점은 절반만 센다
  dominantShare: number[] // 가장 많은 기운별 비율(%)
  groups: Group[]
  myGroup: number
}

export const GOOD = 73 // '꽤 잘 풀려요' 이상
export const binOf = (score: number) => Math.min(12, Math.floor((score - 35) / 5))
const LOCAL = localOffsetSec(DEFAULT_PLACE)
const SPAN: [number, number] = [1960, 2019] // 띠·생시·기운 비교에 쓰는 출생 연도

/** 렌즈마다 다른 기준으로 이웃을 나눈다: 년생→일간×강약, 띠→계절, 생시→띠, 기운→가장 많은 오행 */
function groupKey(lens: Lens, c: Chart, t: Traits): number {
  if (lens === 'age') return c.day.s * 2 + +t.strong
  if (lens === 'animal') return Math.floor(((c.month.b + 10) % 12) / 3) // 0 봄 … 3 겨울
  if (lens === 'hour') return c.year.b
  return t.dominant
}

export function buildCohort(lens: Lens, me: Chart, birthYear: number, targetYear: number): Cohort {
  const [from, to] = lens === 'age' ? [birthYear, birthYear] : SPAN
  const first = Date.UTC(from, 0, 1) / 1000 / DAY
  const last = Date.UTC(to, 11, 31) / 1000 / DAY
  const hours: (number | null)[] =
    me.hour === null ? [null] : lens === 'hour' ? [me.hour.b] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]

  const myTraits = traitsOf(me)
  const myScore = fortuneOf(me, myTraits, targetYear).score
  const histogram = new Array<number>(13).fill(0)
  const dominant = [0, 0, 0, 0, 0]
  const bucket = new Map<number, { n: number; sum: number; strong: number; good: number }>()
  let size = 0, sum = 0, below = 0, tie = 0

  for (let day = first; day <= last; day++) {
    if (lens === 'nature' && (((day + 17) % 10) + 10) % 10 !== me.day.s) continue
    for (const h of hours) {
      const utc = day * DAY + (h ?? 6) * 7200 - LOCAL
      const c = chartFromSajuDay(day, h, utc)
      if (lens === 'animal' && c.year.b !== me.year.b) continue
      const t = traitsOf(c)
      const f = fortuneOf(c, t, targetYear)
      size++
      sum += f.score
      histogram[binOf(f.score)]++
      dominant[t.dominant]++
      if (f.score < myScore) below++
      else if (f.score === myScore) tie++
      const key = groupKey(lens, c, t)
      let g = bucket.get(key)
      if (!g) bucket.set(key, (g = { n: 0, sum: 0, strong: 0, good: 0 }))
      g.n++
      g.sum += f.score
      if (f.score >= GOOD) g.good++
      if (t.strong) g.strong++
    }
  }

  const groups = [...bucket].map(([key, g]) => ({
    key,
    share: (g.n / size) * 100,
    avg: Math.round(g.sum / g.n),
    good: (g.good / g.n) * 100,
    strong: g.strong * 2 >= g.n,
  }))
  return {
    lens,
    size,
    avg: Math.round(sum / size),
    histogram,
    higherThan: ((below + tie / 2) / size) * 100,
    dominantShare: dominant.map((n) => (n / size) * 100),
    groups: groups.sort((a, b) => b.avg - a.avg || b.share - a.share),
    myGroup: groupKey(lens, me, myTraits),
  }
}
