import { describe, expect, it } from 'vitest'
import { EMPTY, parseBirth, readSaju } from '../src/birth'
import { lifeNumber, nameOf } from '../src/engine/number'
import { TABS_WITH_MIX, allText } from './mix.helper'
import { brothsOf, codeOf, mixOf, verdict, type MixTopic } from '../src/mix'
import { decodeShow, type Shown } from '../src/show'

const TODAY = { y: 2026, m: 12, d: 30 }
const read = (date: string, time = '1445', name = '') => {
  const v = { ...EMPTY, date, time, unknownTime: !time, gender: 'm' as const, place: 'KR/전주', name }, p = parseBirth(v, TODAY)
  if (!p.ok) throw new Error(p.message)
  return readSaju(p.solar, p.time, TODAY, v)
}
describe('여러 방식으로 본 결과', () => {
  it('숫자와 이름', () => {
    expect([lifeNumber(39), lifeNumber(29), lifeNumber(22), lifeNumber(33)]).toEqual([3, 11, 22, 33])
    const n = nameOf('홍길동')
    expect([n.elements, n.strokes]).toEqual([[2, 0, 1], [6, 5, 5]])
  })
  it('이름은 링크에 담기지 않고, 이름이 달라도 코드가 같다', () => {
    for (const t of ['stars', 'ziwei', 'name', 'me', 'love'] as const) expect(codeOf(read('19980507', '1445', '홍길동'), t)).toBe(codeOf(read('19980507'), t))
  })
  it('코드를 풀면 맨 위에 그릴 값이 나온다', () => {
    const r = read('19980507')
    expect(decodeShow('stars', codeOf(r, 'stars'))!.guest!.code).toEqual([1, 5])
    expect(decodeShow('name', codeOf(r, 'name'))!.guest!.code).toEqual([39])
    expect(decodeShow('ziwei', codeOf(r, 'ziwei'))!.guest!.code).toHaveLength(3)
    for (const bad of ['', '12', '999999', 'abc']) expect(decodeShow('stars', bad)).toBeNull()
    expect(decodeShow('name', '2799')).toBeNull()
  })
  it('코드 하나에 생일이 충분히 많이 겹친다', () => {
    // 1985~2004년생을 사흘 걸러 하루씩, 시간은 세 가지로 훑는다
    for (const tab of ['stars', 'ziwei', 'name'] as const) {
      const many = new Map<string, Set<number>>()
      for (let i = 0; i < 7300; i += 3) {
        const d = new Date(Date.UTC(1985, 0, 1 + i)), date = d.toISOString().slice(0, 10).replaceAll('-', '')
        const code = codeOf(read(date, ['0310', '1130', '1950'][(i / 3) % 3]), tab)
        many.set(code, (many.get(code) ?? new Set()).add(i))
      }
      const sizes = [...many.values()].flatMap((s) => Array(s.size).fill(s.size * 3) as number[]).sort((a, b) => a - b)
      expect(sizes[sizes.length >> 1], tab).toBeGreaterThan(30)
    }
  })
  it('국물 점수가 늘 0~99이고 말이 비지 않는다', () => {
    for (const [d, t, n] of [['19980507', '1445', '홍길동'], ['20001231', '', ''], ['19610303', '0010', '김하나'], ['20190228', '2350', '이']] as const) {
      const r = read(d, t, n.length > 1 ? n : ''), m = mixOf(r)!
      for (const tab of TABS_WITH_MIX as MixTopic[]) {
        const list = brothsOf(r as Shown, m, tab)
        expect(list.every((x) => Number.isInteger(x.score) && x.score >= 0 && x.score < 100), `${d} ${tab} ${JSON.stringify(list)}`).toBe(true)
        expect(verdict(list, tab)).not.toMatch(/undefined|NaN/)
      }
    }
  })
  it('풀이 글 말투와 표시', () => {
    const all = allText()
    expect(all.length).toBeGreaterThan(350)
    for (const s of all) {
      expect((s.match(/\*/g) ?? []).length % 2, s).toBe(0)
      expect(s, s).not.toMatch(/undefined|NaN|내 사주|내 컵|나와 가장|외모|얼굴|못생|—|…/)
    }
    const long = all.filter((s) => s.length > 40)
    expect(new Set(long).size).toBe(long.length)
  })
})
