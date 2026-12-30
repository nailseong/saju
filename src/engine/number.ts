import type { Ymd } from './calendar'
import { mod } from './rise'

const digits = (n: number) => [...String(n)].reduce((a, c) => a + +c, 0)
export const oneDigit = (n: number): number => (n > 9 ? oneDigit(digits(n)) : n)
/** 생년월일 숫자를 다 더한 값. 타로와 탄생 숫자의 밑천 */
export const birthSum = (d: Ymd) => digits(d.y) + digits(d.m) + digits(d.d)
/** 탄생 숫자 1~9와 마스터 숫자 11, 22, 33 */
export const lifeNumber = (sum: number): number => (sum < 10 || sum === 11 || sum === 22 || sum === 33 ? sum : lifeNumber(digits(sum)))
/** 그 해의 숫자 1~9. 태어난 달과 날에 그 해를 더한다 */
export const yearNumber = (d: Pick<Ymd, 'm' | 'd'>, year: number) => oneDigit(digits(d.m) + digits(d.d) + digits(year))
/** 탄생 카드(메이저 아르카나 0~21) 두 장. 22는 0번 바보로 돌아간다. 둘이 같으면 한 장만 */
export function birthCards(sum: number): number[] {
  const first = sum > 22 ? digits(sum) : sum, second = oneDigit(first)
  return [...new Set([first, second])].map((x) => x % 22)
}
/** 마야 달력(촐킨)의 [숫자 1~13, 날 이름 0~19]. 2012-12-21이 4 아하우인 셈법 */
export function mayaOf(dayNo: number): [number, number] {
  const k = dayNo - 15695
  return [mod(k + 3, 13) + 1, mod(k + 19, 20)]
}
/** 바이오리듬 몸 23일, 마음 28일, 머리 33일. -1~1 */
export const CYCLE = [23, 28, 33]
export const rhythm = (days: number, k: number) => Math.sin((2 * Math.PI * days) / CYCLE[k])

/* 이름. 한글 소리로만 본다. 첫소리 오행은 작명에서 널리 쓰는 배속(ㅇㅎ 흙, ㅁㅂㅍ 물)을 따른다 */
const LEAD = [0, 0, 1, 1, 1, 1, 4, 4, 4, 3, 3, 2, 3, 3, 3, 0, 1, 4, 2]
const LEAD_N = [1, 2, 1, 2, 4, 3, 3, 4, 8, 2, 4, 1, 2, 4, 3, 2, 3, 4, 3]
const VOWEL_N = [2, 3, 3, 4, 2, 3, 3, 4, 2, 4, 5, 3, 3, 2, 4, 5, 3, 3, 1, 2, 1]
const TAIL_N = [0, 1, 2, 3, 1, 3, 4, 2, 3, 4, 6, 7, 5, 6, 7, 6, 3, 4, 6, 2, 4, 1, 2, 3, 2, 3, 4, 3]
const BRIGHT = new Set([0, 1, 2, 3, 8, 9, 10, 11, 12]), DARK = new Set([4, 5, 6, 7, 13, 14, 15, 16, 17])
export type NameRead = { text: string; elements: number[]; flow: ('help' | 'same' | 'clash')[]; strokes: number[]; number: number; bright: number; dark: number }
export function nameOf(text: string): NameRead {
  const parts = [...text].map((c) => { const k = c.charCodeAt(0) - 0xac00; return [Math.floor(k / 588), Math.floor(k / 28) % 21, k % 28] })
  const elements = parts.map(([l]) => LEAD[l]), strokes = parts.map(([l, v, t]) => LEAD_N[l] + VOWEL_N[v] + TAIL_N[t])
  return {
    text, elements, strokes, number: oneDigit(strokes.reduce((a, b) => a + b, 0)),
    flow: elements.slice(1).map((e, i) => { const d = mod(e - elements[i], 5); return d === 0 ? 'same' : d === 1 || d === 4 ? 'help' : 'clash' }),
    bright: parts.filter(([, v]) => BRIGHT.has(v)).length, dark: parts.filter(([, v]) => DARK.has(v)).length,
  }
}
