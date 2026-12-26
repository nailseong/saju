import { DAY, DEFAULT_PLACE, localOffsetSec } from './calendar'
import { chartFromSajuDay, traitsOf, type Chart, type Traits } from './saju'

/**
 * 비교 집단. 실제 이용자가 아니라, 조건에 맞는 "모든 생년월일시 조합"을 하나씩 계산한 분포다.
 * 날짜와 시간대가 모두 같은 비율로 태어난다고 가정한다.
 */
export type Lens = 'age' | 'animal' | 'hour' | 'nature'

/** 비교의 기준이 되는 나. 초대 링크로 온 사람은 birthYear와 hourB를, 친구가 보여준 결과는 띠까지 모른다 */
export type Self = { yearB: number | null; dayS: number; timed: boolean; hourB: number | null; birthYear: number | null }

export const lensesOf = (me: Self): Lens[] => [
  ...(me.birthYear !== null ? ['age' as const] : []), ...(me.yearB !== null ? ['animal' as const] : []), ...(me.hourB !== null ? ['hour' as const] : []), 'nature',
]

const LOCAL = localOffsetSec(DEFAULT_PLACE)
const SPAN: [number, number] = [1960, 2019] // 띠·생시·기운 비교에 쓰는 출생 연도

function eachPeer(lens: Lens, me: Self, visit: (c: Chart, t: Traits) => void): number {
  const [from, to] = lens === 'age' && me.birthYear !== null ? [me.birthYear, me.birthYear] : SPAN
  const first = Date.UTC(from, 0, 1) / 1000 / DAY
  const last = Date.UTC(to, 11, 31) / 1000 / DAY
  const hours: (number | null)[] = !me.timed ? [null] : lens === 'hour' ? [me.hourB] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
  let size = 0
  for (let day = first; day <= last; day++) {
    if (lens === 'nature' && (((day + 17) % 10) + 10) % 10 !== me.dayS) continue
    // 띠가 맞는 해와 그 다음 해 초(입춘 전)만 보면 된다
    if (lens === 'animal') {
      const gap = (((new Date(day * DAY * 1000).getUTCFullYear() - 4 - me.yearB!) % 12) + 12) % 12
      if (gap > 1) continue
    }
    for (const h of hours) {
      const c = chartFromSajuDay(day, h, day * DAY + (h ?? 6) * 7200 - LOCAL)
      if (lens === 'animal' && c.year.b !== me.yearB) continue
      size++
      visit(c, traitsOf(c))
    }
  }
  return size
}

/** 갈래마다 몇 %인지. key는 0..n-1 */
export function shareBy(lens: Lens, me: Self, n: number, key: (c: Chart, t: Traits) => number): number[] {
  const count = new Array<number>(n).fill(0)
  const size = eachPeer(lens, me, (c, t) => { count[key(c, t)]++ })
  return count.map((x) => (x / size) * 100)
}

export const binOf = (score: number) => Math.min(12, Math.floor((score - 35) / 5))
export type Rank = { histogram: number[]; rank: number } // 35점부터 5점 단위 13칸, 100명 중 순위

/** 점수를 매겨 줄 세웠을 때 내 점수의 자리. 동점은 절반만 앞선 것으로 센다 */
export function rankBy(lens: Lens, me: Self, mine: number, score: (c: Chart, t: Traits) => number): Rank {
  const histogram = new Array<number>(13).fill(0)
  let above = 0, tie = 0
  const size = eachPeer(lens, me, (c, t) => {
    const s = score(c, t)
    histogram[binOf(s)]++
    if (s > mine) above++
    else if (s === mine) tie++
  })
  return { histogram, rank: Math.min(100, Math.max(1, Math.round(((above + tie / 2) / size) * 100))) }
}
