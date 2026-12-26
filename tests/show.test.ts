import { expect, it } from 'vitest'
import { readSaju } from '../src/birth'
import { tenGodOfBranch } from '../src/engine/saju'
import { GROUP, type Tab, type WorryId } from '../src/menu'
import { WORRIES } from '../src/flavors'
import { decodeShow, encodeShow, levelOf, powerOf } from '../src/show'
import { rankBy } from '../src/engine/cohort'

const today = { y: 2026, m: 12, d: 26 }
const TABS: Tab[] = ['me', 'year', 'love', 'confess', 'work', 'money', 'people', 'study', 'gloom']
it('공유 링크로 연 결과가 내 결과와 같다', () => {
  for (const [y, m, d, h] of [[1995, 8, 21, 14], [1988, 2, 4, 3], [2001, 12, 31, 23], [1970, 6, 6, null], [1999, 11, 3, 9]] as const) {
    const r = readSaju({ y, m, d }, h === null ? null : { h, mi: 10 }, today)
    for (const tab of TABS) for (const old of ['', 'h']) { // h는 잠깐 있던 매운맛 링크
      const g = decodeShow(tab, encodeShow(r, tab) + old)!
      const same = (x: typeof r) => [x.traits.me, x.traits.strong, x.traits.dominant, x.year, x.fortune.god]
      expect([...same(g), g.guest]).toEqual([...same(r), { timed: h !== null }])
      if (tab === 'me') expect([g.traits.counts, g.traits.lacking]).toEqual([r.traits.counts, r.traits.lacking])
      else if (tab === 'year') expect(g.fortune).toEqual(r.fortune)
      else if (tab === 'love') expect(g.chart.day).toEqual(r.chart.day)
      else if (tab === 'work') expect(tenGodOfBranch(g.traits.me, g.chart.month.b)).toBe(tenGodOfBranch(r.traits.me, r.chart.month.b))
      else expect(levelOf(g.traits, GROUP[tab as WorryId])).toBe(levelOf(r.traits, GROUP[tab as WorryId]))
    }
  }
})
it('고민과 연애 링크 하나에 해당하는 생일이 여럿이다', () => {
  const n = new Map<string, number>()
  for (let t = Date.UTC(1975, 0, 1); t < Date.UTC(2010, 0, 1); t += 864e5) {
    const d = new Date(t), r = readSaju({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }, null, today)
    for (const tab of ['love', 'work', 'money'] as Tab[]) { const k = tab + encodeShow(r, tab); n.set(k, (n.get(k) ?? 0) + 1) }
  }
  const all = [...n.values()].flatMap((x) => Array<number>(x).fill(x)).sort((a, b) => a - b)
  expect(all[all.length >> 1]).toBeGreaterThan(30)
})
it('고민마다 보는 기운이 풀이와 같다', () => { for (const id of Object.keys(GROUP) as WorryId[]) expect(WORRIES[id].group).toBe(GROUP[id]) })
it('망가진 링크는 열지 않는다', () => {
  for (const [tab, code] of [['me', ''], ['me', '20b30131'], ['me', '01012799999'], ['year', '010127'], ['match', '0101271'], ['room', '0101271'], ['love', '010127b'], ['money', '0101279']] as [Tab, string][]) expect(decodeShow(tab, code)).toBeNull()
})
it('고민 등수가 고르게 갈리고, 없는 사람이 많은 사람보다 앞서지 않는다', () => {
  const ranks: number[][] = [[], [], []]
  for (let i = 0; i < 24; i++) {
    const r = readSaju({ y: 1998, m: 1 + (i % 12), d: 1 + i }, { h: (i * 5) % 24, mi: 10 }, today)
    const me = { yearB: r.chart.year.b, dayS: r.traits.me, timed: true, hourB: r.chart.hour!.b, birthYear: 1998 }
    const s = powerOf(r.traits, 2), { rank } = rankBy('age', me, s, (_, t) => powerOf(t, 2))
    expect(s).toBeGreaterThanOrEqual(35); expect(s).toBeLessThan(100)
    ranks[levelOf(r.traits, 2)].push(rank)
  }
  expect(Math.min(...ranks[0])).toBeGreaterThan(Math.max(...ranks[2]))
  expect(new Set(ranks.flat()).size).toBeGreaterThan(15)
})
