import { expect, it } from 'vitest'
import * as spicy from '../src/spicy'
import { isAdult } from '../src/ui/heat'

it('19금은 그해 만 19세부터, 태어난 해를 모르면 안 나온다', () => {
  expect([isAdult(2007, 2026), isAdult(2008, 2026), isAdult(null, 2026), isAdult(undefined, 2026)]).toEqual([true, false, false, false])
})
it('매운맛 문구가 빠짐없이 있고 같은 문장이 없다', () => {
  const all: string[] = []
  const walk = (v: unknown) => { if (typeof v === 'string') all.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk) }
  const { HOT_BOND, ...rest } = spicy
  walk(rest)
  expect([spicy.HOT_ME, spicy.HOT_ADVICE, spicy.HOT_LOVE, spicy.ADULT_LOVE, spicy.HOT_WORK].map((x) => x.length)).toEqual([10, 10, 10, 10, 10])
  expect([spicy.HOT_DOMINANT, spicy.HOT_LACKING, spicy.HOT_YEAR, spicy.HOT_DECADE, spicy.HOT_LOVE_TIP, spicy.HOT_WORK_PLACE, spicy.HOT_WORK_TIP, spicy.HOT_POT, spicy.HOT_POT_LACK].every((x) => x.length === 5)).toBe(true)
  expect(all.every((t) => t.trim())).toBe(true)
  expect(all.filter((t, i) => t.length > 20 && all.indexOf(t) !== i)).toEqual([])
})
