import { STRONG_LINE, branchElement, stemElement, tenGodOfStem, yearPillar, type Chart, type Traits } from './saju'

/** 두 지지의 관계 */
export type Relation = 'clash' | 'pair' | 'trio' | 'friction' | 'awkward' | 'same' | 'none'

const isPunish = (a: number, b: number) =>
  [[2, 5, 8], [1, 10, 7], [0, 3]].some((set) => set.includes(a) && set.includes(b))
const AWKWARD = [7, 6, 9, 8, 11, 10, 1, 0, 3, 2, 5, 4] // 원진

export function relationOf(a: number, b: number): Relation {
  if (a === b) return 'same'
  if ((a - b + 12) % 12 === 6) return 'clash'
  if ((a + b) % 12 === 1) return 'pair'
  if ((a - b + 12) % 4 === 0) return 'trio'
  if (isPunish(a, b)) return 'friction'
  if (AWKWARD[a] === b) return 'awkward'
  return 'none'
}

/** 삼재: 1 들삼재, 2 눌삼재, 3 날삼재, 0 해당 없음 */
export function samjaeOf(animal: number, year: number): 0 | 1 | 2 | 3 {
  const start = [2, 11, 8, 5][animal % 4] // 신자진→인, 사유축→해, 인오술→신, 해묘미→사
  const k = (yearPillar(year).b - start + 12) % 12
  return k < 3 ? ((k + 1) as 1 | 2 | 3) : 0
}

export type Place = 'day' | 'month' | 'year' | 'hour'
export type Balance = { element: number; kind: 'fill' | 'over' | 'fine' }
export type Fortune = {
  year: number
  score: number
  god: number // 올해 천간의 십성
  balance: Balance
  meet: { relation: Relation; place: Place }
}

// 비겁, 식상, 재성, 관성, 인성
const FAVOR_STRONG = [-9, 9, 11, 6, -7]
const FAVOR_WEAK = [9, -5, -7, -11, 11]
const RELATION_SCORE: Record<Relation, number> = {
  pair: 8, trio: 6, same: -1, none: 0, awkward: -4, friction: -6, clash: -10,
}
const PLACES: [Place, number][] = [['day', 1], ['year', 0.7], ['month', 0.8], ['hour', 0.6]]
const NOTABLE: Relation[] = ['clash', 'pair', 'trio', 'friction', 'awkward', 'same']

export function fortuneOf(c: Chart, t: Traits, year: number): Fortune {
  const yp = yearPillar(year)
  const mine = stemElement(t.me)
  const favor = t.strong ? FAVOR_STRONG : FAVOR_WEAK
  const lean = 0.6 + Math.min(1, Math.abs(t.support - STRONG_LINE) * 2.4)
  const elements = [stemElement(yp.s), branchElement(yp.b)]

  let score = 0
  score += favor[(elements[0] - mine + 5) % 5] * lean
  score += favor[(elements[1] - mine + 5) % 5] * lean * 0.8
  for (const e of elements) score += [6, 2, 0, -4, -8][Math.min(4, t.counts[e])]

  let meet: Fortune['meet'] = { relation: 'none', place: 'day' }
  for (const [place, w] of PLACES) {
    const p = c[place]
    if (!p) continue
    const relation = relationOf(p.b, yp.b)
    score += RELATION_SCORE[relation] * w
    if (relation !== 'none' && (meet.relation === 'none' || NOTABLE.indexOf(relation) < NOTABLE.indexOf(meet.relation))) {
      meet = { relation, place }
    }
  }

  const empty = elements.find((e) => t.counts[e] === 0)
  const heavy = [...elements].sort((a, b) => t.counts[b] - t.counts[a])[0]
  const balance: Balance =
    empty !== undefined ? { element: empty, kind: 'fill' }
    : t.counts[heavy] >= 3 ? { element: heavy, kind: 'over' }
    : { element: elements[0], kind: 'fine' }

  return { year, score: Math.round(67 + 31 * Math.tanh(score / 36)), god: tenGodOfStem(t.me, yp.s), balance, meet }
}

/** 11월부터는 다음 해 운세를 본다 */
export const fortuneYear = (today: { y: number; m: number }) => (today.m >= 11 ? today.y + 1 : today.y)
