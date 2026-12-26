import { relationOf, type Relation } from './fortune'
import { stemElement, type Chart, type Traits } from './saju'

/** 일간끼리의 사이. give는 내가 챙기는 쪽, take는 챙김 받는 쪽, lead는 내가 이끄는 쪽, follow는 그 반대 */
export type Bond = 'union' | 'twin' | 'give' | 'take' | 'lead' | 'follow'
export type Match = { score: number; bond: Bond; day: Relation; iGet: number | null; theyGet: number | null }
type Person = { chart: Chart; traits: Traits }

const BOND_SCORE: Record<Bond, number> = { union: 18, twin: 3, give: 9, take: 9, lead: -3, follow: -3 }
const RELATION_SCORE: Record<Relation, number> = { pair: 13, trio: 10, same: 3, none: 0, friction: -6, awkward: -7, clash: -10 }

function bondOf(a: number, b: number): Bond {
  if (Math.abs(a - b) === 5) return 'union' // 천간합
  return (['twin', 'give', 'lead', 'follow', 'take'] as const)[(stemElement(b) - stemElement(a) + 5) % 5]
}

/** 나에게 없는 기운을 상대가 둘 이상 갖고 있으면 그 오행 */
const filledBy = (me: Traits, you: Traits) => me.lacking.find((e) => you.counts[e] >= 2) ?? null

export function matchOf(me: Person, you: Person): Match {
  const bond = bondOf(me.chart.day.s, you.chart.day.s)
  const day = relationOf(me.chart.day.b, you.chart.day.b)
  const iGet = filledBy(me.traits, you.traits), theyGet = filledBy(you.traits, me.traits)
  const raw =
    BOND_SCORE[bond] + RELATION_SCORE[day] + RELATION_SCORE[relationOf(me.chart.year.b, you.chart.year.b)] * 0.5 +
    (iGet !== null ? 6 : 0) + (theyGet !== null ? 6 : 0)
  return { score: Math.round(68 + 31 * Math.tanh((raw - 5) / 28)), bond, day, iGet, theyGet }
}
