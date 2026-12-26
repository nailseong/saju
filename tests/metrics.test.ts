import { describe, expect, it } from 'vitest'
import { analyze, clean, dayStart, dayOf, type Row } from '../src/admin/metrics'

const T = Date.UTC(2026, 11, 26, 3) // 한국 시간 낮 12시
let n = 0
const row = (u: string, min: number, e: string, p: Row['p'] = {}): Row => ({ t: T + min * 60_000, u, s: `s-${u}`, i: `i${n++}`, e, p })
const visit = (u: string, min: number, p: Row['p'] = {}) => row(u, min, 'visit', { src: 'direct', ref: '', codes: 0, fresh: true, app: 'kakao', os: 'ios', ...p })

// a: 혼자 보고 친구에게 물어본다. b: 그 링크로 와서 결과를 보고 되돌려 보낸다. a가 연다. c: 생일 화면에서 나간다
const story = [
  visit('a', 0), row('a', 1, 'form', { tab: 'me' }), row('a', 2, 'submit', { tab: 'me', timed: true, gender: false }), row('a', 3, 'result', { tab: 'me', by: 'self' }),
  row('a', 4, 'leave', { tab: 'me', sec: 30, depth: 100 }), row('a', 4, 'compare_view', { tab: 'me' }),
  row('a', 5, 'share_tap', { tab: 'match', kind: 'ask', ref: 'r1' }), row('a', 5, 'share_done', { tab: 'match', kind: 'ask', ref: 'r1' }),
  visit('a', 6, { src: 'share', ref: 'r1', codes: 1, fresh: false }), // 자기 링크를 눌러봄
  visit('b', 10, { src: 'share', ref: 'r1', codes: 1 }), row('b', 11, 'form', { tab: 'match', invited: true }), row('b', 12, 'submit', { tab: 'match', timed: false }),
  row('b', 13, 'result', { tab: 'match', by: 'invited' }), row('b', 14, 'share_tap', { tab: 'match', kind: 'pair', ref: 'r2' }), row('b', 14, 'share_done', { tab: 'match', kind: 'pair', ref: 'r2' }),
  visit('a', 20, { src: 'share', ref: 'r2', codes: 2, fresh: false }), row('a', 20, 'result', { tab: 'match', by: 'reply' }),
  visit('c', 30), row('c', 31, 'form', { tab: 'me' }),
]

describe('어드민 지표', () => {
  const r = analyze(clean([...story, story[0], story[3]]), 0, T + 3_600_000)
  it('핵심 지표', () => {
    expect(r.visitors).toBe(3)
    expect(r.kpi.finish).toEqual({ hit: 2, of: 3 })
    expect(r.kpi.share).toEqual({ hit: 2, of: 2 })
    expect(r.kpi.viral).toEqual({ hit: 1, of: 2 }) // b만 공유로 새로 와서 자기 결과를 봤다
    expect(r.kpi.invite).toEqual({ hit: 1, of: 1 }) // 자기 링크를 누른 a는 세지 않는다
    expect(r.kpi.tabs).toEqual({ hit: 2, of: 2 }) // 받은 결과를 연 것은 빼고
    expect(r.kpi.back).toEqual({ hit: 0, of: 0 }) // 아직 하루가 안 지났다
  })
  it('퍼널은 앞 단계를 거친 사람만 센다', () => {
    expect(r.funnel.map((s) => s.n)).toEqual([3, 3, 2, 2, 1, 1, 1])
    expect(r.invite.map((s) => s.n)).toEqual([1, 1, 1, 1, 1])
  })
  it('공유한 결과와 단톡방 링크가 어디까지 갔는지 센다', () => {
    const open = (u: string, min: number, ref: string, codes = 1) => visit(u, min, { src: 'share', ref, codes })
    const r = analyze(clean([
      visit('a', 0), row('a', 1, 'share_done', { tab: 'me', kind: 'result', ref: 'x1' }), row('a', 2, 'share_done', { tab: 'love', kind: 'result', ref: 'x2' }),
      open('b', 5, 'x1'), row('b', 5, 'result', { tab: 'me', by: 'reply' }), row('b', 6, 'try', { tab: 'me' }), row('b', 7, 'form', { tab: 'me' }), row('b', 8, 'result', { tab: 'me', by: 'self' }), row('b', 9, 'share_done', { tab: 'me', kind: 'result', ref: 'x3' }),
      open('c', 5, 'x2'), row('c', 5, 'result', { tab: 'love', by: 'reply' }),
      row('a', 10, 'room_join', { made: true, size: 1 }), row('a', 11, 'share_done', { tab: 'room', kind: 'room', ref: 'y1' }), open('d', 12, 'y1'), row('d', 13, 'room_join', { made: false, size: 2 }),
    ]), 0, T + 3_600_000)
    expect(r.spread.map((s) => s.n)).toEqual([3, 2, 1, 1, 1])
    expect(r.room.map((s) => s.n)).toEqual([1, 1, 1, 0])
    expect(r.pots).toEqual({ made: 1, joined: 1, biggest: 2 })
    expect(r.kpi.invite).toEqual({ hit: 1, of: 3 }) // 결과만 보고 나간 c, 아직 결과가 없는 d
  })
  it('내 브라우저라고 알린 번호는 지난 기록까지 빠지고 다른 사람은 남는다', () => {
    const base = [visit('me', 0), row('me', 1, 'result', { tab: 'me', by: 'self' }), visit('friend', 2), row('friend', 3, 'result', { tab: 'me', by: 'self' })]
    const count = (rows: Row[]) => analyze(clean(rows), 0, T + 3_600_000).visitors
    expect(count([...base, row('me', 5, 'mine', { on: true })])).toBe(1)
    expect(count([...base, row('me', 5, 'mine', { on: true }), row('me', 6, 'mine', { on: false })])).toBe(2)
  })
  it('매운맛과 순한맛의 공유를 나눠 센다', () => {
    const r = analyze(clean([visit('a', 0), row('a', 1, 'result', { tab: 'me', by: 'self', hot: false }), row('a', 2, 'result', { tab: 'me', by: 'self', hot: true }), row('a', 3, 'share_done', { tab: 'me', kind: 'result', ref: 'q1', hot: true })]), 0, T + 3_600_000)
    expect(r.heat).toEqual([{ hit: 0, of: 1 }, { hit: 1, of: 1 }])
    expect(r.eaters).toEqual({ hit: 1, of: 1 })
  })
  it('카톡에서 같은 기종의 일반 브라우저로 이어 열면 한 사람으로 센다', () => {
    const count = (p: Row['p'], min = 5) => analyze(clean([visit('k', 0), visit('z', min, { app: 'browser', prev: 'k', ...p }), row('z', min + 1, 'result', { tab: 'me', by: 'self' })]), 0, T + 3 * 3_600_000)
    expect(count({}).visitors).toBe(1)
    expect(count({}).kpi.finish).toEqual({ hit: 1, of: 1 })
    expect([count({ app: 'kakao' }), count({ os: 'android' }), count({}, 90), count({ prev: '' })].map((r) => r.visitors)).toEqual([2, 2, 2, 2]) // 카톡으로 받은 친구, 다른 기종, 한참 뒤, 번호 없음
  })
  it('다음 날 다시 오면 재방문', () => {
    const next = analyze(clean([...story, visit('a', 24 * 60, { fresh: false })]), 0, T + 26 * 3_600_000)
    expect(next.kpi.back).toEqual({ hit: 1, of: 3 })
    expect(next.daily.map((d) => d.visitors)).toEqual([3, 1])
  })
  it('기간 밖에서 보낸 공유도 출처를 찾는다', () => {
    const late = analyze(clean(story), T + 9 * 60_000, T + 3_600_000)
    expect(late.kpi.invite).toEqual({ hit: 1, of: 1 })
    expect(late.invite[0].n).toBe(0)
  })
  it('기록이 없어도 된다', () => {
    expect(analyze([], 0, T).funnel.every((s) => s.n === 0)).toBe(true)
    expect(dayOf(dayStart(dayOf(T)))).toBe(dayOf(T))
  })
})
