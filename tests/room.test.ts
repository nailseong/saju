import { describe, expect, it } from 'vitest'
import { decodePerson, matchOf } from '../src/engine/match'
import { rankRoom, roomOf } from '../src/engine/room'

const P = ['20b30131', '42013112', '07502220', '33811222'].map((c) => decodePerson(c)!)
describe('단톡방 라면', () => {
  it('점수는 모든 짝의 평균이고, 제일 잘 맞는 둘과 덜 맞는 둘을 찾는다', () => {
    expect(P.every(Boolean)).toBe(true)
    const all = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]].map(([a, b]) => matchOf(P[a], P[b]).score)
    const r = roomOf(P)
    expect([r.score, r.best.score, r.worst.score]).toEqual([Math.round(all.reduce((x, y) => x + y) / 6), Math.max(...all), Math.min(...all)])
    expect(r.counts.reduce((a, b) => a + b)).toBe(P.reduce((n, p) => n + p.traits.counts.reduce((a, b) => a + b), 0))
  })
  it('들어온 순서가 달라도 점수가 같다', () => expect(roomOf([...P].reverse()).score).toBe(roomOf(P).score))
  it('다른 방과 견준 순위는 점수가 높을수록 앞선다', () => {
    const at = [40, 60, 68, 75, 95].map((s) => rankRoom(5, s))
    expect(at.map((x) => x.rank)).toEqual([...at.map((x) => x.rank)].sort((a, b) => b - a))
    expect(at[2].bins.reduce((a, b) => a + b)).toBe(500)
    expect(at.every((x) => x.rank >= 1 && x.rank <= 100 && x.bins[x.at] >= 0)).toBe(true)
  })
})
