import KoreanLunarCalendar from 'korean-lunar-calendar'
import terms from '../data/terms.json'

/**
 * 시간 기준
 * - 태어난 시각은 당시 한국의 법정 시각으로 받는다. 표준시 변경(1954~61년 UTC+8:30)과
 *   서머타임(1948~60년, 1987~88년)은 Asia/Seoul 시간대 이력으로 보정한다.
 * - 시주는 태어난 곳의 경도로 보정한 지방시로 정한다. 서울은 시계보다 32분 늦다(자시 23:32~01:32).
 * - 날은 기본으로 자시가 시작될 때 바뀐다. 자정 기준(야자시)도 고를 수 있다.
 */
export const PLACES = [
  ['서울·경기', 126.98], ['인천', 126.7], ['춘천', 127.73], ['강릉', 128.88], ['청주', 127.49], ['대전', 127.38], ['전주', 127.15],
  ['광주', 126.85], ['대구', 128.6], ['포항', 129.36], ['울산', 129.31], ['부산', 129.08], ['창원', 128.68], ['제주', 126.53],
] as const
export const DEFAULT_PLACE: string = PLACES[0][0]
/** 그 지역 지방시와 UTC의 차이(초). 경도 1도에 4분, 분 단위로 반올림 */
export const localOffsetSec = (place: string) => Math.round((PLACES.find((p) => p[0] === place) ?? PLACES[0])[1] * 4) * 60
export const DAY = 86400

export type Ymd = { y: number; m: number; d: number }
export type Hm = { h: number; mi: number }

export function isValidYmd({ y, m, d }: Ymd): boolean {
  const t = new Date(Date.UTC(y, m - 1, d))
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d
}

const seoulFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Seoul',
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
})

/** UTC 시각(초)을 서울 벽시계로 읽어 "UTC인 것처럼" 센 초로 돌려준다. */
function seoulWall(utcSec: number): number {
  const p: Record<string, number> = {}
  for (const part of seoulFormat.formatToParts(new Date(utcSec * 1000))) p[part.type] = Number(part.value)
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) / 1000
}

/** 서울 벽시계 시각 → UTC 초 */
export function seoulToUtc(date: Ymd, time: Hm): number {
  const wall = Date.UTC(date.y, date.m - 1, date.d, time.h, time.mi) / 1000
  let utc = wall - 9 * 3600
  for (let i = 0; i < 2; i++) utc += wall - seoulWall(utc)
  return utc
}

export function todayInSeoul(now = new Date()): Ymd {
  const t = new Date(seoulWall(Math.floor(now.getTime() / 1000)) * 1000)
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
