import KoreanLunarCalendar from 'korean-lunar-calendar'
import places from '../data/places.json'
import terms from '../data/terms.json'

/**
 * 시간 기준
 * - 태어난 시각은 태어난 곳의 당시 법정 시각으로 받는다. 표준시 변경(한국은 1954~61년 UTC+8:30)과
 *   서머타임(한국은 1948~60년, 1987~88년)은 그곳의 시간대 이력으로 보정한다.
 * - 시주는 태어난 곳의 경도로 보정한 지방시로 정한다. 서울은 시계보다 32분 늦다(자시 23:32~01:32).
 * - 날은 기본으로 자시가 시작될 때 바뀐다. 자정 기준(야자시)도 고를 수 있다.
 *
 * 장소 id는 '나라/지역/도시'다. 예) KR/서울, KR/강원/춘천, US/뉴욕, SE
 */
export type Place = { id: string; lng: number; lat: number; tz: string }
export const KOREA = places.korea as unknown as Record<string, [string, number, number][]>
export const WORLD = places.world as unknown as Record<string, [string, number, string, number][]>
const idOf = (...parts: string[]) => parts.filter(Boolean).join('/')
const KOREAN: Place[] = Object.entries(KOREA).flatMap(([area, list]) => list.map(([city, lng, lat]) => ({ id: idOf('KR', area, city), lng, lat, tz: 'Asia/Seoul' })))
const ALL = new Map<string, Place>([
  ...KOREAN, ...Object.entries(WORLD).flatMap(([c, list]) => list.map(([city, lng, tz, lat]) => ({ id: idOf(c, city), lng, lat, tz }))),
].map((p) => [p.id, p]))
export const DEFAULT_PLACE = 'KR/서울'
/** 모르는 id면 서울. 예전에 저장된 '춘천', '부산' 같은 이름도 알아본다 */
export function placeOf(id: string): Place {
  return ALL.get(id) ?? (id && !id.includes('/') ? KOREAN.find((p) => `${p.id}/`.includes(`/${id}/`)) : undefined) ?? ALL.get(DEFAULT_PLACE)!
}
/** 한국 안에서 지방시가 다른 곳들. 시주가 갈리는지 볼 때 쓴다 */
export const KOREAN_PLACES = KOREAN
/** 그곳 지방시와 UTC의 차이(초). 경도 1도에 4분, 분 단위로 반올림 */
export const localOffsetSec = (place: string) => Math.round(placeOf(place).lng * 4) * 60
export const DAY = 86400

export type Ymd = { y: number; m: number; d: number }
export type Hm = { h: number; mi: number }

export function isValidYmd({ y, m, d }: Ymd): boolean {
  const t = new Date(Date.UTC(y, m - 1, d))
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d
}

const formats = new Map<string, Intl.DateTimeFormat>()
function formatOf(tz: string) {
  let f = formats.get(tz)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
    formats.set(tz, f)
  }
  return f
}

/** UTC 시각(초)을 그 시간대의 벽시계로 읽어 "UTC인 것처럼" 센 초로 돌려준다. */
function wallOf(utcSec: number, tz: string): number {
  const p: Record<string, number> = {}
  for (const part of formatOf(tz).formatToParts(new Date(utcSec * 1000))) p[part.type] = Number(part.value)
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) / 1000
}

/** 태어난 곳의 벽시계 시각 → UTC 초 */
export function birthToUtc(date: Ymd, time: Hm, place = DEFAULT_PLACE): number {
  const { tz, lng } = placeOf(place)
  const wall = Date.UTC(date.y, date.m - 1, date.d, time.h, time.mi) / 1000
  let utc = wall - Math.round(lng / 15) * 3600
  for (let i = 0; i < 2; i++) utc += wall - wallOf(utc, tz)
  return utc
}

export function todayInSeoul(now = new Date()): Ymd {
  const t = new Date(wallOf(Math.floor(now.getTime() / 1000), 'Asia/Seoul') * 1000)
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }
}

/** 음력 → 양력. 없는 날짜(없는 윤달 포함)면 null */
export function lunarToSolar(date: Ymd, leap: boolean): Ymd | null {
  const cal = new KoreanLunarCalendar()
  if (!cal.setLunarDate(date.y, date.m, date.d, leap)) return null
  const back = cal.getLunarCalendar()
  if (back.year !== date.y || back.month !== date.m || back.day !== date.d || !!back.intercalation !== leap) return null
  const s = cal.getSolarCalendar()
  return { y: s.year, m: s.month, d: s.day }
}

/** 해당 시각이 속한 절기 구간의 위치 */
function termIndex(utcSec: number): number {
  const t = new Date(utcSec * 1000)
  let i = (t.getUTCFullYear() - terms.start) * 12 + t.getUTCMonth()
  while (terms.at[i] > utcSec) i--
  while (terms.at[i + 1] <= utcSec) i++
  return i
}

/** 해당 시각이 속한 사주 연도와 월지(0=자 … 11=해). 해는 입춘에, 달은 절기에 바뀐다. */
export function solarTermAt(utcSec: number): { sajuYear: number; monthBranch: number } {
  const i = termIndex(utcSec)
  const k = i % 12
  const year = terms.start + Math.floor(i / 12)
  return { sajuYear: k >= 1 ? year : year - 1, monthBranch: (k + 1) % 12 }
}

/** 직전 절기와 다음 절기의 시각(UTC 초) */
export function termsAround(utcSec: number): [number, number] {
  const i = termIndex(utcSec)
  return [terms.at[i], terms.at[i + 1]]
}

/** 양력 → 음력. 자미두수는 음력 달과 날로 별을 놓는다 */
export function solarToLunar(date: Ymd): Ymd & { leap: boolean } {
  const cal = new KoreanLunarCalendar()
  cal.setSolarDate(date.y, date.m, date.d)
  const l = cal.getLunarCalendar()
  return { y: l.year, m: l.month, d: l.day, leap: !!l.intercalation }
}
/** 1970-01-01부터 센 날짜 번호 */
export const dayNoOf = (d: Ymd) => Date.UTC(d.y, d.m - 1, d.d) / 1000 / DAY
export function dateOfDay(n: number): Ymd { const t = new Date(n * DAY * 1000); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() } }
