import { describe, expect, it, vi } from 'vitest'
import { EMPTY, parseBirth, readSaju } from '../src/birth'
import { lifeNumber, nameOf } from '../src/engine/number'
import { TABS_WITH_MIX, allText } from './mix.helper'
import { h } from 'preact'
import { renderToString as render } from 'preact-render-to-string'
import { brothsOf, mixOf, sentences, verdict, type MixTopic } from '../src/mix'
import type { Tab } from '../src/menu'
import { decodeShow, encodeShow, type Shown } from '../src/show'

// 기록 보내는 코드가 주소창을 보고 켜지므로 먼저 막아 둔다
vi.stubEnv('VITE_LOG_API', '')
const { Love, Worry } = await import('../src/ui/Extra')
const { Me, Year } = await import('../src/ui/Result')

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
  it('이름은 공유 링크에 담기지 않는다', () => {
    for (const t of ['me', 'year', 'love', 'money'] as const) expect(encodeShow(read('19980507', '1445', '홍길동'), t)).toBe(encodeShow(read('19980507'), t))
  })
  it('섞은 화면에 빈칸이나 되풀이되는 문장이 없다', () => {
    for (const [d, t, n] of [['19980507', '1445', '홍길동'], ['20001231', '', ''], ['19610303', '0010', '김하나'], ['19870815', '2350', ''], ['20050401', '', '박보라'], ['19930922', '0730', '이든']] as const) {
      const r = read(d, t, n)
      for (const tab of ['me', ...TABS_WITH_MIX] as Tab[]) for (const shown of [r as Shown, decodeShow(tab, encodeShow(r, tab))!]) {
        const View = (tab === 'me' ? Me : tab === 'year' ? Year : tab === 'love' ? Love : Worry) as never
        const html = render(h(View, { r: shown, tab, onShare: () => {} } as never)), at = `${d} ${tab} ${shown.guest ? '친구' : '본인'}`
        expect(html, at).not.toMatch(/undefined|NaN|\[object|null/)
        const text = [...html.matchAll(/<p class="read[^"]*">(.*?)<\/p>/g)].map((m) => m[1].replace(/<[^>]+>/g, ''))
        expect(text.length, at).toBeGreaterThan(2)
        const all = text.flatMap(sentences).filter((s) => s.length > 12)
        expect(all.filter((s, i) => all.indexOf(s) !== i), at).toEqual([])
        for (const p of text) expect(sentences(p).length, p).toBeLessThan(11)
        if (shown.guest) expect(html, at).not.toMatch(/홍길동|타고난 카드|탄생 숫자는/)
      }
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
    expect(all.length).toBeGreaterThan(250)
    for (const s of all) {
      expect((s.match(/\*/g) ?? []).length % 2, s).toBe(0)
      expect(s, s).not.toMatch(/undefined|NaN|내 사주|내 컵|나와 가장|외모|얼굴|못생|—|…/)
    }
    const long = all.filter((s) => s.length > 40)
    expect(new Set(long).size).toBe(long.length)
  })
})
