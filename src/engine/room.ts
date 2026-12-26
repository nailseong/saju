import { DAY } from './calendar'
import { matchOf, type Person } from './match'
import { chartFromSajuDay, traitsOf } from './saju'

export type PairScore = { a: number; b: number; score: number }
export type Room = {
  score: number // 모든 짝의 평균
  counts: number[] // 다 같이 섞은 오행 개수
  dominant: number
  lacking: number[]
  best: PairScore
  worst: PairScore
  center: number // 나머지 모두와 평균이 제일 높은 사람
}

/** 두 명 이상일 때 */
export function roomOf(people: Person[]): Room {
  const pairs = people.flatMap((x, a) => people.slice(a + 1).map((y, k): PairScore => ({ a, b: a + 1 + k, score: matchOf(x, y).score })))
  const counts = [0, 1, 2, 3, 4].map((e) => people.reduce((n, p) => n + p.traits.counts[e], 0))
  const sum = people.map((_, i) => pairs.reduce((n, p) => n + (p.a === i || p.b === i ? p.score : 0), 0))
  return {
    score: Math.round(pairs.reduce((n, p) => n + p.score, 0) / pairs.length), counts,
    dominant: counts.indexOf(Math.max(...counts)), lacking: [0, 1, 2, 3, 4].filter((e) => counts[e] === 0),
    best: pairs.reduce((x, p) => (p.score > x.score ? p : x)), worst: pairs.reduce((x, p) => (p.score < x.score ? p : x)),
    center: sum.indexOf(Math.max(...sum)),
  }
}

const ROOMS = 500, BINS = 9
const cache = new Map<number, number[]>()
/** 아무나 모인 같은 인원의 방 500개의 점수. 실제 이용자가 아니라 1960~2019년생을 무작위로 섞은 것이고, 매번 같은 값이 나온다 */
function randomRooms(size: number): number[] {
  const made = cache.get(size)
  if (made) return made
  let seed = 20270101
  const next = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n }
  const first = Date.UTC(1960, 0, 1) / 1000 / DAY, days = Date.UTC(2020, 0, 1) / 1000 / DAY - first
  const person = (): Person => {
    const day = first + next(days), hour = next(12), chart = chartFromSajuDay(day, hour, day * DAY + hour * 7200 - 8 * 3600)
    return { chart, traits: traitsOf(chart) }
  }
  const scores = Array.from({ length: ROOMS }, () => roomOf(Array.from({ length: size }, person)).score)
  cache.set(size, scores)
  return scores
}

/** 같은 인원의 방 100개 중 몇 번째인지와 점수 분포. at은 우리 방이 있는 칸 */
export function rankRoom(size: number, score: number): { rank: number; bins: number[]; at: number } {
  const all = randomRooms(size)
  const above = all.filter((s) => s > score).length + all.filter((s) => s === score).length / 2
  const low = Math.min(...all), step = (Math.max(...all) - low + 1) / BINS
  const bin = (s: number) => Math.min(BINS - 1, Math.max(0, Math.floor((s - low) / step)))
  const bins = new Array<number>(BINS).fill(0)
  for (const s of all) bins[bin(s)]++
  return { rank: Math.min(100, Math.max(1, Math.round((above / ROOMS) * 100))), bins, at: bin(score) }
}
