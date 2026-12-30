import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { allShareCards, shareAsk, shareMatch, shareMe, sharePage, shareWorry, shareYear } from '../src/share'
// @ts-expect-error 타입 선언이 없는 검증용 라이브러리
import { Solar } from 'lunar-javascript'
import { EMPTY, parseBirth, readSaju } from '../src/birth'
import { josa } from '../src/content'
import { KOREA, WORLD, isValidYmd, lunarToSolar, birthToUtc, placeOf } from '../src/engine/calendar'
import { lensesOf, rankBy, shareBy, type Lens, type Self } from '../src/engine/cohort'
import { daeunOf } from '../src/engine/daeun'
import { comboOf } from '../src/flavors'
import { decodePerson, encodePerson, matchOf } from '../src/engine/match'
import { fortuneOf, fortuneYear, relationOf, samjaeOf } from '../src/engine/fortune'
import { BRANCHES, BRANCHES_HANJA, STEMS, ambiguityOf, STEMS_HANJA, chartFromBirth, tenGodOfBranch, traitsOf, yearPillar, type Chart, type Pillar } from '../src/engine/saju'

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
      const lmt = new Date(Date.UTC(y, m - 1, d, h, mi - 32))
      const mk = (t: Date) => {
        const e = Solar.fromYmdHms(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours(), t.getUTCMinutes(), 0).getLunar().getEightChar()
        e.setSect(1) // 23시에 날이 바뀌는 방식
        return e
      }
      const got = [c.year, c.month, c.day, c.hour!].map(hanja).join(' ')
      const want = [mk(bj).getYear(), mk(bj).getMonth(), mk(lmt).getDay(), mk(lmt).getTime()].join(' ')
      expect(got, `${y}-${m}-${d} ${h}:${mi}`).toBe(want)
    }
  }, 30_000) // 배포하는 GitHub 컴퓨터는 두세 배 느릴 때가 있다

  it('입춘 전후로 해와 달이 바뀐다 (2024-02-04 17:27 KST)', () => {
    expect(show(at(2024, 2, 4, 17, 20)).slice(0, 5)).toBe('계묘 을축')
    expect(show(at(2024, 2, 4, 17, 35)).slice(0, 5)).toBe('갑진 병인')
  })

  it('서울은 23:32부터 다음 날 자시', () => {
    const before = at(1995, 6, 10, 23, 31), after = at(1995, 6, 10, 23, 32)
    expect(before.hour!.b).toBe(11)
    expect(after.hour!.b).toBe(0)
    expect(after.day.b).toBe((before.day.b + 1) % 12)
    expect(show(after)).toBe(show(at(1995, 6, 11, 0, 30)))
  })

  it('서머타임과 옛 표준시를 보정한다', () => {
    expect(at(1988, 7, 1, 12, 20).hour!.b).toBe(5) // 실제 11:20 → 사시
    expect(at(1989, 7, 1, 12, 20).hour!.b).toBe(6)
    expect(at(1958, 1, 10, 11, 10).hour!.b).toBe(6) // UTC+8:30 시기는 11:02부터 오시
  })

  it('시간을 모르면 세 기둥만', () => {
    const c = at(1995, 6, 10)
    expect(c.hour).toBeNull()
    expect(traitsOf(c).counts.reduce((a, b) => a + b)).toBe(6)
  })
})

describe('다른 만세력과 같은 기준', () => {
  const day = { y: 1995, m: 8, d: 21 }
  it('포스텔러 결과와 일치 (1995-08-21 23:40 서울 여자)', () => {
    const c = chartFromBirth(day, { h: 23, mi: 40 })
    expect(show(c)).toBe('을해 갑신 을유 병자')
    expect([c.year, c.month, c.day, c.hour!].map((p) => tenGodOfBranch(c.day.s, p.b))).toEqual([9, 7, 6, 8])
    const d = daeunOf(c, birthToUtc(day, { h: 23, mi: 40 }), 1995, 'f')
    expect(d.startAge).toBe(6)
    expect(d.decades.map((x) => ko(x.pillar)).join(' ')).toBe('을유 병술 정해 무자 기축 경인 신묘 임진 계사 갑오')
  })
  it('남녀의 대운은 반대로 간다', () => {
    const c = chartFromBirth(day, { h: 23, mi: 40 })
    expect(ko(daeunOf(c, birthToUtc(day, { h: 23, mi: 40 }), 1995, 'm').decades[0].pillar)).toBe('계미')
  })
  it('야자시를 고르면 일주는 그날, 시주는 그대로', () => {
    expect(show(chartFromBirth(day, { h: 23, mi: 40 }, { place: 'KR/서울', midnight: true }))).toBe('을해 갑신 갑신 병자')
  })
  it('결과가 갈리는 시각에만 되묻는다', () => {
    const t = (h: number, mi: number) => { const a = ambiguityOf(day, { h, mi }, 'KR/서울'); return [a.place, a.midnight] }
    expect([t(15, 28), t(14, 30), t(23, 50), t(0, 45)]).toEqual([[true, false], [false, false], [false, true], [false, false]])
    expect(chartFromBirth(day, { h: 15, mi: 28 }, { place: 'KR/부산', midnight: false }).hour!.b).toBe(8)
    expect(chartFromBirth(day, { h: 15, mi: 28 }).hour!.b).toBe(7)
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
  const self = (c: Chart, birthYear: number | null): Self => ({ yearB: c.year.b, dayS: c.day.s, timed: !!c.hour, hourB: c.hour?.b ?? null, birthYear })
  const rank = (l: Lens, c: Chart, y: number) => rankBy(l, self(c, y), fortuneOf(c, traitsOf(c), 2027).score, (p, t) => fortuneOf(p, t, 2027).score)
  it('비율 합이 100이고 렌즈마다 결과가 다르다', () => {
    const seen = new Set<string>()
    for (const [c, y] of [[a, 1993], [b, 1999]] as const) for (const l of lenses) {
      const share = shareBy(l, self(c, y), 5, (_, t) => t.dominant), k = rank(l, c, y)
      expect(share.reduce((x, n) => x + n)).toBeCloseTo(100)
      expect(k.rank).toBeGreaterThan(0)
      expect(k.rank).toBeLessThan(101)
      seen.add([k.rank, ...share.map((n) => n.toFixed(1))].join())
    }
    expect(seen.size).toBe(8)
  })
  it('같은 조건의 사람만 센다', () => {
    const me = self(a, 1993), only = (l: Lens, ok: (c: Chart) => boolean) => shareBy(l, me, 2, (c) => +ok(c))[1]
    expect(only('animal', (c) => c.year.b === a.year.b)).toBe(100)
    expect(only('hour', (c) => c.hour!.b === a.hour!.b)).toBe(100)
    expect(only('nature', (c) => c.day.s === a.day.s)).toBe(100)
    // 1960~2019년에 닭띠 해는 다섯 번
    let n = 0; shareBy('animal', me, 1, () => (n++, 0))
    expect(Math.abs(n / 12 - 5 * 365.25)).toBeLessThan(4)
  })
  it('모르는 정보로는 비교하지 않는다', () => {
    expect(lensesOf(self(a, 1993))).toEqual(lenses)
    expect(lensesOf({ ...self(a, null), hourB: null })).toEqual(['animal', 'nature'])
  })
  it('빠르다', () => {
    const t = performance.now()
    lenses.forEach((l) => rank(l, a, 1993))
    expect(performance.now() - t).toBeLessThan(1500)
  })
  it('점수와 강약이 한쪽으로 쏠리지 않는다', () => {
    const { histogram } = rank('age', a, 1993)
    expect(Math.max(...histogram) / histogram.reduce((x, n) => x + n)).toBeLessThan(0.25)
    expect(histogram.filter((n) => n > 0).length).toBeGreaterThan(8)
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

describe('궁합', () => {
  const person = (y: number, m: number, d: number) => { const chart = at(y, m, d, 12); return { chart, traits: traitsOf(chart) } }
  it('누가 먼저 봐도 점수가 같고 고르게 퍼진다', () => {
    const scores: number[] = []
    for (let i = 0; i < 1500; i++) {
      const a = person(1985 + (i % 20), 1 + (i % 12), 1 + (i % 28)), b = person(1985 + ((i * 7) % 20), 1 + ((i * 5) % 12), 1 + ((i * 11) % 28))
      const ab = matchOf(a, b), ba = matchOf(b, a)
      expect(ab.score).toBe(ba.score)
      expect(ab.iGet).toBe(ba.theyGet)
      scores.push(ab.score)
    }
    const avg = scores.reduce((x, y) => x + y) / scores.length
    expect(avg).toBeGreaterThan(62)
    expect(avg).toBeLessThan(76)
    expect(Math.min(...scores)).toBeLessThan(52)
    expect(Math.max(...scores)).toBeGreaterThan(90)
  })
  it('천간합을 알아본다 (갑·기)', () => {
    let d = 1; while (at(1995, 8, d, 12).day.s !== 0) d++
    expect(matchOf(person(1995, 8, d), person(1995, 8, d + 5)).bond).toBe('union')
  })
})

describe('태어난 곳', () => {
  const at = (date: { y: number; m: number; d: number }, h: number, mi: number, place: string) => chartFromBirth(date, { h, mi }, { place, midnight: false })
  it('외국은 현지 시간대, 서머타임, 경도로 계산한다', () => {
    // 뉴욕 7월 13:30은 서머타임이라 지방시로 12:34, 오시다. 서머타임을 모르면 미시가 된다
    expect(BRANCHES[at({ y: 1990, m: 7, d: 15 }, 13, 30, 'US/뉴욕').hour!.b]).toBe('오')
    // 우루무치는 베이징 시간을 쓰지만 해는 두 시간쯤 늦다
    expect(BRANCHES[at({ y: 1995, m: 7, d: 15 }, 12, 0, 'CN/베이징').hour!.b]).toBe('오')
    expect(BRANCHES[at({ y: 1995, m: 7, d: 15 }, 12, 0, 'CN/우루무치').hour!.b]).toBe('사')
  })
  it('입춘은 전 세계가 같은 순간이다 (2000년 입춘은 UTC 12:40)', () => {
    const year = (h: number) => STEMS[at({ y: 2000, m: 2, d: 4 }, h, 0, 'US/로스앤젤레스').year.s]
    expect([year(4), year(5)]).toEqual(['기', '경'])
  })
  it('모든 곳의 시간대가 통하고 경도와 크게 어긋나지 않는다', () => {
    for (const [c, list] of Object.entries(WORLD)) for (const [city, lng, tz] of list) {
      const p = placeOf([c, city].filter(Boolean).join('/'))
      expect(p.tz, c).toBe(tz)
      const off = (Date.UTC(1990, 0, 15, 12) / 1000 - birthToUtc({ y: 1990, m: 1, d: 15 }, { h: 12, mi: 0 }, p.id)) / 3600
      expect(Math.abs(((off - lng / 15 + 36) % 24) - 12), `${c} ${city}`).toBeLessThan(4)
    }
    for (const list of Object.values(KOREA)) for (const [, lng] of list) expect(lng > 124 && lng < 131.5).toBe(true)
  })
  it('예전에 저장된 지역 이름을 알아본다', () => {
    expect(['서울·경기', '인천', '춘천', '광주', '대구', '창원', '제주', '없는곳', 'US/뉴욕', 'SE'].map((x) => placeOf(x).id))
      .toEqual(['KR/서울', 'KR/인천/시내', 'KR/강원/춘천', 'KR/광주', 'KR/대구', 'KR/경남/창원', 'KR/제주/제주시', 'KR/서울', 'US/뉴욕', 'SE'])
  })
})

describe('초대 링크', () => {
  const read = (date: { y: number; m: number; d: number }, time: { h: number; mi: number } | null) => readSaju(date, time)
  it('코드로 주고받아도 궁합 결과가 같다', () => {
    for (let i = 0; i < 400; i++) {
      const a = read({ y: 1950 + (i % 70), m: 1 + (i % 12), d: 1 + (i % 28) }, i % 3 ? { h: i % 24, mi: 10 } : null)
      const b = read({ y: 1960 + ((i * 7) % 60), m: 1 + ((i * 5) % 12), d: 1 + ((i * 11) % 28) }, { h: (i * 5) % 24, mi: 40 })
      for (const couple of [false, true]) expect(matchOf(decodePerson(encodePerson(a))!, decodePerson(encodePerson(b))!, couple)).toEqual(matchOf(a, b, couple))
    }
  })
  it('망가진 코드는 받지 않는다', () => {
    for (const x of [undefined, '', 'abc', '60030131', '1113013', '111901111', '11b99999', '00a04040', '<script>']) expect(decodePerson(x), x).toBeNull()
  })
})

describe('입력 해석', () => {
  const today = { y: 2026, m: 12, d: 26 }
  const base = { ...EMPTY, date: '19950821', time: '1530' }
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

describe('공유 페이지', () => {
  const cards = allShareCards(2026)
  it('id가 겹치지 않고 그림이 모두 있다', () => {
    expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length)
    for (const image of new Set(cards.map((c) => c.image))) {
      const png = readFileSync(`public/og/${image}.png`)
      expect([png.readUInt32BE(16), png.readUInt32BE(20)], image).toEqual([1200, 600])
    }
  })
  it('화면에서 만드는 카드는 모두 페이지가 있다', () => {
    const ids = new Set(cards.map((c) => c.id))
    for (const c of [shareMe(9, true), shareYear(2027, 9, true), shareWorry('gloom', 1), shareWorry('work', 0), shareAsk('match'), shareAsk('lover'), shareMatch('match', 9, 0), shareMatch('lover', 3, 3)]) expect(ids.has(c.id), c.id).toBe(true)
  })
  it('토핑 조합 55가지 이름이 모두 다르고 순서를 바꿔도 같다', () => {
    const names = new Set<string>()
    for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) { expect(comboOf(a, b)).toBe(comboOf(b, a)); names.add(comboOf(a, b)) }
    expect(names.size).toBe(55)
  })
  it('따옴표가 든 제목도 안전하게 들어간다', () => {
    const html = sharePage(shareMe(0, false), 'https://x.test/')
    expect(html).toContain('og:title" content="나는 &quot;안 굽히려다 혼자 지치는 대파&quot;"')
    expect(html).toContain('https://x.test/og/me-0.png')
  })
})
