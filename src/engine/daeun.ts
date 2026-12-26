import { DAY, termsAround } from './calendar'
import type { Chart, Pillar } from './saju'

export type Gender = 'f' | 'm'
export type Decade = { from: number; to: number; pillar: Pillar }
export type Daeun = { forward: boolean; startAge: number; exact: number; decades: Decade[] }

/**
 * 대운: 10년마다 바뀌는 큰 흐름.
 * 양의 해에 난 남자와 음의 해에 난 여자는 월주에서 앞으로, 반대는 뒤로 간다.
 * 시작 나이는 가는 방향의 절기까지 걸리는 날수를 3일 = 1년으로 센 만 나이(반올림, 최소 1)다.
 */
export function daeunOf(c: Chart, birthUtc: number, birthYear: number, gender: Gender): Daeun {
  const forward = (c.year.s % 2 === 0) === (gender === 'm')
  const [prev, next] = termsAround(birthUtc)
  const exact = (forward ? next - birthUtc : birthUtc - prev) / DAY / 3
  const startAge = Math.max(1, Math.round(exact))
  const step = forward ? 1 : -1
  const decades = Array.from({ length: 10 }, (_, i) => ({
    from: birthYear + startAge + i * 10,
    to: birthYear + startAge + i * 10 + 9,
    pillar: { s: (c.month.s + step * (i + 1) + 20) % 10, b: (c.month.b + step * (i + 1) + 24) % 12 },
  }))
  return { forward, startAge, exact, decades }
}
