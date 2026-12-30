import { daeunOf, type Gender } from './engine/daeun'
import { DEFAULT_PLACE, isValidYmd, lunarToSolar, birthToUtc, placeOf, todayInSeoul, type Hm, type Ymd } from './engine/calendar'
import { fortuneOf, fortuneYear } from './engine/fortune'
import { chartFromBirth, traitsOf, type Rule } from './engine/saju'

/** 사용자가 입력한 그대로. 이 기기의 localStorage에만 둔다. */
export type BirthInput = { date: string; time: string; unknownTime: boolean; lunar: boolean; leap: boolean
  gender: Gender | ''
  place: string
  midnight: boolean
  name: string // 한글 이름. 이 기기 밖으로 나가지 않는다
}
export const EMPTY: BirthInput = { date: '', time: '', unknownTime: false, lunar: false, leap: false, gender: '', place: DEFAULT_PLACE, midnight: false, name: '' }
export const cleanName = (s: string) => s.normalize('NFC').replace(/\s/g, '')
export const isName = (s: string) => /^[가-힣]{2,6}$/.test(s)

const KEY = 'hancup.birth'
export function loadBirth(): BirthInput | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return v && typeof v.date === 'string' && typeof v.time === 'string' ? { ...EMPTY, ...v, place: placeOf(String(v.place ?? '')).id } : null
  } catch {
    return null
  }
}
export function saveBirth(v: BirthInput | null) {
  try {
    if (v) localStorage.setItem(KEY, JSON.stringify(v))
    else localStorage.removeItem(KEY)
  } catch {
    // 저장이 막힌 브라우저에서도 이번 결과는 볼 수 있다
  }
}

export type Parsed =
  | { ok: true; solar: Ymd; time: Hm | null }
  | { ok: false; field: 'date' | 'time' | 'name'; message: string }

export function parseBirth(v: BirthInput, today = todayInSeoul()): Parsed {
  const bad = (field: 'date' | 'time' | 'name', message: string): Parsed => ({ ok: false, field, message })
  if (v.name && !isName(cleanName(v.name))) return bad('name', '이름은 한글로 두 글자에서 여섯 글자까지 볼 수 있어요. 비워도 돼요.')
  if (!/^\d{8}$/.test(v.date)) return bad('date', '생일 8자리를 넣어주세요. 예) 19950821')
  const typed = { y: +v.date.slice(0, 4), m: +v.date.slice(4, 6), d: +v.date.slice(6) }
  if (typed.y < 1920) return bad('date', '1920년생부터 볼 수 있어요.')
  const solar = v.lunar ? lunarToSolar(typed, v.leap) : isValidYmd(typed) ? typed : null
  if (!solar) {
    return bad('date', v.lunar && v.leap ? '그 달에는 윤달이 없어요. 윤달 표시를 확인해주세요.' : '달력에 없는 날짜예요. 다시 확인해주세요.')
  }
  const n = (d: Ymd) => d.y * 10000 + d.m * 100 + d.d
  if (n(solar) > n(today)) return bad('date', '아직 오지 않은 날짜예요.')
  if (v.unknownTime) return { ok: true, solar, time: null }
  if (!/^\d{4}$/.test(v.time)) return bad('time', '시간 4자리를 넣거나 "몰라요"를 눌러주세요. 예) 1530')
  const time = { h: +v.time.slice(0, 2), mi: +v.time.slice(2) }
  if (time.h > 23 || time.mi > 59) return bad('time', '0000부터 2359 사이로 넣어주세요.')
  return { ok: true, solar, time }
}

export type Options = Partial<Rule> & { gender?: Gender | ''; name?: string }
export function readSaju(solar: Ymd, time: Hm | null, today = todayInSeoul(), o: Options = {}) {
  const rule = { place: o.place ?? DEFAULT_PLACE, midnight: !!o.midnight }
  const chart = chartFromBirth(solar, time, rule)
  const traits = traitsOf(chart)
  const year = fortuneYear(today)
  const fortune = fortuneOf(chart, traits, year)
  const scores = [-1, 0, 1, 2, 3].map((k) => fortuneOf(chart, traits, year + k).score) // 작년부터 3년 뒤까지
  const daeun = o.gender ? daeunOf(chart, birthToUtc(solar, time ?? { h: 12, mi: 0 }, rule.place), solar.y, o.gender) : null
  // 연말에는 다음 해를 보므로 "올해"라고 부르면 틀린다
  const say = (text: string) => (year > today.y ? text.replaceAll('올해', '새해') : text)
  // 시간을 모르는데 그날 절기가 바뀌면 연·월주가 확실하지 않다
  const edge = [{ h: 0, mi: 0 }, { h: 23, mi: 59 }].map((t) => chartFromBirth(solar, t, rule))
  const onBoundary = !time && edge[0].month.b !== edge[1].month.b
  return { chart, traits, onBoundary, daeun, gender: o.gender ?? '', fortune, scores, year, birthYear: solar.y as number | null, say, today, birth: { solar, time, rule, name: cleanName(o.name ?? '') } as Birth | null }
}
/** 자미두수, 별자리, 숫자, 이름을 볼 때 쓰는 원래 입력. 친구가 보여준 결과에는 없다 */
export type Birth = { solar: Ymd; time: Hm | null; rule: Rule; name: string }
export type Reading = ReturnType<typeof readSaju>
