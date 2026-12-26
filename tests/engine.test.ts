import { describe, expect, it } from 'vitest'
// @ts-expect-error 타입 선언이 없는 검증용 라이브러리
import { Solar } from 'lunar-javascript'
import { parseBirth, readSaju } from '../src/birth'
import { josa } from '../src/content'
import { isValidYmd, lunarToSolar } from '../src/engine/calendar'
import { buildCohort, type Lens } from '../src/engine/cohort'
import { fortuneOf, fortuneYear, relationOf, samjaeOf } from '../src/engine/fortune'
import { BRANCHES, BRANCHES_HANJA, STEMS, STEMS_HANJA, chartFromBirth, traitsOf, yearPillar, type Chart, type Pillar } from '../src/engine/saju'

const ko = (p: Pillar | null) => (p ? STEMS[p.s] + BRANCHES[p.b] : '-')
const show = (c: Chart) => [c.year, c.month, c.day, c.hour].map(ko).join(' ')
const at = (y: number, m: number, d: number, h?: number, mi = 0) =>
  chartFromBirth({ y, m, d }, h === undefined ? null : { h, mi })

describe('네 기둥', () => {
  it('알려진 기준일', () => {
    expect(ko(at(2000, 1, 1).day)).toBe('무오')
    expect(ko(at(1900 + 84, 2, 5).year)).toBe('갑자')
    expect(ko(yearPillar(2027))).toBe('정미')
  })

  it('독립 만세력(lunar-javascript)과 무작위 4000건 일치', () => {
    const hanja = (p: Pillar) => STEMS_HANJA[p.s] + BRANCHES_HANJA[p.b]
    let seed = 7
    const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n
    for (let i = 0; i < 4000; i++) {
      // 서머타임·표준시 변경이 없던 1962~86, 1989~2026년만 비교한다
      const y = i % 2 ? 1962 + rnd(25) : 1989 + rnd(38)
      const m = 1 + rnd(12), d = 1 + rnd(28), h = rnd(24), mi = rnd(60)
      const c = at(y, m, d, h, mi)
      // 연·월주는 같은 순간의 베이징 시각으로, 일·시주는 우리 자오선 시각으로 대조한다
      const bj = new Date(Date.UTC(y, m - 1, d, h - 1, mi))
      const lmt = new Date(Date.UTC(y, m - 1, d, h, mi - 30))
      const mk = (t: Date) => {
        const e = Solar.fromYmdHms(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours(), t.getUTCMinutes(), 0).getLunar().getEightChar()
        e.setSect(1) // 23시에 날이 바뀌는 방식
        return e
      }
      const got = [c.year, c.month, c.day, c.hour!].map(hanja).join(' ')
      const want = [mk(bj).getYear(), mk(bj).getMonth(), mk(lmt).getDay(), mk(lmt).getTime()].join(' ')
      expect(got, `${y}-${m}-${d} ${h}:${mi}`).toBe(want)
    }
  })

  it('입춘 전후로 해와 달이 바뀐다 (2024-02-04 17:27 KST)', () => {
    expect(show(at(2024, 2, 4, 17, 20)).slice(0, 5)).toBe('계묘 을축')
    expect(show(at(2024, 2, 4, 17, 35)).slice(0, 5)).toBe('갑진 병인')
  })

  it('23:30부터 다음 날 자시', () => {
    const before = at(1995, 6, 10, 23, 29), after = at(1995, 6, 10, 23, 30)
    expect(before.hour!.b).toBe(11)
    expect(after.hour!.b).toBe(0)
    expect(after.day.b).toBe((before.day.b + 1) % 12)
    expect(show(after)).toBe(show(at(1995, 6, 11, 0, 30)))
  })

  it('서머타임과 옛 표준시를 보정한다', () => {
    expect(at(1988, 7, 1, 12, 20).hour!.b).toBe(5) // 실제 11:20 → 사시
    expect(at(1989, 7, 1, 12, 20).hour!.b).toBe(6)
    expect(at(1958, 1, 10, 11, 10).hour!.b).toBe(6) // UTC+8:30 시기는 11시부터 오시
  })

  it('시간을 모르면 세 기둥만', () => {
    const c = at(1995, 6, 10)
    expect(c.hour).toBeNull()
    expect(traitsOf(c).counts.reduce((a, b) => a + b)).toBe(6)
  })
})

describe('날짜', () => {
  it('없는 날짜를 거른다', () => {
    expect(isValidYmd({ y: 2001, m: 2, d: 29 })).toBe(false)
    expect(isValidYmd({ y: 2000, m: 2, d: 29 })).toBe(true)
  })
  it('음력과 윤달', () => {
    expect(lunarToSolar({ y: 2024, m: 1, d: 1 }, false)).toEqual({ y: 2024, m: 2, d: 10 })
    expect(lunarToSolar({ y: 2020, m: 4, d: 1 }, true)).toEqual({ y: 2020, m: 5, d: 23 })
    expect(lunarToSolar({ y: 2021, m: 4, d: 1 }, true)).toBeNull()
  })
  it('음력 변환이 ICU 단기력과 일치 (1970~2026 매월 1일·15일)', () => {
    const f = new Intl.DateTimeFormat('en-u-ca-dangi', { timeZone: 'UTC', month: 'numeric', day: 'numeric' })
    const bad: string[] = []
    for (let y = 1970; y <= 2026; y++) for (let m = 1; m <= 12; m++) for (const d of [1, 15]) {
      const s = lunarToSolar({ y, m, d }, false)
      const p = s && f.formatToParts(new Date(Date.UTC(s.y, s.m - 1, s.d)))
      const got = p && ['month', 'day'].map((k) => p.find((x) => x.type === k)?.value).join('/')
      if (got !== `${m}/${d}`) bad.push(`${y}/${m}/${d}→${got}`)
    }
    // 2017년 2월 합삭은 한국시간 2/26 23:59. ICU가 하루 늦게 잡은 것이라 우리 값이 맞다
    expect(bad).toEqual(['2017/2/1→1/30', '2017/2/15→2/14'])
    expect(lunarToSolar({ y: 2017, m: 2, d: 1 }, false)).toEqual({ y: 2017, m: 2, d: 26 })
  })
})

describe('운세', () => {
  it('연말에는 새해를 본다', () => {
    expect(fortuneYear({ y: 2026, m: 12 })).toBe(2027)
    expect(fortuneYear({ y: 2027, m: 3 })).toBe(2027)
  })
  it('지지 관계와 삼재', () => {
    expect(relationOf(1, 7)).toBe('clash')
    expect(relationOf(6, 7)).toBe('pair')
    expect(relationOf(11, 7)).toBe('trio')
    expect(relationOf(10, 7)).toBe('friction')
    expect(relationOf(0, 7)).toBe('awkward')
    expect([3, 7, 11, 0].map((b) => samjaeOf(b, 2027))).toEqual([3, 3, 3, 0])
    expect(samjaeOf(8, 2022)).toBe(1) // 신자진은 2022~24년
  })
})

describe('비교 집단', () => {
  const lenses: Lens[] = ['age', 'animal', 'hour', 'nature']
  const a = at(1993, 5, 12, 9, 10), b = at(1999, 11, 3, 22, 40)
  it('비율 합이 100이고 렌즈마다 결과가 다르다', () => {
    const seen = new Set<string>()
    for (const [c, y] of [[a, 1993], [b, 1999]] as const) for (const l of lenses) {
      const k = buildCohort(l, c, y, 2027)
      expect(k.histogram.reduce((x, n) => x + n)).toBe(k.size)
      expect(k.groups.reduce((x, g) => x + g.share, 0)).toBeCloseTo(100)
      expect(k.groups.some((g) => g.key === k.myGroup)).toBe(true)
      seen.add([k.avg, k.higherThan.toFixed(1), k.groups[0].key, k.dominantShare.map(Math.round)].join())
    }
    expect(seen.size).toBe(8)
  })
  it('빠르다', () => {
    const t = performance.now()
    lenses.forEach((l) => buildCohort(l, a, 1993, 2027))
    const ms = performance.now() - t
    expect(ms).toBeLessThan(1500)
  })
  it('점수와 강약이 한쪽으로 쏠리지 않는다', () => {
    const k = buildCohort('age', a, 1993, 2027)
    expect(Math.max(...k.histogram) / k.size).toBeLessThan(0.25)
    expect(k.histogram.filter((n) => n > 0).length).toBeGreaterThan(8)
    let strong = 0, n = 0
    for (let d = 0; d < 7300; d++) {
      const t = new Date(Date.UTC(1980, 0, 1 + d))
      if (traitsOf(at(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), (d * 7) % 24)).strong) strong++
      n++
    }
    expect(strong / n).toBeGreaterThan(0.35)
    expect(strong / n).toBeLessThan(0.65)
    expect(fortuneOf(a, traitsOf(a), 2027).score).toBeGreaterThan(34)
  })
})

describe('입력 해석', () => {
  const today = { y: 2026, m: 12, d: 26 }
  const base = { date: '19950821', time: '1530', unknownTime: false, lunar: false, leap: false }
  const field = (v: object) => { const p = parseBirth({ ...base, ...v }, today); return p.ok ? 'ok' : p.field }
  it('잘못된 값을 어느 칸인지와 함께 알린다', () => {
    expect(field({})).toBe('ok')
    expect(field({ date: '1995082' })).toBe('date')
    expect(field({ date: '20010229' })).toBe('date')
    expect(field({ date: '20261227' })).toBe('date')
    expect(field({ time: '2460' })).toBe('time')
    expect(field({ time: '' })).toBe('time')
    expect(field({ time: '', unknownTime: true })).toBe('ok')
    expect(field({ date: '20210401', lunar: true, leap: true })).toBe('date')
  })
  it('연말에는 "올해" 대신 "새해"라고 말한다', () => {
    expect(readSaju({ y: 1995, m: 8, d: 21 }, null, today).say('올해와')).toBe('새해와')
    expect(readSaju({ y: 1995, m: 8, d: 21 }, null, { y: 2027, m: 1, d: 2 }).say('올해와')).toBe('올해와')
  })
  it('시간을 모르는 절기 당일 출생을 알아챈다', () => {
    const on = (d: number, time: { h: number; mi: number } | null) => readSaju({ y: 2024, m: 2, d }, time, today).onBoundary
    expect([on(4, null), on(5, null), on(4, { h: 9, mi: 0 })]).toEqual([true, false, false])
  })
  it('조사', () => {
    expect([josa('불', '이/가'), josa('쇠', '이/가')]).toEqual(['불이', '쇠가'])
  })
})
