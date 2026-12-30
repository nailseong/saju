import type { Reading } from './birth'
import { todayInSeoul } from './engine/calendar'
import type { Fortune, Place, Relation } from './engine/fortune'
import { stemElement, tenGodOfBranch, tenGodOfStem, yearPillar, type Traits } from './engine/saju'
import { GROUP, isPairing, type Tab, type WorryId } from './menu'

/**
 * 결과 공유하기. 받은 사람은 생일 없이 보낸 사람의 결과를 그대로 본다.
 * 사주 값을 많이 담을수록 생일을 거꾸로 좁힐 수 있어서, 그 화면을 그리는 데 꼭 필요한 값만 담는다. 띠와 일지, 해마다의 점수는 뺀다.
 *   공통: 일간(1) 강약(1) 제일 많은 오행(1) 시간을 아는지(1) 운세 연도(2)
 *   사주: + 오행 개수(5),  신년운세: + 점수(2) 기운(2) 변화(2),  연애: + 일지의 십성(1),  퇴사각: + 월지의 십성(1),  다른 고민: + 그 기운이 없음·적당·많음(1)
 *   별자리: 시간을 아는지, 연도, 해와 달의 별자리.  자미두수: 연도, 명궁의 별과 자리.  이름이랑 숫자: 연도, 생년월일 숫자의 합. 이 셋은 mix.ts의 codeOf가 만들고 일간도 싣지 않는다
 *   잠깐 있던 매운맛 링크는 끝에 h가 붙는다. 지금은 무시하고 연다
 */
const RELATIONS: Relation[] = ['clash', 'pair', 'trio', 'friction', 'awkward', 'same', 'none']
const PLACES: Place[] = ['day', 'month', 'year', 'hour']
const KINDS: Fortune['balance']['kind'][] = ['fill', 'over', 'fine']
const SIZE: Partial<Record<Tab, number>> = { me: 5, year: 6 }

export type Shown = Reading & { guest?: { timed: boolean; code?: number[] } }
export const canShow = (tab: Tab) => !isPairing(tab) && tab !== 'room'

/** 고민에 걸린 기운이 0 없음, 1 적당, 2 많음. 나 자신은 빼고 센다 */
export function levelOf(t: { me: number; counts: number[] }, group: number): number {
  const n = t.counts[(stemElement(t.me) + group) % 5] - (group === 0 ? 1 : 0)
  return n <= 0 ? 0 : n <= 2 ? 1 : 2
}

/** 그 기운이 얼마나 센지 35~99. 글자 수와 계절까지 넣은 세기를 반씩 본다. 비교 그래프에서 줄을 세울 때 쓴다 */
export function powerOf(t: Pick<Traits, 'me' | 'counts' | 'power'>, group: number): number {
  const e = (stemElement(t.me) + group) % 5, letters = t.counts.reduce((a, b) => a + b, 0) - 1
  return 35 + Math.min(64, (((t.counts[e] - (group === 0 ? 1 : 0)) / letters + t.power[e]) / 2) * 105)
}

export function encodeShow(r: Reading, tab: Tab): string {
  const { traits: t, fortune: f } = r
  const more = tab === 'me' ? t.counts.join('')
    : tab === 'year' ? `${f.score}${f.balance.element}${KINDS.indexOf(f.balance.kind)}${RELATIONS.indexOf(f.meet.relation)}${PLACES.indexOf(f.meet.place)}`
    : tab === 'love' ? r.chart.day.b.toString(12)
    : tab === 'work' ? tenGodOfBranch(t.me, r.chart.month.b) : levelOf(t, GROUP[tab as WorryId])
  return `${t.me}${+t.strong}${t.dominant}${+!!r.chart.hour}${String(r.year).slice(2)}${more}`
}

/** 별자리, 자미두수, 이름이랑 숫자 화면의 코드. 사주 값은 없으니 자리만 채운다 */
function decodeMix(tab: Tab, code: string): Shown | null {
  const m = (tab === 'stars' ? /^([01])(\d\d)([0-9ab])([0-9ab])$/ : tab === 'ziwei' ? /^()(\d\d)([0-9a-d])([0-9ab])([01])$/ : /^()(\d\d)(\d\d)$/).exec(code)
  if (!m) return null
  const values = tab === 'name' ? [+m[3]] : m.slice(3).map((x) => parseInt(x, 14))
  if (tab === 'name' && (values[0] < 4 || values[0] > 48)) return null
  const blank = decodeShow('gloom', `0000${m[2]}1`)!
  return { ...blank, chart: { ...blank.chart, day: { s: -1, b: 0 } }, guest: { timed: m[1] !== '0', code: values } }
}

export function decodeShow(tab: Tab, code: string): Shown | null {
  if (tab === 'stars' || tab === 'ziwei' || tab === 'name') return decodeMix(tab, code)
  const m = /^(\d)([01])([0-4])([01])(\d\d)([0-9ab]+?)h?$/.exec(code)
  if (!m || !canShow(tab) || m[6].length !== (SIZE[tab] ?? 1) || (tab !== 'love' && /[ab]/.test(m[6]))) return null
  const me = +m[1], strong = m[2] === '1', dominant = +m[3], timed = m[4] === '1', year = 2000 + +m[5], more = m[6]
  const mine = stemElement(me), today = todayInSeoul()
  let counts = [0, 0, 0, 0, 0], dayB = me % 2, monthB = 0, score = 0, element = 0, kind = 2, relation = 6, place = 0
  if (tab === 'me') {
    counts = [...more].map(Number)
    if (counts.reduce((a, b) => a + b, 0) !== (timed ? 8 : 6) || !counts[mine]) return null
  } else if (tab === 'year') {
    score = +more.slice(0, 2);[element, kind, relation, place] = [...more.slice(2)].map(Number)
    if (element > 4 || !KINDS[kind] || !RELATIONS[relation] || !PLACES[place]) return null
  } else if (tab === 'love') {
    dayB = parseInt(more, 12)
    if (dayB % 2 !== me % 2) return null
  } else if (tab === 'work') {
    monthB = Array.from({ length: 12 }, (_, i) => i).find((i) => tenGodOfBranch(me, i) === +more)! // 십성이 같게 나오는 아무 월지
  } else {
    if (+more > 2) return null
    counts[(mine + GROUP[tab as WorryId]) % 5] = [0, 1, 3][+more] + (GROUP[tab as WorryId] === 0 ? 1 : 0)
  }
  const lacking = tab === 'me' ? [4, 0, 1, 2, 3].map((k) => (mine + k) % 5).filter((e) => !counts[e]) : []
  return {
    chart: { sajuYear: 0, day: { s: me, b: dayB }, year: { s: 0, b: 0 }, month: { s: 0, b: monthB }, hour: null },
    traits: { me, counts, power: [], lacking, dominant, strong, support: strong ? 1 : 0 },
    fortune: { year, score, god: tenGodOfStem(me, yearPillar(year).s), balance: { element, kind: KINDS[kind] }, meet: { relation: RELATIONS[relation], place: PLACES[place] } },
    scores: [], year, today, birth: null, birthYear: null, gender: '', daeun: null, onBoundary: false,
    say: (text) => (year > today.y ? text.replaceAll('올해', '새해') : text), guest: { timed },
  }
}
