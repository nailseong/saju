import { relationOf, type Relation } from './fortune'
import { stemElement, type Pillar, type Traits } from './saju'

/** 일간끼리의 사이. give는 내가 챙기는 쪽, take는 챙김 받는 쪽, lead는 내가 이끄는 쪽, follow는 그 반대 */
export type Bond = 'union' | 'twin' | 'give' | 'take' | 'lead' | 'follow'
/** 점수를 크게 올리거나 깎은 것 */
export type Reason = 'union' | 'care' | 'rule' | 'day' | 'zodiac' | 'fill'
export type Match = { up: Reason[]; down: Reason[]; score: number; bond: Bond; day: Relation; iGet: number | null; theyGet: number | null }
/** 궁합 계산에 필요한 만큼만. 초대 링크에도 이만큼만 담는다 */
export type Person = { chart: { day: Pillar; year: { b: number } }; traits: Pick<Traits, 'me' | 'counts' | 'lacking'> }

const BOND_SCORE: Record<Bond, number> = { union: 18, twin: 3, give: 9, take: 9, lead: -3, follow: -3 }
const RELATION_SCORE: Record<Relation, number> = { pair: 13, trio: 10, same: 3, none: 0, friction: -6, awkward: -7, clash: -10 }

export function bondOf(a: number, b: number): Bond {
  if (Math.abs(a - b) === 5) return 'union' // 천간합
  return (['twin', 'give', 'lead', 'follow', 'take'] as const)[(stemElement(b) - stemElement(a) + 5) % 5]
}

/** 나에게 없는 기운을 상대가 둘 이상 갖고 있으면 그 오행 */
const filledBy = (me: Person['traits'], you: Person['traits']) => me.lacking.find((e) => you.counts[e] >= 2) ?? null

/** couple이면 배우자 자리(일지)를 더 크게, 띠는 더 작게 본다 */
export function matchOf(me: Person, you: Person, couple = false): Match {
  const bond = bondOf(me.chart.day.s, you.chart.day.s)
  const day = relationOf(me.chart.day.b, you.chart.day.b)
  const iGet = filledBy(me.traits, you.traits), theyGet = filledBy(you.traits, me.traits)
  const zodiac = relationOf(me.chart.year.b, you.chart.year.b)
  const parts: [Reason, number][] = [
    [bond === 'union' ? 'union' : bond === 'give' || bond === 'take' ? 'care' : 'rule', bond === 'twin' ? 0 : BOND_SCORE[bond]],
    ['day', RELATION_SCORE[day]], ['zodiac', RELATION_SCORE[zodiac]], ['fill', iGet !== null || theyGet !== null ? 6 : 0],
  ]
  const raw =
    BOND_SCORE[bond] + RELATION_SCORE[day] * (couple ? 1.5 : 1) + RELATION_SCORE[zodiac] * (couple ? 0.25 : 0.5) +
    (iGet !== null ? 6 : 0) + (theyGet !== null ? 6 : 0)
  return { up: parts.filter(([, n]) => n >= 6).map(([r]) => r), down: parts.filter(([, n]) => n < 0).map(([r]) => r), score: Math.round(68 + 31 * Math.tanh((raw - 5) / 28)), bond, day, iGet, theyGet }
}

/** 60갑자 일주(2자리) + 띠(12진수 1자리) + 오행 개수(5자리). 생일은 담지 않는다 */
export function encodePerson({ chart, traits }: Person): string {
  let i = chart.day.s
  while (i % 12 !== chart.day.b) i += 10
  return String(i).padStart(2, '0') + chart.year.b.toString(12) + traits.counts.join('')
}
export function decodePerson(code: string | undefined): Person | null {
  const m = /^([0-5]\d)([0-9ab])([0-8]{5})$/.exec(code ?? '')
  if (!m) return null
  const i = +m[1], s = i % 10, counts = [...m[3]].map(Number)
  const total = counts.reduce((a, b) => a + b, 0), mine = stemElement(s)
  if ((total !== 6 && total !== 8) || counts[mine] === 0) return null
  const lacking = [4, 0, 1, 2, 3].map((k) => (mine + k) % 5).filter((e) => counts[e] === 0)
  return { chart: { day: { s, b: i % 12 }, year: { b: parseInt(m[2], 12) } }, traits: { me: s, counts, lacking } }
}
