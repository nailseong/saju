import { describe, expect, it } from 'vitest'
import { readSaju } from '../src/birth'
import { anglesOf, bitesOf, monthPillar, pairBites, pairMonths, rolesOf, topicMonths, yearMonths, type DeepTab } from '../src/deep'
import { chartFromBirth } from '../src/engine/saju'
import { decodeShow, encodeShow } from '../src/show'
import type { Tab } from '../src/menu'

const TABS: DeepTab[] = ['year', 'love', 'confess', 'work', 'money', 'people', 'study', 'gloom']
const today = { y: 2026, m: 12, d: 26 }
const people = Array.from({ length: 400 }, (_, i) => readSaju({ y: 1965 + (i % 50), m: 1 + (i % 12), d: 1 + ((i * 7) % 28) }, i % 9 ? { h: (i * 5) % 24, mi: 10 } : null, today, { gender: (['m', 'f', ''] as const)[i % 3] }))

describe('깊은 풀이', () => {
  it('어떤 사주든 답이 있고, 안 나오는 답이 없다', () => {
    for (const tab of TABS) {
      const seen = anglesOf(tab, 2027).map(() => new Set<number>())
      for (let y = 2027; y < 2037; y++) for (const r of people) anglesOf(tab, y).forEach((a, i) => { const k = a.of(r); expect(a.say[k], `${tab} ${a.ask} ${k}`).toBeDefined(); seen[i].add(k) })
      anglesOf(tab, 2027).forEach((a, i) => expect(seen[i].size, `${tab} ${a.ask}`).toBe(a.say.length))
    }
  })
  it('한 답에 너무 몰리지 않는다', () => {
    for (const tab of TABS.slice(1)) for (const a of anglesOf(tab, 2027)) {
      const n = a.say.map((_, k) => people.filter((r) => a.of(r) === k).length / people.length)
      expect(Math.max(...n), `${tab} ${a.ask} ${n.map((x) => x.toFixed(2))}`).toBeLessThan(0.75)
    }
  })
  it('친구가 보는 화면의 답이 내 화면과 같고, 링크로 알 수 없는 것은 빼놓는다', () => {
    for (const r of people.slice(0, 120)) for (const tab of TABS) {
      const g = decodeShow(tab as Tab, encodeShow(r, tab as Tab))!, mine = bitesOf(tab, r, r.year, false)
      expect(mine.length).toBe(3)
      for (const b of bitesOf(tab, g, r.year, true)) expect(b).toEqual(mine[b.i])
      if (tab === 'year') expect(yearMonths(g, r.year)).toEqual(yearMonths(r, r.year))
      else if (tab !== 'love') expect(topicMonths(tab, g, r.year)).toEqual(topicMonths(tab, r, r.year))
    }
  })
  it('달의 기둥이 만세력 계산과 같다', () => {
    for (let y = 2024; y < 2036; y++) for (let m = 1; m <= 12; m++) expect(monthPillar(y, m)).toEqual(chartFromBirth({ y, m, d: 15 }, { h: 12, mi: 0 }).month)
  })
  it('달 그래프는 0과 1 사이이고 좋은 달과 쉬어갈 달이 겹치지 않는다', () => {
    for (const [i, r] of people.entries()) for (const x of [...TABS.slice(1).map((t) => topicMonths(t as 'love', r, 2027)), yearMonths(r, 2027), pairMonths('match', r, people[(i * 7 + 3) % 400])]) {
      expect(x.level.length).toBe(12)
      expect(x.level.every((v) => v >= 0 && v <= 1)).toBe(true)
      expect(x.best.length).toBeGreaterThan(0)
      expect(x.best.length).toBeLessThan(6)
      expect(x.best).not.toContain(x.bad)
    }
  })
  it('말투: 짝 안 맞는 글, 영어, 보는 사람을 가리키는 말이 없다', () => {
    const all = TABS.flatMap((t) => anglesOf(t, 2027).flatMap((a) => a.say))
    expect(all.filter(([, l]) => /내 사주|내 컵|undefined|[A-Za-z*]|습니다/.test(l) || !/[.?]$/.test(l) || l.length > 105)).toEqual([])
    expect(all.filter(([t]) => t.length > 22)).toEqual([])
    // 부딪히는 띠는 마주 보는 두 띠가 같은 글을 쓴다
    const lines = all.filter(([t]) => !/^[가-힣]+띠$/.test(t)).map(([, l]) => l)
    expect(lines.filter((l, i) => lines.indexOf(l) !== i)).toEqual([])
  })
  it('두 사람 풀이에 빈 이름이나 어색한 조사가 없다', () => {
    for (let i = 0; i < 390; i++) for (const kind of ['match', 'lover', 'idol'] as const) for (const b of pairBites(kind, people[i], people[i + 7], ['나', '친구'])) {
      expect(b.title + b.line).not.toMatch(/undefined|나가 |나이 |NaN|\{/)
    }
  })
  it('단톡방 역할은 한 사람에 하나씩', () => {
    for (let n = 2; n <= 8; n++) { const x = rolesOf(people.slice(n, n * 2)); expect(new Set(x.map((r) => r.who)).size).toBe(x.length); expect(x.length).toBeGreaterThanOrEqual(Math.min(n, 5) - 1) }
  })
})
