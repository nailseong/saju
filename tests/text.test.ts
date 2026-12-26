import { describe, expect, it } from 'vitest'
import * as content from '../src/content'
import * as flavors from '../src/flavors'
import { sentences } from '../src/ui/Read'
import { decodePerson, matchOf, type Bond } from '../src/engine/match'

const walk = (v: unknown, out: string[] = []): string[] => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach((x) => walk(x, out)); return out }
const { MATCH: _, ...solo } = { ...content, LOVE: [flavors.LOVE_STYLE, flavors.LOVE_YEAR], WORK: [flavors.WORK_STYLE, flavors.WORK_PLACE], WORRIES: flavors.WORRIES, MATCH: 0 }

describe('풀이 문구', () => {
  it('비었거나 똑같은 긴 문장이 없다', () => {
    const all = walk([content, flavors])
    expect(all.filter((t) => !t.trim() && t !== '')).toEqual([])
    const long = all.filter((t) => t.length > 40)
    // 앞사람과 뒷사람만 바뀌는 문장은 {a}, {b}가 달라 겹치지 않는다
    expect(long.filter((t, i) => long.indexOf(t) !== i)).toEqual([])
  })
  it('친구가 열어볼 수 있는 결과에는 "내 사주"처럼 보는 사람을 가리키는 말이 없다', () => {
    expect(walk(solo).filter((t) => /내 사주|내 컵|나와 가장/.test(t))).toEqual([])
  })
  it('궁합의 근거 문장이 두 사람의 기운과 맞는다', () => {
    const why = (a: number, b: number, bond: Bond) => flavors.bondWhy(a, b, bond, '나', '애인')
    expect(why(0, 9, 'take')).toBe('나는 나무, 애인은 물이에요. 물이 나무를 키우는 사이예요.')
    expect(why(0, 5, 'union')).toBe("대파와 표고버섯은 사주에서 따로 짝지어 놓은 '합'이에요.")
    expect(why(4, 9, 'lead')).toContain('흙이 물길을')
    expect(why(3, 3, 'twin')).toBe('둘 다 타고난 기운이 불이에요.')
  })
  it('점수 까닭이 어떤 조합이든 빈 이름표가 없다', () => {
    const codes = Array.from({ length: 60 }, (_, i) => { const c = [1, 1, 1, 1, 1]; c[(i % 10) >> 1] += 3; return `${String(i).padStart(2, '0')}${((i * 5) % 12).toString(12)}${c.join('')}` })
    for (const a of codes) for (const b of codes) {
      const { up, down } = flavors.scoreWhy(matchOf(decodePerson(a)!, decodePerson(b)!))
      expect([...up, ...down].every(Boolean)).toBe(true)
    }
  })
  it('굵게 표시가 짝이 맞고 제목과 할 일에는 없다', () => {
    const all = walk([content, flavors])
    expect(all.filter((t) => t.split('*').length % 2 === 0)).toEqual([])
    const titles = [content.STEM_TEXT.map((x) => [x.title, x.brief]), content.YEAR_TEXT.flat().map((x) => [x.title, x.do, x.dont]), flavors.LOVE_STYLE.map((x) => x.title), flavors.WORK_STYLE.map((x) => x.title), flavors.POT.map((x) => x.title), Object.values(flavors.WORRIES).map((w) => w.now.map((x) => x.title))]
    expect(walk(titles).filter((t) => t.includes('*'))).toEqual([])
  })
  it('맛있게 먹는 법은 좋은 기운과 버거운 기운이 다르고, 힘이 약하면 받쳐주는 쪽을 넣는다', () => {
    for (let me = 0; me < 10; me++) for (const strong of [false, true]) for (let k = 0; k < 25; k++) {
      const counts = [1, 1, 1, 1, 1]; counts[me >> 1]++; counts[k % 5]++; counts[Math.floor(k / 5)]++
      const { good, much, why } = content.recipeOf({ me, counts, strong }), g = (good - (me >> 1) + 5) % 5, m = (much - (me >> 1) + 5) % 5
      expect([4, 0].includes(g)).toBe(!strong)
      expect([4, 0].includes(m)).toBe(strong)
      expect(why).not.toMatch(/undefined/)
    }
  })
  it('인연의 기운이 들어와도 연애의 한마디는 그대로다', () => {
    for (const k of Object.keys(flavors.LOVE_YEAR) as (keyof typeof flavors.LOVE_YEAR)[]) {
      const [plain, star] = [false, true].map((s) => sentences(flavors.loveYear(k, s)))
      expect(star.at(-1)).toBe(plain.at(-1))
      expect(star.length).toBe(plain.length + 1)
    }
  })
  it('마지막 문장만 형광펜으로 떼어낸다', () => {
    expect(sentences('첫째예요. "너도 좋지?"라고 묻지만 답은 있죠? "오, 좋은데?" 하고 있어요. 끝!')).toEqual(['첫째예요.', '"너도 좋지?"라고 묻지만 답은 있죠?', '"오, 좋은데?" 하고 있어요.', '끝!'])
  })
})
