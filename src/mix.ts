import type { Reading } from './birth'
import { ELEMENTS, josa } from './content'
import { birthToUtc, dateOfDay, dayNoOf, placeOf, solarToLunar } from './engine/calendar'
import { sajuSlot, stemElement } from './engine/saju'
import { mod, signOf } from './engine/rise'
import { skyOf, type Sky } from './engine/sky'
import { boardOf, palaceAt, seatOf, seatPower, type Board } from './engine/ziwei'
import { birthCards, birthSum, lifeNumber, nameOf, oneDigit, yearNumber, type NameRead } from './engine/number'
import { GROUP, type Tab, type WorryId } from './menu'
import { encodeShow, powerOf, type Shown } from './show'
import { NUMBER_ON, TOPIC_NAME } from './text/number'
import { CAREER, CIRCLE, HOUSE, MARS, MERCURY, MOON, PURSE, SIGNS, VENUS } from './text/stars'
import { FRIEND, LEARN, MIND, MONEY, MOVE, SPOUSE, STAR, WORK, type Say } from './text/ziwei'
import { MAIN, PALACES } from './engine/ziwei'

/** 사주 말고 다른 방식으로 본 것들. 생년월일시와 이름에서 한 번에 뽑는다 */
export type Mix = { sky: Sky; board: Board | null; sum: number; life: number; digit: number; cards: number[]; name: NameRead | null; days: number; age: number }
const cache = new WeakMap<object, Mix>()
export function mixOf(r: Reading): Mix | null {
  if (!r.birth) return null
  const had = cache.get(r)
  if (had) return had
  const { solar, time, rule, name } = r.birth
  const utc = birthToUtc(solar, time ?? { h: 12, mi: 0 }, rule.place), place = placeOf(rule.place)
  const slot = sajuSlot(utc, rule.place)
  // 자정 기준을 고른 사람은 자정 전 자시에 날이 바뀌지 않는다
  const lunar = solarToLunar(dateOfDay(rule.midnight && slot.beforeMidnight ? slot.dayNo - 1 : slot.dayNo))
  const sum = birthSum(solar), life = lifeNumber(sum), t = r.today
  const mix: Mix = {
    sky: skyOf(utc, place, !!time), board: time ? boardOf(lunar, slot.branch, r.gender) : null,
    sum, life, digit: oneDigit(life), cards: birthCards(sum), name: name ? nameOf(name) : null,
    days: dayNoOf(t) - dayNoOf(solar), age: t.y - solar.y - (t.m * 100 + t.d < solar.m * 100 + solar.d ? 1 : 0),
  }
  cache.set(r, mix)
  return mix
}

export type MixTopic = 'year' | 'love' | WorryId
/** 주제마다 보는 자미두수 궁, 별자리에서 보는 것 */
const PALACE: Record<MixTopic, number> = { year: 0, love: 2, confess: 6, work: 8, money: 4, people: 7, study: 11, gloom: 10 }
const PALACE_TEXT: Record<Exclude<MixTopic, 'year'>, Say[]> = { love: SPOUSE, confess: MOVE, work: WORK, money: MONEY, people: FRIEND, study: LEARN, gloom: MIND }
/** 별자리 주인 행성 */
const RULER = [4, 3, 2, 1, 0, 2, 3, 4, 5, 6, 6, 5]
type Look = { planet?: number; house?: number; name: string; text: Say[] }
const LOOK: Record<Exclude<MixTopic, 'year'>, Look> = {
  love: { planet: 3, name: '사랑을 맡은 금성', text: VENUS }, confess: { planet: 4, name: '밀어붙이는 힘인 화성', text: MARS },
  work: { house: 10, name: '일을 맡은 하늘 꼭대기', text: CAREER }, money: { house: 2, name: '돈을 맡은 둘째 집', text: PURSE },
  people: { house: 11, name: '친구를 맡은 열한째 집', text: CIRCLE }, study: { planet: 2, name: '생각을 맡은 수성', text: MERCURY }, gloom: { planet: 1, name: '속마음을 맡은 달', text: MOON },
}
export function lookOf(m: Mix, tab: Exclude<MixTopic, 'year'>) {
  const l = LOOK[tab]
  const sign = l.planet !== undefined ? m.sky.sign[l.planet] : l.house === 10 && m.sky.mc !== null ? signOf(m.sky.mc) : mod(m.sky.first + l.house! - 1, 12)
  return { ...l, sign, planet: l.planet ?? RULER[sign], say: l.text[sign] }
}

const clamp = (x: number) => Math.round(Math.max(36, Math.min(97, x)))
/** 별들이 그 행성을 얼마나 도와주나 */
export function planetPower(sky: Sky, p: number): number {
  const from = sky.aspects.filter((a) => a.a === p || a.b === p).reduce((s, a) => {
    const other = a.a === p ? a.b : a.a
    return s + (a.angle === 60 || a.angle === 120 ? 6 : a.angle === 0 ? (other === 3 || other === 5 ? 7 : other === 6 ? -3 : 2) : -5)
  }, 0)
  const h = sky.house[p], own = RULER[sky.sign[p]] === p ? 9 : RULER[mod(sky.sign[p] + 6, 12)] === p ? -6 : 0
  return clamp(63 + from + own + (sky.asc === null ? 0 : [1, 4, 7, 10].includes(h) ? 8 : [6, 8, 12].includes(h) ? -6 : 0) - (sky.back[p] ? 4 : 0))
}
const NUMBER_POWER: Record<Exclude<MixTopic, 'year'>, number[]> = {
  love: [62, 88, 80, 66, 64, 92, 52, 60, 76], confess: [90, 60, 88, 54, 84, 66, 48, 82, 70], work: [84, 66, 68, 92, 58, 74, 70, 94, 64], money: [74, 62, 58, 86, 54, 70, 60, 96, 56],
  people: [56, 90, 94, 64, 84, 88, 42, 62, 80], study: [66, 64, 72, 84, 58, 62, 94, 74, 78], gloom: [70, 60, 86, 64, 84, 58, 72, 66, 62],
}
const YEAR_POWER = [82, 64, 78, 60, 74, 70, 62, 90, 56]
/** 그 주제를 맡은 오행. 연애는 성별마다 다르고, 새해는 사주에 모자란 오행을 본다 */
export function topicElement(r: Reading, tab: MixTopic): number {
  if (tab === 'year') return r.traits.lacking[0] ?? r.traits.power.indexOf(Math.min(...r.traits.power))
  return mod(stemElement(r.traits.me) + (tab === 'love' ? (r.gender === 'f' ? 3 : 2) : GROUP[tab]), 5)
}
export function namePower(n: NameRead, element: number): number {
  return clamp(58 + n.flow.reduce((s, f) => s + { help: 9, same: 3, clash: -6 }[f], 0) + Math.min(2, n.elements.filter((e) => e === element).length) * 12)
}

export type Broth = { id: 'saju' | 'ziwei' | 'stars' | 'number' | 'name'; name: string; score: number }
/** 국물마다 그 주제가 얼마나 진한지. 35~99 */
export function brothsOf(r: Reading, m: Mix, tab: MixTopic): Broth[] {
  const board = m.board, { solar } = r.birth!
  const list: Broth[] = [{ id: 'saju', name: '사주', score: Math.round(tab === 'year' ? r.fortune.score : powerOf(r.traits, tab === 'love' ? (r.gender === 'f' ? 3 : 2) : GROUP[tab])) }]
  if (board) list.push({ id: 'ziwei', name: '자미두수', score: seatPower(board, tab === 'year' ? palaceAt(board, mod(r.year - 4, 12)) : PALACE[tab]) })
  const transit = tab === 'year' ? transitOf(r, m) : null
  list.push({ id: 'stars', name: '별자리', score: transit ? clamp(64 + (HOUSE_LIFT[transit.jupiter - 1]) - (transit.saturn === 1 || transit.saturn === 10 ? 8 : transit.saturn % 3 === 1 ? 5 : 0)) : planetPower(m.sky, lookOf(m, tab as WorryId).planet) })
  list.push({ id: 'number', name: '탄생 숫자', score: tab === 'year' ? YEAR_POWER[yearNumber(solar, r.year) - 1] : NUMBER_POWER[tab][m.digit - 1] })
  if (m.name) list.push({ id: 'name', name: '이름', score: namePower(m.name, topicElement(r, tab)) })
  return list
}
const HOUSE_LIFT = [24, 16, 10, 12, 22, 6, 18, 4, 16, 26, 20, 2]
/** 그해 한가운데(7월 1일)에 목성과 토성이 지나는 집 */
export function transitOf(r: Reading, m: Mix) {
  const at = Date.UTC(r.year, 6, 1) / 1000, sky = skyOf(at, { lng: 127, lat: 37.5 }, false)
  const house = (p: number) => mod(sky.sign[p] - m.sky.first, 12) + 1
  return { jupiter: house(5), saturn: house(6), signs: [sky.sign[5], sky.sign[6]] }
}
const COUNT = ['', '', '두', '세', '네', '다섯']
/** 국물들이 입을 모으는지 갈리는지 한마디로 */
export function verdict(list: Broth[], tab: MixTopic): string {
  const s = [...list].sort((a, b) => b.score - a.score), top = s[0], low = s[s.length - 1], avg = s.reduce((a, b) => a + b.score, 0) / s.length
  const what = TOPIC_NAME[tab], gap = top.score - low.score
  const all = avg >= 76 ? `*${COUNT[s.length]} 가지가 거의 다 ${josa(what, '이/가')} 진하다고 해요*. 자신 있게 써도 되는 힘이에요.` : avg >= 62 ? `*${josa(what, '은/는')} 넉넉한 편이에요*. 때만 맞추면 충분히 우러나요.` : avg >= 52 ? `*${josa(what, '은/는')} 딱 중간 맛이에요*. 어떻게 끓이느냐가 더 중요해요.` : `*${josa(what, '은/는')} 심심한 편이에요*. 억지로 센 불에 올리기보다 천천히 우려내세요.`
  return `${josa(top.name, '이/가')} ${top.score}점으로 제일 진하고 ${josa(low.name, '이/가')} ${low.score}점으로 제일 싱거워요. ${all}${gap >= 35 ? ' 서로 말이 갈리는 건 상황에 따라 전혀 다른 모습이 나온다는 뜻이에요.' : ''}`
}

/** "재백궁에 무곡이 앉아 있어요. ..." 자미두수 근거 문장 */
export function seatWhy(b: Board, palace: number): string {
  const s = seatOf(b, palace), names = s.stars.map((i) => MAIN[i])
  const who = names.length === 2 ? `${josa(names[0], '과/와')} ${josa(names[1], '이/가')} 같이` : `${josa(names[0], '이/가')}`
  return s.borrowed ? `${josa(PALACES[palace], '이/가')} 비어 있어서 맞은편의 ${josa(names.join(', '), '을/를')} 빌려 봐요. ${josa(names[0], '은/는')} ${STAR[s.stars[0]].is}.` : `${PALACES[palace]}에 ${who} 앉아 있어요. ${josa(names[0], '은/는')} ${STAR[s.stars[0]].is}.`
}
export const palaceOf = (tab: MixTopic) => PALACE[tab]
export const palaceSay = (b: Board, tab: Exclude<MixTopic, 'year'>): Say => PALACE_TEXT[tab][seatOf(b, PALACE[tab]).stars[0]]
export const lookWhy = (l: ReturnType<typeof lookOf>, m: Mix) => `태어날 때 ${josa(l.name, '이/가')} ${SIGNS[l.sign]}에 있었어요.${LOOK_HOUSE(l, m)}`
const LOOK_HOUSE = (l: ReturnType<typeof lookOf>, m: Mix) => (l.house || m.sky.asc === null ? '' : ` 태어난 하늘에서 ${josa(HOUSE[m.sky.house[l.planet] - 1], '을/를')} 맡은 집에 들어 있고요.`)
export const numberSay = (m: Mix, tab: Exclude<MixTopic, 'year'>) => NUMBER_ON[tab][m.digit - 1]
export function nameSay(r: Reading, n: NameRead, tab: MixTopic): Say {
  const e = topicElement(r, tab), el = ELEMENTS[e].name, has = n.elements.filter((x) => x === e).length, need = tab === 'year' ? '사주에 제일 모자란 기운' : `${TOPIC_NAME[tab]}을 맡은 오행`
  return has ? [`이름이 ${josa(el, '을/를')} 불러줘요`, `${josa(need, '은/는')} ${josa(el, '이에요/예요')}. 이름 첫소리 중에 ${el} 소리가 ${has}개 있어서 *누가 이름을 부를 때마다 그 기운이 조금씩 채워져요*. 별명보다 이름으로 불러달라고 하세요.`]
    : [`이름에는 ${el} 소리가 없어요`, `${josa(need, '은/는')} ${josa(el, '이에요/예요')}. 이름 첫소리에는 그 소리가 없어서 *이름보다 행동으로 채우는 편이에요*. ${josa(SOUND_OF[e], '이/가')} 들어간 별명 하나면 재밌게 메울 수 있어요.`]
}
const SOUND_OF = ['ㄱ이나 ㅋ', 'ㄴ, ㄷ, ㄹ, ㅌ', 'ㅇ이나 ㅎ', 'ㅅ, ㅈ, ㅊ', 'ㅁ, ㅂ, ㅍ']

/** 공유 링크에 실을 값. 생일을 좁힐 수 없게 화면 맨 위를 그리는 데 필요한 것만 담는다. 이름은 절대 담지 않는다 */
export function codeOf(r: Reading, tab: Tab): string {
  if (tab !== 'stars' && tab !== 'ziwei' && tab !== 'name') return encodeShow(r, tab)
  const m = mixOf(r)!, yy = String(r.year).slice(2), h = (n: number) => n.toString(14)
  if (tab === 'stars') return `${+(m.sky.asc !== null)}${yy}${h(m.sky.sign[0])}${h(m.sky.sign[1])}`
  if (tab === 'name') return `${yy}${String(m.sum).padStart(2, '0')}`
  if (!m.board) return ''
  const s = seatOf(m.board, 0)
  return `${yy}${h(s.stars[0])}${h(s.branch)}${+s.borrowed}`
}
export const guestCode = (r: Shown) => r.guest?.code ?? []
